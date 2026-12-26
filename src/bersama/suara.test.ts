import { describe, expect, it } from 'vitest';
import { hitungKalibrasi, jarakDariVolume, jarakLangkah, peredamJarak, suaraTerkeras } from './suara';

const bebas = () => false;

describe('peredam voice menurut jarak', () => {
  it('penuh di dekat dan nol mulai 20 meter', () => {
    expect(peredamJarak(0)).toBe(1);
    expect(peredamJarak(1.5)).toBe(1);
    expect(peredamJarak(20)).toBe(0);
    expect(peredamJarak(35)).toBe(0);
  });

  it('selalu mengecil dari 1,5 sampai 20 meter', () => {
    for (let j = 1.5; j < 20; j += 0.5) {
      expect(peredamJarak(j + 0.5)).toBeLessThan(peredamJarak(j));
    }
    expect(peredamJarak(19.5)).toBeGreaterThan(0);
  });
});

describe('jarak terdengar monster', () => {
  it('mengikuti tabel desain', () => {
    expect(jarakLangkah('diam')).toBe(0);
    expect(jarakLangkah('jongkok')).toBe(2);
    expect(jarakLangkah('jalan')).toBe(5);
    expect(jarakLangkah('lari')).toBe(12);
    expect(jarakDariVolume(0.25)).toBeCloseTo(4);
    expect(jarakDariVolume(1)).toBeCloseTo(10);
    expect(jarakDariVolume(4)).toBeCloseTo(24);
    expect(jarakDariVolume(50)).toBe(24);
  });

  it('hening di bawah ambang dan untuk nilai rusak', () => {
    expect(jarakDariVolume(0.05)).toBe(0);
    expect(jarakDariVolume(Number.NaN)).toBe(0);
  });

  it('dinding memotong jarak terdengar 40 persen', () => {
    const telinga = { x: 0, y: 0, z: 0 };
    const pada = (x: number) => [{ id: 1, x, y: 0, z: 0, jangkauan: 10 }];
    expect(suaraTerkeras(telinga, pada(9.9), bebas)?.id).toBe(1);
    expect(suaraTerkeras(telinga, pada(10.1), bebas)).toBeNull();
    expect(suaraTerkeras(telinga, pada(5.9), () => true)?.id).toBe(1);
    expect(suaraTerkeras(telinga, pada(6.1), () => true)).toBeNull();
  });

  it('memilih suara paling keras di tempat monster, bukan yang paling dekat', () => {
    const telinga = { x: 0, y: 0, z: 0 };
    const terpilih = suaraTerkeras(
      telinga,
      [
        { id: 1, x: 4, y: 0, z: 0, jangkauan: 5 },
        { id: 2, x: -8, y: 0, z: 0, jangkauan: 24 },
      ],
      bebas,
    );
    expect(terpilih?.id).toBe(2);
  });
});

describe('kalibrasi mikrofon', () => {
  const ulang = (n: number, jumlah = 30) => Array.from({ length: jumlah }, () => n);

  it('menyamakan mikrofon keras dan pelan', () => {
    for (const bicara of [0.02, 0.08, 0.3]) {
      const hasil = hitungKalibrasi(ulang(0.001), ulang(bicara))!;
      expect((bicara * hasil.penguatan) / 0.08).toBeCloseTo(1);
    }
  });

  it('menolak kalau tidak ada suara bicara', () => {
    expect(hitungKalibrasi(ulang(0.01), ulang(0.012))).toBeNull();
  });
});
