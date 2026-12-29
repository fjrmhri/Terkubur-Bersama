import type { IdBunyi } from '../../data/bunyi';
import { desir, gedebuk, geraman, KACA, remah } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, gergaji, goyah, pudar, rongga, saring, sinus, type Gelombang } from './sintesis';

/** Dawai yang digesek terlalu keras, sedikit sumbang satu sama lain. */
const gesekan = (f: number, lama: number, seed: number): Gelombang => {
  const g = goyah(11, seed);
  return rongga(gergaji((t) => f * (1 + 0.012 * g(t) + 0.035 * t), lama), [[900, 2, 1], [2_100, 3, 0.8], [3_600, 4, 0.4]]);
};

/** Satu suku kata bisikan: udara tanpa nada lewat mulut yang berubah bentuk. */
const suku = (lama: number, dari: number, ke: number, seed: number): Gelombang =>
  amplop(rongga(derau(lama, seed), [[(t) => dari + ((ke - dari) * t) / lama, 6, 1], [(t) => 2_300 - (500 * t) / lama, 7, 0.7]]), [0, 0], [lama * 0.25, 1], [lama, 0]);

export const RESEP_TEROR = {
  sergap: () => campur(1.3, ...[466, 494, 659, 698].map((f, i) => [amplop(gesekan(f, 1.2, 1_801 + i), [0, 0], [0.03, 1], [0.35, 0.5], [1.2, 0]), 0, 0.5] as const), [gedebuk(52, 0.6), 0, 1.3], [amplop(geraman(0.7, (t) => 230 - 120 * t, 0.2, 1_811), [0, 0], [0.05, 1], [0.7, 0]), 0.04, 0.7]),
  langkahIkut: () => campur(0.34, [gedebuk(74, 0.26), 0, 1], [remah(0.18, 1_000, 1_821), 0.03, 1], [amplop(saring(derau(0.3, 1_822), 'pita', 520, 0.9), [0, 0], [0.12, 1], [0.3, 0]), 0, 0.8]),
  bisikTelinga: () => campur(1.8, [suku(0.24, 600, 1_250, 1_831), 0, 1], [suku(0.32, 1_350, 700, 1_832), 0.27, 0.9], [suku(0.2, 520, 980, 1_833), 0.72, 1], [suku(0.6, 1_100, 480, 1_834), 0.94, 0.8], [amplop(saring(derau(1.7, 1_835), 'bawah', 500), [0, 0], [0.8, 1], [1.7, 0]), 0, 0.3]),
  /** Tekanan di telinga saat semua bunyi lain hilang. */
  sunyiMendadak: () => campur(3.2, [amplop(sinus((t) => 164 - 9 * t, 3.1), [0, 0], [0.5, 1], [3.1, 0]), 0, 0.7], [amplop(sinus((t) => 171 - 13 * t, 3.1), [0, 0], [0.9, 1], [3.1, 0]), 0, 0.6], [amplop(desir(0.5, 1_800, 160, 1_841), [0, 1], [0.5, 0]), 0, 1]),
  apiMeredup: () => campur(1.5, [desir(1.2, 1_300, 240, 1_851, 0.9), 0, 1.3], [remah(0.5, 2_800, 1_852), 0.1, 0.5], [amplop(saring(derau(1.4, 1_853), 'pita', 330, 2.5), [0, 0], [0.7, 1], [1.4, 0]), 0, 0.8]),
  ketukanJauh: () => campur(1.9, ...[0, 0.46, 0.92].map((t, i) => [campur(0.6, [gedebuk(96 - i * 5, 0.42), 0, 1.4], [pudar(saring(derak(0.2, 500, 0.005, 1_861 + i), 'pita', 700, 1.2), 0.001, 0.03), 0, 1.2]), t, 0.8 + i * 0.2] as const)),
  nadaSosok: () => campur(3.4, ...[415, 440, 622].map((f, i) => [amplop(gesekan(f, 3.2, 1_871 + i), [0, 0], [1.6, 1], [3.2, 0]), 0, 0.3] as const), [denting(1_245, 1.6, KACA), 0.2, 0.12]),
} as const satisfies Partial<Record<IdBunyi, () => Gelombang>>;
