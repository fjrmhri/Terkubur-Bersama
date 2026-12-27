import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { Fisika } from '../../src/bersama/gerak';
import type { NomorWilayah } from '../../src/data/wilayah';
import { ukurWilayah, type Bagian } from './pengukuran';

const FOLDER = 'dist/seimbang';
const { WILAYAH, BAGIAN, SEED_AWAL } = process.env;

test('mengukur', { timeout: 600_000 }, async () => {
  await Fisika.siapkan();
  const hasil = ukurWilayah(Number(WILAYAH) as NomorWilayah, BAGIAN as Bagian, Number(SEED_AWAL ?? 1));
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(`${FOLDER}/${WILAYAH}-${BAGIAN}.json`, JSON.stringify(hasil));
  expect(hasil.length).toBeGreaterThan(0);
});
