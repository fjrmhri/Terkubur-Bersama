/** Isyarat tangan tanpa suara, urut searah jarum jam dari atas di roda. */
export const ISYARAT = ['tunjuk', 'serang', 'tolong', 'diam', 'mundur', 'kumpul'] as const;
export type Isyarat = (typeof ISYARAT)[number];

export const TEKS_ISYARAT: Record<Isyarat, string> = {
  tunjuk: 'Lihat ke sana',
  serang: 'Serang',
  tolong: 'Tolong aku',
  diam: 'Diam',
  mundur: 'Mundur',
  kumpul: 'Kumpul di sini',
};

export const ATURAN_ISYARAT = {
  /** Lama isyarat terlihat di atas kepala, dalam detik. */
  lama: 3.5,
  jeda: 0.8,
  /** Tempat yang ditunjuk paling jauh, dalam meter. */
  jauh: 30,
};
