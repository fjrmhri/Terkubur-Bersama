import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika, type Masukan } from '../../bersama/gerak';
import { RUANGAN_UJI, type Ruangan } from '../../data/ruangan-uji';
import { bacaMasukan, bacaPotret, tulisMasukan, tulisPotret } from './paket';
import { Simulasi, type Potret } from './simulasi';

const KOSONG: Masukan = {
  nomor: 0, maju: 0, samping: 0, lari: false, jongkok: false, lompat: false, hindar: false, putar: 0, angguk: 0, volume: 0,
};

/** Lantai kosong dengan monster yang berputar di dua titik di utara. */
const LAPANG: Ruangan = { seed: 1, ukuran: 60, benda: [], munculPemain: [{ x: 0, z: 0 }], lilin: [], patroli: [{ x: 0, z: -20 }, { x: 4, z: -20 }] };

beforeAll(() => Fisika.siapkan());

class Uji {
  readonly sim: Simulasi;
  private nomor = 0;
  readonly riwayat: Potret[] = [];
  readonly terpukul: number[] = [];

  constructor(ruangan: Ruangan, posisi: Record<number, [number, number]>) {
    this.sim = new Simulasi(ruangan, new Fisika(ruangan));
    for (const [id, [x, z]] of Object.entries(posisi)) this.sim.tambah(Number(id), { x, y: 0, z });
  }

  jalan(detik: number, masukan: Record<number, Partial<Masukan>> = {}): Potret {
    for (let i = 0; i < detik * 20; i++) {
      const banyak = i % 2 ? 1 : 2;
      for (let k = 0; k < banyak; k++) {
        this.nomor++;
        for (const id of this.sim.idPemain) this.sim.terima(id, [{ ...KOSONG, ...masukan[id], nomor: this.nomor }]);
      }
      this.terpukul.push(...this.sim.langkah());
      this.riwayat.push(this.sim.potret());
    }
    return this.sim.potret();
  }
}

const jarakMonster = (p: Potret, x: number, z: number) => Math.hypot(p.monster.x - x, p.monster.z - z);

describe('Si Telinga', () => {
  it('mendatangi sumber suara buatan', () => {
    const u = new Uji(LAPANG, { 1: [0, 0] });
    const akhir = u.jalan(8, { 1: { volume: 4 } });
    expect(u.riwayat.some((p) => p.monster.keadaan === 'curiga')).toBe(true);
    expect(akhir.monster.keadaan).toBe('mengejar');
    expect(u.terpukul).toContain(1);
  });

  it('mengabaikan pemain yang diam dan jongkok di luar jarak pandangnya', () => {
    const u = new Uji(LAPANG, { 1: [2, -13] });
    u.jalan(30, { 1: { jongkok: true } });
    expect(new Set(u.riwayat.map((p) => p.monster.keadaan))).toEqual(new Set(['patroli']));
    expect(u.terpukul).toEqual([]);
  });

  it('melihat pemain yang sama kalau berdiri dalam jarak pandang', () => {
    const u = new Uji(LAPANG, { 1: [12, -20] });
    u.jalan(12);
    expect(u.riwayat.some((p) => p.monster.keadaan === 'mengejar')).toBe(true);
  });

  it('memilih pemain yang bersuara dan melewati teman yang diam jongkok', () => {
    const u = new Uji(LAPANG, { 1: [-10, -4], 2: [10, -4] });
    const akhir = u.jalan(5, { 1: { jongkok: true }, 2: { volume: 4 } });
    expect(jarakMonster(akhir, 10, -4)).toBeLessThan(6);
    expect(u.terpukul).not.toContain(1);
  });

  it('satu suara pendek hanya membuatnya curiga', () => {
    const u = new Uji(LAPANG, { 1: [0, -2] });
    u.jalan(0.2, { 1: { volume: 4, jongkok: true } });
    u.sim.hapus(1);
    expect(u.jalan(5).monster.keadaan).toBe('curiga');
    expect(u.jalan(2).monster.keadaan).toBe('kembali');
    expect(u.riwayat.some((p) => p.monster.keadaan === 'mengejar')).toBe(false);
  });

  it('melewati kelima keadaan sampai kembali berpatroli', () => {
    const u = new Uji(LAPANG, { 1: [0, 0] });
    u.jalan(0.5, { 1: { jongkok: true } });
    u.jalan(2.5, { 1: { volume: 4, jongkok: true } });
    u.sim.hapus(1);
    u.jalan(40);
    const urutan = u.riwayat.map((p) => p.monster.keadaan).filter((k, i, a) => k !== a[i - 1]);
    expect(urutan).toEqual(['patroli', 'curiga', 'mengejar', 'mencari', 'kembali', 'patroli']);
    const lama = (k: string) => u.riwayat.filter((p) => p.monster.keadaan === k).length / 20;
    expect(lama('mencari')).toBeCloseTo(8, 0);
  });

  it('tidak menembus dinding di ruangan uji', () => {
    const u = new Uji(RUANGAN_UJI, { 1: [0, 12] });
    u.jalan(20, { 1: { volume: 4 } });
    expect(u.terpukul.length).toBeGreaterThan(0);
    for (const p of u.riwayat) expect(Math.max(Math.abs(p.monster.x), Math.abs(p.monster.z))).toBeLessThan(14);
  });
});

describe('host', () => {
  it('membatasi masukan yang dikirim lebih cepat dari waktu nyata', () => {
    const sim = new Simulasi(LAPANG, new Fisika(LAPANG));
    sim.tambah(1, { x: 0, y: 0, z: 10 });
    let nomor = 0;
    for (let i = 0; i < 40; i++) {
      sim.terima(1, Array.from({ length: 6 }, () => ({ ...KOSONG, maju: 1, nomor: ++nomor })));
      sim.langkah();
    }
    expect(10 - sim.potret().pemain[0]!.z).toBeLessThan(3.5 * 2.2);
  });

  it('mengabaikan masukan ganda dan pemain yang tidak dikenal', () => {
    const sim = new Simulasi(LAPANG, new Fisika(LAPANG));
    sim.tambah(1);
    const m = { ...KOSONG, maju: 1, nomor: 5 };
    sim.terima(1, [m, m]);
    sim.terima(1, [m]);
    sim.terima(9, [m]);
    for (let i = 0; i < 5; i++) sim.langkah();
    const p = sim.potret();
    expect(p.pemain).toHaveLength(1);
    expect(-p.pemain[0]!.z).toBeCloseTo(3.5 / 30, 2);
  });

  it('menolak posisi muncul yang tidak wajar', () => {
    const sim = new Simulasi(LAPANG, new Fisika(LAPANG));
    sim.tambah(1, { x: 1e9, y: 0, z: Number.NaN });
    expect(sim.potret().pemain[0]).toMatchObject({ x: 0, z: 0 });
  });

  it('host baru melanjutkan dari potret terakhir', () => {
    const u = new Uji(RUANGAN_UJI, { 1: [0, 12], 2: [2, 12] });
    const lama = bacaPotret(tulisPotret(u.jalan(4, { 2: { volume: 4 } })))!;
    lama.pemain = lama.pemain.filter((p) => p.id === 2);
    const baru = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI), lama);
    const p = baru.potret();
    expect(p.pemain).toEqual(lama.pemain.map((q) => ({ ...q, volume: 0, jarakSuara: 0 })));
    expect(jarakMonster(p, lama.monster.x, lama.monster.z)).toBe(0);
    baru.langkah();
    expect(baru.waktu).toBeGreaterThan(lama.waktu);
  });
});

describe('paket biner', () => {
  it('masukan dan potret kembali utuh', () => {
    const m = { ...KOSONG, nomor: 70_000, maju: -1, samping: 1, hindar: true, putar: Math.fround(-7.3), angguk: Math.fround(0.4), volume: 1.5 };
    expect(bacaMasukan(tulisMasukan([m, KOSONG]))).toEqual([m, KOSONG]);
    const u = new Uji(LAPANG, { 1: [0, 0], 2: [3, 3], 3: [5, 5], 4: [7, 7] });
    const p = u.jalan(1, { 1: { maju: 1 } });
    const paket = tulisPotret(p);
    expect(paket.byteLength * 15).toBeLessThan(10_000);
    const balik = bacaPotret(paket)!;
    expect(balik.pemain.map((q) => q.id)).toEqual([1, 2, 3, 4]);
    expect(balik.pemain[0]!.z).toBeCloseTo(p.pemain[0]!.z, 4);
    expect(balik.monster.keadaan).toBe(p.monster.keadaan);
  });

  it('menolak paket rusak', () => {
    expect(bacaMasukan(new ArrayBuffer(0))).toBeNull();
    expect(bacaPotret(new ArrayBuffer(10))).toBeNull();
    const m = tulisMasukan([{ ...KOSONG, putar: Number.NaN }]);
    expect(bacaMasukan(m)).toBeNull();
    expect(bacaPotret(m)).toBeNull();
  });
});
