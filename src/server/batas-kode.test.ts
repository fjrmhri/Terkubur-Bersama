import { describe, expect, it } from 'vitest';
import { kelompokAlamat, sedangDibatasi, tambahSalah, type CatatanSalah } from './batas-kode';

describe('batas percobaan kode salah', () => {
  it('menolak setelah 10 kali salah dalam satu menit, lalu membuka lagi', () => {
    let c: CatatanSalah | undefined;
    for (let i = 0; i < 10; i++) {
      expect(sedangDibatasi(c, 1_000 + i)).toBe(false);
      c = tambahSalah(c, 1_000 + i);
    }
    expect(sedangDibatasi(c, 2_000)).toBe(true);
    expect(sedangDibatasi(c, 60_999)).toBe(true);
    expect(sedangDibatasi(c, 61_000)).toBe(false);
    expect(tambahSalah(c, 61_000)).toEqual({ mulai: 61_000, jumlah: 1 });
  });

  it('mengelompokkan IPv6 per /64 dan membiarkan IPv4', () => {
    expect(kelompokAlamat('203.0.113.9')).toBe('203.0.113.9');
    expect(kelompokAlamat('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2');
    expect(kelompokAlamat('2001:0DB8:1::6')).toBe('2001:db8:1:0');
    expect(kelompokAlamat('::1')).toBe('0:0:0:0');
  });
});
