import type { IdBunyi } from '../../data/bunyi';
import { desir, gedebuk, geraman, LOGAM, LONCENG, remah, tetesan } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, goyah, jenuh, nada, pudar, rongga, saring, type Gelombang } from './sintesis';

/** Kecipak: gelembung yang pecah di dalam air. */
const kecipak = (lama: number, rapat: number, terang: number, seed: number): Gelombang =>
  campur(lama, [amplop(saring(derak(lama, rapat, 0.01, seed), 'bawah', (t) => terang * (1 - (t / lama) * 0.6), 2.2), [0, 1], [lama, 0]), 0, 1.5], [pudar(saring(derau(lama, seed + 1), 'pita', terang * 0.7, 0.7), 0.004, lama * 0.16), 0, 0.9]);

/** Beberapa orang bergumam bersama. */
const gumam = (lama: number, f: number, seed: number): Gelombang => {
  const suku = goyah(5.4, seed);
  const buka = goyah(3.1, seed + 1);
  const orang = [0.99, 1, 1.013, 0.5].map((k, i) => {
    const g = goyah(7 + i, seed + 2 + i);
    return [nada((t) => f * k * (1 + 0.012 * g(t)), lama, (n) => 1 / n ** 1.1, 26), 0, 0.4] as const;
  });
  const sumber = campur(lama, ...orang);
  const bunyi = rongga(sumber, [[(t) => 430 + 170 * buka(t), 5, 1], [(t) => 980 + 330 * buka(t + 3), 6, 0.6], [2_400, 7, 0.16]]);
  return bunyi.map((v, i) => v * (0.45 + 0.55 * Math.max(0, suku(i / 32_000) + 0.3)));
};

export const RESEP_BIARA = {
  langkahAir: () => campur(0.4, [gedebuk(96, 0.2), 0, 0.5], [kecipak(0.36, 260, 1_700, 1_001), 0, 1.2]),
  perutBergolak: () => campur(1.5, [jenuh(rongga(derak(1.4, (t) => 26 + 40 * Math.max(0, Math.sin(t * 7)), 0.03, 1_011), [[(t) => 150 + 90 * Math.sin(t * 9), 5, 1.4], [(t) => 340 + 160 * Math.sin(t * 6 + 1), 6, 1]]), 3), 0, 1.3], [amplop(geraman(1.2, (t) => 62 + 14 * Math.sin(t * 8), 0.12, 1_012, [[190, 4, 1], [420, 5, 0.6]]), [0, 0], [0.3, 1], [1.2, 0]), 0.1, 0.5]),
  muntah: () => campur(0.9, [amplop(geraman(0.7, (t) => 150 - 70 * t, 0.2, 1_021, [[360, 4, 1], [820, 5, 0.8], [1_900, 5, 0.3]]), [0, 0], [0.08, 1], [0.7, 0]), 0, 1], [kecipak(0.6, 340, 1_500, 1_022), 0.2, 1]),
  ledakBasah: () => campur(1.4, [gedebuk(52, 0.9), 0, 1.5], [kecipak(0.9, 620, 2_600, 1_031), 0, 1.6], [amplop(saring(derau(1.2, 1_032), 'atas', 2_300), [0, 0], [0.1, 0.5], [1.2, 0]), 0.1, 0.35]),
  bisikDoa: () => {
    const g = goyah(8.5, 1_041);
    const h = goyah(4, 1_042);
    const x = rongga(derau(1.9, 1_043), [[(t) => 1_150 + 420 * h(t), 6, 1], [(t) => 2_500 + 700 * h(t + 2), 7, 0.9], [(t) => 4_200 + 600 * g(t), 5, 0.4]]);
    return amplop(x.map((v, i) => v * Math.max(0, g(i / 32_000) + 0.35)), [0, 0], [0.3, 1], [1.5, 0.8], [1.9, 0]);
  },
  isap: () => campur(0.8, [amplop(rongga(derau(0.7, 1_051), [[(t) => 700 + 1_500 * t, 7, 1], [(t) => 1_700 + 1_900 * t, 8, 0.6]]), [0, 0], [0.5, 1], [0.6, 0.1], [0.7, 0]), 0, 1.6], [kecipak(0.24, 420, 1_400, 1_052), 0.52, 1.2]),
  merayapBasah: () => campur(0.5, [kecipak(0.45, 200, 1_100, 1_061), 0, 1], [desir(0.4, 300, 600, 1_062), 0, 0.5]),
  loncengKecil: () => campur(1.1, [denting(880, 1.1, LONCENG), 0, 0.5], [denting(905, 0.8, LONCENG), 0.09, 0.22], [gedebuk(88, 0.2), 0, 0.4]),
  loncengBesar: () => campur(3.2, [denting(138, 3.2, LONCENG), 0, 1], [denting(141, 2.6, LONCENG), 0.004, 0.4], [gedebuk(74, 0.4), 0, 0.7]),
  loncengPadam: () => campur(3.6, [denting(98, 3.6, LONCENG), 0, 1], [denting(117, 3, LONCENG), 0.02, 0.55], [desir(1.2, 2_400, 260, 1_071, 0.7), 0.35, 0.9]),
  loncengPecah: () => campur(2, [gedebuk(70, 0.5), 0, 1.4], ...[0, 0.03, 0.1, 0.19, 0.34, 0.52].map((t, i) => [denting(310 + i * 171, 0.8, LOGAM), t, 0.45 - i * 0.05] as const), [denting(147, 1.8, LONCENG), 0, 0.5], [remah(0.6, 2_400, 1_081), 0.02, 1.4]),
  airNaik: () => campur(1.3, [amplop(saring(derau(1.2, 1_091), 'bawah', (t) => 160 + 420 * t), [0, 0], [1.1, 1], [1.2, 0]), 0, 1.2], [amplop(saring(derak(1.2, (t) => 40 + 260 * t, 0.018, 1_092), 'bawah', (t) => 500 + 900 * t, 2), [0, 0.2], [1.1, 1], [1.2, 0]), 0, 1.6]),
  letusAir: () => campur(1.1, [gedebuk(64, 0.6), 0, 1.2], [kecipak(1, 760, 3_400, 1_101), 0, 1.8], [desir(0.7, 700, 2_800, 1_102, 0.6), 0, 0.8]),
  doaAbas: () => amplop(gumam(3.2, 98, 1_111), [0, 0], [0.5, 1], [2.5, 0.9], [3.2, 0]),
  raungAbas: () => campur(2.8, [amplop(geraman(2.4, (t) => 104 + 60 * Math.sin(Math.min(1, t * 1.2) * 2) - 16 * t, 0.07, 1_121, [[380, 4, 1.1], [840, 5, 1], [1_700, 5, 0.6], [3_000, 6, 0.3]]), [0, 0], [0.25, 1], [1.6, 0.85], [2.4, 0]), 0, 1], [amplop(gumam(2.4, 196, 1_122), [0, 0], [0.4, 0.8], [2.4, 0]), 0.1, 0.8], [denting(98, 2.6, LONCENG), 0, 0.35]),
  tetes: () => tetesan(930, 0.9),
  nyanyianJauh: () => amplop(saring(gumam(3.4, 147, 1_131), 'bawah', 900), [0, 0], [1.2, 1], [2.4, 0.8], [3.4, 0]),
} as const satisfies Partial<Record<IdBunyi, () => Gelombang>>;
