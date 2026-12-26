import { beforeAll, describe, expect, it } from 'vitest';
import { buatAcak } from '../../bersama/acak';
import { Fisika } from '../../bersama/gerak';
import { adalahArmor, bawaanKosong, PULANG } from '../../bersama/perlengkapan';
import { bangunTempat, cabangBerikut, simpulKini } from '../../bersama/tempat';
import { isiMeja } from '../../bersama/tawaran';
import { tawarkanKartu } from '../../bersama/tawaran-kartu';
import { buatPeta } from '../../bersama/peta';
import { hitungSifat } from '../../bersama/sifat';
import { BAHAN } from '../../data/bahan';
import { BEKAL_AWAL } from '../../data/bekal';
import { dataKartu, ID_KARTU, KARTU, type IdKartu } from '../../data/kartu';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import { dataSenjata, JENIS_SENJATA, type IdSenjata } from '../../data/senjata';
import { Bot } from './bot';
import { hitungSuara } from './ekspedisi';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

/** Ekspedisi dengan pemain buatan. Nyawa selalu penuh supaya yang diuji hanya jalannya permainan. */
class Tim {
  readonly sim = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI));
  readonly bot: Bot[];
  private langkahKe = 0;

  constructor(banyak: number, seed: number) {
    for (let id = 1; id <= banyak; id++) this.sim.tambah(id);
    this.sim.mulaiEkspedisi(1, seed);
    this.bot = [...this.sim.pemain.keys()].map((id) => new Bot(this.sim, id, buatAcak(seed + id)));
  }

  sampai(cukup: () => boolean, batasDetik: number): boolean {
    for (let i = 0; i < batasDetik * 20; i++) {
      if (cukup()) return true;
      const kali = this.langkahKe++ % 2 ? 1 : 2;
      for (const b of this.bot) {
        this.sim.pemain.get(b.id)!.nyawa = 999;
        for (let k = 0; k < kali; k++) this.sim.terima(b.id, [b.masukan()]);
      }
      this.sim.langkah();
    }
    return cukup();
  }

  dekatkan(id: number, jenis: string): number {
    const o = this.sim.ruangan.objek.find((b) => b.jenis === jenis)!;
    const p = this.sim.pemain.get(id)!;
    Object.assign(p.gerak, { x: o.x, z: o.z + (jenis === 'pintu' ? 1.5 : -1.5) });
    return o.id;
  }
}

describe('bekal awal', () => {
  it('dimiliki semua pemain, juga yang baru masuk setelah ekspedisi dimulai', () => {
    const { sim } = new Tim(1, 5);
    sim.tambah(2);
    for (const id of [1, 2]) expect(sim.tim.pemain[id]!.bekal.filter((b) => b)).toEqual([...BEKAL_AWAL]);
  });
});

describe('jalannya ekspedisi', () => {
  it('pintu Ruang Persenjataan terbuka setelah semua pemain memegang senjata dan siap', () => {
    const t = new Tim(2, 11);
    const { sim } = t;
    // Jumlah pemain ditambah dua senjata, dan satu armor untuk setiap pemain.
    expect(sim.tim.meja.filter((b) => !adalahArmor(b))).toHaveLength(4);
    expect(sim.tim.meja.filter(adalahArmor)).toHaveLength(2);
    expect(sim.ekspedisi.tertidur).toBe(true);
    const pintu = t.dekatkan(1, 'pintu');
    sim.aksi(1, { a: 'pakai', id: pintu });
    expect(sim.tim.siap).toEqual([]);
    for (const id of [1, 2]) {
      t.dekatkan(id, 'meja');
      sim.aksi(id, { a: 'ambil', n: sim.tim.meja[0]!.n });
      expect(sim.tim.pemain[id]!.senjata).not.toBeNull();
      t.dekatkan(id, 'pintu');
      sim.aksi(id, { a: 'pakai', id: pintu });
      expect(sim.ekspedisi.tertidur).toBe(id === 1);
    }
    const o = sim.ruangan.objek.find((b) => b.id === pintu)!;
    expect(sim.fisika.terhalang({ x: o.x, y: 1, z: o.z + 2 }, { x: o.x, y: 1, z: o.z - 2 })).toBe(false);
  });

  it('peti tidak bisa dibuka selama penjaganya hidup', () => {
    const t = new Tim(1, 4);
    t.sampai(() => !t.sim.ekspedisi.tertidur, 30);
    const peti = t.dekatkan(1, 'peti');
    t.sim.aksi(1, { a: 'pakai', id: peti });
    expect(t.sim.tim.objek[peti]).toBeUndefined();
    t.sim.monster.clear();
    t.sim.aksi(1, { a: 'pakai', id: peti });
    expect(t.sim.tim.objek[peti]).toBe(1);
  });

  it.each([1, 2, 3])('dua pemain buatan menamatkan lima dungeon, seed %i', (seed) => {
    const t = new Tim(2, seed * 31);
    const { sim } = t;
    const timDipilih: IdKartu[] = [];
    for (let l = 1; l <= 5; l++) {
      const simpul = simpulKini(sim.tim)!;
      const sebelum = { ...sim.tim.ekspedisi!.hasil };
      expect(sim.tim.babak).toBe('dungeon');
      expect(simpul.lapis).toBe(l);
      expect(t.sampai(() => sim.tim.babak !== 'dungeon', 900), `lapis ${l} ${simpul.jenis}`).toBe(true);
      for (const b of BAHAN) expect((sim.tim.ekspedisi!.hasil[b] ?? 0) - (sebelum[b] ?? 0)).toBe(simpul.hasil[b] ?? 0);
      if (l === 5) break;
      expect(['kartu', 'peta']).toContain(sim.tim.babak);
      const { tawaran } = sim.tim.ekspedisi!;
      for (const isi of Object.values(tawaran)) for (const id of isi) expect(timDipilih).not.toContain(id);
      t.sampai(() => sim.tim.babak === 'peta', 5);
      timDipilih.push(...Object.values(sim.tim.ekspedisi!.pilihan).filter((k) => dataKartu(k).tim));
      expect(sim.tim.ekspedisi!.kartuTim.map((k) => k.id).sort()).toEqual([...timDipilih].sort());
      t.sampai(() => sim.tim.babak === 'dungeon', 5);
    }
    expect(sim.tim.babak).toBe('hasil');
    expect(sim.tim.ekspedisi!.akhir).toBe('tamat');
    expect(sim.tim.ekspedisi!.xp).toBe(225);
  }, 60_000);

  it('tim bisa pulang setelah satu dungeon dengan suara terbanyak', () => {
    const t = new Tim(3, 8);
    expect(t.sampai(() => t.sim.tim.babak === 'peta', 900)).toBe(true);
    const ke = cabangBerikut(t.sim.tim)[0]!.nomor;
    t.sim.aksi(1, { a: 'suara', ke: PULANG });
    t.sim.aksi(2, { a: 'suara', ke });
    t.sim.aksi(3, { a: 'suara', ke: PULANG });
    t.sim.langkah();
    expect(t.sim.tim.ekspedisi!.akhir).toBe('pulang');
  }, 30_000);

  it('host baru melanjutkan dungeon yang sama, termasuk pintu dan peti', () => {
    const t = new Tim(2, 21);
    t.sampai(() => t.sim.ruangan.objek.some((o) => o.jenis === 'peti' && t.sim.tim.objek[o.id]), 300);
    const tim = structuredClone(t.sim.tim);
    const potret = bacaPotret(tulisPotret(t.sim.potret()))!;
    const ruangan = bangunTempat(tim);
    const baru = new Simulasi(ruangan, new Fisika(ruangan), { potret, tim });
    expect(ruangan).toEqual(t.sim.ruangan);
    expect(baru.tim.objek).toEqual(tim.objek);
    expect(baru.ekspedisi.tertidur).toBe(false);
    ruangan.bagian.forEach((_, i) => expect(baru.ekspedisi.penjaga(i)).toBe(t.sim.ekspedisi.penjaga(i)));
  }, 30_000);
});

describe('meja senjata', () => {
  it('hanya berisi jenis yang tertulis di peta, dan semuanya muncul kalau tempatnya cukup', () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const s of buatPeta(1, seed).lapis.flat()) {
        if (s.jenis === 'pedagang') continue;
        const acak = buatAcak(seed);
        const meja = isiMeja(acak, s, 1, 3 + (seed % 4), 1);
        expect(new Set(meja.map((b) => dataSenjata(b.id).jenis))).toEqual(new Set(s.senjata));
        if (s.jenis === 'elite') expect(meja.every((b) => b.rarity >= 1)).toBe(true);
      }
    }
  });
});

describe('kartu', () => {
  it('ada 18, tiga untuk setiap tanda', () => {
    expect(ID_KARTU).toHaveLength(18);
    for (const t of ['api', 'es', 'darah', 'cahaya', 'gema', 'bayangan']) expect(ID_KARTU.filter((k) => KARTU[k].tanda === t)).toHaveLength(3);
  });

  it('menawarkan tiga kartu berbeda dengan minimal satu yang cocok dengan peran', () => {
    for (let i = 0; i < 700; i++) {
      const jenis = JENIS_SENJATA[i % JENIS_SENJATA.length]!;
      const punya: IdKartu[] = ['mataLilin', 'kulitSalju'];
      const tim: IdKartu[] = ['napasBeku', 'tiraiMalam'];
      const isi = tawarkanKartu(buatAcak(i), jenis, punya, tim);
      expect(new Set(isi).size).toBe(3);
      expect(isi.some((k) => [...punya, ...tim].includes(k))).toBe(false);
      expect(isi.some((k) => dataKartu(k).cocok.includes(jenis))).toBe(true);
    }
  });

  it('kartu senjata tidak aktif saat memegang jenis lain', () => {
    const b = (id: IdSenjata) => ({ ...bawaanKosong(), senjata: { n: 1, id, level: 1, rarity: 0 as const, stat: [], tanda: 'api' as const }, kartu: ['tanganAlgojo' as const] });
    expect(hitungSifat(b('duaSumpah')).buffSerang).toBeCloseTo(0.15);
    expect(hitungSifat(b('busurSunyi')).buffSerang).toBe(0);
  });
});

describe('pemungutan suara', () => {
  it('memilih yang terbanyak, dan acak kalau seri', () => {
    expect(hitungSuara([2, 1, 2], () => 0)).toBe(2);
    expect(hitungSuara([0, 1], () => 0)).toBe(0);
    expect(hitungSuara([0, 1], () => 0.99)).toBe(1);
  });
});
