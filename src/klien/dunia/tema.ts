import type { IdAnomali } from '../../data/anomali';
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
  /** Bentuk benda dan hiasannya, lihat `hiasan.ts`. */
  hiasan: 'hutan' | 'biara' | 'tambang' | 'kota' | 'takhta';
  /** Air yang menggenangi lantai. */
  air: { warna: number; kilau: number; tinggi: number } | null;
  /** Serpihan yang terus turun dari langit: warna abu dan baranya. */
  hujan?: { abu: number; bara: number };
  /** Pengali merah, hijau, dan biru untuk bagian gelap dan terang, di efek layar. */
  nada: { gelap: readonly [number, number, number]; terang: readonly [number, number, number] };
}

const HUTAN: Tema = {
  kabut: 0x1b2218, pekat: 0.082, langit: [0x7d9272, 0x2d281c, 1.2], bulan: [0xa9c098, 1.65],
  batu: 0x5b5f52, batuGelap: 0x3f4339, tumbuh: 0x47552f, tanah: 0x2f2b1f, becek: 0x17160f, kayu: 0x3b3127,
  api: 0xffa858, lapisanKabut: 0x5d6b50, rumput: 0x4d5a2f, hiasan: 'hutan', air: null,
  nada: { gelap: [0.9, 1.05, 0.92], terang: [1.06, 1, 0.88] },
};

const BIARA: Tema = {
  kabut: 0x121c20, pekat: 0.068, langit: [0x86a6aa, 0x28322f, 1.4], bulan: [0x9ec4cc, 1.8],
  batu: 0x5a615f, batuGelap: 0x3a4142, tumbuh: 0x3f4b42, tanah: 0x2c3233, becek: 0x131a1b, kayu: 0x3a2f24,
  api: 0xffb25c, lapisanKabut: 0x4f6b70, rumput: null, hiasan: 'biara', air: { warna: 0x0f2226, kilau: 0x5c7274, tinggi: 0.13 },
  nada: { gelap: [0.86, 1, 1.1], terang: [1.04, 1, 0.92] },
};

const TAMBANG: Tema = {
  kabut: 0x121920, pekat: 0.062, langit: [0x8aa0b4, 0x4a3e32, 1.5], bulan: [0x9fc0dc, 0.9],
  batu: 0x565b62, batuGelap: 0x373c43, tumbuh: 0x7f9fb0, tanah: 0x33342f, becek: 0x5c7482, kayu: 0x463a2c,
  api: 0xffb060, lapisanKabut: 0x5f7688, rumput: null, hiasan: 'tambang', air: null,
  nada: { gelap: [0.84, 0.97, 1.16], terang: [1.05, 1, 0.92] },
};

const KOTA: Tema = {
  kabut: 0x261d1a, pekat: 0.05, langit: [0xb09a90, 0x6a3f28, 1.75], bulan: [0xe0b498, 1.7],
  batu: 0x5d5652, batuGelap: 0x352f2d, tumbuh: 0x2b2627, tanah: 0x3d3836, becek: 0x625b57, kayu: 0x33271f,
  api: 0xff9548, lapisanKabut: 0x75655d, rumput: null, hiasan: 'kota', air: null, hujan: { abu: 0xa39a95, bara: 0xff8a3a },
  nada: { gelap: [1.04, 0.96, 0.94], terang: [1.08, 0.98, 0.86] },
};

const TAKHTA: Tema = {
  kabut: 0x1d1622, pekat: 0.042, langit: [0xb8a6c4, 0x7a4a34, 2.7], bulan: [0xd8b4c4, 1.5],
  batu: 0x59515f, batuGelap: 0x342f3b, tumbuh: 0x5c1a1c, tanah: 0x211d26, becek: 0x120f16, kayu: 0x3a2a20,
  api: 0xffb45a, lapisanKabut: 0x5a4a66, rumput: null, hiasan: 'takhta', air: null, hujan: { abu: 0xc9a04e, bara: 0xff6a3a },
  nada: { gelap: [0.98, 0.9, 1.1], terang: [1.1, 0.98, 0.84] },
};

export const TEMA: Record<NomorWilayah, Tema> = { 1: HUTAN, 2: BIARA, 3: TAMBANG, 4: KOTA, 5: TAKHTA };

/** Tanah lapang yang aman di tengah hutan: kabutnya menjauh dan cahayanya hangat. */
export const TEMA_MARKAS: Tema = {
  ...HUTAN, kabut: 0x2a2a22, pekat: 0.026, langit: [0xa39782, 0x4a3d2a, 2.1], bulan: [0xdcc69c, 2.5], tanah: 0x3d3524, tumbuh: 0x55612f, lapisanKabut: 0x6d6650, rumput: 0x5d6632,
  nada: { gelap: [0.98, 0.97, 0.95], terang: [1.08, 1, 0.88] },
};

/** Perubahan suasana selama satu anomali. */
export interface Suasana {
  warna: number;
  /** Seberapa jauh kabut berubah ke warna itu, 0 sampai 1. */
  campur: number;
  pekat?: number;
  /** Pengali cahaya langit dan bulan. */
  cahaya?: number;
  bulan?: number;
}

export const SUASANA: Partial<Record<IdAnomali, Suasana>> = {
  gelapTotal: { warna: 0x020202, campur: 1, cahaya: 0.04 },
  kabutRacun: { warna: 0x2f3b14, campur: 0.8, pekat: 1.2, cahaya: 0.85 },
  rawaDarah: { warna: 0x35110d, campur: 0.65 },
  karat: { warna: 0x3a2412, campur: 0.55 },
  beku: { warna: 0x26384a, campur: 0.7, pekat: 1.1 },
  cerminTerkutuk: { warna: 0x2b2745, campur: 0.55 },
  bulanDarah: { warna: 0x42100c, campur: 0.6, bulan: 0xd8402c },
};
