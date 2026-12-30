import { expect, it } from 'vitest';
import { sudutLayar } from './penunjuk-bunyi';

it('sudut di layar mengikuti arah pandang pemain', () => {
  // Arah pandang nol menghadap -z, dan putaran positif berarti menoleh ke kiri.
  expect(sudutLayar(0, -1, 0)).toBeCloseTo(0);
  expect(sudutLayar(1, 0, 0)).toBeCloseTo(Math.PI / 2);
  expect(sudutLayar(-1, 0, 0)).toBeCloseTo(-Math.PI / 2);
  expect(sudutLayar(-1, 0, Math.PI / 2)).toBeCloseTo(0);
  expect(Math.abs(sudutLayar(1, 0, Math.PI / 2))).toBeCloseTo(Math.PI);
});
