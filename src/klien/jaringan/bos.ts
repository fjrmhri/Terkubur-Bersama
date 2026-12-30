import { Monster, selisihSudut } from '../../bersama/monster';
import { diDalam, type Titik } from '../../bersama/ruangan';
import { suaraTerkeras } from '../../bersama/suara';
import { ambilAcak, kocok } from '../../bersama/acak';
import { adalahBos, dataBos, LAMA_BANGKIT, LAMA_RAPAL_PANGGIL, LAMA_RAPAL_RUNTUH, PADAM, type DataBos, type FaseBos, type Mekanik } from '../../data/bos';
import type { PemainSimulasi, Simulasi } from './simulasi';

type MekanikPadam = Extract<Mekanik, { jenis: 'padam' }>;
type MekanikRuntuh = Extract<Mekanik, { jenis: 'runtuh' }>;
type MekanikSalin = Extract<Mekanik, { jenis: 'salin' }>;

/** Jarak akar pengikat dari pemain yang diikatnya. */
const JARAK_AKAR = 0.9;
/** Salinan muncul sejauh ini dari pemain, di dalam abu yang masih tebal. */
const JARAK_SALIN = [2.6, 5.5] as const;
/** Memukul teman asli paling cepat dihitung sekali per detik. */
const JEDA_SALAH = 1;
/** Lebar bidikan senjata jarak jauh saat memeriksa siapa yang dipukul, dalam derajat, dan jarak terjauhnya. */
const BIDIK_SALAH = { sudut: 9, jauh: 14 };
const LEDAK_SALINAN = 0.9;

/** Mekanik bos dan mini boss di host. Pukulan biasanya tetap diatur kelas `Monster`. */
export class PengaturBos {
  /** Lilin yang sedang padam. `sampai` adalah waktu sebelum gelapnya benar-benar datang. */
  padam: { sampai: number; sisa: number; data: MekanikPadam; bersuara: boolean; jeda: Map<number, number> } | null = null;
  /** Atap yang sedang retak, dan pilar yang akan bertahan. */
  runtuh: { sisa: number; di: Titik; data: MekanikRuntuh } | null = null;
  /** Bos sedang menjadi abu, dan salinan pemain berkeliaran. */
  salin: { sampai: number; sisa: number; data: MekanikSalin; muncul: boolean; jeda: number } | null = null;
  private pilarLalu: Titik | null = null;
  /** Kembaran yang tumbang dan sisa waktunya sebelum bangkit. */
  private tumbang: { m: Monster; sisa: number; nyawa: number } | null = null;
  private fase = 0;
  /** Sisa jeda setiap mekanik di fase ini. */
  private jeda: number[] = [];

  constructor(private readonly sim: Simulasi) {}

  /** Bos di tempat ini, kalau masih hidup. */
  get bos(): Monster | null {
    for (const m of this.sim.monster.values()) if (adalahBos(m.jenis)) return m;
    return null;
  }

  private get data(): DataBos | null {
    const b = this.bos;
    return b && adalahBos(b.jenis) ? dataBos(b.jenis) : null;
  }

  kosongkan(): void {
    this.padam = null;
    this.runtuh = null;
    this.salin = null;
    this.pilarLalu = null;
    this.tumbang = null;
    this.fase = 0;
    this.jeda = [];
  }

  bangunkan(): void {
    for (const m of this.sim.monster.values()) if (adalahBos(m.jenis)) m.tidur = false;
  }

  langkah(dt: number): void {
    this.jagaIkatan();
    const bos = this.bos;
    const data = this.data;
    if (!bos || !data || bos.tidur) return;
    if (this.padam) return this.dengarkan(bos, this.padam, dt);
    if (this.salin) return this.awasiSalinan(bos, this.salin, dt);
    // Host lama pergi di tengah penyalinan.
    if (bos.terkubur) bos.terkubur = false;
    if (this.runtuh) this.jatuhkanAtap(bos, this.runtuh, dt);
    if (this.tumbang) this.bangkitkan(this.tumbang, dt);
    this.aturFase(bos, data);
    const { mekanik } = data.fase[this.fase - 1]!;
    mekanik.forEach((m, i) => {
      this.jeda[i]! -= dt;
      if (this.jeda[i]! > 0 || bos.sisaRapal > 0 || bos.gerakanKe >= 0 || bos.sisaBeku > 0 || bos.sisaOleng > 0) return;
      // Kalau belum bisa dipakai sekarang, dicoba lagi sebentar kemudian.
      this.jeda[i] = this.pakai(bos, m) ? m.jeda : 1;
    });
  }

  /** Setelah bos mati, semua panggilannya ikut hancur. */
  mati(m: Monster): void {
    if (!adalahBos(m.jenis)) return;
    const { kembar } = dataBos(m.jenis);
    if (this.bos && kembar) {
      this.tumbang = { m, sisa: kembar.tenggang, nyawa: kembar.nyawa };
      this.sim.catat({ j: 'kembar', m: m.id, lama: kembar.tenggang });
      this.sim.catat({ j: 'kabar', teks: `Satu mandor tumbang. Kalahkan kembarannya dalam ${kembar.tenggang} detik.` });
    }
    if (this.bos) return;
    this.sim.bahaya.kosongkan();
    if (this.tumbang) this.sim.catat({ j: 'kembar', m: this.tumbang.m.id, lama: 0 });
    this.tumbang = null;
    if (this.runtuh) this.sim.catat({ j: 'runtuh', x: 0, z: 0, r: 0, lama: 0 });
    this.runtuh = null;
    if (this.salin) this.sim.catat({ j: 'salin', ancang: 0, lama: 0 });
    this.salin = null;
    if (this.padam) this.sim.catat({ j: 'padam', ancang: 0, lama: 0 });
    this.padam = null;
    for (const s of [...this.sim.monster.values()]) if (s.bagian === m.bagian) this.sim.tempur.hancurkan(s);
    this.jagaIkatan();
    this.sim.catat({ j: 'kabar', teks: `${dataBos(m.jenis).nama} kalah.` });
    this.sim.ekspedisi.terimaDariBos();
  }

  private aturFase(bos: Monster, data: DataBos): void {
    const bagian = bos.nyawa / bos.nyawaMaks;
    let ke = 1;
    data.fase.forEach((f, i) => bagian <= f.mulai && (ke = i + 1));
    if (ke === this.fase) return;
    const f: FaseBos = data.fase[ke - 1]!;
    const pertama = this.fase === 0;
    this.fase = ke;
    this.jeda = f.mekanik.map((m) => m.awal);
    Object.assign(bos, { fase: ke, buta: f.buta ?? bos.data.buta, cepat: f.cepat ?? 1 });
    if (!pertama && f.anomali) this.sim.ekspedisi.gantiAnomali(f.anomali);
    if (!pertama && f.kabar) {
      bos.rapal(LAMA_RAPAL_PANGGIL);
      this.sim.catat({ j: 'kabar', teks: f.kabar });
      this.sim.catat({ j: 'bos', m: bos.id, tanda: 'fase', lama: LAMA_RAPAL_PANGGIL });
    }
  }

  private pakai(bos: Monster, m: Mekanik): boolean {
    switch (m.jenis) {
      case 'ikat':
        return this.ikat(bos, m);
      case 'semburan':
        return this.sembur(bos, m);
      case 'panggil':
        return this.sim.watak.panggil(bos, m);
      case 'teriak':
        return this.teriak(bos, m);
      case 'padam':
        return this.padamkan(bos, m);
      case 'runtuh':
        return this.retakkan(bos, m);
      case 'salin':
        return this.larutkan(bos, m);
    }
  }

  private menurutPemain(daftar: readonly number[]): number {
    return daftar[Math.min(daftar.length, Math.max(1, this.sim.berdiri.length)) - 1]!;
  }

  private lukaiDariTitik(bos: Monster, t: Titik, p: PemainSimulasi, damage: number, berat: boolean): boolean {
    const [dx, dz] = [p.gerak.x - t.x, p.gerak.z - t.z];
    const d = Math.hypot(dx, dz) || 1;
    return this.sim.tempur.lukai(p, bos, damage * this.sim.kaliDamage(p.id, bos), berat, dx / d, dz / d);
  }

  private ikat(bos: Monster, { ancang, r, damage, sasaran }: Extract<Mekanik, { jenis: 'ikat' }>): boolean {
    const bebas = this.sim.berdiri.filter((p) => !p.debuff.terikat);
    if (!bebas.length || bebas.length < this.sim.berdiri.length) return false;
    bos.rapal(ancang);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'ikat', lama: ancang });
    for (const { gerak } of kocok(this.sim.acak, bebas).slice(0, this.menurutPemain(sasaran))) {
      const t = { x: gerak.x, z: gerak.z };
      this.sim.bahaya.pasang({ jenis: 'akar', ...t, r, kena: (kena) => {
        for (const p of kena) {
          if (p.debuff.terikat || p.gerak.sisaHindar > 0) continue;
          this.lukaiDariTitik(bos, t, p, damage, false);
          if (!this.sim.tumbang(p)) this.tumbuhkanAkar(bos, p);
        }
      } }, ancang);
    }
    return true;
  }

  private tumbuhkanAkar(bos: Monster, p: PemainSimulasi): void {
    const s = p.terakhir.putar;
    const m = new Monster(this.sim.nomorMonster(), 'akarIkat', [{ x: p.gerak.x - Math.sin(s) * JARAK_AKAR, z: p.gerak.z - Math.cos(s) * JARAK_AKAR }]);
    Object.assign(m, { mengikat: p.id, bagian: bos.bagian });
    this.sim.monster.set(m.id, m);
    this.sim.pengaruh.beriDebuff(p, 'terikat');
    this.sim.catat({ j: 'kabar', teks: `${this.sim.tim.pemain[p.id]?.nama ?? 'Temanmu'} terikat akar.` });
  }

  /** Ikatan dan akarnya selalu hilang bersama. */
  private jagaIkatan(): void {
    const terikat = new Set<number>();
    for (const m of [...this.sim.monster.values()]) {
      if (m.jenis !== 'akarIkat') continue;
      // Setelah host berganti, akar dicocokkan lagi dengan pemain terdekat yang terikat.
      m.mengikat ||= this.sim.berdiri.find((p) => p.debuff.terikat && Math.hypot(p.gerak.x - m.x, p.gerak.z - m.z) < JARAK_AKAR * 2)?.id ?? 0;
      const p = this.sim.pemain.get(m.mengikat);
      if (!p || this.sim.tumbang(p) || !p.debuff.terikat) this.sim.tempur.hancurkan(m);
      else terikat.add(p.id);
    }
    for (const p of this.sim.pemain.values()) if (p.debuff.terikat && !terikat.has(p.id)) delete p.debuff.terikat;
  }

  private sembur(bos: Monster, { ancang, r, damage, banyak, wujud, aus }: Extract<Mekanik, { jenis: 'semburan' }>): boolean {
    const suara = this.sim.berdiri.filter((p) => p.jarakSuara > 0).map((p) => ({ id: p.id, x: p.gerak.x, y: 1.5, z: p.gerak.z, jangkauan: p.jarakSuara }));
    const keras = suaraTerkeras({ x: bos.x, y: bos.data.tinggiTelinga, z: bos.z }, suara, () => false);
    if (!keras) return false;
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'semburan', lama: ancang });
    for (let i = 0; i < banyak; i++) {
      const s = this.sim.acak() * Math.PI * 2;
      const t = { x: keras.x + Math.cos(s) * r * 1.4 * Math.min(1, i), z: keras.z + Math.sin(s) * r * 1.4 * Math.min(1, i) };
      this.sim.bahaya.pasang({ jenis: wujud ?? 'sulur', ...t, r, kena: (kena) => {
        for (const p of kena) if (this.lukaiDariTitik(bos, t, p, damage, true) && aus) this.sim.tempur.kikisArmor(p, aus);
      } }, ancang);
    }
    return true;
  }

  /** Atap retak. Semua orang harus sampai ke pilar yang bertahan. */
  private retakkan(bos: Monster, m: MekanikRuntuh): boolean {
    const b = this.sim.ruangan.bagian[bos.bagian];
    const { pilarLalu } = this;
    const pilar = this.sim.ruangan.benda.filter((p) => p.jenis === 'pilar' && b && diDalam(b, p) && !(pilarLalu?.x === p.x && pilarLalu.z === p.z));
    if (!pilar.length || this.runtuh) return false;
    const { x, z } = ambilAcak(this.sim.acak, pilar);
    this.pilarLalu = { x, z };
    this.runtuh = { sisa: m.ancang, di: { x, z }, data: m };
    bos.rapal(LAMA_RAPAL_RUNTUH);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'runtuh', lama: LAMA_RAPAL_RUNTUH });
    this.sim.catat({ j: 'runtuh', x, z, r: m.r, lama: m.ancang });
    return true;
  }

  private jatuhkanAtap(bos: Monster, r: NonNullable<PengaturBos['runtuh']>, dt: number): void {
    r.sisa -= dt;
    if (r.sisa > 0) return;
    this.runtuh = null;
    for (const p of this.sim.berdiri) {
      if (Math.hypot(p.gerak.x - r.di.x, p.gerak.z - r.di.z) <= r.data.r) continue;
      // Batu datang dari atas, jadi tidak bisa ditahan atau dihindari dengan berguling.
      p.gerak.sisaHindar = 0;
      const s = p.terakhir.putar;
      if (this.sim.tempur.lukai(p, null, r.data.damage * this.sim.kaliDamage(p.id, bos), true, -Math.sin(s), -Math.cos(s), undefined, 'tertimpa atap')) this.sim.tempur.kikisArmor(p, r.data.aus);
    }
  }

  private bangkitkan(t: NonNullable<PengaturBos['tumbang']>, dt: number): void {
    t.sisa -= dt;
    if (t.sisa > 0) return;
    this.tumbang = null;
    const { m } = t;
    Object.assign(m, { nyawa: m.nyawaMaks * t.nyawa });
    m.goyahkan(LAMA_BANGKIT);
    this.sim.monster.set(m.id, m);
    this.sim.catat({ j: 'kembar', m: m.id, lama: 0 });
    this.sim.catat({ j: 'kabar', teks: 'Peluit berbunyi. Mandor yang tumbang bangkit lagi.' });
  }

  /** Lonceng berdentang, lalu semua lilin padam. Bos dan umatnya berlutut mendengarkan. */
  private padamkan(bos: Monster, m: MekanikPadam): boolean {
    this.sim.watak.lepaskanSemua();
    for (const s of this.sim.monster.values()) if (s.bagian === bos.bagian) s.rapal(m.ancang + m.lama);
    this.padam = { sampai: m.ancang, sisa: m.lama, data: m, bersuara: false, jeda: new Map() };
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'padam', lama: m.ancang });
    this.sim.catat({ j: 'padam', ancang: m.ancang, lama: m.lama });
    return true;
  }

  private dengarkan(bos: Monster, p: NonNullable<PengaturBos['padam']>, dt: number): void {
    if (p.sampai > 0) {
      p.sampai -= dt;
      return;
    }
    p.sisa -= dt;
    const { lama, ambang, r, damage, hadiah } = p.data;
    for (const t of lama - p.sisa > PADAM.jedaAwal ? this.sim.berdiri : []) {
      const jeda = (p.jeda.get(t.id) ?? 0) - dt;
      p.jeda.set(t.id, jeda);
      if (jeda > 0 || t.jarakSuara <= ambang) continue;
      p.jeda.set(t.id, PADAM.jedaSerang);
      p.bersuara = true;
      const di = { x: t.gerak.x, z: t.gerak.z };
      this.sim.bahaya.pasang({ jenis: 'air', ...di, r, kena: (kena) => {
        for (const k of kena) this.lukaiDariTitik(bos, di, k, damage, true);
      } }, PADAM.ancang);
    }
    if (p.sisa > 0) return;
    this.padam = null;
    if (p.bersuara) return;
    bos.goyahkan(hadiah);
    this.sim.catat({ j: 'kabar', teks: `Tidak ada yang bersuara. ${bos.data.nama} kehilangan mangsanya.` });
  }

  private get salinan(): Monster[] {
    return [...this.sim.monster.values()].filter((m) => m.jenis === 'salinanAbu');
  }

  private larutkan(bos: Monster, m: MekanikSalin): boolean {
    this.salin = { sampai: m.ancang, sisa: m.lama, data: m, muncul: false, jeda: 0 };
    bos.rapal(m.ancang);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'salin', lama: m.ancang });
    this.sim.catat({ j: 'salin', ancang: m.ancang, lama: m.lama });
    return true;
  }

  private awasiSalinan(bos: Monster, s: NonNullable<PengaturBos['salin']>, dt: number): void {
    if (!s.muncul) {
      s.sampai -= dt;
      if (s.sampai > 0) return;
      s.muncul = true;
      bos.terkubur = true;
      this.bentukSalinan(bos, this.menurutPemain(s.data.banyak));
    }
    bos.rapal(dt * 2);
    s.sisa -= dt;
    s.jeda -= dt;
    const hidup = this.salinan;
    if (hidup.length && s.sisa > 0) return;
    this.salin = null;
    bos.terkubur = false;
    this.sim.catat({ j: 'salin', ancang: 0, lama: 0 });
    if (!hidup.length) {
      bos.goyahkan(s.data.hadiah);
      this.sim.catat({ j: 'kabar', teks: `Semua salinan hancur. ${bos.data.nama} jatuh dari abunya.` });
      return;
    }
    for (const m of hidup) {
      const t = { x: m.x, z: m.z };
      this.sim.tempur.hancurkan(m);
      this.sim.bahaya.pasang({ jenis: 'bara', ...t, r: s.data.r, kena: (kena) => {
        for (const p of kena) this.lukaiDariTitik(bos, t, p, s.data.damage, true);
      } }, LEDAK_SALINAN);
    }
  }

  private bentukSalinan(bos: Monster, banyak: number): void {
    const { sim } = this;
    const orang = kocok(sim.acak, sim.berdiri);
    if (!orang.length) return;
    for (let i = 0; i < banyak; i++) {
      // Muncul di dekat orang lain, bukan di dekat orang yang ditirunya.
      const ditiru = orang[i % orang.length]!;
      const dekat = orang[(i + 1) % orang.length]!;
      let di: Titik | null = null;
      for (let coba = 0; coba < 40 && !di; coba++) {
        const s = sim.acak() * Math.PI * 2;
        const r = JARAK_SALIN[0] + sim.acak() * (JARAK_SALIN[1] - JARAK_SALIN[0]);
        const t = { x: dekat.gerak.x + Math.cos(s) * r, z: dekat.gerak.z + Math.sin(s) * r };
        if (sim.titikBebas(t)) di = t;
      }
      const m = new Monster(sim.nomorMonster(), 'salinanAbu', [di ?? { x: bos.x, z: bos.z }], sim.pengaliNyawa);
      Object.assign(m, { bagian: bos.bagian, terkait: ditiru.id, arah: sim.acak() * 6 });
      sim.monster.set(m.id, m);
    }
  }

  /** Mengayunkan senjata ke teman asli selama salinan berkeliaran memotong waktu yang tersisa. */
  salahPukul(p: PemainSimulasi, jangkauan: number, sudut: number): void {
    const { salin } = this;
    if (!salin?.muncul || salin.jeda > 0) return;
    const jauh = Math.min(jangkauan, BIDIK_SALAH.jauh);
    const lebar = ((sudut || BIDIK_SALAH.sudut) / 2) * (Math.PI / 180);
    const jarak = (t: Titik) => {
      const [dx, dz] = [t.x - p.gerak.x, t.z - p.gerak.z];
      const d = Math.hypot(dx, dz);
      return d <= jauh && selisihSudut(Math.atan2(-dx, -dz), p.terakhir.putar) <= lebar ? d : Infinity;
    };
    const teman = this.sim.berdiri.filter((t) => t !== p).sort((a, b) => jarak(a.gerak) - jarak(b.gerak))[0];
    if (!teman || jarak(teman.gerak) === Infinity) return;
    // Yang terkena lebih dulu adalah musuh, jadi bukan salah sasaran.
    if ([...this.sim.monster.values()].some((m) => !m.terkubur && jarak(m) < (sudut ? Infinity : jarak(teman.gerak)))) return;
    if (this.sim.fisika.terhalang({ x: p.gerak.x, y: 1.5, z: p.gerak.z }, { x: teman.gerak.x, y: 1.5, z: teman.gerak.z })) return;
    salin.jeda = JEDA_SALAH;
    salin.sisa -= salin.data.salah;
    this.sim.catat({ j: 'salin', ancang: 0, lama: Math.max(0.1, salin.sisa) });
    this.sim.catat({ j: 'kabar', teks: `${this.sim.tim.pemain[teman.id]?.nama ?? 'Temanmu'} yang ini asli. Waktunya terpotong ${salin.data.salah} detik.` });
  }

  private teriak(bos: Monster, { ancang, r, damage, bungkam }: Extract<Mekanik, { jenis: 'teriak' }>): boolean {
    bos.rapal(ancang + 0.6);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'teriak', lama: ancang });
    const t = { x: bos.x, z: bos.z };
    this.sim.bahaya.pasang({ jenis: 'teriakan', ...t, r, kena: (kena) => {
      for (const p of kena) this.lukaiDariTitik(bos, t, p, damage, true);
      if (bungkam) this.sim.catat({ j: 'bungkam', lama: bungkam });
    } }, ancang);
    return true;
  }
}
