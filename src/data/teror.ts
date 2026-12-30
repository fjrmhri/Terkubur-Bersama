import type { NomorWilayah } from './wilayah';

/** Kejadian ganjil saat dungeon terasa sepi. Tidak pernah melukai, dan tidak pernah meniru bunyi monster. */
export const JENIS_TEROR = ['langkah', 'bisikan', 'sunyi', 'lentera', 'ketukan', 'sosok'] as const;
export type JenisTeror = (typeof JENIS_TEROR)[number];

export const TEROR = {
  /** Jeda antarkejadian dalam detik, hanya dihitung selama tenang. */
  jeda: [24, 46],
  /** Jedanya memendek sebanyak ini di setiap lapis, sampai batas `palingCepat`. */
  makinDalam: 0.07,
  palingCepat: 0.6,
  /** Tidak ada monster yang waspada selama ini sebelum dungeon dianggap tenang. */
  tenang: 5,
  /** Lama setiap kejadian. */
  lama: { langkah: 3.4, bisikan: 2, sunyi: 6, lentera: 2.8, ketukan: 2, sosok: 7 } satisfies Record<JenisTeror, number>,
  /** Peluang relatif di setiap wilayah. */
  bobot: {
    1: { langkah: 3, bisikan: 1, sunyi: 2, lentera: 2, ketukan: 0, sosok: 3 },
    2: { langkah: 1, bisikan: 3, sunyi: 2, lentera: 3, ketukan: 1, sosok: 2 },
    3: { langkah: 2, bisikan: 1, sunyi: 2, lentera: 2, ketukan: 4, sosok: 1 },
    4: { langkah: 2, bisikan: 2, sunyi: 1, lentera: 2, ketukan: 2, sosok: 4 },
    5: { langkah: 2, bisikan: 3, sunyi: 3, lentera: 3, ketukan: 1, sosok: 2 },
  } satisfies Record<NomorWilayah, Record<JenisTeror, number>>,
  /** Sosok berdiri sejauh ini, di dalam sudut pandang korbannya, jauh dari monster. */
  sosok: { jarak: [9, 13], sudut: 0.5, jauhMonster: 5 },
  /** Ketukan berasal dari sejauh ini. */
  ketukan: [6, 11],
} as const;

/** Yang terlihat dan terdengar di komputer pemain. */
export const RUPA_TEROR = {
  /** Cahaya terendah saat lentera meredup. Jarak pandang tidak berubah. */
  redupLentera: 0.28,
  /** Kedipan per detik. Di bawah tiga supaya aman untuk yang peka cahaya. */
  kedip: 2.2,
  /** Sosok larut kalau didekati sampai jarak ini, atau ditatap selama ini. */
  sosok: { dekat: 6.5, tatap: 1.6, sudutTatap: 0.16, muncul: 0.6, larut: 0.35, kabut: { ukuran: [3.2, 3.6], terang: 3, pekat: 0.55 } },
  /** Lentera gemetar saat ada monster yang waspada di sekitar pemain. */
  gentar: { jarak: 9, kuat: 0.32 },
  /** Langkah di belakang: jaraknya dari pemain dan jeda setiap langkahnya. */
  langkah: { jarak: 3.2, banyak: 5, jeda: 0.62 },
} as const;
