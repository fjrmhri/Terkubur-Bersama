import type { Hasil } from './bahan';
import type { IdBangunan } from './markas';

export type GolonganBekal = 'potion' | 'makanan' | 'perkakas' | 'penangkal';

export interface DataBekal {
  nama: string;
  efek: string;
  golongan: GolonganBekal;
  resep: Hasil;
  /** Bangunan dan tingkat yang dibutuhkan untuk membuatnya. */
  buat: { di: IdBangunan; tingkat: 1 | 2 | 3 };
}

/** Barang yang dipakai dengan tombol 1 sampai 0. */
export const BEKAL = {
  potionNyawa: { nama: 'Potion Nyawa', efek: 'Memulihkan 35% nyawa', golongan: 'potion', resep: { herbal: 3 }, buat: { di: 'alkimia', tingkat: 1 } },
  potionSenyap: { nama: 'Potion Senyap', efek: 'Semua suaramu −50% selama 45 detik', golongan: 'potion', resep: { herbal: 4 }, buat: { di: 'alkimia', tingkat: 2 } },
  potionAmarah: { nama: 'Potion Amarah', efek: 'Damage +15% selama 60 detik', golongan: 'potion', resep: { herbal: 4, inti: 1 }, buat: { di: 'alkimia', tingkat: 3 } },
  penawar: { nama: 'Penawar', efek: 'Menghapus Racun dan Terkutuk', golongan: 'potion', resep: { herbal: 3 }, buat: { di: 'alkimia', tingkat: 1 } },
  rotiAsap: { nama: 'Roti Asap', efek: 'Memulihkan 40 stamina', golongan: 'makanan', resep: { makanan: 3 }, buat: { di: 'dapur', tingkat: 1 } },
  supTulang: { nama: 'Sup Tulang', efek: 'Batas stamina kembali penuh', golongan: 'makanan', resep: { makanan: 5, kulit: 1 }, buat: { di: 'dapur', tingkat: 2 } },
  kitReparasi: { nama: 'Kit Reparasi', efek: 'Memulihkan 20 durability armor', golongan: 'perkakas', resep: { kulit: 6, bijih: 5 }, buat: { di: 'bengkel', tingkat: 1 } },
  obor: { nama: 'Obor', efek: 'Jarak pandang 10 meter saat Gelap Total', golongan: 'penangkal', resep: { kayu: 4 }, buat: { di: 'bengkel', tingkat: 1 } },
  masker: { nama: 'Masker herbal', efek: 'Kebal Kabut Racun', golongan: 'penangkal', resep: { herbal: 4, kulit: 2 }, buat: { di: 'bengkel', tingkat: 1 } },
  sepatuBot: { nama: 'Sepatu bot', efek: 'Gerak normal dan tanpa jejak di Rawa Darah', golongan: 'penangkal', resep: { kulit: 6 }, buat: { di: 'bengkel', tingkat: 1 } },
  loncengPengalih: { nama: 'Lonceng pengalih', efek: 'Voice terdengar normal di antara Dinding Bertelinga', golongan: 'penangkal', resep: { bijih: 8 }, buat: { di: 'bengkel', tingkat: 1 } },
  minyakPelapis: { nama: 'Minyak pelapis', efek: 'Armor aus dengan kecepatan normal saat Karat', golongan: 'penangkal', resep: { herbal: 5, bijih: 3 }, buat: { di: 'bengkel', tingkat: 2 } },
  jubahBulu: { nama: 'Jubah bulu', efek: 'Stamina pulih normal saat Beku', golongan: 'penangkal', resep: { kulit: 8 }, buat: { di: 'bengkel', tingkat: 2 } },
  jimat: { nama: 'Jimat', efek: 'Siluet palsu Cermin Terkutuk tembus pandang', golongan: 'penangkal', resep: { inti: 3 }, buat: { di: 'bengkel', tingkat: 3 } },
} as const satisfies Record<string, DataBekal>;

export type IdBekal = keyof typeof BEKAL;
export const ID_BEKAL = Object.keys(BEKAL) as IdBekal[];
export const dataBekal = (id: IdBekal): DataBekal => BEKAL[id];

export const SLOT_BEKAL = { awal: 6, maks: 10 };

export const ANGKA_BEKAL = {
  potionNyawa: 0.35,
  potionAmarah: { damage: 0.15, lama: 60 },
  potionSenyap: { suara: -0.5, lama: 45 },
  rotiAsap: 40,
  kitReparasi: 20,
};

/** Potion yang efeknya bertahan sebentar. */
export const RAMUAN = ['potionAmarah', 'potionSenyap'] as const satisfies readonly IdBekal[];
export type Ramuan = (typeof RAMUAN)[number];
/** Harga di Pedagang dibanding biaya resepnya. */
export const PENGALI_PEDAGANG = 2;
export const UCAPAN_PEDAGANG = {
  sapa: ['Yang hidup selalu membayar lebih mahal.', 'Bahan dari bawah sini, untuk barang dari atas sana.', 'Lihat saja dulu. Aku tidak akan ke mana-mana.', 'Kalian yang pertama turun malam ini. Mungkin yang terakhir.'],
  beli: ['Pilihan yang bijak.', 'Semoga cukup sampai kalian naik lagi.', 'Timbangannya tidak pernah berbohong.', 'Ambil. Jangan ditoleh lagi.'],
  penuh: 'Tasmu sudah penuh. Kembalilah kalau sudah longgar.',
} as const;
