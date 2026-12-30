export interface DataKostum {
  nama: string;
  /** Tempat memenangkannya. */
  dari: 'arena' | 'papanKapak';
  kain: number;
  pinggir: number;
  hiasan?: 'mahkota' | 'tanduk' | 'topi' | 'bulu' | 'rantai';
}

/** Kostum hanya mengubah tampilan. */
export const KOSTUM = {
  algojo: { nama: 'Jubah Algojo', dari: 'arena', kain: 0x2c1412, pinggir: 0x7a3428 },
  rajaPalsu: { nama: 'Raja Palsu', dari: 'arena', kain: 0x33264a, pinggir: 0xb08a3a, hiasan: 'mahkota' },
  pertapa: { nama: 'Pertapa Putih', dari: 'arena', kain: 0x7d7668, pinggir: 0xc9bfa8, hiasan: 'rantai' },
  pemburu: { nama: 'Pemburu Rusa', dari: 'papanKapak', kain: 0x3c3320, pinggir: 0x7a6238, hiasan: 'tanduk' },
  petani: { nama: 'Petani Makam', dari: 'papanKapak', kain: 0x4a4a2c, pinggir: 0x8a7b48, hiasan: 'topi' },
  gagak: { nama: 'Bulu Gagak', dari: 'papanKapak', kain: 0x14161c, pinggir: 0x39424f, hiasan: 'bulu' },
} as const satisfies Record<string, DataKostum>;
export type IdKostum = keyof typeof KOSTUM;
export const ID_KOSTUM = Object.keys(KOSTUM) as IdKostum[];
export const dataKostum = (id: IdKostum): DataKostum => KOSTUM[id];

/** Kemenangan pertama di satu tempat pasti berhadiah. Setelah itu memakai peluang ini sampai semuanya didapat. */
export const PELUANG_HADIAH = 0.35;

export const PANCING = { tungguMin: 3, tungguMaks: 9, jendela: 1.1, peluangHiasan: 0.12, /** Hiasan pertama dari kolam muncul setelah sebanyak ini. */ ikanPertama: 3 };
export const JENIS_IKAN = ['Lele rawa', 'Gabus bermata putih', 'Belut hitam', 'Mas berlumut'] as const;

export const KAPAK = {
  lemparan: 5,
  /** Jari-jari lingkaran dari tengah, dalam meter, beserta nilainya. */
  cincin: [{ r: 0.09, nilai: 10 }, { r: 0.22, nilai: 6 }, { r: 0.38, nilai: 3 }, { r: 0.55, nilai: 1 }],
  /** Nilai yang dianggap menang dari lima lemparan. */
  menang: 24,
  /** Tengah sasaran, setengah lebar papannya, dan garis lempar, dihitung dari tengah potongannya. */
  sasaran: { y: 1.45, z: -2.64, tepi: 0.85, garis: 1 },
  goyang: 0.03,
  jeda: 0.9,
  laju: 14,
  jatuh: 0.35,
};

export const DUEL = {
  /** Damage antar pemain dikalikan ini, supaya duel tidak selesai dalam dua pukulan. */
  damage: 0.45,
  hitungMundur: 3,
  batasDetik: 180,
  nyawaBoneka: 1500,
};
