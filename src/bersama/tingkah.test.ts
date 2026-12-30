import { describe, expect, it } from 'vitest';
import { catatanLucu, tambahTingkah, type HitunganTingkah } from './tingkah';

describe('catatan lucu', () => {
  it('menyebut pemain berbeda lebih dulu, paling banyak tiga, dan melewati angka yang terlalu kecil', () => {
    const semua: Record<string, HitunganTingkah> = {};
    tambahTingkah(semua, 'Sari', 'bising', 100);
    tambahTingkah(semua, 'Sari', 'gugur', 2);
    tambahTingkah(semua, 'Sari', 'luka', 90);
    tambahTingkah(semua, 'Budi', 'tebas', 150);
    tambahTingkah(semua, 'Budi', 'tebas', 151);
    tambahTingkah(semua, 'Budi', 'isyarat', 2);
    const teks = catatanLucu(semua);
    expect(teks).toHaveLength(3);
    expect(teks[0]).toContain('Sari paling berisik');
    expect(teks[1]).toContain('Budi paling rajin memukul: 301');
    expect(teks[2]).toContain('Sari paling betah di dalam tanah: gugur 2 kali');
  });

  it('kosong kalau tidak ada yang menonjol', () => {
    expect(catatanLucu({})).toEqual([]);
    expect(catatanLucu({ Sari: { luka: 3 } })).toEqual([]);
  });
});
