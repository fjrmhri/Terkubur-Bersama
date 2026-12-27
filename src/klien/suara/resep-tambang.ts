import type { IdBunyi } from '../../data/bunyi';
import { desir, gedebuk, geraman, KACA, LOGAM, remah } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, goyah, jenuh, nada, pudar, rongga, saring, type Gelombang } from './sintesis';

/** Es yang retak: beberapa letupan pendek yang nadanya melompat turun. */
const retak = (lama: number, banyak: number, terang: number, seed: number): Gelombang =>
  campur(lama, ...Array.from({ length: banyak }, (_, i) => {
    const t = (i / banyak) ** 1.4 * lama * 0.7;
    return [pudar(saring(derau(0.16, seed + i), 'pita', (s) => terang * (1 - i / banyak / 2) * Math.exp(-s * 9), 5), 0.001, 0.028), t, 1.4 - i / banyak / 1.5] as const;
  }), [remah(lama * 0.8, terang * 1.3, seed + 40), 0, 0.6]);

/** Bongkahan batu yang jatuh beruntun. */
const guguran = (lama: number, banyak: number, seed: number): Gelombang => {
  const g = goyah(9, seed);
  return campur(lama, ...Array.from({ length: banyak }, (_, i) => [gedebuk(48 + 34 * Math.abs(g(i * 0.7)), 0.34), (i / banyak) ** 1.5 * (lama - 0.4), 1.2 - i / banyak] as const));
};

/** Peluit kecil dengan biji di dalamnya. */
const tiupan = (lama: number, f: number, seed: number): Gelombang =>
  amplop(campur(lama, [nada((t) => f * (1 + 0.035 * Math.sign(Math.sin(t * 210)) - 0.05 * Math.exp(-t * 40)), lama, (n) => [1, 0.3, 0.12][n - 1] ?? 0, 3), 0, 0.7], [saring(derau(lama, seed), 'pita', f, 9), 0, 1]), [0, 0], [0.02, 1], [lama * 0.8, 0.85], [lama, 0]);

const besiKayu = (f: number): Gelombang => campur(0.9, [denting(f, 0.9, LOGAM), 0, 0.45], [gedebuk(120, 0.14), 0, 0.9], [remah(0.2, 2_600, 1_301), 0.005, 0.9]);

export const RESEP_TAMBANG = {
  langkahEs: () => campur(0.3, [gedebuk(104, 0.18), 0, 0.7], [remah(0.16, 3_300, 1_201), 0.004, 1.3], [saring(derak(0.14, 260, 0.006, 1_202), 'pita', 1_700, 1.4), 0.01, 0.9]),
  esRetak: () => retak(1, 7, 2_700, 1_211),
  esPecah: () => campur(1.6, [retak(0.9, 12, 3_100, 1_221), 0, 1.2], [gedebuk(66, 0.4), 0, 1.1], ...[0.04, 0.09, 0.17, 0.26, 0.41, 0.6].map((t, i) => [denting(1_250 + ((i * 431) % 1_400), 0.6, KACA), t, 0.32 - i * 0.03] as const)),
  beliung: () => campur(1.2, [desir(0.3, 320, 1_200, 1_231), 0, 0.8], [besiKayu(620), 0.24, 1]),
  galiBawah: () => {
    const g = goyah(11, 1_241);
    const x = saring(derak(1.1, (t) => 60 + 70 * Math.abs(g(t)), 0.012, 1_242), 'bawah', 520, 1.6);
    return amplop(campur(1.1, [jenuh(x, 2.4), 0, 1.4], [saring(derau(1.1, 1_243), 'bawah', 150), 0, 1.1]), [0, 0], [0.2, 1], [0.8, 0.8], [1.1, 0]);
  },
  gigitBesi: () => campur(0.7, [amplop(rongga(derak(0.35, 130, 0.006, 1_251), [[1_300, 6, 1], [2_900, 7, 0.7]]), [0, 0.3], [0.3, 1], [0.35, 0]), 0, 1.4], [denting(940, 0.4, LOGAM), 0.34, 0.55], [gedebuk(150, 0.12), 0.34, 0.9]),
  peluit: () => campur(0.75, [tiupan(0.16, 2_350, 1_261), 0, 1], [tiupan(0.4, 2_420, 1_262), 0.24, 1]),
  cambuk: () => campur(1, [desir(0.42, 260, 2_400, 1_271), 0, 1], ...[0.04, 0.12, 0.2, 0.27, 0.33].map((t, i) => [denting(1_050 + ((i * 317) % 700), 0.18, LOGAM), t, 0.16] as const), [pudar(saring(derau(0.2, 1_272), 'atas', 1_500), 0.001, 0.02), 0.42, 2.2], [denting(780, 0.5, LOGAM), 0.42, 0.4]),
  lantaiRetak: () => campur(1.3, [amplop(jenuh(saring(derak(1.2, (t) => 30 + 150 * t, 0.02, 1_281), 'bawah', (t) => 420 + 700 * t, 1.6), 2), [0, 0.2], [1.1, 1], [1.2, 0]), 0, 1.4], [amplop(saring(derau(1.2, 1_282), 'bawah', 130), [0, 0], [1.1, 1], [1.2, 0]), 0, 1.2]),
  atapRetak: () => campur(2.6, [retak(1.8, 11, 900, 1_291), 0, 1.6], [guguran(2.4, 7, 1_292), 0.1, 0.7], [amplop(saring(derau(2.6, 1_293), 'bawah', 120), [0, 0], [1.2, 1], [2.6, 0]), 0, 1.1]),
  atapRuntuh: () => campur(2.9, [guguran(2.5, 16, 1_311), 0, 1.3], [amplop(saring(derau(2.8, 1_312), 'bawah', (t) => 900 * Math.exp(-t * 1.1) + 120), [0, 1], [0.6, 0.8], [2.8, 0]), 0, 1.5], [remah(2, 1_900, 1_313), 0, 1.6]),
  raungPenggali: () => campur(2.6, [amplop(geraman(2.2, (t) => 78 + 44 * Math.sin(Math.min(1, t * 1.4) * 2.2) - 9 * t, 0.16, 1_321, [[260, 3, 1.2], [610, 4, 1], [1_250, 5, 0.5], [2_300, 6, 0.25]]), [0, 0], [0.16, 1], [1.5, 0.9], [2.2, 0]), 0, 1], [remah(1.6, 1_300, 1_322), 0.1, 0.8], [denting(196, 2.4, LOGAM), 0, 0.2]),
  beliungJauh: () => campur(3.2, ...[0, 0.92, 1.86].map((t, i) => [saring(besiKayu(540 + i * 14), 'bawah', 1_300), t, 1 - i * 0.2] as const)),
} as const satisfies Partial<Record<IdBunyi, () => Gelombang>>;
