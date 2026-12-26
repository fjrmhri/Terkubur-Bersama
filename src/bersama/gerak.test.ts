import { beforeAll, describe, expect, it } from 'vitest';
import { RUANGAN_UJI } from '../data/ruangan-uji';
import { dorong, Fisika, keadaanAwal, langkahGerak, type KeadaanGerak, type Masukan } from './gerak';

const DT = 1 / 30;
const KOSONG: Masukan = {
  nomor: 0, maju: 0, samping: 0, lari: false, jongkok: false, lompat: false, hindar: false, putar: 0, angguk: 0, volume: 0,
};
let fisika: Fisika;

beforeAll(async () => {
  await Fisika.siapkan();
  fisika = new Fisika(RUANGAN_UJI);
});

function jalankan(k: KeadaanGerak, m: Partial<Masukan>, detik: number): KeadaanGerak {
  for (let i = 0; i < Math.round(detik / DT); i++) k = langkahGerak(fisika, k, { ...KOSONG, ...m }, DT);
  return k;
}

const jarak = (a: KeadaanGerak, b: KeadaanGerak) => Math.hypot(a.x - b.x, a.z - b.z);

describe('gerak pemain', () => {
  it.each([
    ['jongkok', { maju: 1, jongkok: true }, 1.8],
    ['jalan', { maju: 1 }, 3.5],
    ['lari', { maju: 1, lari: true }, 6],
    ['serong', { maju: 1, samping: 1 }, 3.5],
  ])('%s sesuai kecepatan desain', (_nama, m, laju) => {
    const awal = keadaanAwal(0, 0, 12.5);
    expect(jarak(jalankan(awal, { ...m, putar: Math.PI / 2 }, 0.8), awal)).toBeCloseTo(laju * 0.8, 1);
  });

  it('menghindar sejauh 4 meter dan baru bisa diulang setelah 1 detik', () => {
    const awal = keadaanAwal(3, 0, 12.5);
    const satu = { ...KOSONG, hindar: true, samping: -1 };
    let k = langkahGerak(fisika, awal, satu, DT);
    expect(k.sisaHindar).toBeGreaterThan(0);
    k = jalankan(k, {}, 0.4);
    expect(jarak(k, awal)).toBeCloseTo(4, 1);
    const ditolak = langkahGerak(fisika, k, satu, DT);
    expect(ditolak.sisaHindar).toBe(0);
    k = jalankan(k, {}, 0.6);
    expect(langkahGerak(fisika, k, satu, DT).sisaHindar).toBeGreaterThan(0);
  });

  it('melompat lalu mendarat di lantai yang sama', () => {
    let k = langkahGerak(fisika, keadaanAwal(0, 0, 12.5), { ...KOSONG, lompat: true }, DT);
    let puncak = 0;
    for (let i = 0; i < 40; i++) {
      k = langkahGerak(fisika, k, KOSONG, DT);
      puncak = Math.max(puncak, k.y);
    }
    expect(puncak).toBeGreaterThan(0.6);
    expect(puncak).toBeLessThan(1);
    expect(k.menapak).toBe(true);
    expect(k.y).toBeCloseTo(0, 1);
  });

  it('dinding menahan pemain', () => {
    const k = jalankan(keadaanAwal(0, 0, 12), { maju: 1, putar: Math.PI, lari: true }, 3);
    expect(k.z).toBeLessThan(13.75);
  });

  it('balok rendah hanya bisa dilewati sambil jongkok, dan pemain tidak berdiri di bawahnya', () => {
    const awal = keadaanAwal(11, 0, -1.4);
    expect(jalankan(awal, { maju: 1 }, 2).z).toBeGreaterThan(-2.6);
    let k = jalankan(awal, { maju: 1, jongkok: true }, 0.9);
    expect(k.z).toBeLessThan(-2.6);
    k = jalankan(k, {}, 0.3);
    expect(k.jongkok).toBe(true);
    k = jalankan(k, { maju: 1 }, 1.5);
    expect(k.jongkok).toBe(false);
    expect(k.z).toBeLessThan(-3.7);
  });

  it('naik undakan makam tanpa melompat', () => {
    const k = jalankan(keadaanAwal(1.8, 0, 5), { maju: 1 }, 1);
    expect(k.y).toBeCloseTo(0.22, 1);
  });

  it('dorongan memindahkan pemain sekitar 4 meter', () => {
    const awal = keadaanAwal(3, 0, 12.5);
    const k = { ...awal };
    dorong(k, -1, 0);
    expect(jarak(jalankan(k, { maju: 1 }, 0.4), awal)).toBeCloseTo(4, 1);
  });

  it('masukan yang sama selalu menghasilkan posisi yang sama', () => {
    const lain = new Fisika(RUANGAN_UJI);
    let a = keadaanAwal(0, 0, 12);
    let b = keadaanAwal(0, 0, 12);
    for (let i = 0; i < 300; i++) {
      const m = { ...KOSONG, maju: 1, lari: i % 50 < 25, lompat: i % 40 === 0, hindar: i % 70 === 0, putar: Math.fround(i * 0.03) };
      a = langkahGerak(fisika, a, m, DT);
      b = langkahGerak(lain, b, m, DT);
    }
    expect(b).toEqual(a);
  });
});
