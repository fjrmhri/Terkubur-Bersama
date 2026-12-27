import type { IdBunyi } from '../../data/bunyi';
import { desir, gedebuk, geraman, LOGAM, LONCENG, remah } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, goyah, jenuh, pudar, rongga, saring, sinus, type Gelombang } from './sintesis';

/** Mulut besar yang penuh tanah. */
const MULUT_RAJA = [[210, 3, 1], [520, 4, 0.8], [1_150, 5, 0.3]] as const;

/** Tanah kering yang berjatuhan dari jubah dan kerongkongannya. */
const tanahJatuh = (lama: number, seed: number): Gelombang => amplop(saring(derak(lama, (t) => 420 * (1 - t / lama) + 40, 0.005, seed), 'pita', 820, 0.9), [0, 0.6], [lama * 0.2, 1], [lama, 0]);

const suaraRaja = (lama: number, f: number, naik: number, seed: number): Gelombang => {
  const g = goyah(6, seed);
  return amplop(geraman(lama, (t) => f * (1 + naik * Math.sin(Math.min(1, t / lama) * 2.6) + 0.06 * g(t)), 0.2, seed + 3, MULUT_RAJA), [0, 0], [lama * 0.14, 1], [lama * 0.65, 0.8], [lama, 0]);
};

/** Batu besar yang bergeser di atas batu. */
const geseran = (lama: number, f: number, seed: number): Gelombang => {
  const g = goyah(10, seed);
  return amplop(campur(lama, [jenuh(saring(derau(lama, seed + 1), 'pita', (t) => f * (1 + 0.25 * g(t)), 2.2), 3), 0, 1], [saring(derak(lama, (t) => 60 + 50 * Math.abs(g(t)), 0.012, seed + 2), 'pita', f * 3, 1.2), 0, 1.3]), [0, 0], [lama * 0.2, 1], [lama * 0.85, 0.7], [lama, 0]);
};

const detakan = (f: number): Gelombang => campur(0.75, [gedebuk(f, 0.3), 0, 1.2], [gedebuk(f * 0.86, 0.34), 0.26, 0.85], [pudar(saring(derau(0.2, 1_601), 'bawah', 240), 0.004, 0.05), 0, 0.5]);

export const RESEP_TAKHTA = {
  langkahMarmer: () => campur(0.42, [gedebuk(128, 0.12), 0, 0.7], [denting(980, 0.3, LOGAM), 0.002, 0.07], [pudar(saring(derau(0.12, 1_611), 'pita', 1_900, 1.2), 0.002, 0.018), 0, 1.5], [remah(0.2, 2_600, 1_612), 0.03, 0.25]),
  /** Napas yang ditarik lewat tanah, lalu tanahnya jatuh lagi. */
  napasKubur: () => campur(2.7, [amplop(rongga(derau(1.5, 1_621), [[(t) => 260 + 260 * t, 3, 1], [900, 4, 0.35]]), [0, 0], [1.1, 1], [1.5, 0]), 0, 1.3], [suaraRaja(1.2, 44, 0.12, 1_623), 1.35, 0.9], [tanahJatuh(1, 1_629), 1.6, 0.7]),
  raungRaja: () => campur(3.2, [suaraRaja(2.8, 62, 0.5, 1_631), 0, 1], [suaraRaja(2.6, 93, 0.42, 1_641), 0.06, 0.55], [gedebuk(38, 0.9), 0.02, 1], [tanahJatuh(1.6, 1_651), 1.1, 0.8], [amplop(saring(derau(2.8, 1_652), 'bawah', 260), [0, 0], [0.4, 1], [2.8, 0]), 0, 0.7]),
  langkahRaja: () => campur(0.9, [gedebuk(46, 0.5), 0, 1.3], [denting(190, 0.6, LOGAM), 0.03, 0.18], [tanahJatuh(0.6, 1_661), 0.08, 0.6]),
  sekopAyun: () => campur(1.6, [desir(0.75, 130, 1_050, 1_671, 1.2), 0.18, 1.5], [denting(236, 1, LOGAM), 0.9, 0.5], [gedebuk(50, 0.5), 0.9, 1.4], [tanahJatuh(0.6, 1_672), 0.92, 0.9]),
  /** Dinding balairung bergeser menjadi tempat lain. */
  dindingGeser: () => campur(3.6, [geseran(2.6, 150, 1_681), 0, 1.2], [geseran(2.2, 96, 1_691), 0.4, 1], [gedebuk(34, 1.1), 2.3, 1.5], [denting(73.4, 2.4, LONCENG), 1.1, 0.35], [amplop(sinus((t) => 58 - 9 * t, 3), [0, 0], [1.6, 1], [3, 0]), 0.1, 0.5]),
  detakRaja: () => detakan(47),
  /** Genderang pemakaman dari ruangan yang tidak pernah ditemukan. */
  genderangJauh: () => campur(3.4, ...[0, 1.1, 1.65, 2.2].map((t, i) => [saring(campur(1.1, [gedebuk(56, 0.6), 0, 1], [pudar(saring(derau(0.5, 1_701 + i), 'pita', 190, 1.6), 0.01, 0.12), 0, 0.7]), 'bawah', 420), t, [1, 0.6, 0.6, 0.95][i]!] as const)),
} as const satisfies Partial<Record<IdBunyi, () => Gelombang>>;
