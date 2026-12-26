import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import { simpulKini } from '../../bersama/tempat';
import { LAMA_ADEGAN } from '../../data/adegan';
import { BOS, dataBos, ID_BOS } from '../../data/bos';
import { dataMonster } from '../../data/monster';
import { Arena } from './arena-uji';
import type { Kejadian } from './kejadian';
import { Markas3d } from './markas-uji';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';
import { bangunTempat } from '../../bersama/tempat';

beforeAll(() => Fisika.siapkan());

const LUAS = { bagian: [{ jenis: 'bos' as const, nama: 'Arena', x: 0, z: 0, lebar: 60, dalam: 60, masuk: { x: 0, z: 30 }, jaga: [] }] };

/** Lawan bos di lapangan. Bosnya diam supaya hanya mekaniknya yang diuji. */
function lawan(pemain: ConstructorParameters<typeof Arena>[0], jenis: keyof typeof BOS = 'ibuAkar'): { t: Arena; bos: Monster } {
  const t = new Arena(pemain, [[jenis, 0, -20]], LUAS);
  const bos = t.sim.bos.bos!;
  t.sim.bos.bangunkan();
  Object.assign(bos, { sisaBeku: 0 });
  return { t, bos };
}
const bunuh = (sim: Simulasi, m: Monster) => {
  sim.tempur.hancurkan(m);
  sim.bos.mati(m);
};
const bahaya = (k: Kejadian[]) => k.filter((n) => n.j === 'bahaya');
const debuff = (t: Arena, id: number) => t.sim.pemain.get(id)!.debuff;
const sampai = (t: Arena, cukup: () => boolean, batas: number): boolean => {
  for (let i = 0; i < batas * 20 && !cukup(); i++) t.jalan(0.05);
  return cukup();
};

describe('data bos', () => {
  it('setiap bos punya data monster, fase menurun, dan mekanik yang masuk akal', () => {
    for (const id of ID_BOS) {
      expect(dataMonster(id).kelas).toBe('bos');
      expect(dataBos(id).fase[0]!.mulai).toBe(1);
      const mulai = dataBos(id).fase.map((f) => f.mulai);
      expect([...mulai].sort((a, b) => b - a)).toEqual(mulai);
      for (const m of dataBos(id).fase.flatMap((f) => f.mekanik)) expect(m.jeda).toBeGreaterThan(m.awal / 2);
    }
  });
});

describe('Ibu Akar', () => {
  it('tidur dan kebal sebelum pintu arena menutup', () => {
    const t = new Arena({ 1: { di: [0, -18], pakai: 'taringGerhana' } }, [['ibuAkar', 0, -20]], LUAS);
    t.jalan(4, { 1: { serang: true } });
    const bos = t.sim.bos.bos!;
    expect(bos.nyawa).toBe(bos.nyawaMaks);
    expect(t.kejadian.some((k) => k.j === 'bos')).toBe(false);
  });

  it('mengikat pemain yang tidak pindah, dan teman yang memotong akarnya membebaskannya', () => {
    const { t } = lawan({ 1: { di: [0, 20] }, 2: { di: [3, 20], pakai: 'taringGerhana' } });
    expect(sampai(t, () => !!debuff(t, 1).terikat || !!debuff(t, 2).terikat, 15)).toBe(true);
    const korban = debuff(t, 1).terikat ? 1 : 2;
    const akar = [...t.sim.monster.values()].find((m) => m.jenis === 'akarIkat')!;
    expect(akar.mengikat).toBe(korban);
    const p = t.sim.pemain.get(korban)!;
    const { x, z } = p.gerak;
    t.jalan(1, { [korban]: { maju: 1 } });
    expect(Math.hypot(p.gerak.x - x, p.gerak.z - z)).toBeLessThan(0.1);
    t.sim.tempur.hancurkan(akar);
    t.jalan(0.1);
    expect(debuff(t, korban).terikat).toBeUndefined();
  });

  it('akar yang tumbuh di tempat kosong tidak mengikat siapa pun', () => {
    const { t } = lawan({ 1: { di: [0, 20] } });
    expect(sampai(t, () => bahaya(t.kejadian).length > 0, 10)).toBe(true);
    const [b] = bahaya(t.kejadian);
    Object.assign(t.sim.pemain.get(1)!.gerak, { x: b!.x + 6 });
    t.jalan(b!.lama + 0.3);
    expect(debuff(t, 1).terikat).toBeUndefined();
  });

  it('di setengah nyawa menjadi buta, lebih cepat, dan menyembur di tempat suara terkeras', () => {
    const { t, bos } = lawan({ 1: { di: [-6, -14] }, 2: { di: [6, -14] } });
    t.jalan(0.2);
    expect([bos.fase, bos.buta]).toEqual([1, false]);
    bos.nyawa = bos.nyawaMaks * 0.5;
    const lama = t.jalan(0.2);
    expect([bos.fase, bos.buta, bos.cepat]).toEqual([2, true, 1.75]);
    expect(lama.some((k) => k.j === 'bos' && k.tanda === 'fase')).toBe(true);
    const k = t.jalan(9, { 2: { volume: 0.9 } }).filter((n) => n.j === 'bahaya' && n.jenis === 'sulur');
    expect(k.length).toBeGreaterThan(0);
    for (const s of k) expect(s.j === 'bahaya' && s.x).toBeGreaterThan(3);
  });

  it('panggilannya terbatas dan ikut hancur saat bosnya mati', () => {
    const { t, bos } = lawan({ 1: { di: [0, 20] } });
    const perayap = () => [...t.sim.monster.values()].filter((m) => m.jenis === 'perayapAkar').length;
    for (let i = 0; i < 12; i++) {
      t.jalan(10);
      t.sim.pemain.get(1)!.nyawa = 999;
      expect(perayap()).toBeLessThanOrEqual(6);
    }
    expect(perayap()).toBeGreaterThan(0);
    bunuh(t.sim, bos);
    t.jalan(0.1);
    expect(t.sim.monster.size).toBe(0);
  });

  it('melukai pemain solo lebih ringan daripada tim penuh', () => {
    const satu = lawan({ 1: {} });
    const empat = lawan({ 1: {}, 2: {}, 3: {}, 4: {} });
    expect(satu.t.sim.kaliDamage(1, satu.bos)).toBeLessThan(empat.t.sim.kaliDamage(1, empat.bos));
    expect(empat.bos.nyawaMaks / satu.bos.nyawaMaks).toBeCloseTo(3.5);
  });
});

describe('Telinga Raksasa', () => {
  it('teriakannya menutup voice seluruh tim', () => {
    const { t } = lawan({ 1: { di: [0, 25] } }, 'telingaRaksasa');
    expect(sampai(t, () => t.kejadian.some((k) => k.j === 'bungkam'), 20)).toBe(true);
  });
});

/** Berangkat, lalu langsung ke lapis bos dengan pintu persenjataan terbuka dan semua pemain di arena. */
function keBos(nama: string[], tamat = 0): Markas3d {
  const t = new Markas3d(nama, (m) => (m.tamat = tamat));
  t.berangkat(false);
  Object.assign(t.sim.tim.ekspedisi!, { lapis: 6, jalur: [0, 0, 0, 0, 0, 0] });
  (t.sim.ekspedisi as unknown as { masuk(): void }).masuk();
  t.bukaPintu();
  const pintu = t.sim.ruangan.objek.findLast((o) => o.jenis === 'pintu')!;
  for (const p of t.sim.pemain.values()) Object.assign(p.gerak, { x: pintu.x, z: pintu.z + 1.5 });
  t.aksi(1, { a: 'pakai', id: pintu.id });
  const arena = t.sim.ruangan.bagian.find((b) => b.jenis === 'bos')!;
  for (const p of t.sim.pemain.values()) Object.assign(p.gerak, { x: arena.x + p.id - 1, z: arena.z });
  t.jalan(0.2);
  return t;
}
const lewati = (t: Markas3d) => {
  for (const id of t.sim.idPemain) t.aksi(id, { a: 'lewati' });
  t.jalan(0.1);
};

describe('akhir wilayah', () => {
  it('kemenangan pertama memberi Jantung Bos dan membuka segel wilayah berikutnya', () => {
    const t = keBos(['Ana', 'Budi']);
    const { sim } = t;
    expect(simpulKini(sim.tim)!.bos).toBe('ibuAkar');
    expect(sim.tim.adegan?.jenis).toBe('bos');
    lewati(t);
    expect(sim.tim.adegan).toBeNull();
    expect(sim.bos.bos!.tidur).toBe(false);
    bunuh(sim, sim.bos.bos!);
    t.jalan(0.1);
    t.selesaikan();
    expect(sim.tim.ekspedisi!.akhir).toBe('tamat');
    expect(sim.tim.adegan?.jenis).toBe('segel');
    expect([sim.tim.markas!.tamat, sim.tim.markas!.wilayah]).toEqual([1, 2]);
    expect(sim.tim.markas!.bahan.jantung).toBe(1);
  });

  it('wilayah yang diulang berakhir dengan mini boss dan memberi serpihan', () => {
    const t = keBos(['Ana'], 1);
    const s = simpulKini(t.sim.tim)!;
    expect(dataBos(s.bos!).mini).toBe(true);
    lewati(t);
    bunuh(t.sim, t.sim.bos.bos!);
    t.jalan(0.1);
    t.selesaikan();
    const { bahan, tamat } = t.sim.tim.markas!;
    expect([bahan.jantung, bahan.serpihan, tamat]).toEqual([0, 1, 1]);
    expect(t.sim.tim.adegan).toBeNull();
  });

  it('host baru melanjutkan bos di fase yang sama', () => {
    const t = keBos(['Ana', 'Budi']);
    lewati(t);
    const bos = t.sim.bos.bos!;
    bos.nyawa = bos.nyawaMaks * 0.3;
    t.jalan(0.2);
    const tim = structuredClone(t.sim.tim);
    const potret = bacaPotret(tulisPotret(t.sim.potret()))!;
    const ruangan = bangunTempat(tim);
    const baru = new Simulasi(ruangan, new Fisika(ruangan), { potret, tim });
    for (const id of [1, 2]) baru.tambah(id);
    for (let i = 0; i < 4; i++) baru.langkah();
    expect([baru.bos.bos!.tidur, baru.bos.bos!.fase, baru.bos.bos!.buta]).toEqual([false, 2, true]);
    expect(baru.bos.bos!.nyawa / baru.bos.bos!.nyawaMaks).toBeCloseTo(0.3, 1);
  });
});

describe('cutscene', () => {
  it('pembukaan hanya diputar sekali untuk setiap tim, dan dunia berhenti selama itu', () => {
    const t = new Markas3d(['Ana', 'Budi'], (m) => (m.cerita = []));
    const { sim } = t;
    expect(sim.tim.adegan?.jenis).toBe('pembukaan');
    const { x, z } = sim.pemain.get(1)!.gerak;
    t.jalan(1, { 1: { maju: 1 } });
    expect(sim.pemain.get(1)!.gerak).toMatchObject({ x, z });
    t.aksi(1, { a: 'lewati' });
    t.jalan(0.2);
    expect(sim.tim.adegan?.lewati).toEqual([1]);
    t.aksi(2, { a: 'lewati' });
    t.jalan(0.2);
    expect(sim.tim.adegan).toBeNull();
    expect(new Markas3d(['Ana'], () => {}, sim.tim.markas!).sim.tim.adegan).toBeNull();
  });

  it('selesai sendiri setelah waktunya habis', () => {
    const t = new Markas3d(['Ana'], (m) => (m.cerita = []));
    t.jalan(LAMA_ADEGAN.pembukaan - 1);
    expect(t.sim.tim.adegan).not.toBeNull();
    t.jalan(1.5);
    expect(t.sim.tim.adegan).toBeNull();
  });
});
