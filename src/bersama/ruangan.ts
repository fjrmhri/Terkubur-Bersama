import type { IdMonster } from '../data/monster';

export type JenisBenda =
  | 'dinding'
  | 'undakan'
  | 'sarkofagus'
  | 'pilar'
  | 'pohon'
  | 'nisan'
  | 'batu'
  | 'balok'
  | 'meja';

export interface Benda {
  jenis: JenisBenda;
  x: number;
  z: number;
  /** Ukuran penuh pada sumbu x dan z sebelum diputar. */
  lebar: number;
  dalam: number;
  tinggi: number;
  dasar?: number;
  putar?: number;
}

export interface Titik {
  x: number;
  z: number;
}

export interface Penghuni {
  jenis: IdMonster;
  patroli: Titik[];
}

/** Benda yang bisa dipakai dengan tombol E. */
export interface Objek extends Titik {
  id: number;
  jenis: 'meja';
  y: number;
  putar: number;
}

export interface Ruangan {
  seed: number;
  ukuran: number;
  benda: Benda[];
  objek: Objek[];
  munculPemain: Titik[];
  penghuni: Penghuni[];
  /** Lilin penerang selain empat lilin makam. */
  lilin: { x: number; y: number; z: number }[];
}

const JARAK_LETAK = 0.52;

/** Tempat senjata ke-`i` di atas meja bersama. */
export function letakMeja(o: Objek, i: number, banyak: number): Titik & { y: number } {
  const geser = (i - (banyak - 1) / 2) * JARAK_LETAK;
  return { x: o.x + Math.cos(o.putar) * geser, y: o.y, z: o.z - Math.sin(o.putar) * geser };
}
