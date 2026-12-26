import { sudutPutar } from '../../bersama/bangun';
import { durabilityMaks } from '../../bersama/armor';
import { keadaanAwal } from '../../bersama/gerak';
import { Monster } from '../../bersama/monster';
import type { Regu } from '../../bersama/santai';
import { undiHadiah } from '../../bersama/santai';
import { ID_ARMOR, type IdArmor } from '../../data/armor';
import { dataKostum, DUEL, ID_KOSTUM, PELUANG_HADIAH } from '../../data/hadiah';
import { ID_SENJATA, type IdSenjata } from '../../data/senjata';
import { TANDA, type Tanda } from '../../data/tanda';
import type { PengaturMarkas } from './markas';
import type { PemainSimulasi, Simulasi } from './simulasi';

export type AksiDuel =
  | { a: 'duel'; lakukan: 'ikut'; regu: Regu }
  | { a: 'duel'; lakukan: 'pergi' | 'siap' | 'latihan' | 'selesai' }
  | { a: 'duel'; lakukan: 'pilih'; senjata?: IdSenjata; armor?: IdArmor | null; tanda?: Tanda };

const MAKS_REGU = 2;
/** Nyawa wakil dibuat sangat besar. Yang berkurang adalah nyawa pemainnya. */
const NYAWA_WAKIL = 1e6;
const SELAMANYA = 1e6;

/**
 * Duel dan latihan di arena. Setiap peserta punya wakil berupa sasaran di daftar monster,
 * jadi semua senjata, jurus, dan tanda bekerja sama seperti di dungeon.
 */
export class Duel {
  private readonly wakil = new Map<number, Monster>();
  private boneka: Monster | null = null;

  constructor(private readonly sim: Simulasi, private readonly markas: PengaturMarkas) {}

  get d() {
    return this.sim.tim.santai.duel;
  }

  private get id(): number[] {
    return Object.keys(this.d.peserta).map(Number);
  }

  /** Belum ada lawan, jadi yang bisa dimulai hanya latihan dengan boneka. */
  private get sendirian(): boolean {
    return new Set(this.id.map((i) => this.d.peserta[i]!.regu)).size < 2;
  }

  get berjalan(): boolean {
    return this.d.babak !== 'pilih';
  }

  /** Di luar duel semua pemain dianggap satu regu. */
  seregu(a: number, b: number): boolean {
    if (!this.berjalan || a === b) return true;
    return this.d.peserta[a]?.regu === this.d.peserta[b]?.regu;
  }

  wakilDari(id: number): Monster | null {
    return this.wakil.get(id) ?? null;
  }

  aksi(p: PemainSimulasi, a: AksiDuel): void {
    const { d } = this;
    const saya = d.peserta[p.id];
    if (a.lakukan === 'selesai') {
      if (saya && this.berjalan && this.boneka) this.akhiri(null);
      return;
    }
    if (this.berjalan || !this.markas.dekat(p, 'arena')) return;
    if (a.lakukan === 'ikut') {
      if ((a.regu !== 0 && a.regu !== 1) || this.id.filter((i) => i !== p.id && d.peserta[i]!.regu === a.regu).length >= MAKS_REGU) return;
      d.peserta[p.id] = { ...(saya ?? { senjata: null, armor: null, tanda: null }), regu: a.regu, siap: false };
    } else if (!saya) return;
    else if (a.lakukan === 'pergi') delete d.peserta[p.id];
    else if (a.lakukan === 'pilih') {
      const { arsip } = this.markas.data!;
      if (a.senjata !== undefined && ID_SENJATA.includes(a.senjata) && arsip[a.senjata]) saya.senjata = a.senjata;
      if (a.armor === null || (a.armor !== undefined && ID_ARMOR.includes(a.armor) && arsip[a.armor])) saya.armor = a.armor;
      if (a.tanda !== undefined && TANDA.includes(a.tanda)) saya.tanda = a.tanda;
      saya.siap = false;
    } else if (a.lakukan === 'siap') {
      if (!saya.senjata) return;
      saya.siap = !saya.siap;
      if (!this.sendirian && this.id.every((i) => d.peserta[i]!.siap)) return this.mulai();
    } else if (a.lakukan === 'latihan') {
      if (saya.senjata && this.sendirian) return this.mulai();
    }
    this.sim.tim.versi++;
  }

  keluar(id: number): void {
    if (!this.d.peserta[id]) return;
    delete this.d.peserta[id];
    this.wakil.get(id) && this.sim.monster.delete(this.wakil.get(id)!.id);
    this.wakil.delete(id);
    this.sim.tim.versi++;
  }

  private titik(lx: number, lz: number): { x: number; z: number; putar: number } {
    const b = this.markas.bangunan.cari('arena')!;
    const s = sudutPutar(b.putar);
    return { x: b.x + lx * Math.cos(s) + lz * Math.sin(s), z: b.z - lx * Math.sin(s) + lz * Math.cos(s), putar: s };
  }

  private mulai(): void {
    const { d, sim } = this;
    const { arsip } = this.markas.data!;
    const urutan: [number, number] = [0, 0];
    for (const id of this.id) {
      const p = sim.pemain.get(id);
      const milik = d.peserta[id]!;
      if (!p || !milik.senjata) continue;
      const ke = urutan[milik.regu]++;
      const t = this.titik(ke ? 2 : -1, milik.regu ? -4.5 : 4.5);
      Object.assign(p, { gerak: keadaanAwal(t.x, 0, t.z), kerja: null, irama: {}, debuff: {}, perisai: 0, sisaJatuh: 0 });
      const tanda = (milik.tanda as Tanda | null) ?? TANDA[0];
      const s = milik.senjata as IdSenjata;
      const a = milik.armor as IdArmor | null;
      // Salinan dari arsip, jadi yang asli tidak berubah.
      const senjata = { n: -id * 2, id: s, level: arsip[s]!.level, rarity: arsip[s]!.rarity, stat: [], tanda };
      const armor = a && { n: -id * 2 - 1, id: a, level: arsip[a]!.level, rarity: arsip[a]!.rarity, tanda, sisa: durabilityMaks({ id: a, level: arsip[a]!.level, rarity: arsip[a]!.rarity }) };
      Object.assign(sim.tim.pemain[id]!, { senjata, armor });
      const w = new Monster(sim.nomorMonster(), 'lawan', [{ x: t.x, z: t.z }]);
      Object.assign(w, { pemilik: id, nyawa: NYAWA_WAKIL });
      this.wakil.set(id, w);
      sim.monster.set(w.id, w);
    }
    if (this.sendirian) {
      const t = this.titik(0, 0);
      this.boneka = new Monster(sim.nomorMonster(), 'boneka', [{ x: t.x, z: t.z }]);
      sim.monster.set(this.boneka.id, this.boneka);
    }
    sim.hitungSemua();
    for (const id of this.id) this.pulihkan(sim.pemain.get(id));
    d.babak = 'hitung';
    d.sampai = sim.waktu + DUEL.hitungMundur * 1000;
    sim.tim.versi++;
  }

  private pulihkan(p: PemainSimulasi | undefined): void {
    if (!p) return;
    p.nyawa = p.sifat.nyawaMaks;
    p.gerak.stamina = p.sifat.staminaMaks;
  }

  langkah(dt: number): void {
    const { d, sim } = this;
    if (!this.berjalan) return;
    if (d.babak === 'hitung') {
      if (sim.waktu < d.sampai) return;
      d.babak = 'tanding';
      d.sampai = sim.waktu + DUEL.batasDetik * 1000;
      sim.tim.versi++;
    }
    for (const [id, w] of this.wakil) {
      const p = sim.pemain.get(id);
      if (!p) continue;
      // Efek bakar dan berdarah mengurangi nyawa wakil, lalu diteruskan ke pemainnya.
      const hilang = NYAWA_WAKIL - w.nyawa;
      if (hilang > 0) sim.tempur.sakiti(p, hilang * DUEL.damage);
      if ((w.sisaLambat > 0 || w.sisaBeku > 0) && !p.debuff.membeku) sim.pengaruh.beriDebuff(p, 'membeku');
      w.redakan(dt);
      Object.assign(w, { x: p.gerak.x, z: p.gerak.z, arah: p.terakhir.putar, nyawa: NYAWA_WAKIL });
      // Keluar dari arena berarti menyerah.
      if (p.sisaJatuh <= 0 && !this.markas.dekat(p, 'arena')) sim.tempur.sakiti(p, p.nyawa);
    }
    const { boneka } = this;
    if (boneka) {
      boneka.redakan(dt);
      if (boneka.nyawa < boneka.nyawaMaks * 0.05 || !sim.monster.has(boneka.id)) {
        boneka.nyawa = boneka.nyawaMaks;
        sim.monster.set(boneka.id, boneka);
      }
      if (sim.waktu >= d.sampai || !this.id.length) this.akhiri(null);
      return;
    }
    const nyawa = [0, 0];
    for (const id of this.id) nyawa[d.peserta[id]!.regu]! += Math.max(0, sim.pemain.get(id)?.nyawa ?? 0);
    if (nyawa[0]! > 0 && nyawa[1]! > 0 && sim.waktu < d.sampai) return;
    this.akhiri(nyawa[0] === nyawa[1] ? null : nyawa[0]! > nyawa[1]! ? 0 : 1);
  }

  /** Perlengkapan pinjaman dikembalikan dan nyawa semua peserta pulih. */
  private akhiri(menang: Regu | null): void {
    const { sim, d } = this;
    const latihan = !!this.boneka;
    const pemenang = this.id.filter((i) => d.peserta[i]!.regu === menang).map((i) => sim.tim.pemain[i]?.nama ?? '');
    this.kosongkan();
    for (const id of this.id) {
      const p = sim.pemain.get(id);
      const b = sim.tim.pemain[id];
      if (b) Object.assign(b, { senjata: null, armor: null });
      if (p) Object.assign(p, { irama: {}, debuff: {}, perisai: 0, sisaJatuh: 0 });
      d.peserta[id]!.siap = false;
    }
    d.babak = 'pilih';
    sim.tempur.kosongkan();
    sim.hitungSemua();
    for (const id of this.id) this.pulihkan(sim.pemain.get(id));
    sim.tim.versi++;
    if (latihan) return;
    this.markas.kabar(menang === null ? 'Duel berakhir seri.' : `${pemenang.join(' dan ')} memenangkan duel.`);
    if (menang === null) return;
    const kostum = undiHadiah(sim.acak, ID_KOSTUM.filter((k) => dataKostum(k).dari === 'arena'), this.markas.data!.kostum, PELUANG_HADIAH);
    if (kostum) this.markas.hadiah('kostum', kostum);
  }

  kosongkan(): void {
    for (const w of this.wakil.values()) this.sim.monster.delete(w.id);
    if (this.boneka) this.sim.monster.delete(this.boneka.id);
    this.wakil.clear();
    this.boneka = null;
  }

  /** Lama pemain tergeletak: sampai duelnya selesai. */
  get lamaJatuh(): number | null {
    return this.berjalan ? SELAMANYA : null;
  }
}
