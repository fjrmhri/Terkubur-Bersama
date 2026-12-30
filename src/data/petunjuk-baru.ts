import type { NamaTombol } from './kontrol';

export const ID_PETUNJUK = ['gerak', 'telinga', 'berangkat', 'meja', 'serang', 'monster', 'tanda', 'armor', 'bekal', 'anomali', 'isyarat', 'bos'] as const;
export type IdPetunjuk = (typeof ID_PETUNJUK)[number];

/** Penjelasan singkat, masing-masing muncul sekali. Nama tombol di dalam kurung siku diganti tombol pilihan pemain. */
export const TEKS_PETUNJUK: Record<IdPetunjuk, string> = {
  gerak: '[maju] [kiri] [mundur] [kanan] untuk bergerak, [lari] untuk berlari, dan [jongkok] untuk jongkok.',
  telinga: 'Telinga di bawah layar terbuka saat kamu berisik. Monster mendengar langkah kaki dan juga suaramu di voice.',
  berangkat: 'Buka Meja Peta di dekat api unggun untuk memilih wilayah dan berangkat bersama.',
  meja: 'Ambil satu senjata dari meja dengan [interaksi], lalu tekan [interaksi] di pintu kalau sudah siap.',
  serang: '[serang] menyerang, [tahan] menahan serangan, [hindar] menghindar, dan [jurus] memakai jurus.',
  monster: 'Jongkok dan diam kalau belum mau bertarung. Monster memeriksa tempat suara terakhir terdengar.',
  tanda: 'Tanda yang sama saling menguatkan. Tahan [tim] untuk melihat tanda seluruh tim.',
  armor: 'Armor retak setiap kali kena serangan berat. Kalau hancur, perlindungan dan efeknya hilang.',
  bekal: 'Tekan angka di samping bekal untuk memakainya.',
  anomali: 'Ikon di kanan atas adalah anomali tempat ini. Penangkalnya ada di sebelahnya.',
  isyarat: 'Tahan [isyarat] untuk memberi isyarat tangan tanpa suara.',
  bos: 'Lingkaran di tanah menunjukkan serangan yang akan datang. Keluar sebelum penuh.',
};
export const LAMA_PETUNJUK = 9;
export const JEDA_PETUNJUK = 2.5;

export const tombolDiTeks = (teks: string): (string | { tombol: NamaTombol })[] =>
  teks.split(/(\[\w+\])/).filter(Boolean).map((b) => (b.startsWith('[') ? { tombol: b.slice(1, -1) as NamaTombol } : b));
