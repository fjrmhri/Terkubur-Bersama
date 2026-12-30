import { defineConfig } from 'vitest/config';

/** Setiap bagian diukur di proses sendiri supaya berjalan bersamaan. Yang paling lama didahulukan. */
const BAGIAN = ['sendiri', 'teman', 'regu'].flatMap((bagian) => [4, 3, 2, 1].map((wilayah) => ({ bagian, wilayah })));

export default defineConfig({
  test: {
    maxWorkers: 4,
    projects: BAGIAN.map(({ bagian, wilayah }) => ({
      test: { name: `${bagian} wilayah ${wilayah}`, include: ['uji/seimbang/*.ukur.ts'], env: { WILAYAH: String(wilayah), BAGIAN: bagian } },
    })),
  },
});
