import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import { dataBos, type IdBos } from '../../data/bos';
import { dataMonster } from '../../data/monster';
import { Arena } from './arena-uji';
import { bacaPotret, tulisPotret } from './paket';
import { EFEK, Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const LUAS = { bagian: [{ jenis: 'bos' as const, nama: 'Arena', x: 0, z: 0, lebar: 60, dalam: 60, masuk: { x: 0, z: 30 }, jaga: [] }] };
const semua = (t: Arena) => [...t.sim.monster.values()];
const nyawa = (t: Arena, id: number) => t.sim.pemain.get(id)!.nyawa;
const sampai = (t: Arena, cukup: () => boolean, batas: number, masukan: Parameters<Arena['jalan']>[1] = {}): boolean => {
  for (let i = 0; i < batas * 20 && !cukup(); i++) t.jalan(0.05, masukan);
  return cukup();
};
const pukul = (t: Arena, id: number, m: Monster, damage = 10) => t.sim.tempur.pukul(t.sim.pemain.get(id)!, m, { damage, jenis: 'tebas' });

describe('Anak Jelaga', () => {
  const diburu = (pemain: ConstructorParameters<typeof Arena>[0]) => {
    const t = new Arena(pemain, [['anakJelaga', 0, -8]], LUAS);
    const [m] = semua(t);
    m!.pancing(1, 60);
    return { t, m: m! };
  };

  it('berwujud asap yang tidak bisa dipukul, lalu memadat di dekat pemain', () => {
    const { t, m } = diburu({ 1: { di: [0, 0] } });
    expect(m.terkubur).toBe(true);
    expect(pukul(t, 1, m)).toBe(0);
    expect(sampai(t, () => !m.terkubur, 5)).toBe(true);
    expect(Math.hypot(m.x, m.z)).toBeLessThanOrEqual(dataMonster('anakJelaga').asap!.jarak + 0.1);
    expect(m.sisaRapal).toBeGreaterThan(0);
    expect(pukul(t, 1, m)).toBeGreaterThan(0);
  });

  it('larut lagi setelah beberapa detik dan muncul di sisi lain', () => {
    const { t, m } = diburu({ 1: { di: [0, 0] } });
    sampai(t, () => !m.terkubur, 5);
    expect(sampai(t, () => m.terkubur, 8)).toBe(true);
    const lalu = { x: m.x, z: m.z };
    expect(sampai(t, () => !m.terkubur, 4)).toBe(true);
    expect(Math.hypot(m.x - lalu.x, m.z - lalu.z)).toBeGreaterThan(1);
  });

  it('lebih lemah terhadap pemain yang berdiri dekat temannya', () => {
    const { t, m } = diburu({ 1: { di: [0, 0] }, 2: { di: [2, 0] }, 3: { di: [20, 0] } });
    expect(t.sim.kaliDamage(1, m)).toBeLessThan(t.sim.kaliDamage(3, m) * 0.6);
    const solo = diburu({ 1: { di: [0, 0] } });
    expect(solo.t.sim.kaliDamage(1, solo.m)).toBe(t.sim.kaliDamage(3, m));
  });
});

describe('Peniru', () => {
  const berdua = () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' }, 2: { di: [16, 0] } }, [['peniru', 0, -9]], LUAS);
    const [m] = semua(t);
    m!.terkait = 2;
    return { t, m: m! };
  };

  it('terkirim ke layar sebagai tiruan salah satu pemain', () => {
    const { t, m } = berdua();
    t.jalan(0.2);
    const p = bacaPotret(tulisPotret(t.sim.potret()))!.monster[0]!;
    expect(p.efek & EFEK.menyamar).toBe(EFEK.menyamar);
    expect([1, 2]).toContain(p.terkait);
    expect(p.terkait).toBe(m.terkait);
  });

  it('mengikuti pemain tanpa menyerang, lalu membuka diri dan memukul', () => {
    const { t, m } = berdua();
    expect(sampai(t, () => Math.hypot(m.x, m.z) < 4.5, 6)).toBe(true);
    expect(m.menyamar).toBe(true);
    expect(nyawa(t, 1)).toBe(t.sim.pemain.get(1)!.sifat.nyawaMaks);
    expect(sampai(t, () => !m.menyamar, dataMonster('peniru').samar!.lama[1] + 3)).toBe(true);
    expect(sampai(t, () => nyawa(t, 1) < t.sim.pemain.get(1)!.sifat.nyawaMaks, 4)).toBe(true);
    expect(t.kejadian.some((k) => k.j === 'terbongkar')).toBe(true);
  });

  it('terhuyung kalau penyamarannya dibongkar lebih dulu', () => {
    const { t, m } = berdua();
    t.jalan(1);
    pukul(t, 1, m);
    expect(m.menyamar).toBe(false);
    expect(m.sisaOleng).toBeGreaterThan(1.5);
  });

  it.each([['voice', { 1: { volume: 0.6 } }, false], ['isyarat', {}, true]] as const)('berhenti dan menoleh saat dipanggil lewat %s, tanpa menjawab', (_, masukan, isyarat) => {
    const { t, m } = berdua();
    t.jalan(2.5);
    expect(m.sisaRapal).toBe(0);
    if (isyarat) t.sim.aksi(1, { a: 'isyarat', jenis: 'kumpul' });
    t.jalan(0.1, masukan);
    expect(m.sisaRapal).toBeGreaterThan(0.5);
    expect(m.menyamar).toBe(true);
    // Hanya pemain sungguhan yang memberi isyarat.
    expect(t.kejadian.filter((k) => k.j === 'isyarat').every((k) => k.id === 1)).toBe(true);
  });
});

describe('Algojo Abu', () => {
  const bertiga = () => {
    const t = new Arena({ 1: { di: [0, 0] }, 2: { di: [6, 0], pakai: 'gerbangBesi' }, 3: { di: [-6, 0] } }, [['algojoAbu', 0, -9]], LUAS);
    const [m] = semua(t);
    m!.terluka({ id: 1, x: 0, z: 0 });
    return { t, m: m! };
  };

  it('tetap memburu satu pemain walau yang lain lebih berisik', () => {
    const { t, m } = bertiga();
    t.jalan(0.2);
    expect(m.kunci).toBe(1);
    for (const p of t.sim.pemain.values()) Object.assign(p, { nyawa: 1e6 });
    t.jalan(4, { 3: { volume: 1 } });
    expect(m.kunci).toBe(1);
    expect(m.sasaranId).toBe(1);
  });

  it('pancingan perisai mengambil alih perburuannya sampai pemegangnya gugur', () => {
    const { t, m } = bertiga();
    t.jalan(0.2);
    m.pancing(2, 1);
    t.jalan(2);
    expect(m.kunci).toBe(2);
    t.sim.tempur.sakiti(t.sim.pemain.get(2)!, 1e6);
    t.jalan(0.2);
    expect(m.kunci).not.toBe(2);
  });
});

describe('Algojo Tanpa Kepala', () => {
  it('memburu siapa pun yang terakhir memukulnya', () => {
    const t = new Arena({ 1: { di: [0, 8] }, 2: { di: [8, 0] } }, [['algojoTanpaKepala', 0, 0]], LUAS);
    const [m] = semua(t);
    t.sim.bos.bangunkan();
    pukul(t, 1, m!);
    t.jalan(1.2);
    expect(m!.kunci).toBe(1);
    pukul(t, 2, m!);
    t.jalan(0.2);
    expect(m!.kunci).toBe(2);
    expect(m!.sasaranId).toBe(2);
  });
});

describe('Ratu Jelaga', () => {
  const lawan = (jenis: IdBos = 'ratuJelaga', banyak = 2) => {
    const t = new Arena(Object.fromEntries(([[0, 6], [5, 6], [-5, 6], [0, 11]] as const).slice(0, banyak).map((di, i) => [i + 1, { di: [...di] as [number, number], pakai: 'taringGerhana' as const }])), [[jenis, 0, -12]], LUAS);
    const [bos] = semua(t);
    t.sim.bos.bangunkan();
    for (const p of t.sim.pemain.values()) Object.assign(p.sifat, { nyawaMaks: 1e6 }) && Object.assign(p, { nyawa: 1e6 });
    const salinan = () => semua(t).filter((m) => m.jenis === 'salinanAbu');
    const mulai = () => sampai(t, () => salinan().length > 0, 40);
    return { t, bos: bos!, salinan, mulai };
  };
  const data = (jenis: IdBos = 'ratuJelaga') => dataBos(jenis).fase[0]!.mekanik.find((m) => m.jenis === 'salin')!;

  it('larut menjadi abu, lalu salinan pemain muncul di dekat orang lain', () => {
    const { t, bos, salinan, mulai } = lawan();
    expect(mulai()).toBe(true);
    expect(bos.terkubur).toBe(true);
    expect(pukul(t, 1, bos)).toBe(0);
    expect(new Set(salinan().map((m) => m.terkait))).toEqual(new Set([1, 2]));
    expect(salinan().every((m) => m.menyamar)).toBe(true);
  });

  it('terhuyung kalau semua salinan dihancurkan pada waktunya', () => {
    const { t, bos, salinan, mulai } = lawan();
    mulai();
    for (const m of salinan()) pukul(t, 1, m, 1e6);
    t.jalan(0.1);
    expect(bos.terkubur).toBe(false);
    expect(bos.sisaOleng).toBeGreaterThan(3);
  });

  it('salinan yang tersisa meledak saat waktunya habis', () => {
    const { t, bos, salinan, mulai } = lawan();
    mulai();
    expect(sampai(t, () => !t.sim.bos.salin, 25)).toBe(true);
    expect(salinan()).toHaveLength(0);
    expect(t.sim.bahaya.isi.some((b) => b.jenis === 'bara')).toBe(true);
    expect(bos.terkubur).toBe(false);
  });

  it('mengayunkan senjata ke teman asli memotong waktu tanpa melukainya', () => {
    const { t, salinan, mulai } = lawan();
    mulai();
    for (const m of salinan()) Object.assign(m, { x: -25, z: 25 });
    const [saya, teman] = [t.sim.pemain.get(1)!, t.sim.pemain.get(2)!];
    Object.assign(teman.gerak, { x: saya.gerak.x, z: saya.gerak.z - 1.5 });
    const sisa = t.sim.bos.salin!.sisa;
    const awal = teman.nyawa;
    const kejadian = t.jalan(0.4, { 1: { serang: true } });
    expect(sisa - t.sim.bos.salin!.sisa).toBeGreaterThan((data() as { salah: number }).salah);
    expect(teman.nyawa).toBe(awal);
    expect(kejadian.some((k) => k.j === 'kabar' && k.teks.includes('asli'))).toBe(true);
  });

  it('sisanya hanya membuat satu salinan', () => {
    const { salinan, mulai } = lawan('sisaRatuJelaga', 4);
    expect(mulai()).toBe(true);
    expect(salinan()).toHaveLength(1);
  });

  it('host baru melanjutkan pertarungan dengan bos yang bisa dipukul lagi', () => {
    const { t, mulai } = lawan();
    mulai();
    const potret = bacaPotret(tulisPotret(t.sim.potret()))!;
    const baru = new Simulasi(t.sim.ruangan, t.sim.fisika, { potret, tim: t.sim.tim });
    const salinan = [...baru.monster.values()].filter((m) => m.jenis === 'salinanAbu');
    expect(salinan.every((m) => m.menyamar && m.terkait > 0)).toBe(true);
    for (let i = 0; i < 4; i++) baru.langkah();
    expect(baru.bos.bos!.terkubur).toBe(false);
  });
});
