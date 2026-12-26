export interface DataWilayah {
  nama: string;
  /** Rentang level pemain yang disarankan. */
  level: readonly [number, number];
  suasana: string;
  /** Level senjata dasar di meja. */
  levelSenjata: number;
  /** Peluang Biasa, Langka, Epik, dan Legendaris. */
  peluangRarity: readonly [number, number, number, number];
}

export const WILAYAH: Record<1 | 2 | 3 | 4 | 5, DataWilayah> = {
  1: { nama: 'Hutan Bangkai', level: [1, 5], suasana: 'Pohon mati, akar yang bergerak, kabut rendah', levelSenjata: 1, peluangRarity: [0.75, 0.22, 0.03, 0] },
  2: { nama: 'Biara Tenggelam', level: [5, 10], suasana: 'Lorong batu setengah terendam, lilin, nyanyian jauh', levelSenjata: 3, peluangRarity: [0.55, 0.35, 0.09, 0.01] },
  3: { nama: 'Tambang Beku', level: [10, 15], suasana: 'Terowongan sempit, es, rel tua', levelSenjata: 5, peluangRarity: [0.35, 0.42, 0.19, 0.04] },
  4: { nama: 'Kota Abu', level: [15, 20], suasana: 'Reruntuhan kota, hujan jelaga, jendela menyala', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1] },
  5: { nama: 'Takhta Kosong', level: [20, 20], suasana: 'Ruang takhta yang berubah bentuk', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1] },
};
export type NomorWilayah = keyof typeof WILAYAH;
