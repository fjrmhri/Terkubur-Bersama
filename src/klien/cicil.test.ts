import { expect, it } from 'vitest';
import { PERSIAPAN } from '../data/tampilan';
import { cicil, tuntaskan } from './cicil';

function* berat(hasil: number[], banyak: number, ms: number) {
  for (let i = 0; i < banyak; i++) {
    yield;
    const sampai = performance.now() + ms;
    while (performance.now() < sampai);
    hasil.push(i);
  }
}

it('mengerjakan semuanya berurutan, baik sekaligus maupun dicicil', async () => {
  const [a, b]: [number[], number[]] = [[], []];
  tuntaskan(berat(a, 50, 0));
  expect(await cicil(berat(b, 50, 0), () => true)).toBe(true);
  expect(b).toEqual(a);
  expect(a).toHaveLength(50);
});

it('pekerjaan lain mendapat giliran di tengah cicilan', async () => {
  const hasil: number[] = [];
  const saat: number[] = [];
  const pewaktu = setInterval(() => saat.push(hasil.length), 1);
  await cicil(berat(hasil, 30, PERSIAPAN.cicilan / 2), () => true);
  clearInterval(pewaktu);
  expect(saat.filter((n) => n > 0 && n < 30).length).toBeGreaterThan(3);
});

it('berhenti di tengah kalau dibatalkan', async () => {
  const hasil: number[] = [];
  expect(await cicil(berat(hasil, 30, 0), () => hasil.length < 5)).toBe(false);
  expect(hasil).toHaveLength(5);
});
