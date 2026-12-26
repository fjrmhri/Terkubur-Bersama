import type { NomorWilayah } from '../../data/wilayah';

/** Warna dan suasana satu wilayah. */
export interface Tema {
  kabut: number;
  /** Kepekatan kabut. Makin besar, makin dekat jarak pandangnya. */
  pekat: number;
  /** Cahaya dari atas, dari bawah, dan kekuatannya. */
  langit: readonly [number, number, number];
  bulan: readonly [warna: number, kuat: number];
  batu: number;
  batuGelap: number;
  /** Warna yang tumbuh di batu dan lantai: lumut, es, atau jelaga. */
  tumbuh: number;
  tanah: number;
  becek: number;
  kayu: number;
  api: number;
  lapisanKabut: number;
  /** Warna rumput, atau null kalau tidak ada yang tumbuh. */
  rumput: number | null;
}

const HUTAN: Tema = {
  kabut: 0x1b2218, pekat: 0.082, langit: [0x7d9272, 0x2d281c, 1.2], bulan: [0xa9c098, 1.65],
  batu: 0x5b5f52, batuGelap: 0x3f4339, tumbuh: 0x47552f, tanah: 0x2f2b1f, becek: 0x17160f, kayu: 0x3b3127,
  api: 0xffa858, lapisanKabut: 0x5d6b50, rumput: 0x4d5a2f,
};

export const TEMA: Record<NomorWilayah, Tema> = { 1: HUTAN, 2: HUTAN, 3: HUTAN, 4: HUTAN, 5: HUTAN };
