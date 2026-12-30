import type { Bahan, Hasil } from './bahan';
import type { NomorWilayah } from './wilayah';

export const JENIS_LOKASI = ['tempur', 'panen', 'zirah', 'elite', 'altar', 'pedagang', 'bos'] as const;
export type JenisLokasi = (typeof JENIS_LOKASI)[number];

export interface DataLokasi {
  nama: string;
  risiko: string;
  keterangan: string;
  hasil: Hasil;
  /** Banyak ruangan setelah Ruang Persenjataan. */
  ruangan: readonly [number, number];
  /** Peluang relatif muncul di peta. */
  bobot: number;
  /** Lapis paling awal lokasi ini boleh muncul. */
  mulaiLapis: number;
}

export const LOKASI: Record<JenisLokasi, DataLokasi> = {
  tempur: {
    nama: 'Dungeon Tempur', risiko: 'Sedang', keterangan: 'Kalahkan penjaga ruangan untuk membuka petinya.',
    hasil: { bijih: 30, kulit: 20, inti: 5 }, ruangan: [3, 5], bobot: 3, mulaiLapis: 1,
  },
  panen: {
    nama: 'Area Panen', risiko: 'Rendah', keterangan: 'Kumpulkan bahan. Gelombang monster datang setiap menit dan makin besar.',
    hasil: { kayu: 120, batu: 80, herbal: 12, makanan: 15 }, ruangan: [3, 3], bobot: 3, mulaiLapis: 2,
  },
  zirah: {
    nama: 'Gudang Zirah', risiko: 'Sedang', keterangan: 'Armor pasti ada di meja, dan kulit terbanyak tersimpan di sini.',
    hasil: { kulit: 30, inti: 4 }, ruangan: [3, 4], bobot: 2, mulaiLapis: 2,
  },
  elite: {
    nama: 'Dungeon Elite', risiko: 'Tinggi', keterangan: 'Ruangan terakhir terkunci sampai penjaganya mati. Senjata di mejanya, kalau ada, satu rarity lebih tinggi.',
    hasil: { bijih: 20, inti: 8, kristal: 2 }, ruangan: [3, 4], bobot: 2, mulaiLapis: 3,
  },
  altar: {
    nama: 'Altar Kebangkitan', risiko: 'Rendah', keterangan: 'Altarnya memulihkan nyawa seluruh tim, sekali saja.',
    hasil: {}, ruangan: [3, 3], bobot: 0, mulaiLapis: 2,
  },
  pedagang: {
    nama: 'Pedagang', risiko: 'Tidak ada', keterangan: 'Tukar bahan yang terkumpul dengan bekal. Tidak ada monster.',
    hasil: {}, ruangan: [1, 1], bobot: 1.5, mulaiLapis: 2,
  },
  bos: {
    nama: 'Bos', risiko: 'Sangat tinggi', keterangan: 'Penjaga segel wilayah ini.',
    hasil: { inti: 10, jantung: 1 }, ruangan: [1, 1], bobot: 0, mulaiLapis: 6,
  },
};

/** Selain dungeon pertama, armor hanya ada di sini. */
export const LOKASI_BERARMOR: readonly JenisLokasi[] = ['zirah', 'elite'];
export const LOKASI_BERANOMALI: readonly JenisLokasi[] = ['tempur', 'panen', 'zirah', 'elite'];

export const IMBALAN = {
  lokasi: { xp: 45, jiwa: 40 },
  bos: { xp: 100, jiwa: 100 },
  anomali: { kristal: 1, bahan: 0.25 },
};

/** Pengali hasil menurut wilayah. Takhta Kosong mengikuti wilayah 4. */
export const PENGALI_HASIL: Record<NomorWilayah, { utama: number; panen: number }> = {
  1: { utama: 1, panen: 1 },
  2: { utama: 1.8, panen: 1.3 },
  3: { utama: 2.8, panen: 1.7 },
  4: { utama: 3.9, panen: 2 },
  5: { utama: 3.9, panen: 2 },
};
export const BAHAN_UTAMA: readonly Bahan[] = ['bijih', 'kulit', 'inti'];
export const BAHAN_PANEN: readonly Bahan[] = ['kayu', 'batu', 'herbal', 'makanan'];

export const PETA = {
  /** Banyak dungeon sebelum bos. */
  lapis: 5,
  lapisTakhta: 3,
  lebar: 3,
  jenisSenjata: [2, 3],
  /** Meja senjata muncul lagi setelah sebanyak ini dungeon. */
  jedaSenjata: 2,
  /** Waktu memilih kartu dan cabang sebelum permainan memilihkan. */
  batasPilih: 60,
};

/** Monster yang tersisa sedikit di ruangan terkunci mendatangi pemain setelah `jeda` detik tanpa perburuan. */
export const PENJAGA_AKHIR = { banyak: 2, jeda: 12 };

export const JATAH_MONSTER = {
  awal: 6,
  tambahan: 2,
  maksHidup: 24,
  /** Area panen hanya punya sedikit penjaga di awal. */
  panen: 0.5,
  altar: 0.6,
};

export const GELOMBANG = { jeda: 60, awal: 4, tambahan: 2, jarakMin: 10 };

/** Senjata yang tersedia untuk melindungi atau membantu tim di dungeon pertama. */
export const SENJATA_PENDUKUNG = ['perisai', 'buku', 'lonceng'] as const;

/** Banyak titik panen untuk setiap bahan di satu Area panen. */
export const TITIK_PANEN: Partial<Record<Bahan, number>> = { kayu: 8, batu: 6, herbal: 4, makanan: 3 };
export const LAMA_PANEN = 2;
