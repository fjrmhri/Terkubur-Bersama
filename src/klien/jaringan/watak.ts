import { Monster } from '../../bersama/monster';
import { ambilAcak } from '../../bersama/acak';
import { diDalam, type Titik } from '../../bersama/ruangan';
import { JARAK_PANGGIL, LAMA_RAPAL_PANGGIL } from '../../data/bos';
import { PEMANGGIL, type DataAsap, type DataKubur, type DataSamar, type GerakanMonster, type JenisHantam, type Panggilan } from '../../data/monster';
import { VOLUME } from '../../data/suara';
import type { PemainSimulasi, Simulasi } from './simulasi';

/** Letak lintah di punggung pemain. */
const PUNGGUNG = { jarak: 0.3, tinggi: 0.85, jatuh: 1.1 };
/** Lama penggali masuk kembali ke dalam lantai sebelum bergerak. */
const LAMA_GALI = 0.8;
/** Awan racun memeriksa pemain dua kali per detik. */
const JEDA_HIRUP = 0.5;
/** Berhenti selama ini sudah dianggap diam, supaya langkah terakhir tidak dihukum. */
const LAMA_DIAM = 0.25;
/** Jarak titik tujuan asap dari pemain yang diincarnya. */
const JAUH_ASAP = [3.4, 5.4] as const;
/** Yang menyamar menyerang begitu sedekat ini. */
const DEKAT_SERANG = 1.7;
/** Lama pemain yang membongkar atau didekati Peniru menjadi sasarannya. */
const LAMA_INCAR = 6;
/** Jeda sebelum Algojo Tanpa Kepala berbalik ke penyerang lain. */
const JEDA_BALIK = 1;

/** Kebiasaan khusus monster yang tidak cukup diatur kelas `Monster`. */
export class PengaturWatak {
  private awan: (Titik & { r: number; sisa: number })[] = [];
  private sampaiHirup = 0;
  /** Sisa jeda memanggil setiap monster. */
  private readonly jedaPanggil = new Map<number, number>();
  /** Sisa waktu monster penggali di atas lantai. */
  private readonly sisaMuncul = new Map<number, number>();
  /** Lama penggali mencari di dekat pemain yang tidak terdengar. */
  private readonly mengendus = new Map<number, number>();
  /** Lama setiap pemain tidak bergerak. */
  private readonly diam = new Map<number, number>();
  /** Titik yang dituju asap yang sedang berpindah. */
  private readonly asap = new Map<number, Titik>();
  /** Yang menyamar: sisa waktu berpura-pura, dan jeda sebelum bisa dipanggil lagi. */
  private readonly samar = new Map<number, { sisa: number; jeda: number; putar: number }>();
  private readonly balik = new Map<number, number>();

  constructor(private readonly sim: Simulasi) {}

  kosongkan(): void {
    this.awan = [];
    for (const m of [this.jedaPanggil, this.sisaMuncul, this.mengendus, this.diam, this.asap, this.samar, this.balik]) m.clear();
  }

  langkah(dt: number): void {
    this.langkahAwan(dt);
    for (const p of this.sim.berdiri) {
      const bergerak = p.terakhir.maju || p.terakhir.samping || p.gerak.sisaHindar > 0;
      this.diam.set(p.id, bergerak ? 0 : (this.diam.get(p.id) ?? 0) + dt);
      if (p.terakhir.volume >= VOLUME.ambang) this.dipanggil(p);
    }
    const mandor = [...this.sim.monster.values()].filter((m) => m.data.kuatkan && !m.tidur && m.hidup);
    for (const m of [...this.sim.monster.values()]) {
      m.penguat = mandor.find((n) => n !== m && n.bagian === m.bagian && Math.hypot(n.x - m.x, n.z - m.z) <= n.data.kuatkan!.r)?.data.kuatkan ?? null;
      if (m.data.terkubur) this.gali(m, m.data.terkubur, dt);
      if (m.data.asap) this.mengasap(m, m.data.asap, dt);
      if (m.menyamar) this.berpura(m, m.data.samar!, dt);
      if (m.data.buru) this.buru(m);
      if (m.menempel) this.hisap(m, dt);
      const p = PEMANGGIL[m.jenis];
      if (!p || !m.sadar) continue;
      const sisa = (this.jedaPanggil.get(m.id) ?? p.awal) - dt;
      const siap = sisa <= 0 && m.sisaRapal <= 0 && m.gerakanKe < 0 && m.sisaBeku <= 0 && m.sisaOleng <= 0;
      this.jedaPanggil.set(m.id, siap ? (this.panggil(m, p) ? p.jeda : 1) : sisa);
    }
  }

  /** Dipanggil setelah pukulan monster benar-benar mengenai badan pemain. */
  mengenai(m: Monster, p: PemainSimulasi, g: GerakanMonster): void {
    if (g.aus) this.sim.tempur.kikisArmor(p, g.aus);
    // Pantulan perisai bisa membunuhnya sebelum sempat menempel.
    if (!m.hidup || !m.data.hisap || p.debuff.dihisap || this.sim.tumbang(p)) return;
    m.mengikat = p.id;
    this.tempelkan(m, p);
    this.sim.pengaruh.beriDebuff(p, 'dihisap');
    if (this.sim.berdiri.length > 1) this.sim.catat({ j: 'kabar', teks: `${this.sim.tim.pemain[p.id]?.nama ?? 'Temanmu'} dihisap lintah.` });
  }

  /** Damage ke badan setelah melewati lapisan pelindungnya. */
  lewatiLapis(m: Monster, jenis: JenisHantam, damage: number): number {
    const l = m.data.lapis;
    if (!l || m.lapis <= 0) return damage;
    const [keLapis, keBadan] = l.kena[jenis];
    m.lapis -= damage * keLapis;
    if (m.lapis <= 0) {
      m.lapis = 0;
      m.olengkan(true);
      if (l.marah) m.cepat = l.marah;
      this.sim.catat({ j: 'pecah', m: m.id, jenis: l.jenis, x: m.x, z: m.z });
    }
    return damage * keBadan;
  }

  /** Lintah lepas begitu dipukul orang lain. */
  terpukul(m: Monster, oleh: number): void {
    if (m.menyamar) this.bongkar(m, oleh, true);
    if (m.data.buru === 'penyerang' && this.sim.waktu >= (this.balik.get(m.id) ?? 0)) {
      if (m.kunci !== oleh) this.balik.set(m.id, this.sim.waktu + JEDA_BALIK * 1000);
      m.kunci = oleh;
    }
    if (m.menempel && oleh !== m.mengikat) this.lepaskan(m, true);
  }

  mati(m: Monster): void {
    this.jedaPanggil.delete(m.id);
    for (const d of [this.sisaMuncul, this.mengendus, this.asap, this.samar, this.balik]) d.delete(m.id);
    if (m.menempel) this.lepaskan(m, false);
    const l = m.data.ledakMati;
    if (!l) return;
    const t = { x: m.x, z: m.z };
    this.sim.bahaya.pasang({ jenis: 'racun', ...t, r: l.r, kena: (kena) => {
      for (const p of kena) {
        const [dx, dz] = [p.gerak.x - t.x, p.gerak.z - t.z];
        const d = Math.hypot(dx, dz) || 1;
        this.sim.tempur.lukai(p, null, l.damage * this.sim.kaliDamage(p.id, m), false, dx / d, dz / d, undefined, `oleh ledakan ${m.data.nama}`);
      }
      this.awan.push({ ...t, r: l.r, sisa: l.awan });
      this.sim.catat({ j: 'area', jenis: 'racun', ...t, y: 0, r: l.r, lama: l.awan });
    } }, l.jeda);
  }

  /** Semua lintah melepaskan diri, misalnya saat Kepala Biara mulai berdoa. */
  lepaskanSemua(): void {
    for (const m of this.sim.monster.values()) if (m.menempel) this.lepaskan(m, false);
  }

  /** Memanggil monster lain ke ruangan yang sama. Mengembalikan false kalau belum bisa. */
  panggil(oleh: Monster, { monster, banyak, maks, perluLapis }: Panggilan): boolean {
    const { sim } = this;
    if (perluLapis && oleh.lapis <= 0) return false;
    const ada = [...sim.monster.values()].filter((m) => m !== oleh && m.bagian === oleh.bagian && monster.includes(m.jenis)).length;
    const n = Math.min(banyak[Math.min(4, Math.max(1, sim.berdiri.length)) - 1]!, maks - ada);
    const b = sim.ruangan.bagian[oleh.bagian];
    if (n <= 0 || !b) return false;
    const titik: Titik[] = [];
    for (let coba = 0; coba < 60 && titik.length < n; coba++) {
      const t = { x: b.x + (sim.acak() - 0.5) * (b.lebar - 3), z: b.z + (sim.acak() - 0.5) * (b.dalam - 3) };
      if (sim.titikBebas(t) && diDalam(b, t) && sim.berdiri.every((p) => Math.hypot(p.gerak.x - t.x, p.gerak.z - t.z) >= JARAK_PANGGIL)) titik.push(t);
    }
    if (!titik.length) return false;
    oleh.rapal(LAMA_RAPAL_PANGGIL);
    sim.catat({ j: 'bos', m: oleh.id, tanda: 'panggil', lama: LAMA_RAPAL_PANGGIL });
    titik.forEach((t, i) => sim.bahaya.pasang({ jenis: 'tumbuh', ...t, r: 0.8, kena: () => {
      const m = new Monster(sim.nomorMonster(), monster[i % monster.length]!, [t], sim.pengaliNyawa);
      m.bagian = oleh.bagian;
      sim.monster.set(m.id, m);
      const tujuan = sim.berdiri[i % Math.max(1, sim.berdiri.length)];
      if (tujuan) m.datangi(tujuan.gerak);
    } }, LAMA_RAPAL_PANGGIL));
    return true;
  }

  /** Penggali mengejar getaran langkah, lalu menyembul di bawah orang yang masih bergerak. */
  private gali(m: Monster, k: DataKubur, dt: number): void {
    if (!m.terkubur) {
      const sisa = (this.sisaMuncul.get(m.id) ?? k.muncul) - dt;
      this.sisaMuncul.set(m.id, sisa);
      m.cepat = k.cepat;
      if (sisa > 0 || m.gerakanKe >= 0 || m.sisaOleng > 0 || m.sisaBeku > 0) return;
      m.terkubur = true;
      m.cepat = 1;
      m.rapal(LAMA_GALI);
      return;
    }
    if ((!m.sadar && m.keadaan !== 'mencari') || m.sisaRapal > 0) return;
    const dekat = (r: number) => this.sim.berdiri.find((p) => Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z) <= r && this.sim.terhubung(m, p.gerak));
    const p = dekat(k.jarak);
    // Tanpa ini pemain yang diam tidak pernah ditemukan, padahal pintunya terkunci sampai penggalinya mati.
    if (!m.sadar) {
      if (!dekat(k.endus.r)) return;
      const lama = (this.mengendus.get(m.id) ?? 0) + dt;
      this.mengendus.set(m.id, lama);
      if (lama < k.endus.lama) return;
      this.mengendus.delete(m.id);
      if (!p) {
        // Pemainnya di celah yang tidak bisa dicapai, jadi ia menyembul di tempatnya sendiri.
        m.terkubur = false;
        this.sisaMuncul.set(m.id, k.muncul);
        return m.goyahkan(k.bingung);
      }
    }
    if (!p) return;
    const t = { x: p.gerak.x, z: p.gerak.z };
    m.rapal(k.ancang);
    this.sim.bahaya.pasang({ jenis: 'getar', ...t, r: k.r, kena: (kena) => {
      // Tidak ada orang di lingkarannya, jadi ia tetap di bawah dan mengejar lagi.
      if (!m.hidup || !kena.length) return;
      const bergerak = kena.filter((q) => (this.diam.get(q.id) ?? 0) < LAMA_DIAM);
      m.letakkan(t);
      m.terkubur = false;
      this.sisaMuncul.set(m.id, k.muncul);
      if (!bergerak.length) return m.goyahkan(k.bingung);
      for (const q of bergerak) {
        const [dx, dz] = [q.gerak.x - t.x, q.gerak.z - t.z];
        const d = Math.hypot(dx, dz) || 1;
        this.sim.tempur.lukai(q, m, k.damage * this.sim.kaliDamage(q.id, m), true, dx / d, dz / d);
      }
    } }, k.ancang);
  }

  /** Pengali damage ke pemain yang ditemani. Pemain solo selalu dianggap sendirian. */
  kaliKawan(id: number, m: Monster): number {
    const k = m.data.asap?.kawan;
    return k && this.jarakTeman(id) <= k.r ? k.kali : 1;
  }

  private jarakTeman(id: number): number {
    const p = this.sim.pemain.get(id);
    return Math.min(Infinity, ...this.sim.berdiri.filter((t) => p && t !== p).map((t) => Math.hypot(t.gerak.x - p!.gerak.x, t.gerak.z - p!.gerak.z)));
  }

  /** Asap melayang sampai dekat pemain, memadat, lalu larut dan pindah ke sisi pemain yang paling terpisah. */
  private mengasap(m: Monster, k: DataAsap, dt: number): void {
    if (!m.terkubur) {
      const sisa = (this.sisaMuncul.get(m.id) ?? k.muncul) - dt;
      this.sisaMuncul.set(m.id, sisa);
      if (sisa > 0 || m.gerakanKe >= 0 || m.sisaOleng > 0 || m.sisaBeku > 0) return;
      const t = this.titikAsap(m);
      if (!t) return;
      m.terkubur = true;
      this.asap.set(m.id, t);
      this.sim.catat({ j: 'area', jenis: 'asap', x: m.x, y: 0, z: m.z, r: 1, lama: 1 });
      return;
    }
    const tuju = this.asap.get(m.id);
    if (tuju) {
      m.rapal(dt * 2);
      const [dx, dz] = [tuju.x - m.x, tuju.z - m.z];
      const d = Math.hypot(dx, dz);
      const maju = Math.min(d, k.laju * dt);
      if (d > 0.01) Object.assign(m, { x: m.x + (dx / d) * maju, z: m.z + (dz / d) * maju, arah: Math.atan2(-dx, -dz) });
      if (maju < d) return;
      this.asap.delete(m.id);
      return this.memadat(m, k);
    }
    const dekat = m.sadar && this.sim.berdiri.some((p) => Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z) <= k.jarak && this.sim.terhubung(m, p.gerak));
    if (dekat && this.sim.titikBebas(m)) this.memadat(m, k);
  }

  private memadat(m: Monster, k: DataAsap): void {
    m.letakkan(m);
    m.terkubur = false;
    this.sisaMuncul.set(m.id, k.muncul);
    m.rapal(k.ancang);
    this.sim.catat({ j: 'area', jenis: 'asap', x: m.x, y: 0, z: m.z, r: 1, lama: 1 });
  }

  /** Asap melewati dinding, tetapi tidak menyusup ke ruangan yang pintunya masih tertutup. */
  private titikAsap(m: Monster): Titik | null {
    const p = this.sim.berdiri.filter((p) => this.sim.terhubung(m, p.gerak)).sort((a, b) => this.jarakTeman(b.id) - this.jarakTeman(a.id))[0];
    if (!p) return null;
    for (let coba = 0; coba < 24; coba++) {
      const s = this.sim.acak() * Math.PI * 2;
      const r = JAUH_ASAP[0] + this.sim.acak() * (JAUH_ASAP[1] - JAUH_ASAP[0]);
      const t = { x: p.gerak.x + Math.cos(s) * r, z: p.gerak.z + Math.sin(s) * r };
      if (this.sim.titikBebas(t) && !this.sim.fisika.terhalang({ x: p.gerak.x, y: 1, z: p.gerak.z }, { ...t, y: 1 })) return t;
    }
    return null;
  }

  /** Mengikuti pemain seperti teman sampai waktunya habis, lalu menyerang dari dekat. */
  private berpura(m: Monster, k: DataSamar, dt: number): void {
    const { berdiri } = this.sim;
    if (berdiri.length && !berdiri.some((p) => p.id === m.terkait)) m.terkait = ambilAcak(this.sim.acak, berdiri).id;
    let s = this.samar.get(m.id);
    if (!s) this.samar.set(m.id, (s = { sisa: k.lama[0] + this.sim.acak() * (k.lama[1] - k.lama[0]), jeda: 0, putar: this.sim.acak() * 6 }));
    s.jeda -= dt;
    const lain = berdiri.filter((p) => p.id !== m.terkait);
    const jarak = (p: PemainSimulasi) => Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z);
    const p = (lain.length ? lain : berdiri).sort((a, b) => jarak(a) - jarak(b))[0];
    m.pura = null;
    if (!p || jarak(p) > k.sadar || (!m.sadar && this.sim.fisika.terhalang({ x: m.x, y: 1.6, z: m.z }, { x: p.gerak.x, y: 1.6, z: p.gerak.z }))) return;
    // Sekali melihat pemain, ia terus mengikutinya walau terhalang dinding.
    m.keadaan = 'mengejar';
    if (m.sisaRapal > 0) return m.toleh(p.gerak, dt);
    s.sisa -= dt;
    const d = jarak(p);
    if (s.sisa <= 0 && d <= DEKAT_SERANG) return this.bongkar(m, p.id, false);
    if (s.sisa <= 0 || d > k.jaga * 1.35) m.pura = { ke: { x: p.gerak.x, z: p.gerak.z }, laju: k.laju };
    else {
      // Berdiri tidak tenang di sekitar pemain, seperti orang yang menunggu.
      s.putar += dt * 0.22;
      const t = { x: p.gerak.x + Math.cos(s.putar) * k.jaga, z: p.gerak.z + Math.sin(s.putar) * k.jaga };
      if (Math.sin(s.putar * 3) > 0.2 && this.sim.titikBebas(t)) m.pura = { ke: t, laju: k.laju * 0.6 };
      else m.toleh(p.gerak, dt);
    }
  }

  /** Suara, isyarat, atau panggilan membuat yang menyamar berhenti dan menoleh tanpa menjawab. */
  dipanggil(p: PemainSimulasi): void {
    for (const m of this.sim.monster.values()) {
      const s = this.samar.get(m.id);
      if (!m.menyamar || !s || s.jeda > 0) continue;
      const { r, lama, jeda } = m.data.samar!.dipanggil;
      if (Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z) > r) continue;
      s.jeda = jeda;
      m.rapal(lama);
    }
  }

  private bongkar(m: Monster, id: number, dipukul: boolean): void {
    m.menyamar = false;
    m.pura = null;
    m.pancing(id, LAMA_INCAR);
    if (dipukul) m.goyahkan(m.data.samar!.terbongkar);
    this.sim.catat({ j: 'terbongkar', m: m.id, x: m.x, z: m.z });
  }

  /** Mengunci satu pemain sampai ia gugur, atau sampai perisai mengambil alih. */
  private buru(m: Monster): void {
    const p = this.sim.pemain.get(m.kunci);
    if (m.kunci && (!p || this.sim.tumbang(p))) m.kunci = 0;
    const baru = m.dipancing || (!m.kunci && m.data.buru === 'lihat' && m.sadar ? (this.sim.berdiri.find((q) => q.id === m.sasaranId)?.id ?? 0) : 0);
    if (!baru || baru === m.kunci) return;
    m.kunci = baru;
    if (this.sim.berdiri.length > 1) this.sim.catat({ j: 'kabar', teks: `${m.data.nama} memburu ${this.sim.tim.pemain[baru]?.nama ?? 'temanmu'}.` });
  }

  private hisap(m: Monster, dt: number): void {
    const p = this.sim.pemain.get(m.mengikat);
    m.redakan(dt);
    if (!p || this.sim.tumbang(p) || !p.debuff.dihisap) return this.lepaskan(m, false);
    // Tanpa teman yang bisa menolong, berguling melepasnya.
    if (p.gerak.sisaHindar > 0 && this.sim.berdiri.length === 1) return this.lepaskan(m, true);
    this.tempelkan(m, p);
  }

  private tempelkan(m: Monster, p: PemainSimulasi): void {
    const s = p.terakhir.putar;
    m.tempel({ x: p.gerak.x + Math.sin(s) * PUNGGUNG.jarak, z: p.gerak.z + Math.cos(s) * PUNGGUNG.jarak }, s, p.gerak.y + PUNGGUNG.tinggi);
  }

  private lepaskan(m: Monster, terhuyung: boolean): void {
    const p = this.sim.pemain.get(m.mengikat);
    m.mengikat = 0;
    m.dasar = 0;
    if (p) {
      delete p.debuff.dihisap;
      const s = p.terakhir.putar;
      const jatuh = { x: p.gerak.x + Math.sin(s) * PUNGGUNG.jatuh, z: p.gerak.z + Math.cos(s) * PUNGGUNG.jatuh };
      m.letakkan(this.sim.titikBebas(jatuh) ? jatuh : p.gerak);
    }
    if (terhuyung) m.olengkan(true);
  }

  private langkahAwan(dt: number): void {
    if (!this.awan.length) return;
    this.awan = this.awan.filter((a) => (a.sisa -= dt) > 0);
    this.sampaiHirup -= dt;
    if (this.sampaiHirup > 0) return;
    this.sampaiHirup = JEDA_HIRUP;
    for (const p of this.sim.berdiri) {
      if (this.awan.some((a) => Math.hypot(p.gerak.x - a.x, p.gerak.z - a.z) <= a.r)) this.sim.pengaruh.beriDebuff(p, 'racun');
    }
  }
}
