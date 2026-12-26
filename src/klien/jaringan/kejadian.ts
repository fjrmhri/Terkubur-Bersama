import type { JenisSenjata } from '../../data/senjata';

export type JenisPeluru = 'panah' | 'bola' | 'tanda' | 'cahaya';
export type JenisArea = 'api' | 'panah' | 'cahaya' | 'ledakan' | 'doa' | 'irama' | 'pancingan' | 'perisai';

/** Hal sesaat yang ditampilkan dan dibunyikan setiap klien. */
export type Kejadian =
  /** Pemain terkena serangan. */
  | { j: 'luka'; id: number; hasil: 'kena' | 'tahan' | 'tangkis'; berat: boolean; jumlah: number }
  | { j: 'jatuh'; id: number }
  | { j: 'bangkit'; id: number }
  | { j: 'sembuh'; id: number; jumlah: number }
  | { j: 'serang'; id: number; kombo: number }
  | { j: 'jurus'; id: number; jenis: JenisSenjata }
  | { j: 'kena'; m: number; oleh: number; jumlah: number; keras: boolean; x: number; y: number; z: number }
  | { j: 'mati'; m: number; x: number; z: number }
  | { j: 'peluru'; n: number; jenis: JenisPeluru; oleh: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; laju: number }
  | { j: 'habis'; n: number; x: number; y: number; z: number }
  | { j: 'area'; jenis: JenisArea; x: number; y: number; z: number; r: number; lama: number }
  /** Pemberitahuan singkat untuk seluruh tim. */
  | { j: 'kabar'; teks: string }
  | { j: 'petir'; dari: [number, number, number]; ke: [number, number, number] };
