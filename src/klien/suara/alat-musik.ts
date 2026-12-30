import type { IdAlat } from '../../data/musik/bentuk';
import { tetesan } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, goyah, jenuh, nada, petik, pudar, rapikan, rongga, saring, sinus, type Gelombang } from './sintesis';

export interface DataAlat {
  /** Nada contoh menurut nomor MIDI. Nada lain memakai contoh terdekat yang diputar lebih cepat atau lambat. */
  contoh: readonly number[];
  bentuk: (f: number) => Gelombang;
  /** Naik dan lepasnya nada panjang, dalam detik. Alat pukul tidak dipotong. */
  naik?: number;
  lepas?: number;
  kuat: number;
}

export const frekuensi = (nadaMidi: number): number => 440 * 2 ** ((nadaMidi - 69) / 12);

const gesek = (f: number, cerah: number, getar: number, seed: number): Gelombang => {
  const g = goyah(6, seed);
  const lama = 7;
  const bunyi = nada((t) => f * (1 + getar * Math.min(1, t / 0.8) * Math.sin(t * 33 + g(t)) + 0.0016 * g(t * 1.7)), lama, (n) => (1 / n) * Math.exp(-n / cerah), 40);
  const busur = saring(derau(lama, seed + 1), 'pita', f * 4, 0.6);
  const badan = rongga(bunyi, [[190, 2.2, 1], [430, 2.6, 0.9], [980, 2.4, 0.6], [2_300, 2.5, 0.3]]);
  return campur(lama, [bunyi, 0, 0.45], [badan, 0, 1], [busur, 0, 0.12]);
};

const suaraManusia = (f: number, seed: number): Gelombang => {
  const lama = 7;
  const orang = [0, 1, 2, 3].map((i) => {
    const g = goyah(4.5 + i, seed + i);
    return [nada((t) => f * (1 + (i - 1.5) * 0.004 + 0.006 * Math.sin(t * (29 + i * 2)) + 0.003 * g(t)), lama, (n) => 1 / n ** 1.2, 30), 0, 0.4] as const;
  });
  return campur(lama, [rongga(campur(lama, ...orang), [[520, 5, 1], [880, 6, 0.7], [2_500, 7, 0.22]]), 0, 1], [saring(derau(lama, seed + 9), 'pita', 1_500, 1), 0, 0.03]);
};

const pipa = (f: number, seed: number): Gelombang => {
  const lama = 7;
  const g = goyah(2.2, seed);
  const satu = (kali: number, geser: number) => nada((t) => f * kali * (1 + geser + 0.0022 * g(t + kali)), lama, (n) => [1, 0.35, 0.42, 0.12, 0.2, 0.05, 0.1][n - 1] ?? 0, 7);
  return campur(lama, [satu(1, 0), 0, 0.7], [satu(2, 0.0015), 0, 0.32], [satu(3, -0.001), 0, 0.13], [satu(4, 0.002), 0, 0.1], [saring(derau(lama, seed + 1), 'pita', f * 5, 0.8), 0, 0.05]);
};

const dengung = (f: number, seed: number): Gelombang => {
  const lama = 7;
  const [g, h] = [goyah(0.7, seed), goyah(1.9, seed + 1)];
  const satu = (kali: number, geser: number) => sinus((t) => f * kali * (1 + geser + 0.003 * g(t + kali)), lama);
  const kaca = saring(derau(lama, seed + 2), 'pita', (t) => f * (6 + 1.5 * h(t)), 22);
  return campur(lama, [satu(1, 0), 0, 0.6], [satu(1, 0.006), 0, 0.5], [satu(2.01, -0.002), 0, 0.26], [satu(5.04, 0.003), 0, 0.07], [kaca, 0, 1.1]);
};

export const ALAT = {
  cello: { contoh: [33, 38, 45, 52, 59], bentuk: (f) => gesek(f, 11, 0.004, 801), naik: 0.35, lepas: 0.6, kuat: 0.5 },
  /** Gesekan pendek yang menggigit. */
  celloPendek: { contoh: [33, 38, 45, 52], bentuk: (f) => pudar(jenuh(gesek(f, 16, 0, 811).slice(0, 32_000) as Gelombang, 1.5), 0.012, 0.11), kuat: 0.5 },
  biola: { contoh: [55, 62, 69, 76], bentuk: (f) => gesek(f, 14, 0.007, 821), naik: 0.25, lepas: 0.5, kuat: 0.36 },
  paduan: { contoh: [45, 52, 59, 66], bentuk: (f) => suaraManusia(f, 831), naik: 0.9, lepas: 1.4, kuat: 0.4 },
  gitar: { contoh: [40, 47, 54, 61, 68], bentuk: (f) => rongga(petik(f, 3, 0.35, 841), [[110, 1.5, 1.2], [230, 1.6, 1], [900, 0.6, 1.2], [2_600, 1, 0.5]]), kuat: 0.5 },
  genderang: { contoh: [36], bentuk: (f) => campur(1.6, [pudar(jenuh(pudar(sinus((t) => f * (0.8 + 0.8 * Math.exp(-t * 22)), 1.6), 0.002, 0.3), 2.6), 0.001, 0.3), 0, 1.1], [pudar(saring(derau(0.4, 851), 'bawah', 500), 0.001, 0.03), 0, 0.9]), kuat: 0.8 },
  /** Detak rendah seperti jantung di bawah tanah. */
  detak: { contoh: [31], bentuk: (f) => pudar(jenuh(pudar(sinus((t) => f * (0.9 + 0.5 * Math.exp(-t * 30)), 0.7), 0.006, 0.14), 3), 0.004, 0.14), kuat: 0.7 },
  kayu: { contoh: [50], bentuk: () => campur(1.4, [amplop(rongga(derak(1.3, 90, 0.01, 861), [[540, 8, 1], [1_120, 9, 0.8], [1_840, 9, 0.4]]), [0, 0], [0.4, 1], [1.3, 0]), 0, 1]), kuat: 0.35 },
  lonceng: { contoh: [50, 62], bentuk: (f) => denting(f, 4, [[0.5, 0.5, 1.6], [1, 1, 1.2], [1.19, 0.5, 0.9], [1.5, 0.35, 0.7], [2, 0.45, 0.6], [2.74, 0.2, 0.3]]), kuat: 0.34 },
  /** Organ pipa yang kemasukan air: sedikit goyah, dengan desis udara. */
  organ: { contoh: [36, 43, 50, 57, 64], bentuk: (f) => pipa(f, 871), naik: 0.14, lepas: 0.6, kuat: 0.4 },
  tetes: { contoh: [74, 83], bentuk: (f) => tetesan(f, 1.1), kuat: 0.26 },
  /** Palu memukul besi: sebagian nadanya tidak selaras. */
  landasan: { contoh: [50, 57, 64], bentuk: (f) => campur(1.8, [denting(f, 1.8, [[1, 1, 0.5], [2.41, 0.7, 0.3], [3.9, 0.5, 0.2], [6.2, 0.3, 0.1]]), 0, 0.9], [pudar(saring(derau(0.2, 881), 'pita', 2_600, 0.8), 0.001, 0.02), 0, 0.7]), kuat: 0.36 },
  /** Es yang bergesek pelan sampai berdengung. */
  dengungEs: { contoh: [38, 45, 52, 59], bentuk: (f) => dengung(f, 891), naik: 1.4, lepas: 1.8, kuat: 0.34 },
  /** Bilah besi kecil yang dipetik silinder berputar. Sedikit sumbang karena silindernya hangus. */
  kotakMusik: { contoh: [69, 74, 81], bentuk: (f) => campur(2.2, [denting(f * 1.004, 2.2, [[1, 1, 0.7], [3.02, 0.3, 0.22], [6.1, 0.16, 0.09]]), 0, 1], [denting(f * 0.993, 2.2, [[1, 0.4, 0.5]]), 0.012, 0.6], [pudar(saring(derau(0.1, 901), 'pita', 3_400, 1.4), 0.001, 0.008), 0, 0.8]), kuat: 0.32 },
} as const satisfies Record<IdAlat, DataAlat>;

export const bentukAlat = (id: IdAlat, contoh: number): Gelombang => rapikan((ALAT[id] as DataAlat).bentuk(frekuensi(contoh)), 0.16);
