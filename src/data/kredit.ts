export type IdLisensi = 'three' | 'rapier' | 'alegreyaSans' | 'imFell';

export interface Karya {
  nama: string;
  pembuat: string;
  /** Dipakai untuk apa di permainan ini. */
  guna: string;
  lisensi: string;
  naskah: IdLisensi;
}

export const PEMBUAT = 'fjrmhri';

/** Karya orang lain yang ikut dirilis. Isinya sama dengan `docs/kredit-aset.md`. */
export const KREDIT: readonly { judul: string; isi: readonly Karya[] }[] = [
  {
    judul: 'Huruf',
    isi: [
      { nama: 'IM Fell English', pembuat: 'Igino Marini', guna: 'Judul dan narasi', lisensi: 'SIL Open Font License 1.1', naskah: 'imFell' },
      { nama: 'Alegreya Sans', pembuat: 'The Alegreya Sans Project Authors', guna: 'Semua teks lain', lisensi: 'SIL Open Font License 1.1', naskah: 'alegreyaSans' },
    ],
  },
  {
    judul: 'Pustaka',
    isi: [
      { nama: 'three.js', pembuat: 'three.js authors', guna: 'Gambar tiga dimensi', lisensi: 'MIT', naskah: 'three' },
      { nama: 'Rapier', pembuat: 'Dimforge', guna: 'Tabrakan dan gerak', lisensi: 'Apache 2.0', naskah: 'rapier' },
    ],
  },
];
