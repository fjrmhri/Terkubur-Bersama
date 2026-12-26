import PekerjaDetak from './pekerja-detak?worker&inline';

/**
 * Detak dari Web Worker. Timer halaman diperlambat browser saat tab tidak terlihat,
 * padahal host harus tetap menjalankan simulasi untuk semua pemain.
 */
export function mulaiDetak(panggil: (kini: number) => void): () => void {
  const pekerja = new PekerjaDetak();
  pekerja.onmessage = () => panggil(performance.now());
  return () => pekerja.terminate();
}
