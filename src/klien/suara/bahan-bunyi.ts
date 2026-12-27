import { amplop, campur, derak, derau, gergaji, goyah, jenuh, pudar, rongga, saring, sinus, type Gelombang } from './sintesis';

export const LOGAM = [[1, 1, 0.5], [2.76, 0.6, 0.32], [5.4, 0.4, 0.2], [8.93, 0.25, 0.12], [13.3, 0.12, 0.07]] as const;
export const LONCENG = [[0.5, 0.5, 1.4], [1, 1, 1], [1.19, 0.55, 0.8], [1.5, 0.35, 0.6], [2, 0.5, 0.5], [2.74, 0.25, 0.3], [3.76, 0.15, 0.2]] as const;
export const KACA = [[1, 1, 0.25], [2.32, 0.7, 0.18], [4.25, 0.45, 0.12], [6.63, 0.3, 0.08]] as const;

/** Dentum rendah yang dijenuhkan, supaya nada atasnya terdengar juga di pengeras suara kecil. */
export const gedebuk = (f: number, lama: number): Gelombang => pudar(jenuh(pudar(sinus((t) => f * (0.6 + 0.9 * Math.exp(-t * 34)), lama), 0.002, lama * 0.3), 3.2), 0.001, lama * 0.3);
export const desir = (lama: number, dari: number, ke: number, seed: number, q = 1.4): Gelombang =>
  amplop(saring(derau(lama, seed), 'pita', (t) => dari * (ke / dari) ** (t / lama), q), [0, 0], [lama * 0.35, 1], [lama, 0]);
export const remah = (lama: number, f: number, seed: number): Gelombang => amplop(saring(derak(lama, 900, 0.003, seed), 'pita', f, 0.8), [0, 1], [lama, 0]);

/** Suara tenggorokan: gergaji kasar lewat rongga mulut yang berubah bentuk. */
export function geraman(lama: number, f: (t: number) => number, kasar: number, seed: number, mulut: readonly (readonly [number, number, number])[] = [[320, 3, 1], [720, 4, 0.7], [1_500, 5, 0.35]]): Gelombang {
  const g = goyah(34, seed);
  const pelan = goyah(5, seed + 1);
  const sumber = gergaji((t) => f(t) * (1 + g(t) * kasar + pelan(t) * 0.06), lama);
  return jenuh(campur(lama, [rongga(sumber, mulut), 0, 2.2], [rongga(derau(lama, seed + 2), mulut), 0, 0.9]), 1.6);
}

export const langkah = (f: number, renyah: number, seed: number) => (): Gelombang =>
  campur(0.26, [gedebuk(f, 0.22), 0, 0.9], [remah(0.13, renyah, seed), 0.004, 1.3], [pudar(saring(derau(0.2, seed + 1), 'bawah', 420), 0.002, 0.03), 0, 0.8]);

/** Tetes air: nada pendek yang naik, lalu dua pantulannya di dinding batu. */
export function tetesan(f: number, lama: number): Gelombang {
  const satu = pudar(sinus((t) => f * (0.72 + 0.5 * Math.min(1, t / 0.035)), lama), 0.001, 0.035);
  return campur(lama, [satu, 0, 1], [satu, 0.13, 0.3], [satu, 0.29, 0.16]);
}
