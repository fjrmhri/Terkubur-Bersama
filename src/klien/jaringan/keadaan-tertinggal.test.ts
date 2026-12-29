import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import { periksaMarkas } from '../../bersama/simpanan';
import { DUEL } from '../../data/hadiah';
import type { Monster } from '../../bersama/monster';
import { SIMPAN } from '../../data/markas';
import { Arena } from './arena-uji';
import { Markas3d } from './markas-uji';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());
const LUAS = { bagian: [{ jenis: 'bos' as const, nama: 'Arena', x: 0, z: 0, lebar: 60, dalam: 60, masuk: { x: 0, z: 30 }, jaga: [] }] };

describe('monster yang sudah mati', () => {
  it('Lintah Doa yang mati terkena pantulan perisai sihir tidak ikut menghisap', () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'tongkatPerjanjian' }, 2: { di: [20, 20] } }, [['lintahDoa', 0, -1.5]], LUAS);
    const p = t.sim.pemain.get(1)!;
    const [m] = [...t.sim.monster.values()];
    m!.nyawa = 0.5;
    Object.assign(p, { perisai: 1_000, sisaPerisai: 60, pantulPerisai: 0.1 });
    m!.terluka({ id: 1, x: 0, z: 0 });
    for (let i = 0; i < 100 && t.sim.monster.size; i++) t.jalan(0.05);
    expect(t.sim.monster.size).toBe(0);
    expect(p.debuff.dihisap).toBeUndefined();
  });

  it('panggilan bos yang hancur bersama bosnya tidak meledak', () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' } }, [['loncengBerjalan', 0, -2], ['biarawanKembung', 0.5, -2]], LUAS);
    t.sim.bos.bangunkan();
    const [bos, kembung] = [...t.sim.monster.values()];
    kembung!.tidur = false;
    for (const m of [bos!, kembung!]) Object.assign(m, { nyawa: 0.01, lapis: 0, bakar: { sisa: 3, perDetik: 50, oleh: 1 } });
    const k = t.jalan(2);
    expect(t.sim.monster.size).toBe(0);
    expect(k.filter((n) => n.j === 'mati').length).toBe(2);
    expect(k.some((n) => n.j === 'bahaya')).toBe(false);
  });
});

describe('markas', () => {
  it('boneka latihan tidak tertinggal setelah host berganti', () => {
    const t = new Markas3d(['Sari', 'Budi'], (m) => Object.assign(m.bangunan, { arena: 1 }));
    t.bangun('arena', -13, 14);
    t.m.arsip.janjiAlgojo = { level: 1, rarity: 0, dipakai: 1 };
    t.ke(1, 'arena', 0, 0);
    t.aksi(1, { a: 'duel', lakukan: 'ikut', regu: 0 });
    t.aksi(1, { a: 'duel', lakukan: 'pilih', senjata: 'janjiAlgojo', tanda: 'api' });
    t.aksi(1, { a: 'duel', lakukan: 'latihan' });
    t.jalan(DUEL.hitungMundur + 0.2);
    expect(t.sim.potret().monster).toHaveLength(1);
    const baru = new Simulasi(t.sim.ruangan, t.sim.fisika, { potret: bacaPotret(tulisPotret(t.sim.potret()))!, tim: structuredClone(t.sim.tim), bangunan: t.sim.markas.bangunan });
    expect(baru.monster.size).toBe(0);
  });

  it('simpanan tetap diterima saat bekal di rak penuh dan sebagian dibawa', () => {
    const t = new Markas3d(['Sari'], (m) => { m.bekal.obor = SIMPAN.maksBekal; });
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'muat', id: 'obor' });
    expect(t.sim.tim.pemain[1]!.bekal).toContain('obor');
    t.m.bekal.obor = SIMPAN.maksBekal;
    expect(periksaMarkas(t.sim.markas.salinan())).toBeNull();
  });
});

describe('memilih kartu dan cabang', () => {
  it('racun dan kabut tidak mengurangi nyawa setelah dungeonnya selesai', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat();
    const p = t.sim.pemain.get(1)!;
    t.sim.bersihkanMonster();
    t.sim.tim.ekspedisi!.anomali = ['kabutRacun'];
    t.jalan(0.05);
    let gerbang = 0;
    for (const id of [1, 2]) gerbang = t.dekatkan(id, 'gerbang');
    p.debuff.racun = 12;
    p.nyawa = 5;
    t.aksi(1, { a: 'pakai', id: gerbang });
    expect(t.sim.tim.babak).toBe('kartu');
    t.jalan(20);
    expect(t.sim.tim.babak).toBe('kartu');
    expect(p.nyawa).toBe(5);
    expect(t.sim.tim.pemain[1]!.hantu).toBe(false);
  });
});

it('duel yang ditinggal berangkat tidak menyisakan senjata arena', () => {
  const t = new Markas3d(['Sari', 'Budi'], (m) => Object.assign(m.bangunan, { arena: 1 }));
  t.bangun('arena', -13, 14);
  t.m.arsip.janjiAlgojo = { level: 1, rarity: 0, dipakai: 1 };
  t.ke(2, 'mejaPeta');
  t.aksi(2, { a: 'siap' });
  t.ke(2, 'arena', 0, 0);
  t.aksi(2, { a: 'duel', lakukan: 'ikut', regu: 0 });
  t.aksi(2, { a: 'duel', lakukan: 'pilih', senjata: 'janjiAlgojo', tanda: 'api' });
  t.aksi(2, { a: 'duel', lakukan: 'latihan' });
  t.jalan(1);
  t.ke(1, 'mejaPeta');
  t.aksi(1, { a: 'berangkat' });
  expect(t.sim.tim.babak).toBe('dungeon');
  expect(t.sim.tim.pemain[2]!.senjata).toBeNull();
  t.jalan(1);
  expect([...t.sim.monster.values()].filter((m) => m.pemilik || m.jenis === 'boneka')).toHaveLength(0);
});

describe('monster yang berpindah tanpa berjalan', () => {
  const DINDING = { benda: [{ jenis: 'dinding' as const, x: 0, z: -8, lebar: 80, dalam: 0.8, tinggi: 4 }], ...LUAS };
  /** Jalur yang baru saja dihitung dari tempat lama, menuju sisi lain dinding. */
  const jalurLama = (m: Monster) => Object.assign(m, { jalur: [{ x: 0, z: -14 }], umurJalur: 0, keadaan: 'mengejar' });
  const terjauh = (t: Arena, m: Monster) => {
    let z = 0;
    for (let i = 0; i < 40; i++) {
      t.jalan(0.05);
      z = Math.min(z, m.z);
    }
    return z;
  };

  it('Anak Jelaga yang memadat tidak menembus dinding lewat jalur lamanya', () => {
    const t = new Arena({ 1: { di: [0, 0] } }, [['anakJelaga', 0, -7]], DINDING);
    const [m] = [...t.sim.monster.values()];
    Object.assign(m!, { terkubur: true });
    (t.sim.watak as unknown as { asap: Map<number, { x: number; z: number }> }).asap.set(m!.id, { x: 0, z: -6.8 });
    jalurLama(m!);
    expect(terjauh(t, m!)).toBeGreaterThan(-7.3);
  });
});
