import type { IdMonster, Panggilan } from './monster';
import type { NomorWilayah } from './wilayah';

/** Satu kemampuan bos selain pukulan biasa. Semua waktu dalam detik dan jarak dalam meter. */
export type Mekanik =
  /** Akar mengikat pemain. Teman harus memotong akarnya. `sasaran` menurut jumlah pemain yang berdiri. */
  | { jenis: 'ikat'; awal: number; jeda: number; ancang: number; r: number; damage: number; sasaran: readonly [number, number, number, number] }
  /** Bahaya muncul dari tanah di tempat bunyi paling keras. */
  | { jenis: 'semburan'; awal: number; jeda: number; ancang: number; r: number; damage: number; banyak: number; wujud?: 'air' }
  | ({ jenis: 'panggil'; awal: number; jeda: number } & Panggilan)
  /** Gelombang bunyi dari badannya. `bungkam` menutup voice seluruh tim selama sekian detik. */
  | { jenis: 'teriak'; awal: number; jeda: number; ancang: number; r: number; damage: number; bungkam: number }
  /**
   * Semua lilin padam. Selama `lama` detik, siapa pun yang bunyinya terdengar lebih jauh dari `ambang` meter diserang.
   * Kalau semua diam, bos terhuyung selama `hadiah` detik.
   */
  | { jenis: 'padam'; awal: number; jeda: number; ancang: number; lama: number; ambang: number; r: number; damage: number; hadiah: number };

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
  kepalaBiara: {
    nama: 'Kepala Biara', julukan: 'Penjaga segel kedua', wilayah: 2, mini: false,
    petunjuk: 'Saat lonceng berdentang dan lilin padam, diam lima detik. Yang bersuara diseret ke air.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'padam', awal: 14, jeda: 34, ancang: 2.6, lama: 5, ambang: 3.2, r: 1.5, damage: 26, hadiah: 4 },
          { jenis: 'semburan', awal: 6, jeda: 11, ancang: 1.2, r: 1.8, damage: 24, banyak: 1, wujud: 'air' },
          { jenis: 'panggil', awal: 24, jeda: 36, monster: ['lintahDoa'], banyak: [1, 2, 2, 3], maks: 3 },
        ],
      },
      {
        mulai: 0.5, cepat: 1.35, kabar: 'Kepala Biara membuka tudungnya. Lonceng akan lebih sering berdentang.',
        mekanik: [
          { jenis: 'padam', awal: 8, jeda: 25, ancang: 2.2, lama: 5, ambang: 3.2, r: 1.6, damage: 30, hadiah: 4 },
          { jenis: 'semburan', awal: 5, jeda: 9, ancang: 1.15, r: 1.9, damage: 26, banyak: 2, wujud: 'air' },
          { jenis: 'panggil', awal: 18, jeda: 38, monster: ['lintahDoa', 'biarawanKembung'], banyak: [1, 2, 3, 3], maks: 4 },
        ],
      },
    ],
  },
  sisaKepalaBiara: {
    nama: 'Sisa Kepala Biara', julukan: 'Doa yang belum selesai', wilayah: 2, mini: true,
    petunjuk: 'Saat lonceng berdentang dan lilin padam, diam tiga detik.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'padam', awal: 10, jeda: 26, ancang: 2.6, lama: 3, ambang: 3.2, r: 1.5, damage: 22, hadiah: 3.5 },
          { jenis: 'semburan', awal: 6, jeda: 12, ancang: 1.2, r: 1.7, damage: 20, banyak: 1, wujud: 'air' },
          { jenis: 'panggil', awal: 18, jeda: 36, monster: ['lintahDoa'], banyak: [1, 2, 2, 3], maks: 3 },
        ],
      },
    ],
  },
  loncengBerjalan: {
    nama: 'Lonceng Berjalan', julukan: 'Yang memanggil umatnya', wilayah: 2, mini: true,
    petunjuk: 'Dentangnya terus memanggil gerombolan. Bidik loncengnya sampai hancur.',
    fase: [
      {
        mulai: 1,
        mekanik: [
          { jenis: 'panggil', awal: 4, jeda: 15, monster: ['lintahDoa', 'biarawanKembung'], banyak: [1, 2, 3, 3], maks: 5, perluLapis: true },
          { jenis: 'teriak', awal: 9, jeda: 17, ancang: 1.5, r: 6.5, damage: 18, bungkam: 0 },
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

export const PADAM = {
  /** Waktu untuk berhenti bersuara setelah lilin padam, dalam detik. */
  jedaAwal: 0.4,
  /** Peringatan singkat sebelum serangan mendarat, dan jeda antar serangan ke pemain yang sama. */
  ancang: 0.4,
  jedaSerang: 1.3,
};

/** Bos berhenti menyerang selama merapal, jadi pemain punya celah. */
export const LAMA_RAPAL_PANGGIL = 1.2;
/** Monster panggilan muncul minimal sejauh ini dari pemain. */
export const JARAK_PANGGIL = 6;
