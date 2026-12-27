import { SENJATA_MELAYANG } from '../data/tampilan';
import type { Bahan, Hasil } from '../data/bahan';
import type { IdMonster } from '../data/monster';
import type { NomorWilayah } from '../data/wilayah';

export type JenisBenda =
  | 'dinding'
  | 'undakan'
  | 'sarkofagus'
  | 'pilar'
  | 'pohon'
  | 'nisan'
  | 'batu'
  | 'balok'
  | 'meja'
  | 'altar'
  | 'gerobak'
  | 'peti'
  /** Batas tempat yang tidak terlihat. */
  | 'tepi';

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
  /** Tembok keliling, digambar lebih kasar daripada tembok di dalam ruangan. */
  luar?: boolean;
  /** Tembok setinggi dada untuk berlindung. */
  rendah?: boolean;
}

export interface Titik {
  x: number;
  z: number;
}

export interface Penghuni {
  jenis: IdMonster;
  patroli: Titik[];
  /** Nomor bagian yang dijaganya. */
  bagian: number;
}

export type JenisObjek = 'meja' | 'pintu' | 'peti' | 'gerbang' | 'sumber' | 'altar' | 'pedagang';

/** Benda yang bisa dipakai dengan tombol E. Keadaannya disimpan terpisah di keadaan tim. */
export interface Objek extends Titik {
  id: number;
  jenis: JenisObjek;
  y: number;
  putar: number;
  bagian: number;
  /** Lebar pintu. */
  lebar?: number;
  /**
   * Cara pintu terbuka. `siap`: semua pemain siap. `bersih`: monster di `bagian` habis.
   * `penjaga`: dibuka bersama, lalu menutup sampai penjaga di `bagian` kalah.
   */
  kunci?: 'siap' | 'bersih' | 'penjaga';
  /** Isi peti atau titik panen. */
  isi?: Hasil;
  bahan?: Bahan;
}

export type JenisBagian = 'persenjataan' | 'umum' | 'panen' | 'altar' | 'pedagang' | 'bos';

/** Satu ruangan persegi di dalam dungeon. Lorong tidak termasuk. */
export interface Bagian extends Titik {
  jenis: JenisBagian;
  nama: string;
  lebar: number;
  dalam: number;
  /** Titik di tengah pintu masuknya. */
  masuk: Titik;
  /** Titik jaga untuk monster dan gelombang. */
  jaga: Titik[];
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
  wilayah: NomorWilayah;
  bagian: Bagian[];
  lorong: Lorong[];
  /** Arah pandang pemain saat muncul. */
  arahMuncul: number;
  markas?: boolean;
}

export interface Lorong extends Titik {
  lebar: number;
  dalam: number;
}

export function diDalam(b: Titik & { lebar: number; dalam: number }, p: Titik, tepi = 0): boolean {
  return Math.abs(p.x - b.x) <= b.lebar / 2 + tepi && Math.abs(p.z - b.z) <= b.dalam / 2 + tepi;
}

const JARAK_LETAK = 0.52;

/** Titik tengah senjata ke-`i` yang melayang di atas meja bersama. */
export function letakMeja(o: Objek, i: number, banyak: number): Titik & { y: number } {
  const geser = (i - (banyak - 1) / 2) * JARAK_LETAK;
  return { x: o.x + Math.cos(o.putar) * geser, y: o.y + SENJATA_MELAYANG.tinggi, z: o.z - Math.sin(o.putar) * geser };
}
