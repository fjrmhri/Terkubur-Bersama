import { describe, expect, it } from 'vitest';
import { namaKartu } from '../dunia/pengukur-gpu';
import { StatistikBingkai } from './statistik-bingkai';

describe('panel FPS', () => {
  it('menghitung FPS satu detik terakhir dan FPS terendah satu persen', () => {
    const s = new StatistikBingkai();
    expect(s.ringkas()).toBeNull();
    for (let i = 0; i < 300; i++) s.catat(i % 100 === 50 ? 0.05 : 1 / 60);
    for (let i = 0; i < 60; i++) s.catat(1 / 30);
    const r = s.ringkas()!;
    expect(r.fps).toBeCloseTo(30, 0);
    expect(r.ms).toBeCloseTo(33.3, 1);
    // Empat bingkai paling lambat dari 360: tiga yang 50 ms dan satu yang 33 ms.
    expect(r.terendah).toBeCloseTo(21.8, 1);
  });

  it('mengabaikan tab yang sempat disembunyikan', () => {
    const s = new StatistikBingkai();
    for (let i = 0; i < 120; i++) s.catat(1 / 60);
    s.catat(4);
    expect(s.ringkas()!.fps).toBeCloseTo(60, 0);
  });

  it('mengambil nama kartu grafis dari keterangan browser', () => {
    expect(namaKartu('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('Intel UHD Graphics 620');
    expect(namaKartu('ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU (0x000025A2) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('NVIDIA GeForce RTX 3050 Laptop GPU');
    expect(namaKartu('ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11-30.0.1)')).toBe('AMD Radeon Graphics');
    expect(namaKartu('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')).toBe('Apple M2');
    expect(namaKartu('Radeon R9 200 Series, or similar')).toBe('Radeon R9 200 Series');
  });
});
