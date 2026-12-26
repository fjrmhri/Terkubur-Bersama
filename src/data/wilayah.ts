export interface DataWilayah {
  nama: string;
  /** Level senjata dasar di meja. */
  levelSenjata: number;
  /** Peluang Biasa, Langka, Epik, dan Legendaris. */
  peluangRarity: readonly [number, number, number, number];
}

export const WILAYAH: Record<1 | 2 | 3 | 4 | 5, DataWilayah> = {
  1: { nama: 'Hutan Bangkai', levelSenjata: 1, peluangRarity: [0.75, 0.22, 0.03, 0] },
  2: { nama: 'Biara Tenggelam', levelSenjata: 3, peluangRarity: [0.55, 0.35, 0.09, 0.01] },
  3: { nama: 'Tambang Beku', levelSenjata: 5, peluangRarity: [0.35, 0.42, 0.19, 0.04] },
  4: { nama: 'Kota Abu', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1] },
  5: { nama: 'Takhta Kosong', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1] },
};
export type NomorWilayah = keyof typeof WILAYAH;
