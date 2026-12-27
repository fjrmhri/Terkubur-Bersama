import type { NomorWilayah } from './wilayah';

export const TINGKAT_KUTUKAN = [0, 1, 2, 3, 4, 5] as const;
/** Kesulitan yang dipilih tim setelah tamat. Nol berarti tanpa kutukan. */
export type TingkatKutukan = (typeof TINGKAT_KUTUKAN)[number];

export const KUTUKAN = {
  /** Tambahan setiap tingkat. */
  nyawa: 0.2,
  damage: 0.12,
  bahan: 0.2,
  /** Tingkat yang menambah satu anomali maksimal per dungeon. */
  tambahAnomali: [2, 4],
  /** Terbuka setelah bos wilayah ini kalah. */
  setelah: 5 as NomorWilayah,
};
