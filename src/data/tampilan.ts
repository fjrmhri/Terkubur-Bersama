/** Resolusi gambar turun saat komputer kewalahan, lalu naik lagi setelah lancar. Waktu dalam detik. */
export const KETAJAMAN = {
  /** Titik layar per titik gambar paling banyak, untuk layar beresolusi tinggi. */
  rasioMaks: 1.5,
  /** Bagian terkecil dari resolusi penuh. */
  min: 0.55,
  turun: 0.86,
  /** Lama pengukuran sebelum memutuskan. */
  jendela: 1.2,
  /** Rata-rata waktu per bingkai. Di atas `berat` resolusinya turun, di bawah `ringan` boleh naik. */
  berat: 1 / 54,
  ringan: 1 / 57,
  /** Lama lancar sebelum mencoba naik. Berlipat setiap kali percobaannya gagal. */
  tungguNaik: 8,
  tungguMaks: 120,
  /** Setelah pindah tempat, bingkai pertama selalu lambat dan tidak dihitung. */
  setelahPindah: 3,
  /** Kalau resolusi terkecil tidak mempercepat sebanyak ini, penyebabnya bukan resolusi. */
  bantuanMin: 0.08,
} as const;
