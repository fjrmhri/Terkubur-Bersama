import { Monster } from '../../bersama/monster';
import { diDalam, type Titik } from '../../bersama/ruangan';
import { JARAK_PANGGIL, LAMA_RAPAL_PANGGIL } from '../../data/bos';
import { PEMANGGIL, type DataKubur, type GerakanMonster, type JenisHantam, type Panggilan } from '../../data/monster';
import type { PemainSimulasi, Simulasi } from './simulasi';

/** Letak lintah di punggung pemain. */
const PUNGGUNG = { jarak: 0.3, tinggi: 0.85, jatuh: 1.1 };
/** Lama penggali masuk kembali ke dalam lantai sebelum bergerak. */
const LAMA_GALI = 0.8;
/** Awan racun memeriksa pemain dua kali per detik. */
const JEDA_HIRUP = 0.5;
/** Berhenti selama ini sudah dianggap diam, supaya langkah terakhir tidak dihukum. */
const LAMA_DIAM = 0.25;

/** Kebiasaan khusus monster yang tidak cukup diatur kelas `Monster`. */
export class PengaturWatak {
  private awan: (Titik & { r: number; sisa: number })[] = [];
  private sampaiHirup = 0;
  /** Sisa jeda memanggil setiap monster. */
  private readonly jedaPanggil = new Map<number, number>();
  /** Sisa waktu monster penggali di atas lantai. */
  private readonly sisaMuncul = new Map<number, number>();
  /** Lama setiap pemain tidak bergerak. */
  private readonly diam = new Map<number, number>();

  constructor(private readonly sim: Simulasi) {}

  kosongkan(): void {
    this.awan = [];
    for (const m of [this.jedaPanggil, this.sisaMuncul, this.diam]) m.clear();
  }

  langkah(dt: number): void {
    this.langkahAwan(dt);
    for (const p of this.sim.berdiri) {
      const bergerak = p.terakhir.maju || p.terakhir.samping || p.gerak.sisaHindar > 0;
      this.diam.set(p.id, bergerak ? 0 : (this.diam.get(p.id) ?? 0) + dt);
    }
    const mandor = [...this.sim.monster.values()].filter((m) => m.data.kuatkan && !m.tidur && m.hidup);
    for (const m of [...this.sim.monster.values()]) {
      m.penguat = mandor.find((n) => n !== m && n.bagian === m.bagian && Math.hypot(n.x - m.x, n.z - m.z) <= n.data.kuatkan!.r)?.data.kuatkan ?? null;
      if (m.data.terkubur) this.gali(m, m.data.terkubur, dt);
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
    if (!m.data.hisap || p.debuff.dihisap || this.sim.tumbang(p)) return;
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
    if (m.menempel && oleh !== m.mengikat) this.lepaskan(m, true);
  }

  mati(m: Monster): void {
    this.jedaPanggil.delete(m.id);
    this.sisaMuncul.delete(m.id);
    if (m.menempel) this.lepaskan(m, false);
    const l = m.data.ledakMati;
    if (!l) return;
    const t = { x: m.x, z: m.z };
    this.sim.bahaya.pasang({ jenis: 'racun', ...t, r: l.r, kena: (kena) => {
      for (const p of kena) {
        const [dx, dz] = [p.gerak.x - t.x, p.gerak.z - t.z];
        const d = Math.hypot(dx, dz) || 1;
        this.sim.tempur.lukai(p, null, l.damage * this.sim.kaliDamage(p.id, m), false, dx / d, dz / d);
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
    if (!m.sadar || m.sisaRapal > 0) return;
    const p = this.sim.berdiri.find((p) => Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z) <= k.jarak);
    if (!p) return;
    const t = { x: p.gerak.x, z: p.gerak.z };
    m.rapal(k.ancang);
    this.sim.bahaya.pasang({ jenis: 'getar', ...t, r: k.r, kena: (kena) => {
      // Tidak ada orang di lingkarannya, jadi ia tetap di bawah dan mengejar lagi.
      if (!m.hidup || !kena.length) return;
      const bergerak = kena.filter((q) => (this.diam.get(q.id) ?? 0) < LAMA_DIAM);
      Object.assign(m, { x: t.x, z: t.z, terkubur: false });
      this.sisaMuncul.set(m.id, k.muncul);
      if (!bergerak.length) return m.goyahkan(k.bingung);
      for (const q of bergerak) {
        const [dx, dz] = [q.gerak.x - t.x, q.gerak.z - t.z];
        const d = Math.hypot(dx, dz) || 1;
        this.sim.tempur.lukai(q, m, k.damage * this.sim.kaliDamage(q.id, m), true, dx / d, dz / d);
      }
    } }, k.ancang);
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
      Object.assign(m, this.sim.titikBebas(jatuh) ? jatuh : { x: p.gerak.x, z: p.gerak.z });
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
