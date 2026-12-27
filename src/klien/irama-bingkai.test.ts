import { describe, expect, it } from 'vitest';
import { IramaBingkai } from './irama-bingkai';

/** Menjalankan layar `hz` selama `detik`, lalu mengembalikan jeda antar bingkai yang digambar setelah kecepatannya dikenali. */
function jalankan(hz: number, kunci: number, detik = 6, goyang = 0): number[] {
  const irama = new IramaBingkai();
  const waktu: number[] = [];
  for (let i = 0; i < hz * detik; i++) {
    const t = (i * 1000) / hz + Math.sin(i * 7.3) * goyang;
    if (irama.boleh(t, kunci) && t > 2_000) waktu.push(t);
  }
  return waktu.slice(1).map((t, i) => t - waktu[i]!);
}
const fps = (jeda: number[]) => 1000 / (jeda.reduce((a, b) => a + b, 0) / jeda.length);
const ragam = (jeda: number[]) => Math.max(...jeda) - Math.min(...jeda);

describe('kunci FPS', () => {
  it('mengikuti layar tanpa melewatkan satu bingkai pun, juga di layar 59,94 dan 60,05 Hz', () => {
    for (const hz of [59.94, 60, 60.05, 75]) for (const kunci of [0, 60, 120]) {
      if (kunci === 60 && hz === 75) continue;
      expect(ragam(jalankan(hz, kunci, 40)), `${hz} ${kunci}`).toBeLessThan(1);
    }
  });

  it('membagi rata kalau kecepatan layar kelipatan kuncinya', () => {
    for (const [hz, kunci] of [[60, 30], [120, 60], [120, 30], [144, 144], [240, 120], [165, 30]] as const) {
      const j = jalankan(hz, kunci, 6, 0.4);
      expect(ragam(j), `${hz} ${kunci}`).toBeLessThan(2);
      expect(Math.abs(fps(j) / kunci - 1), `${hz} ${kunci}`).toBeLessThan(0.09);
    }
  });

  it('rata-ratanya tetap tepat walau tidak bisa dibagi rata', () => {
    for (const [hz, kunci] of [[144, 60], [144, 90], [75, 60], [165, 144]] as const) expect(Math.abs(fps(jalankan(hz, kunci)) - kunci), `${hz} ${kunci}`).toBeLessThan(2.5);
  });

  it('menandai kunci yang kurang mulus untuk layar ini', () => {
    const irama = new IramaBingkai();
    for (let i = 0; i < 200; i++) irama.boleh((i * 1000) / 144, 0);
    expect(irama.layar).toBeCloseTo(144, 0);
    expect([0, 30, 60, 90, 120, 144].filter((k) => irama.kurangMulus(k))).toEqual([60, 90, 120]);
  });
});
