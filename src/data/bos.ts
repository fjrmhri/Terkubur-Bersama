import type { IdMonster } from './monster';
import type { NomorWilayah } from './wilayah';

/** Satu kemampuan bos selain pukulan biasa. Semua waktu dalam detik dan jarak dalam meter. */
export type Mekanik =
  /** Akar mengikat pemain. Teman harus memotong akarnya. `sasaran` menurut jumlah pemain yang berdiri. */
  | { jenis: 'ikat'; awal: number; jeda: number; ancang: number; r: number; damage: number; sasaran: readonly [number, number, number, number] }
  /** Bahaya muncul dari tanah di tempat bunyi paling keras. */
  | { jenis: 'semburan'; awal: number; jeda: number; ancang: number; r: number; damage: number; banyak: number }
  | { jenis: 'panggil'; awal: number; jeda: number; monster: readonly IdMonster[]; banyak: readonly [number, number, number, number]; maks: number }
  /** Teriakan yang menutup voice seluruh tim. */
  | { jenis: 'teriak'; awal: number; jeda: number; ancang: number; r: number; damage: number; bungkam: number };

export type JenisMekanik = Mekanik['jenis'];

export interface FaseBos {
  /** Fase dimulai saat nyawa turun sampai bagian ini. */
  mulai: number;
  buta?: boolean;
  /** Pengali kecepatan gerak. */
  cepat?: number;
  kabar?: string;
  mekanik: readonly Mekanik[];
}

export interface DataBos {
  nama: string;
  julukan: string;
  wilayah: NomorWilayah;
  /** Tiruan yang muncul saat wilayah diulang. */
  mini: boolean;
  /** Petunjuk mekanik di peta. */
  petunjuk: string;
  fase: readonly FaseBos[];
}

export const BOS = {
  ibuAkar: {
    nama: 'Ibu Akar', julukan: 'Penjaga segel pertama', wilayah: 1, mini: false,
    petunjuk: 'Akarnya mengikat, jadi potong ikatan temanmu. Setelah lemah ia buta dan mengejar suara.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'ikat', awal: 5, jeda: 14, ancang: 1.3, r: 1.3, damage: 8, sasaran: [1, 1, 2, 2] },
          { jenis: 'panggil', awal: 12, jeda: 26, monster: ['perayapAkar'], banyak: [1, 3, 4, 5], maks: 6 },
        ],
      },
      {
        mulai: 0.5, buta: true, cepat: 1.75, kabar: 'Ibu Akar mencabut matanya sendiri. Sekarang ia mengejar suara.',
        mekanik: [
          { jenis: 'semburan', awal: 4, jeda: 8, ancang: 1.2, r: 1.8, damage: 22, banyak: 1 },
          { jenis: 'panggil', awal: 16, jeda: 34, monster: ['perayapAkar'], banyak: [1, 2, 3, 4], maks: 5 },
        ],
      },
    ],
  },
  sisaIbuAkar: {
    nama: 'Sisa Ibu Akar', julukan: 'Tunggul yang masih mengingat', wilayah: 1, mini: true,
    petunjuk: 'Akarnya mengikat, jadi potong ikatan temanmu.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'ikat', awal: 5, jeda: 13, ancang: 1.3, r: 1.3, damage: 8, sasaran: [1, 1, 2, 2] },
          { jenis: 'panggil', awal: 14, jeda: 32, monster: ['perayapAkar'], banyak: [1, 2, 3, 4], maks: 4 },
        ],
      },
    ],
  },
  telingaRaksasa: {
    nama: 'Telinga Raksasa', julukan: 'Yang mendengar seluruh hutan', wilayah: 1, mini: true,
    petunjuk: 'Teriakannya menutup voice tim. Pakai isyarat atau chat.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'teriak', awal: 6, jeda: 18, ancang: 1.4, r: 7, damage: 14, bungkam: 7 },
          { jenis: 'panggil', awal: 13, jeda: 36, monster: ['perayapAkar'], banyak: [1, 2, 2, 3], maks: 4 },
        ],
      },
    ],
  },
} as const satisfies Record<string, DataBos>;

export type IdBos = keyof typeof BOS;
export const ID_BOS = Object.keys(BOS) as IdBos[];
export const dataBos = (id: IdBos): DataBos => BOS[id];
export const adalahBos = (id: IdMonster): id is IdBos => id in BOS;

export const bosAsli = (wilayah: NomorWilayah): IdBos => ID_BOS.find((b) => dataBos(b).wilayah === wilayah && !dataBos(b).mini)!;
export const bosMini = (wilayah: NomorWilayah): IdBos[] => ID_BOS.filter((b) => dataBos(b).wilayah === wilayah && dataBos(b).mini);

/** Serpihan Jantung dari mini boss setiap wilayah. */
export const SERPIHAN_MINI: Record<NomorWilayah, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4 };

export const IKATAN = {
  /** Pemain yang terikat sulit memotong akarnya sendiri selama ada teman yang bisa menolong. */
  potongSendiri: 0.2,
  nyawaPerDetik: -3,
};

/** Pengali damage bos untuk tim berisi 1 sampai 4 pemain. Pemain solo tidak punya teman yang menyembuhkan atau memancing. */
export const KALI_DAMAGE_BOS = [0.65, 0.85, 1, 1] as const;
/** Pengali nyawa bos menurut jumlah pemain, sedikit di atas monster biasa karena seluruh tim memukul satu sasaran. */
export const KALI_NYAWA_BOS = [1, 1.6, 2.5, 3.5] as const;

/** Bos berhenti menyerang selama merapal, jadi pemain punya celah. */
export const LAMA_RAPAL_PANGGIL = 1.2;
/** Monster panggilan muncul minimal sejauh ini dari pemain. */
export const JARAK_PANGGIL = 6;
