import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import type { Ruangan } from '../../bersama/ruangan';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import { bacaMasukan, bacaPotret, tulisMasukan, tulisPotret } from './paket';
import { Simulasi, type Potret } from './simulasi';

const KOSONG = MASUKAN_DIAM;

/** Lantai kosong dengan monster yang berputar di dua titik di utara. */
const LAPANG: Ruangan = {
  seed: 1, ukuran: 60, benda: [], objek: [], munculPemain: [{ x: 0, z: 0 }], arahMuncul: 0, lilin: [], wilayah: 1, bagian: [], lorong: [],
  penghuni: [{ jenis: 'siTelinga', bagian: 0, patroli: [{ x: 0, z: -20 }, { x: 4, z: -20 }] }],
};
const dihuni = (jenis: 'rusaTanpaKulit' | 'perayapAkar'): Ruangan => ({ ...LAPANG, penghuni: [{ ...LAPANG.penghuni[0]!, jenis }] });
const SENDIRI: Ruangan = { ...RUANGAN_UJI, penghuni: RUANGAN_UJI.penghuni.slice(0, 1) };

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
      this.sim.langkah();
      for (const k of this.sim.ambilKejadian()) if (k.j === 'luka') this.terpukul.push(k.id);
      this.riwayat.push(this.sim.potret());
    }
    return this.sim.potret();
  }
}

const monster = (p: Potret) => p.monster[0]!;
const jarakMonster = (p: Potret, x: number, z: number) => Math.hypot(monster(p).x - x, monster(p).z - z);

describe('Si Telinga', () => {
  it('mendatangi sumber suara buatan', () => {
    const u = new Uji(LAPANG, { 1: [0, 0] });
    const akhir = u.jalan(8, { 1: { volume: 4 } });
    expect(u.riwayat.some((p) => monster(p).keadaan === 'curiga')).toBe(true);
    expect(monster(akhir).keadaan).toBe('mengejar');
    expect(u.terpukul).toContain(1);
  });

  it('buta: mengabaikan pemain yang berdiri diam di depannya', () => {
    const u = new Uji(LAPANG, { 1: [2, -17] });
    u.jalan(30);
    expect(new Set(u.riwayat.map((p) => monster(p).keadaan))).toEqual(new Set(['patroli']));
    expect(u.terpukul).toEqual([]);
  });

  it('monster yang tidak buta melihat pemain berdiri, tetapi melewatkan yang jongkok lebih jauh', () => {
    const berdiri = new Uji(dihuni('rusaTanpaKulit'), { 1: [12, -20] });
    berdiri.jalan(12);
    expect(berdiri.riwayat.some((p) => monster(p).keadaan === 'mengejar')).toBe(true);
    const jongkok = new Uji(dihuni('rusaTanpaKulit'), { 1: [12, -20] });
    jongkok.jalan(12, { 1: { jongkok: true } });
    expect(jongkok.riwayat.every((p) => monster(p).keadaan === 'patroli')).toBe(true);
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
    expect(monster(u.jalan(5)).keadaan).toBe('curiga');
    expect(monster(u.jalan(2)).keadaan).toBe('kembali');
    expect(u.riwayat.some((p) => monster(p).keadaan === 'mengejar')).toBe(false);
  });

  it('melewati kelima keadaan sampai kembali berpatroli', () => {
    const u = new Uji(LAPANG, { 1: [0, 0] });
    u.jalan(0.5, { 1: { jongkok: true } });
    u.jalan(2.5, { 1: { volume: 4, jongkok: true } });
    u.sim.hapus(1);
    u.jalan(40);
    const urutan = u.riwayat.map((p) => monster(p).keadaan).filter((k, i, a) => k !== a[i - 1]);
    expect(urutan).toEqual(['patroli', 'curiga', 'mengejar', 'mencari', 'kembali', 'patroli']);
    const lama = (k: string) => u.riwayat.filter((p) => monster(p).keadaan === k).length / 20;
    expect(lama('mencari')).toBeCloseTo(8, 0);
  });

  it('tidak menembus dinding di ruangan uji', () => {
    const u = new Uji(SENDIRI, { 1: [0, 12] });
    u.jalan(20, { 1: { volume: 4 } });
    expect(u.terpukul.length).toBeGreaterThan(0);
    for (const p of u.riwayat) expect(Math.max(Math.abs(monster(p).x), Math.abs(monster(p).z))).toBeLessThan(14);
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
    const baru = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI), { potret: lama, tim: u.sim.tim });
    const p = baru.potret();
    expect(p.pemain).toEqual(lama.pemain.map((q) => (expect.objectContaining({ id: q.id, x: q.x, z: q.z, nyawa: q.nyawa }))));
    expect(jarakMonster(p, monster(lama).x, monster(lama).z)).toBe(0);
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
    expect(balik.monster).toEqual([expect.objectContaining({ id: 1, jenis: 'siTelinga', keadaan: monster(p).keadaan, nyawa: monster(p).nyawa })]);
  });

  it('menolak paket rusak', () => {
    expect(bacaMasukan(new ArrayBuffer(0))).toBeNull();
    expect(bacaPotret(new ArrayBuffer(10))).toBeNull();
    const m = tulisMasukan([{ ...KOSONG, putar: Number.NaN }]);
    expect(bacaMasukan(m)).toBeNull();
    expect(bacaPotret(m)).toBeNull();
  });
});
