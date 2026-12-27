import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import { dataBos, type IdBos } from '../../data/bos';
import { DATA_DEBUFF } from '../../data/debuff';
import { dataMonster, PEMANGGIL } from '../../data/monster';
import { Arena } from './arena-uji';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const LUAS = { bagian: [{ jenis: 'bos' as const, nama: 'Arena', x: 0, z: 0, lebar: 60, dalam: 60, masuk: { x: 0, z: 30 }, jaga: [] }] };
const semua = (t: Arena) => [...t.sim.monster.values()];
const jenis = (t: Arena, j: Monster['jenis']) => semua(t).filter((m) => m.jenis === j);
const debuff = (t: Arena, id: number) => t.sim.pemain.get(id)!.debuff;
const nyawa = (t: Arena, id: number) => t.sim.pemain.get(id)!.nyawa;
const sampai = (t: Arena, cukup: () => boolean, batas: number, masukan: Parameters<Arena['jalan']>[1] = {}): boolean => {
  for (let i = 0; i < batas * 20 && !cukup(); i++) t.jalan(0.05, masukan);
  return cukup();
};
const bunuh = (t: Arena, m: Monster) => {
  m.tidur = false;
  m.lapis = 0;
  m.nyawa = 1;
  t.sim.tempur.pukul(t.sim.pemain.get(1)!, m, { damage: 5, jenis: 'tebas' });
};

describe('Biarawan Kembung', () => {
  it('meledak sesaat setelah mati dan meninggalkan awan racun', () => {
    const t = new Arena({ 1: { di: [0, 0] } }, [['biarawanKembung', 0, -2]], LUAS);
    const [m] = semua(t);
    bunuh(t, m!);
    const { jeda, awan } = dataMonster('biarawanKembung').ledakMati!;
    expect(nyawa(t, 1)).toBe(100);
    const k = t.jalan(jeda + 0.6);
    expect(k.some((n) => n.j === 'bahaya' && n.jenis === 'racun')).toBe(true);
    expect(nyawa(t, 1)).toBeLessThan(80);
    expect(debuff(t, 1).racun).toBeGreaterThan(0);
    t.jalan(awan);
    // Setelah awannya habis, racun tidak lagi diperbarui.
    const lama = debuff(t, 1).racun!;
    t.jalan(1);
    expect(debuff(t, 1).racun).toBeCloseTo(lama - 1, 1);
  });

  it('ledakannya bisa dihindari dengan menjauh', () => {
    const t = new Arena({ 1: { di: [0, 0] } }, [['biarawanKembung', 0, -2]], LUAS);
    bunuh(t, semua(t)[0]!);
    t.jalan(0.8, { 1: { maju: -1, lari: true } });
    t.jalan(0.6);
    expect(nyawa(t, 1)).toBe(100);
    expect(debuff(t, 1).racun).toBeUndefined();
  });
});

describe('Lintah Doa', () => {
  const ditempeli = (pemain: ConstructorParameters<typeof Arena>[0]) => {
    const t = new Arena(pemain, [['lintahDoa', 0, -1.5]], LUAS);
    const [m] = semua(t);
    m!.terluka({ id: 1, x: 0, z: 0 });
    expect(sampai(t, () => m!.menempel, 4)).toBe(true);
    return { t, m: m! };
  };

  it('menempel di punggung, menghisap nyawa, dan mengikuti korbannya', () => {
    const { t, m } = ditempeli({ 1: { di: [0, 0] }, 2: { di: [12, 12] } });
    expect(m.mengikat).toBe(1);
    const awal = nyawa(t, 1);
    t.jalan(2, { 1: { maju: 1 } });
    const { x, z } = t.sim.pemain.get(1)!.gerak;
    expect(nyawa(t, 1)).toBeCloseTo(awal + DATA_DEBUFF.dihisap.nyawaPerDetik! * 2, 0);
    expect(Math.hypot(m.x - x, m.z - z)).toBeLessThan(0.5);
    // Potret menandainya supaya terlihat menempel di layar semua pemain.
    expect(bacaPotret(tulisPotret(t.sim.potret()))!.monster[0]!.efek & 1024).toBe(1024);
  });

  it('satu pukulan teman melepasnya, sedangkan korban sendiri tidak bisa', () => {
    const { t, m } = ditempeli({ 1: { di: [0, 0], pakai: 'taringGerhana' }, 2: { di: [0, 2.5], pakai: 'taringGerhana' } });
    t.sim.tempur.pukul(t.sim.pemain.get(1)!, m, { damage: 10, jenis: 'tebas' });
    expect(m.nyawaMaks - m.nyawa).toBeLessThan(5);
    expect(m.menempel).toBe(true);
    t.sim.tempur.pukul(t.sim.pemain.get(2)!, m, { damage: 5, jenis: 'tebas' });
    expect(m.menempel).toBe(false);
    expect(debuff(t, 1).dihisap).toBeUndefined();
    expect(m.sisaOleng).toBeGreaterThan(0);
  });

  it('pemain sendirian melepasnya dengan berguling, tetapi tidak kalau ada teman', () => {
    const solo = ditempeli({ 1: { di: [0, 0] } });
    solo.t.jalan(0.3, { 1: { maju: 1, hindar: true } });
    expect(solo.m.menempel).toBe(false);
    const berdua = ditempeli({ 1: { di: [0, 0] }, 2: { di: [9, 9] } });
    berdua.t.jalan(0.3, { 1: { maju: 1, hindar: true } });
    expect(berdua.m.menempel).toBe(true);
  });

  it('lepas kalau korbannya pergi, dan tetap menempel saat host berganti', () => {
    const { t, m } = ditempeli({ 1: { di: [0, 0] }, 2: { di: [9, 9] } });
    const baru = new Simulasi(t.sim.ruangan, t.sim.fisika, { potret: bacaPotret(tulisPotret(t.sim.potret()))!, tim: t.sim.tim });
    expect([...baru.monster.values()][0]!.mengikat).toBe(1);
    t.sim.hapus(1);
    t.jalan(0.1);
    expect(m.menempel).toBe(false);
  });

  it('serangan yang ditahan perisai tidak menempel', () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'gerbangBesi' } }, [['lintahDoa', 0, -1.5]], LUAS);
    semua(t)[0]!.terluka({ id: 1, x: 0, z: 0 });
    t.jalan(3, { 1: { tahan: true } });
    expect(t.kejadian.some((k) => k.j === 'luka' && k.hasil === 'tahan')).toBe(true);
    expect(debuff(t, 1).dihisap).toBeUndefined();
  });
});

describe('Penjaga Lonceng', () => {
  const buat = () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' }, 2: { di: [3, 3] } }, [['penjagaLonceng', 0, -20]], LUAS);
    const [m] = semua(t);
    return { t, m: m! };
  };

  it('memanggil gerombolan selama loncengnya utuh', () => {
    const { t, m } = buat();
    m.terluka({ id: 1, x: 0, z: 0 });
    expect(sampai(t, () => jenis(t, 'lintahDoa').length > 0, PEMANGGIL.penjagaLonceng!.awal + 4)).toBe(true);
  });

  it('hanya bidikan ke lonceng yang memecahkannya, lalu panggilannya berhenti', () => {
    const { t, m } = buat();
    const p = t.sim.pemain.get(1)!;
    t.sim.tempur.pukul(p, m, { damage: 100, jenis: 'tebas' });
    expect(m.lapis).toBe(m.lapisMaks);
    const badan = m.nyawa;
    const damage = t.sim.tempur.pukul(p, m, { damage: 100, jenis: 'tebas', titikLemah: true });
    expect(badan - m.nyawa).toBeCloseTo(damage);
    expect(m.lapis).toBeLessThan(m.lapisMaks);
    // Sisa loncengnya terlihat semua pemain.
    expect(bacaPotret(tulisPotret(t.sim.potret()))!.monster[0]!.lapis).toBeCloseTo(m.lapis / m.lapisMaks, 1);
    for (let i = 0; i < 9 && m.lapis > 0; i++) t.sim.tempur.pukul(p, m, { damage: 100, jenis: 'tebas', titikLemah: true });
    expect(m.lapis).toBe(0);
    expect(m.sisaOleng).toBeGreaterThan(0);
    expect(t.sim.ambilKejadian().some((k) => k.j === 'pecah')).toBe(true);
    t.jalan(20, { 1: { tahan: true } });
    expect(semua(t).filter((s) => s !== m)).toHaveLength(0);
  });
});

describe('Kepala Biara', () => {
  const lawan = (jenisBos: IdBos, pemain: ConstructorParameters<typeof Arena>[0]) => {
    const t = new Arena(pemain, [[jenisBos, 0, -20]], LUAS);
    const bos = t.sim.bos.bos!;
    t.sim.bos.bangunkan();
    expect(sampai(t, () => !!t.sim.bos.padam, 40, Object.fromEntries(t.sim.idPemain.map((id) => [id, { jongkok: true }])))).toBe(true);
    for (const p of t.sim.pemain.values()) p.nyawa = 100;
    return { t, bos };
  };
  const padam = dataBos('kepalaBiara').fase[0]!.mekanik.find((m) => m.jenis === 'padam')!;
  if (padam.jenis !== 'padam') throw new Error('mekanik padam hilang');
  const { ancang, lama, damage } = padam;

  it('membiarkan yang diam dan menyerang yang bersuara saat lilin padam', () => {
    const { t, bos } = lawan('kepalaBiara', { 1: { di: [-15, 15] }, 2: { di: [15, 15] }, 3: { di: [15, -5] } });
    expect(t.kejadian.some((k) => k.j === 'padam' && k.lama === lama)).toBe(true);
    // Peringatannya cukup lama untuk berhenti berbicara.
    t.jalan(ancang, { 2: { volume: 0.3 } });
    expect(nyawa(t, 2)).toBe(100);
    t.jalan(lama + 0.5, { 1: { jongkok: true, maju: 1 }, 2: { volume: 0.3 } });
    expect(nyawa(t, 1)).toBe(100);
    expect(nyawa(t, 3)).toBe(100);
    expect(nyawa(t, 2)).toBeLessThan(100 - damage * 0.5);
    expect(bos.sisaOleng).toBe(0);
  });

  it('terhuyung kalau semua diam, dan berhenti bergerak selama mendengarkan', () => {
    const { t, bos } = lawan('kepalaBiara', { 1: { di: [-15, 15] }, 2: { di: [15, 15] } });
    const { x, z } = bos;
    t.jalan(ancang + lama - 0.2);
    expect(Math.hypot(bos.x - x, bos.z - z)).toBeLessThan(0.01);
    t.jalan(0.6);
    expect(t.sim.bos.padam).toBeNull();
    expect(bos.sisaOleng).toBeGreaterThan(2);
    expect([1, 2].map((id) => nyawa(t, id))).toEqual([100, 100]);
  });

  it('tetap bisa dimainkan tanpa voice: isyarat dan chat tidak berbunyi, menyerang berbunyi', () => {
    const { t } = lawan('kepalaBiara', { 1: { di: [-15, 15] }, 2: { di: [15, 15], pakai: 'taringGerhana' } });
    t.jalan(ancang + 1);
    t.sim.aksi(1, { a: 'isyarat', jenis: 'diam' });
    t.jalan(0.2);
    t.jalan(1.5, { 2: { serang: true } });
    expect(nyawa(t, 1)).toBe(100);
    expect(nyawa(t, 2)).toBeLessThan(100);
  });

  it('melepas semua lintah sebelum lilin padam', () => {
    const t = new Arena({ 1: { di: [-15, 15] }, 2: { di: [15, 15] } }, [['kepalaBiara', 0, -20], ['lintahDoa', -15, 13.5]], LUAS);
    const m = jenis(t, 'lintahDoa')[0]!;
    m.terluka({ id: 1, x: -15, z: 15 });
    expect(sampai(t, () => m.menempel, 4)).toBe(true);
    t.sim.bos.bangunkan();
    expect(sampai(t, () => {
      if (!t.sim.bos.padam) for (const p of t.sim.pemain.values()) Object.assign(p, { nyawa: 100, debuff: { dihisap: 9 } });
      return !!t.sim.bos.padam;
    }, 40)).toBe(true);
    t.jalan(0.1);
    expect(m.menempel).toBe(false);
  });

  it('sisanya memadamkan lilin tiga detik', () => {
    const m = dataBos('sisaKepalaBiara').fase[0]!.mekanik.find((n) => n.jenis === 'padam');
    expect(m?.jenis === 'padam' && m.lama).toBe(3);
  });
});

describe('Lonceng Berjalan', () => {
  it('memanggil sampai loncengnya hancur, lalu mengamuk', () => {
    const t = new Arena({ 1: { di: [0, 25], pakai: 'taringGerhana' } }, [['loncengBerjalan', 0, -20]], LUAS);
    const bos = t.sim.bos.bos!;
    t.sim.bos.bangunkan();
    expect(sampai(t, () => semua(t).length > 1, 12)).toBe(true);
    for (const m of semua(t)) if (m !== bos) t.sim.tempur.hancurkan(m);
    const p = t.sim.pemain.get(1)!;
    for (let i = 0; i < 40 && bos.lapis > 0; i++) t.sim.tempur.pukul(p, bos, { damage: 40, jenis: 'tebas', titikLemah: true });
    expect(bos.lapis).toBe(0);
    expect(bos.cepat).toBeGreaterThan(1);
    t.sim.bahaya.kosongkan();
    t.jalan(25);
    expect(semua(t)).toHaveLength(1);
  });
});
