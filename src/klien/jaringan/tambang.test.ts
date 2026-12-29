import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import type { Armor } from '../../bersama/perlengkapan';
import type { Benda } from '../../bersama/ruangan';
import { dataBos, type IdBos } from '../../data/bos';
import { dataMonster } from '../../data/monster';
import { Arena } from './arena-uji';
import { bacaPotret, tulisPotret } from './paket';
import { EFEK } from './simulasi';

beforeAll(() => Fisika.siapkan());

const PILAR = [[-14, -14], [14, -14], [-14, 14], [14, 14]] as const;
const LUAS = {
  bagian: [{ jenis: 'bos' as const, nama: 'Arena', x: 0, z: 0, lebar: 60, dalam: 60, masuk: { x: 0, z: 30 }, jaga: [] }],
  benda: PILAR.map(([x, z]): Benda => ({ jenis: 'pilar', x, z, lebar: 1, dalam: 1, tinggi: 4.6 })),
};
const semua = (t: Arena) => [...t.sim.monster.values()];
const nyawa = (t: Arena, id: number) => t.sim.pemain.get(id)!.nyawa;
const sampai = (t: Arena, cukup: () => boolean, batas: number, masukan: Parameters<Arena['jalan']>[1] = {}): boolean => {
  for (let i = 0; i < batas * 20 && !cukup(); i++) t.jalan(0.05, masukan);
  return cukup();
};
const armor = (): Armor => ({ n: 7, id: 'kulitSerigala', level: 1, rarity: 0, tanda: 'api', sisa: 60 });
const bangunkan = (t: Arena) => t.sim.bos.bangunkan();

describe('Pekerja Beku', () => {
  it('palu memecahkan lapisan esnya jauh lebih cepat daripada tebasan', () => {
    const pukulan = (jenis: 'tebas' | 'palu') => {
      const t = new Arena({ 1: { di: [0, 5], pakai: 'gerbangBesi' } }, [['pekerjaBeku', 0, 0]], LUAS);
      const [m] = semua(t);
      let n = 0;
      while (m!.lapis > 0) {
        t.sim.tempur.pukul(t.sim.pemain.get(1)!, m!, { damage: 20, jenis });
        n++;
      }
      return n;
    };
    expect(pukulan('palu') * 4).toBeLessThanOrEqual(pukulan('tebas'));
  });

  it('selama esnya utuh badannya jauh lebih keras, dan pecahnya membuatnya terhuyung', () => {
    const t = new Arena({ 1: { di: [0, 5], pakai: 'gerbangBesi' } }, [['pekerjaBeku', 0, 0]], LUAS);
    const [m] = semua(t);
    const pukul = () => {
      const awal = m!.nyawa;
      t.sim.tempur.pukul(t.sim.pemain.get(1)!, m!, { damage: 10, jenis: 'tebas' });
      return awal - m!.nyawa;
    };
    const keras = pukul();
    m!.lapis = 0.1;
    pukul();
    expect(t.sim.ambilKejadian().some((k) => k.j === 'pecah' && k.jenis === 'es')).toBe(true);
    expect(m!.sisaOleng).toBeGreaterThan(0);
    expect(pukul()).toBeGreaterThan(keras * 2);
  });
});

describe('Kelabang Bijih', () => {
  const diburu = () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' } }, [['kelabangBijih', 0, -7]], LUAS);
    const [m] = semua(t);
    m!.terluka({ id: 1, x: 0, z: 0 });
    m!.pancing(1, 30);
    return { t, m: m! };
  };

  it('di bawah lantai tidak bisa dipukul, dan terlihat sebagai tanah yang bergerak', () => {
    const { t, m } = diburu();
    expect(m.terkubur).toBe(true);
    expect(t.sim.tempur.pukul(t.sim.pemain.get(1)!, m, { damage: 50, jenis: 'tebas' })).toBe(0);
    expect(bacaPotret(tulisPotret(t.sim.potret()))!.monster[0]!.efek & EFEK.terkubur).toBe(EFEK.terkubur);
  });

  it('menggigit yang masih bergerak saat lantai bergetar', () => {
    const { t, m } = diburu();
    expect(sampai(t, () => t.sim.bahaya.isi.length > 0, 6)).toBe(true);
    // Bergoyang di tempat: masih di dalam lingkaran, tetapi tidak berhenti.
    for (let i = 0; i < 24 && m.terkubur; i++) t.jalan(0.05, { 1: { samping: i % 4 < 2 ? 1 : -1 } });
    expect(m.terkubur).toBe(false);
    expect(nyawa(t, 1)).toBeLessThan(100);
  });

  it('menyembul kebingungan kalau korbannya berhenti bergerak', () => {
    const { t, m } = diburu();
    expect(sampai(t, () => t.sim.bahaya.isi.length > 0, 6)).toBe(true);
    expect(sampai(t, () => !m.terkubur, 3)).toBe(true);
    expect(nyawa(t, 1)).toBe(100);
    expect(m.sisaOleng).toBeGreaterThan(1);
    expect(t.sim.tempur.pukul(t.sim.pemain.get(1)!, m, { damage: 50, jenis: 'tebas' })).toBeGreaterThan(0);
  });

  it('menemukan pemain yang diam tanpa suara, supaya ruangan terkunci tidak buntu', () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' } }, [['kelabangBijih', 0, -7]], LUAS);
    const [m] = semua(t);
    m!.datangi({ x: 0, z: 0 });
    expect(sampai(t, () => !m!.terkubur, 8)).toBe(true);
    expect(nyawa(t, 1)).toBe(100);
    expect(m!.sisaOleng).toBeGreaterThan(1);
  });

  it('menyembul di tempatnya kalau pemain yang diam berada di celah yang tidak bisa dicapai', () => {
    const t = new Arena({ 1: { di: [0, 0], pakai: 'taringGerhana' } }, [['kelabangBijih', 0, -2]], LUAS);
    const [m] = semua(t);
    for (let i = 0; i < 40 && m!.terkubur; i++) {
      Object.assign(m!, { x: 0, z: -2, keadaan: 'mencari' });
      t.jalan(0.05);
    }
    expect(m!.terkubur).toBe(false);
    expect([m!.x, m!.z]).toEqual([0, -2]);
    expect(m!.sisaOleng).toBeGreaterThan(1);
  });

  it('menggali lagi setelah beberapa detik, dan tetap terkubur saat host berganti', () => {
    const { t, m } = diburu();
    expect(sampai(t, () => !m.terkubur, 8)).toBe(true);
    t.sim.pemain.get(1)!.gerak.x = 25;
    expect(sampai(t, () => m.terkubur, dataMonster('kelabangBijih').terkubur!.muncul + 4)).toBe(true);
  });
});

describe('Mandor', () => {
  it('menguatkan pekerja di sekitarnya, dan penguatannya hilang saat ia mati', () => {
    const t = new Arena({ 1: { di: [0, 20], pakai: 'taringGerhana' } }, [['mandor', 0, 0], ['pekerjaBeku', 3, 0], ['pekerjaBeku', 20, 0]], LUAS);
    const [mandor, dekat, jauh] = semua(t);
    t.jalan(0.1);
    expect(dekat!.penguat).not.toBeNull();
    expect(jauh!.penguat).toBeNull();
    expect(mandor!.penguat).toBeNull();
    expect(t.sim.kaliDamage(1, dekat!)).toBeGreaterThan(t.sim.kaliDamage(1, jauh!));
    mandor!.nyawa = 1;
    t.sim.tempur.pukul(t.sim.pemain.get(1)!, mandor!, { damage: 50, jenis: 'tebas' });
    t.jalan(0.1);
    expect(dekat!.penguat).toBeNull();
  });
});

const keBos = (id: IdBos, pemain: ConstructorParameters<typeof Arena>[0]) => {
  const t = new Arena(pemain, id === 'mandorKembar' ? [[id, -2, 0], [id, 2, 0]] : [[id, 0, 0]], LUAS);
  bangunkan(t);
  return t;
};

describe('Si Penggali', () => {
  const diam = (m: Monster) => Object.assign(m, { langkah: (dt: number) => (m.redakan(dt), []) });

  it('menjatuhkan atap di luar pilar yang bertahan, dan melindungi yang sampai ke sana', () => {
    const t = keBos('siPenggali', { 1: { di: [0, 8] }, 2: { di: [3, 8] } });
    diam(semua(t)[0]!);
    expect(sampai(t, () => !!t.sim.bos.runtuh, 20)).toBe(true);
    const { di, data } = t.sim.bos.runtuh!;
    expect(PILAR.some(([x, z]) => x === di.x && z === di.z)).toBe(true);
    Object.assign(t.sim.pemain.get(1)!.gerak, { x: di.x + 1.5, z: di.z + 1.5 });
    for (const p of t.sim.pemain.values()) p.nyawa = 100;
    t.sim.bahaya.kosongkan();
    expect(sampai(t, () => !t.sim.bos.runtuh, data.ancang + 1)).toBe(true);
    expect(nyawa(t, 1)).toBe(100);
    expect(nyawa(t, 2)).toBeLessThan(80);
  });

  it('tidak memakai pilar yang sama dua kali berturut-turut', () => {
    const t = keBos('siPenggali', { 1: { di: [0, 25] } });
    diam(semua(t)[0]!);
    const pilar: string[] = [];
    t.sim.pemain.get(1)!.nyawa = 1e6;
    for (let i = 0; i < 5; i++) {
      expect(sampai(t, () => !!t.sim.bos.runtuh, 40)).toBe(true);
      pilar.push(`${t.sim.bos.runtuh!.di.x},${t.sim.bos.runtuh!.di.z}`);
      sampai(t, () => !t.sim.bos.runtuh, 10);
    }
    expect(pilar.slice(1).every((p, i) => p !== pilar[i])).toBe(true);
  });

  it('pukulannya mengikis armor lebih cepat daripada monster biasa', () => {
    const kikis = (jenis: 'siPenggali' | 'rusaTanpaKulit') => {
      const t = new Arena({ 1: { di: [0, 2], bawaan: { armor: armor() } } }, [[jenis, 0, 0]], LUAS);
      const m = semua(t)[0]!;
      const p = t.sim.pemain.get(1)!;
      const awal = t.sim.tim.pemain[1]!.armor!.sisa;
      const g = m.data.gerakan.at(-1)!;
      if (t.sim.tempur.lukai(p, m, 1, g.berat, 0, -1)) t.sim.watak.mengenai(m, p, g);
      return awal - t.sim.tim.pemain[1]!.armor!.sisa;
    };
    expect(kikis('siPenggali')).toBeGreaterThan(kikis('rusaTanpaKulit') + 2);
  });

  it('sisanya mengikis armor tanpa meruntuhkan arena', () => {
    const mekanik = dataBos('sisaSiPenggali').fase.flatMap((f) => f.mekanik);
    expect(mekanik.some((m) => m.jenis === 'runtuh')).toBe(false);
    expect(mekanik.some((m) => m.jenis === 'semburan' && m.aus)).toBe(true);
    expect(dataMonster('sisaSiPenggali').gerakan.every((g) => g.aus)).toBe(true);
  });
});

describe('Mandor Kembar', () => {
  const bunuh = (t: Arena, m: Monster) => {
    m.nyawa = 1;
    t.sim.tempur.pukul(t.sim.pemain.get(1)!, m, { damage: 50, jenis: 'tebas' });
  };
  const mulai = () => keBos('mandorKembar', { 1: { di: [0, 25], pakai: 'taringGerhana' } });

  it('saling menguatkan selama berdekatan', () => {
    const t = mulai();
    const [a, b] = semua(t);
    t.jalan(0.1);
    expect(a!.penguat && b!.penguat).toBeTruthy();
    b!.x = 20;
    t.jalan(0.1);
    expect(a!.penguat || b!.penguat).toBeNull();
  });

  it('yang tumbang bangkit lagi kalau kembarannya masih hidup', () => {
    const t = mulai();
    const [a, b] = semua(t);
    bunuh(t, a!);
    expect(t.sim.bos.bos).toBe(b);
    const { tenggang, nyawa: bagian } = dataBos('mandorKembar').kembar!;
    b!.sisaBeku = 99;
    t.jalan(tenggang - 0.5);
    expect(t.sim.monster.has(a!.id)).toBe(false);
    t.jalan(1);
    expect(t.sim.monster.get(a!.id)!.nyawa).toBeCloseTo(a!.nyawaMaks * bagian, 0);
  });

  it('kalah untuk selamanya kalau keduanya tumbang hampir bersamaan', () => {
    const t = mulai();
    const [a, b] = semua(t);
    bunuh(t, a!);
    t.jalan(3);
    bunuh(t, b!);
    const k = t.jalan(dataBos('mandorKembar').kembar!.tenggang + 1);
    expect(t.sim.bos.bos).toBeNull();
    expect(k.some((n) => n.j === 'kabar' && n.teks === 'Mandor Kembar kalah.')).toBe(true);
  });
});
