export const BAHAN = ['kayu', 'batu', 'bijih', 'kulit', 'herbal', 'makanan', 'inti', 'kristal', 'jantung', 'serpihan'] as const;
export type Bahan = (typeof BAHAN)[number];
export type Hasil = Partial<Record<Bahan, number>>;

export const NAMA_BAHAN: Record<Bahan, string> = {
  kayu: 'Kayu',
  batu: 'Batu',
  bijih: 'Bijih',
  kulit: 'Kulit',
  herbal: 'Herbal',
  makanan: 'Bahan makanan',
  inti: 'Inti Monster',
  kristal: 'Kristal Kutukan',
  jantung: 'Jantung Bos',
  serpihan: 'Serpihan Jantung',
};
