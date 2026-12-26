import type { Tanda } from './tanda';
import type { Ubahan } from './ubahan';

export interface DataWilayah {
  nama: string;
  /** Rentang level pemain yang disarankan. */
  level: readonly [number, number];
  suasana: string;
  /** Level senjata dasar di meja. */
  levelSenjata: number;
  /** Peluang Biasa, Langka, Epik, dan Legendaris. */
  peluangRarity: readonly [number, number, number, number];
  /** Ciri tetap: satu tanda dikuatkan dan satu kerugian untuk semua. */
  ciri: CiriWilayah | null;
}

export interface CiriWilayah {
  tanda: Tanda;
  untung: string;
  /** Berlaku untuk pemain yang tanda aktifnya sama. */
  ubah: Ubahan;
  kerugian: string;
  rugi: Ubahan;
}

/** Api musuh yang terbakar di Hutan Bangkai menjalar ke pemain yang terlalu dekat. */
export const API_MENYEBAR = { wilayah: 1, jarak: 1.4, damagePerDetik: 2 };

export const WILAYAH: Record<1 | 2 | 3 | 4 | 5, DataWilayah> = {
  1: { nama: 'Hutan Bangkai', level: [1, 5], suasana: 'Pohon mati, akar yang bergerak, kabut rendah', levelSenjata: 1, peluangRarity: [0.75, 0.22, 0.03, 0],
    ciri: { tanda: 'api', untung: 'Damage bakar +10%', ubah: { damageBakar: 0.1 }, kerugian: 'Api menjalar ke pemain yang terlalu dekat dengan musuh terbakar', rugi: {} },
  },
  2: { nama: 'Biara Tenggelam', level: [5, 10], suasana: 'Lorong batu setengah terendam, lilin, nyanyian jauh', levelSenjata: 3, peluangRarity: [0.55, 0.35, 0.09, 0.01],
    ciri: { tanda: 'cahaya', untung: 'Penyembuhan +10%', ubah: { sembuhBeri: 0.1 }, kerugian: 'Semua suara pemain terdengar 20% lebih jauh', rugi: { suara: 0.2 } },
  },
  3: { nama: 'Tambang Beku', level: [10, 15], suasana: 'Terowongan sempit, es, rel tua', levelSenjata: 5, peluangRarity: [0.35, 0.42, 0.19, 0.04],
    ciri: { tanda: 'es', untung: 'Efek memperlambat +10%', ubah: { kuatLambat: 0.1 }, kerugian: 'Biaya stamina +10%', rugi: { biayaStamina: 0.1 } },
  },
  4: { nama: 'Kota Abu', level: [15, 20], suasana: 'Reruntuhan kota, hujan jelaga, jendela menyala', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1],
    ciri: { tanda: 'bayangan', untung: 'Damage dari belakang +10%', ubah: { belakang: 0.1 }, kerugian: 'Penyembuhan yang diterima −10%', rugi: { sembuhTerima: -0.1 } },
  },
  5: { nama: 'Takhta Kosong', level: [20, 20], suasana: 'Ruang takhta yang berubah bentuk', levelSenjata: 7, peluangRarity: [0.2, 0.42, 0.28, 0.1],
    ciri: null,
  },
};
export type NomorWilayah = keyof typeof WILAYAH;
