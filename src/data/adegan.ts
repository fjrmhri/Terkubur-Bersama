import type { NomorWilayah } from './wilayah';

export const JENIS_ADEGAN = ['pembukaan', 'wilayah', 'bos', 'segel', 'kalah'] as const;
export type JenisAdegan = (typeof JENIS_ADEGAN)[number];

/** Lama setiap cutscene dalam detik. */
export const LAMA_ADEGAN: Record<JenisAdegan, number> = { pembukaan: 45, wilayah: 10, bos: 8, segel: 20, kalah: 5 };

export interface Narasi {
  /** Detik mulai tampil. Bertahan sampai narasi berikutnya. */
  di: number;
  teks: string;
}

const PEMBUKAAN: Narasi[] = [
  { di: 1, teks: 'Dulu ada raja yang tidak mau mati.' },
  { di: 7, teks: 'Ia mengikat napasnya pada tanah, dan tanah itu mulai membusuk.' },
  { di: 14, teks: 'Maka para penggali dipanggil. Kalian ada di antara mereka.' },
  { di: 21, teks: 'Kalian menguburnya hidup-hidup, di bawah lima wilayah dan empat segel.' },
  { di: 29, teks: 'Tetapi kutukannya ikut terkubur bersama kalian.' },
  { di: 36, teks: 'Sekarang kalian terbangun di liang yang sama.' },
  { di: 41, teks: 'Turunlah. Selesaikan yang dulu kalian mulai.' },
];

const MASUK: Partial<Record<NomorWilayah, Narasi[]>> = {
  1: [
    { di: 0.5, teks: 'Hutan Bangkai' },
    { di: 4, teks: 'Akarnya tumbuh dari mereka yang dikubur di sini.' },
  ],
  2: [
    { di: 0.5, teks: 'Biara Tenggelam' },
    { di: 4, teks: 'Airnya sudah setinggi altar. Doanya belum juga berhenti.' },
  ],
  3: [
    { di: 0.5, teks: 'Tambang Beku' },
    { di: 4, teks: 'Mereka masih menggali. Tidak ada yang menyuruh mereka berhenti.' },
  ],
  4: [
    { di: 0.5, teks: 'Kota Abu' },
    { di: 4, teks: 'Jendelanya masih menyala. Penghuninya masih ingin ditemani.' },
  ],
};

const SEGEL: Partial<Record<NomorWilayah, Narasi[]>> = {
  1: [
    { di: 0.5, teks: 'Segel pertama terbuka.' },
    { di: 4, teks: 'Kalian ingat wajahnya. Raja itu dulu menanam pohon untuk setiap anak yang lahir.' },
    { di: 11, teks: 'Lalu anaknya sendiri mati, dan ia menyuruh hutan itu mengembalikannya.' },
    { di: 16, teks: 'Hutan menurut. Itulah awal mulanya.' },
  ],
  2: [
    { di: 0.5, teks: 'Segel kedua terbuka.' },
    { di: 4, teks: 'Anak itu pulang, tetapi tidak bersuara. Raja menyuruh para biarawan berdoa siang dan malam.' },
    { di: 11, teks: 'Sesuatu menjawab doa mereka. Bukan anaknya.' },
    { di: 16, teks: 'Mereka ingin berhenti. Raja mengunci pintunya, lalu mengalirkan sungai ke dalam.' },
  ],
  3: [
    { di: 0.5, teks: 'Segel ketiga terbuka.' },
    { di: 4, teks: 'Raja ingin melihat yang menjawab itu. Ia menyuruh rakyatnya menggali sampai tangan mereka membeku.' },
    { di: 11, teks: 'Di dasar tambang ada jantung yang masih berdetak.' },
    { di: 16, teks: 'Raja membuka dadanya, dan menukar jantungnya dengan yang itu.' },
  ],
  4: [
    { di: 0.5, teks: 'Segel keempat terbuka.' },
    { di: 4, teks: 'Jantung itu butuh napas. Setiap malam ia mengambil satu rumah.' },
    { di: 11, teks: 'Ratu membakar kotanya sendiri, supaya tidak ada lagi yang bisa diambil.' },
    { di: 16, teks: 'Raja tetap berdiri di atas abunya. Maka ia dikubur hidup-hidup. Kalian yang menggali.' },
  ],
};

const KALAH: Narasi[] = [{ di: 0.6, teks: 'Tanah menutup lagi.' }];

export function narasiAdegan(jenis: JenisAdegan, wilayah: NomorWilayah): Narasi[] {
  if (jenis === 'pembukaan') return PEMBUKAAN;
  if (jenis === 'wilayah') return MASUK[wilayah] ?? [];
  if (jenis === 'segel') return SEGEL[wilayah] ?? [];
  return jenis === 'kalah' ? KALAH : [];
}
