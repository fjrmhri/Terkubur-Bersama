import { describe, expect, it } from 'vitest';
import { KETAJAMAN } from '../../data/tampilan';
import { Ketajaman } from './ketajaman';

/** Menjalankan komputer buatan yang waktu per bingkainya bergantung pada resolusi. */
function jalankan(k: Ketajaman, detik: number, waktu: (skala: number) => number, sasaran = 60): void {
  for (let t = 0; t < detik; ) {
    const dt = Math.max(1 / sasaran, waktu(k.skala));
    k.catat(dt, sasaran);
    t += dt;
  }
}

describe('ketajaman gambar', () => {
  it('tetap penuh di komputer yang lancar', () => {
    const k = new Ketajaman();
    jalankan(k, 60, () => 0.009);
    expect(k.skala).toBe(1);
  });

  it('turun sampai lancar, lalu hampir tidak bolak-balik', () => {
    const k = new Ketajaman();
    // 40 FPS pada resolusi penuh, dan hampir semuanya beban menggambar titik.
    const waktu = (s: number) => 0.004 + 0.021 * s * s;
    jalankan(k, 30, waktu);
    expect(waktu(k.skala)).toBeLessThanOrEqual(1 / (60 * KETAJAMAN.berat));
    expect(k.skala).toBeGreaterThan(KETAJAMAN.min);
    let ganti = 0;
    let lalu = k.skala;
    jalankan(k, 300, (s) => {
      if (s !== lalu) ganti++;
      lalu = s;
      return waktu(s);
    });
    expect(ganti).toBeLessThan(12);
  });

  it('naik lagi setelah bebannya hilang', () => {
    const k = new Ketajaman();
    jalankan(k, 30, (s) => 0.03 * s * s);
    expect(k.skala).toBeLessThan(1);
    jalankan(k, 90, () => 0.008);
    expect(k.skala).toBe(1);
  });

  it('kembali tajam kalau penyebab lambatnya bukan resolusi', () => {
    const k = new Ketajaman();
    jalankan(k, 40, () => 0.03);
    expect(k.skala).toBe(1);
  });

  it('mengikuti kunci FPS, dan memberi tahu kalau resolusi terkecil belum cukup', () => {
    const k = new Ketajaman();
    jalankan(k, 30, (s) => 0.03 * s * s, 30);
    expect(k.skala).toBe(1);
    expect(k.kewalahan).toBe(false);
    jalankan(k, 60, (s) => 0.08 * s * s, 60);
    expect(k.kewalahan).toBe(true);
  });

  it('mengabaikan bingkai pertama setelah pindah dan tab yang disembunyikan', () => {
    const k = new Ketajaman();
    jalankan(k, KETAJAMAN.setelahPindah - 0.1, () => 0.05);
    for (let i = 0; i < 20; i++) k.catat(1);
    expect(k.skala).toBe(1);
  });
});
