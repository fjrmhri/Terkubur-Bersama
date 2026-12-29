import { beforeAll, describe, expect, it } from 'vitest';
import { buatAcak } from '../../bersama/acak';
import { ekspedisiBaru } from '../../bersama/perlengkapan';
import { Fisika } from '../../bersama/gerak';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import { BANTUAN_SOLO, DATA_JENIS, ID_SENJATA, SENJATA, type IdSenjata } from '../../data/senjata';
import { Arena, bawa, senjata } from './arena-uji';
import { Bot } from './bot';
import type { Kejadian } from './kejadian';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const kena = (k: Kejadian[]) => k.filter((n) => n.j === 'kena');

describe('serangan dasar', () => {
  it('pedang mengenai semua musuh di depan dalam 2,5 meter dan tidak yang di belakang', () => {
    const a = new Arena({ 1: { pakai: 'janjiAlgojo' } }, [['siTelinga', 0, -2], ['siTelinga', 1.2, -1.8], ['siTelinga', 0, 2], ['siTelinga', 0, -6]]);
    a.jalan(0.1, { 1: { serang: true } });
    expect(a.nyawa(1)).toBeCloseTo(420 - DATA_JENIS.pedang.damage);
    expect(a.nyawa(2)).toBeCloseTo(420 - DATA_JENIS.pedang.damage);
    expect(a.nyawa(3)).toBe(420);
    expect(a.nyawa(4)).toBe(420);
  });

  it('membidik kepala menghasilkan damage titik lemah 1,5 kali', () => {
    const a = new Arena({ 1: { pakai: 'mataPemburu' } }, [['siTelinga', 0, -10]]);
    const angguk = Math.atan2(2.2 - 1.65, 10);
    a.jalan(1.2, { 1: { serang: true, angguk } });
    a.jalan(0.6, { 1: { angguk } });
    expect(a.nyawa(1)).toBeCloseTo(420 - DATA_JENIS.busur.damage * 1.5, 0);
  });

  it('busur yang belum ditarik penuh lebih lemah, dan Urat Bangkai menembus satu musuh', () => {
    const lemah = new Arena({ 1: { pakai: 'busurSunyi' } }, [['siTelinga', 0, -8]]);
    lemah.jalan(0.4, { 1: { serang: true } });
    lemah.jalan(0.5);
    expect(420 - lemah.nyawa(1)).toBeGreaterThan(10);
    expect(420 - lemah.nyawa(1)).toBeLessThan(25);
    const tembus = new Arena({ 1: { pakai: 'uratBangkai' } }, [['siTelinga', 0, -5], ['siTelinga', 0, -9], ['siTelinga', 0, -13]]);
    tembus.jalan(1.2, { 1: { serang: true } });
    tembus.jalan(0.6);
    expect([1, 2, 3].map((i) => Math.round(420 - tembus.nyawa(i)))).toEqual([DATA_JENIS.busur.damage, DATA_JENIS.busur.damage, 0]);
  });

  it('dinding menghentikan tebasan dan peluru', () => {
    for (const pakai of ['janjiAlgojo', 'tongkatBara'] as const) {
      const a = new Arena({ 1: { pakai } }, [['siTelinga', 0, -2]], { benda: [{ jenis: 'dinding', x: 0, z: -1, lebar: 6, dalam: 0.3, tinggi: 4 }] });
      a.jalan(1, { 1: { serang: true } });
      expect(kena(a.kejadian)).toEqual([]);
    }
  });

  it('tidak ada serangan atau jurus yang melukai teman', () => {
    for (const pakai of ID_SENJATA) {
      const a = new Arena({ 1: { pakai }, 2: { di: [0, -2] }, 3: { di: [0.6, -1.5] } });
      a.jalan(3, { 1: { serang: true } });
      a.jalan(0.1, { 1: { jurus: true } });
      a.jalan(3, { 1: {} });
      expect(a.kejadian.some((k) => k.j === 'luka')).toBe(false);
      expect([2, 3].map((i) => a.sim.pemain.get(i)!.nyawa)).toEqual([100, 100]);
    }
  });
});

describe('penyebab luka dan gugur', () => {
  it('luka membawa arah dari penyerangnya, dan gugur menyebut penyebabnya', () => {
    const a = new Arena({ 1: { pakai: 'taringGerhana' } }, [['siTelinga', 0, -9]]);
    const p = a.sim.pemain.get(1)!;
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 5, false, 0.6, 0.8);
    a.sim.tempur.lukai(p, null, 5, false, 0, 1);
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 500, false, 0, 1);
    const k = a.sim.ambilKejadian();
    expect(k.flatMap((n) => (n.j === 'luka' ? [n.arah] : []))).toEqual([[0.6, 0.8], undefined, [0, 1]]);
    expect(k.find((n) => n.j === 'jatuh')).toEqual({ j: 'jatuh', id: 1, sebab: 'oleh Si Telinga' });
  });

  it('debuff yang menghabiskan nyawa disebut sebagai penyebabnya', () => {
    const a = new Arena({ 1: { pakai: 'taringGerhana' } });
    const p = a.sim.pemain.get(1)!;
    a.sim.pengaruh.beriDebuff(p, 'racun');
    p.nyawa = 0.5;
    a.jalan(2);
    expect(a.kejadian.find((n) => n.j === 'jatuh')).toEqual({ j: 'jatuh', id: 1, sebab: 'karena racun' });
  });
});

describe('jurus', () => {
  it('pedang menangkis, membalas 50 damage, dan Dua Sumpah memulihkan stamina', () => {
    const a = new Arena({ 1: { pakai: 'duaSumpah' } }, [['siTelinga', 0, -1.7]]);
    const m = a.sim.monster.get(1)!;
    a.jalan(0.1, { 1: { jurus: true } });
    a.sim.pemain.get(1)!.gerak.stamina = 40;
    a.sim.tempur.lukai(a.sim.pemain.get(1)!, m, 28, true, 0, 1);
    expect(a.sim.pemain.get(1)!.nyawa).toBe(100);
    expect(m.nyawa).toBeCloseTo(370);
    expect(a.sim.pemain.get(1)!.gerak.stamina).toBe(55);
  });

  it('ledakan 75 damage dalam 4 meter, dan terputus kalau terkena serangan', () => {
    const a = new Arena({ 1: { pakai: 'tongkatBadai' } }, [['siTelinga', 0, -8], ['siTelinga', 3, -8], ['siTelinga', 9, -8]]);
    a.jalan(1.1, { 1: { jurus: true, angguk: -0.1 } });
    expect([1, 2, 3].map((i) => Math.round(420 - a.nyawa(i)))).toEqual([75, 75, 0]);
    const b = new Arena({ 1: { pakai: 'tongkatBadai' } }, [['siTelinga', 0, -8]]);
    b.jalan(0.4, { 1: { jurus: true } });
    b.sim.tempur.lukai(b.sim.pemain.get(1)!, null, 5, false, 0, 1);
    b.jalan(1, { 1: { jurus: true } });
    expect(b.nyawa(1)).toBe(420);
  });

  it('hujan panah total 90 damage di area yang dibidik', () => {
    const a = new Arena({ 1: { pakai: 'uratBangkai' } }, [['siTelinga', 0, -12]]);
    a.sim.monster.get(1)!.sisaBeku = 9;
    a.jalan(4, { 1: { jurus: true } });
    expect(420 - a.nyawa(1)).toBeCloseTo(90, 0);
  });

  it('doa menyembuhkan 35 nyawa, dan Kitab Luka lebih kuat untuk teman yang sekarat', () => {
    const a = new Arena({ 1: { pakai: 'kitabLuka' }, 2: { di: [3, 0] }, 3: { di: [0, 7] }, 4: { di: [0, 12] } });
    for (const [i, n] of [[2, 20], [3, 50], [4, 50]] as const) a.sim.pemain.get(i)!.nyawa = n;
    a.jalan(1, { 1: { jurus: true } });
    expect([2, 3, 4].map((i) => a.sim.pemain.get(i)!.nyawa)).toEqual([20 + 35 * 1.25, 85, 50]);
  });

  it('perisai sihir menyerap 40 damage dan memantulkan sebagian', () => {
    const a = new Arena({ 1: { pakai: 'tongkatPerjanjian' }, 2: { di: [4, 0] } }, [['siTelinga', 30, 0]]);
    a.jalan(1, { 1: { jurus: true } });
    const p = a.sim.pemain.get(2)!;
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 50, false, 1, 0);
    expect(p.nyawa).toBe(90);
    expect(a.nyawa(1)).toBe(a.sim.monster.get(1)!.nyawaMaks - 5);
    a.jalan(8);
    expect(p.perisai).toBe(0);
  });

  it('pancingan membuat musuh beralih ke perisai, dan menahan mengurangi damage', () => {
    const a = new Arena({ 1: { pakai: 'gerbangBesi', di: [4, 0] }, 2: { di: [0, 0] } }, [['rusaTanpaKulit', 0, -4]]);
    a.jalan(0.6, { 1: { jurus: true, putar: 0.8 } });
    a.jalan(0.2, { 2: { volume: 4 } });
    expect(a.sim.monster.get(1)!.sasaranId).toBe(1);
    const p = a.sim.pemain.get(1)!;
    p.nyawa = 100;
    a.jalan(0.1, { 1: { tahan: true } });
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 20, false, 0, 1);
    expect(p.nyawa).toBeCloseTo(98);
    a.sim.tempur.lukai(p, a.sim.monster.get(1)!, 20, false, 0, -1);
    expect(p.nyawa).toBeCloseTo(78);
  });

  it('hanya satu irama per bell tree, dan irama lari menambah kecepatan 15 persen', () => {
    const a = new Arena({ 1: { pakai: 'pohonDuka' }, 2: { di: [5, 0] } });
    a.jalan(0.6, { 1: { jurus: true, irama: 0 } });
    expect(a.sim.pemain.get(2)!.irama.serang!.kuat).toBe(0.2);
    a.jalan(4);
    a.jalan(0.6, { 1: { jurus: true, irama: 2 } });
    expect(Object.keys(a.sim.pemain.get(2)!.irama)).toEqual(['lari']);
    const z = a.sim.pemain.get(2)!.gerak.z;
    a.jalan(1, { 2: { maju: 1 } });
    expect(z - a.sim.pemain.get(2)!.gerak.z).toBeCloseTo(3.5 * 1.15, 1);
  });
});

describe('serangan monster', () => {
  it('tetap memukul pemain yang berdiri menempel, dan tidak menembus badannya', () => {
    const a = new Arena({ 1: {} }, [['siTelinga', 0, -0.2]]);
    a.jalan(3, { 1: { volume: 4 } });
    const m = a.sim.monster.get(1)!;
    const p = a.sim.pemain.get(1)!;
    expect(p.nyawa).toBeLessThan(100);
    expect(Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z)).toBeGreaterThan(0.7);
  });
});

describe('stamina', () => {
  it('serangan, lari, dan menghindar memakai stamina, lalu pulih 18 per detik setelah 0,8 detik', () => {
    const a = new Arena({ 1: { pakai: 'janjiAlgojo' } });
    const s = () => a.sim.pemain.get(1)!.gerak.stamina;
    a.jalan(0.1, { 1: { serang: true } });
    expect(s()).toBe(94);
    a.jalan(0.1, { 1: { hindar: true } });
    expect(s()).toBe(74);
    a.jalan(0.7);
    expect(s()).toBeCloseTo(74, 0);
    a.jalan(1);
    expect(s()).toBeGreaterThan(88);
    a.sim.pemain.get(1)!.gerak.stamina = 100;
    a.jalan(2, { 1: { maju: 1, lari: true } });
    expect(s()).toBeCloseTo(80, 0);
  });

  it('stamina habis menghentikan lari dan menghindar', () => {
    const a = new Arena({ 1: {} });
    a.sim.pemain.get(1)!.gerak.stamina = 5;
    a.jalan(1, { 1: { maju: 1, lari: true } });
    const z = a.sim.pemain.get(1)!.gerak.z;
    a.jalan(0.5, { 1: { maju: 1, lari: true } });
    expect(z - a.sim.pemain.get(1)!.gerak.z).toBeCloseTo(3.5 * 0.5, 1);
    a.jalan(0.1, { 1: { hindar: true } });
    expect(a.sim.pemain.get(1)!.gerak.sisaHindar).toBe(0);
  });
});

describe('bunyi bertarung', () => {
  const jarakBunyi = (pakai: IdSenjata) => {
    const a = new Arena({ 1: { pakai } });
    let terjauh = 0;
    for (let i = 0; i < 30; i++) {
      a.jalan(0.05, { 1: { serang: i < 25 } });
      terjauh = Math.max(terjauh, a.sim.pemain.get(1)!.jarakSuara);
    }
    return terjauh;
  };
  it('bell tree terdengar 18 meter, Pohon Bisu setengahnya, dan Busur Sunyi tidak terdengar', () => {
    expect(jarakBunyi('pohonDuka')).toBe(18);
    expect(jarakBunyi('pohonBisu')).toBe(9);
    expect(jarakBunyi('taringGerhana')).toBe(15);
    expect(jarakBunyi('uratBangkai')).toBe(15);
    expect(jarakBunyi('busurSunyi')).toBe(0);
  });

  it('monster 17 meter jauhnya mendengar bell tree, tetapi tidak mendengar Pohon Bisu', () => {
    const dengar = (pakai: IdSenjata) => {
      const a = new Arena({ 1: { pakai } }, [['siTelinga', 0, -17]]);
      a.jalan(1, { 1: { serang: true } });
      return a.sim.monster.get(1)!.keadaan !== 'patroli';
    };
    expect(dengar('pohonDuka')).toBe(true);
    expect(dengar('pohonBisu')).toBe(false);
  });
});

describe('menyelesaikan ruangan sendirian', () => {
  it.each(ID_SENJATA)('%s mengalahkan semua monster di ruangan uji', (id) => {
    const lama: number[] = [];
    let jatuh = 0;
    for (const biji of [1, 2, 3]) {
      const sim = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI));
      sim.tambah(1);
      sim.aturBawaan(1, bawa({ senjata: senjata(id) }));
      const bot = new Bot(sim, 1, buatAcak(biji));
      let t = 0;
      for (; t < 20 * 240 && sim.monster.size; t++) {
        for (let k = 0; k < (t % 2 ? 1 : 2); k++) sim.terima(1, [bot.masukan()]);
        sim.langkah();
        jatuh += sim.ambilKejadian().filter((k) => k.j === 'jatuh').length;
      }
      expect(sim.monster.size).toBe(0);
      lama.push(t / 20);
    }
    console.log(`${SENJATA[id].nama} (${DATA_JENIS[SENJATA[id].jenis].nama}): ${lama.map((l) => l.toFixed(0)).join(', ')} detik, jatuh ${jatuh} kali dalam 3 percobaan`);
  });
});

describe('nyawa monster di klien', () => {
  it('sama setelah melewati paket biner', () => {
    const a = new Arena({ 1: { pakai: 'taringGerhana' } }, [['rusaTanpaKulit', 0, -2], ['perayapAkar', 0.8, -1.5]]);
    a.jalan(1.5, { 1: { serang: true } });
    const p = a.sim.potret();
    const klien = bacaPotret(tulisPotret(p))!;
    expect(klien.monster.map((m) => [m.id, m.nyawa, m.nyawaMaks, m.efek])).toEqual(p.monster.map((m) => [m.id, m.nyawa, m.nyawaMaks, m.efek]));
    expect(klien.monster[0]!.nyawa).toBeLessThan(130);
  });
});

describe('bantuan solo', () => {
  const pukul = (pakai: IdSenjata, banyak: number, ekspedisi: boolean) => {
    const a = new Arena(banyak > 1 ? { 1: { pakai }, 2: { di: [20, 20] } } : { 1: { pakai } }, [['siTelinga', 0, -2]]);
    if (ekspedisi) a.sim.tim.ekspedisi = ekspedisiBaru(1, 1);
    const p = a.sim.pemain.get(1)!;
    const m = a.sim.monster.get(1)!;
    const awal = m.nyawa;
    const damage = a.sim.tempur.pukul(p, m, { damage: 20, jenis: 'tebas' });
    expect(awal - m.nyawa).toBeCloseTo(damage);
    const nyawa = p.nyawa;
    a.sim.tempur.lukai(p, null, 10, false, 0, 1);
    return { beri: damage / 20, terima: (nyawa - p.nyawa) / 10 };
  };

  it('berlaku untuk setiap jenis selain busur dan Mage saat menjalani ekspedisi sendirian', () => {
    for (const id of ID_SENJATA) {
      const b = BANTUAN_SOLO[SENJATA[id].jenis];
      const hasil = pukul(id, 1, true);
      expect(hasil.beri).toBeCloseTo(b?.damage ?? 1);
      expect(hasil.terima).toBeCloseTo(b?.terima ?? 1);
    }
    expect(BANTUAN_SOLO.busur).toBeUndefined();
    expect(BANTUAN_SOLO.mage).toBeUndefined();
  });

  it('tidak berlaku di dalam tim dan di luar ekspedisi', () => {
    for (const [banyak, ekspedisi] of [[2, true], [1, false]] as const) {
      const hasil = pukul('janjiAlgojo', banyak, ekspedisi);
      expect(hasil.beri).toBeCloseTo(1);
      expect(hasil.terima).toBeCloseTo(1);
    }
  });
});
