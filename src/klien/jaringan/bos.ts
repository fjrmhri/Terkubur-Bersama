import { Monster } from '../../bersama/monster';
import { diDalam, type Titik } from '../../bersama/ruangan';
import { suaraTerkeras } from '../../bersama/suara';
import { kocok } from '../../bersama/acak';
import { adalahBos, dataBos, JARAK_PANGGIL, LAMA_RAPAL_PANGGIL, type DataBos, type FaseBos, type Mekanik } from '../../data/bos';
import type { IdMonster } from '../../data/monster';
import type { JenisBahaya } from './kejadian';
import type { PemainSimulasi, Simulasi } from './simulasi';

interface Bahaya extends Titik {
  jenis: JenisBahaya;
  r: number;
  sisa: number;
  kena: (p: PemainSimulasi[]) => void;
}

/** Jarak akar pengikat dari pemain yang diikatnya. */
const JARAK_AKAR = 0.9;

/** Mekanik bos dan mini boss di host. Pukulan biasanya tetap diatur kelas `Monster`. */
export class PengaturBos {
  bahaya: Bahaya[] = [];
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
    this.bahaya = [];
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
    this.aturFase(bos, data);
    this.bahaya = this.bahaya.filter((b) => {
      b.sisa -= dt;
      if (b.sisa > 0) return true;
      b.kena(this.sim.berdiri.filter((p) => Math.hypot(p.gerak.x - b.x, p.gerak.z - b.z) <= b.r));
      return false;
    });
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
    if (!adalahBos(m.jenis) || this.bos) return;
    this.bahaya = [];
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
        return this.panggil(bos, m);
      case 'teriak':
        return this.teriak(bos, m);
    }
  }

  private pasang(b: Omit<Bahaya, 'sisa'>, lama: number): void {
    this.bahaya.push({ ...b, sisa: lama });
    this.sim.catat({ j: 'bahaya', jenis: b.jenis, x: b.x, z: b.z, r: b.r, lama });
  }

  private menurutPemain(daftar: readonly number[]): number {
    return daftar[Math.min(daftar.length, Math.max(1, this.sim.berdiri.length)) - 1]!;
  }

  private lukaiDariTitik(bos: Monster, t: Titik, p: PemainSimulasi, damage: number, berat: boolean): void {
    const [dx, dz] = [p.gerak.x - t.x, p.gerak.z - t.z];
    const d = Math.hypot(dx, dz) || 1;
    this.sim.tempur.lukai(p, bos, damage * this.sim.kaliDamage(p.id, bos), berat, dx / d, dz / d);
  }

  private ikat(bos: Monster, { ancang, r, damage, sasaran }: Extract<Mekanik, { jenis: 'ikat' }>): boolean {
    const bebas = this.sim.berdiri.filter((p) => !p.debuff.terikat);
    if (!bebas.length || bebas.length < this.sim.berdiri.length) return false;
    bos.rapal(ancang);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'ikat', lama: ancang });
    for (const { gerak } of kocok(this.sim.acak, bebas).slice(0, this.menurutPemain(sasaran))) {
      const t = { x: gerak.x, z: gerak.z };
      this.pasang({ jenis: 'akar', ...t, r, kena: (kena) => {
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

  private sembur(bos: Monster, { ancang, r, damage, banyak }: Extract<Mekanik, { jenis: 'semburan' }>): boolean {
    const suara = this.sim.berdiri.filter((p) => p.jarakSuara > 0).map((p) => ({ id: p.id, x: p.gerak.x, y: 1.5, z: p.gerak.z, jangkauan: p.jarakSuara }));
    const keras = suaraTerkeras({ x: bos.x, y: bos.data.tinggiTelinga, z: bos.z }, suara, () => false);
    if (!keras) return false;
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'semburan', lama: ancang });
    for (let i = 0; i < banyak; i++) {
      const s = this.sim.acak() * Math.PI * 2;
      const t = { x: keras.x + Math.cos(s) * r * 1.4 * Math.min(1, i), z: keras.z + Math.sin(s) * r * 1.4 * Math.min(1, i) };
      this.pasang({ jenis: 'sulur', ...t, r, kena: (kena) => {
        for (const p of kena) this.lukaiDariTitik(bos, t, p, damage, true);
      } }, ancang);
    }
    return true;
  }

  private panggil(bos: Monster, { monster, banyak, maks }: Extract<Mekanik, { jenis: 'panggil' }>): boolean {
    const { sim } = this;
    const ada = [...sim.monster.values()].filter((m) => m.bagian === bos.bagian && (monster as readonly IdMonster[]).includes(m.jenis)).length;
    const n = Math.min(this.menurutPemain(banyak), maks - ada);
    if (n <= 0) return false;
    const b = sim.ruangan.bagian[bos.bagian]!;
    const titik: Titik[] = [];
    for (let coba = 0; coba < 60 && titik.length < n; coba++) {
      const t = { x: b.x + (sim.acak() - 0.5) * (b.lebar - 3), z: b.z + (sim.acak() - 0.5) * (b.dalam - 3) };
      if (sim.titikBebas(t) && diDalam(b, t) && sim.berdiri.every((p) => Math.hypot(p.gerak.x - t.x, p.gerak.z - t.z) >= JARAK_PANGGIL)) titik.push(t);
    }
    if (!titik.length) return false;
    bos.rapal(LAMA_RAPAL_PANGGIL);
    sim.catat({ j: 'bos', m: bos.id, tanda: 'panggil', lama: LAMA_RAPAL_PANGGIL });
    titik.forEach((t, i) => this.pasang({ jenis: 'tumbuh', ...t, r: 0.8, kena: () => {
      const m = new Monster(sim.nomorMonster(), monster[i % monster.length]!, [t], sim.pengaliNyawa);
      m.bagian = bos.bagian;
      sim.monster.set(m.id, m);
      const tujuan = sim.berdiri[i % Math.max(1, sim.berdiri.length)];
      if (tujuan) m.datangi(tujuan.gerak);
    } }, LAMA_RAPAL_PANGGIL));
    return true;
  }

  private teriak(bos: Monster, { ancang, r, damage, bungkam }: Extract<Mekanik, { jenis: 'teriak' }>): boolean {
    bos.rapal(ancang + 0.6);
    this.sim.catat({ j: 'bos', m: bos.id, tanda: 'teriak', lama: ancang });
    const t = { x: bos.x, z: bos.z };
    this.pasang({ jenis: 'teriakan', ...t, r, kena: (kena) => {
      for (const p of kena) this.lukaiDariTitik(bos, t, p, damage, true);
      this.sim.catat({ j: 'bungkam', lama: bungkam });
    } }, ancang);
    return true;
  }
}
