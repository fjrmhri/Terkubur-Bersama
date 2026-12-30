import { describe, expect, it } from 'vitest';
import { bacaKode, buatKode, HURUF_KODE } from './kode';
import { bolehMulai, pilihHost } from './pesan';
import { bersihkanChat, bersihkanNama } from './teks';

describe('kode tim', () => {
  it('memakai 8 karakter dari 32 pilihan berbeda', () => {
    expect(new Set(HURUF_KODE).size).toBe(32);
    const kode = buatKode(new Uint8Array([0, 31, 32, 255, 7, 8, 9, 10]));
    expect(kode).toHaveLength(8);
    expect(bacaKode(kode)).toBe(kode);
  });

  it('menerima huruf kecil dan pemisah, menolak bentuk lain', () => {
    expect(bacaKode(' abcd-2345 ')).toBe('ABCD2345');
    expect(bacaKode('ABCD234')).toBeNull();
    expect(bacaKode('ABCD2340')).toBeNull();
    expect(bacaKode('../../x')).toBeNull();
  });
});

describe('pembersih teks', () => {
  it('membuang karakter kendali dan membatasi panjang', () => {
    expect(bersihkanNama('  Budi\u0000\u202e  Anto ')).toBe('Budi Anto');
    expect(bersihkanNama('x'.repeat(50))).toHaveLength(16);
    expect(bersihkanChat('y'.repeat(500))).toHaveLength(200);
    expect(bersihkanNama({ toString: () => 'x' })).toBe('');
  });
});

describe('pemilihan host', () => {
  it('memilih pemain yang paling lama berada di room', () => {
    expect(pilihHost([{ id: 9, nama: 'a', tempat: 0, siap: false }, { id: 4, nama: 'b', tempat: 1, siap: false }])).toBe(4);
    expect(pilihHost([])).toBeNull();
  });

  it('hanya host yang bisa memulai, dan hanya setelah semua anggota lain siap', () => {
    const tim = (siap: boolean) => [{ id: 4, nama: 'a', tempat: 0, siap: false }, { id: 9, nama: 'b', tempat: 1, siap }];
    expect(bolehMulai(tim(false), 4)).toBe(false);
    expect(bolehMulai(tim(true), 4)).toBe(true);
    expect(bolehMulai(tim(true), 9)).toBe(false);
    expect(bolehMulai(tim(true).slice(0, 1), 4)).toBe(true);
  });
});
