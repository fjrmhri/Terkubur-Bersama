/** Pembangkit angka acak mulberry32: seed yang sama selalu menghasilkan urutan yang sama. */
export function buatAcak(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Menurunkan seed baru yang tidak berhubungan dengan seed asalnya. */
export function turunkanSeed(seed: number, ...bagian: number[]): number {
  let h = seed >>> 0;
  for (const b of bagian) {
    h = Math.imul(h ^ (b + 0x9e3779b9), 0x85ebca6b) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
  }
  return h;
}

export type Acak = () => number;

export const ambilAcak = <T>(acak: Acak, daftar: readonly T[]): T => daftar[Math.min(daftar.length - 1, Math.floor(acak() * daftar.length))]!;

export const bulatAcak = (acak: Acak, min: number, maks: number) => min + Math.floor(acak() * (maks - min + 1));

/** Mengacak urutan tanpa mengubah daftar asal. */
export function kocok<T>(acak: Acak, daftar: readonly T[]): T[] {
  const hasil = [...daftar];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j]!, hasil[i]!];
  }
  return hasil;
}

/** Memilih satu isi dengan peluang sebanding bobotnya. */
export function ambilBerbobot<T>(acak: Acak, daftar: readonly T[], bobot: (isi: T) => number): T {
  let sisa = acak() * daftar.reduce((n, d) => n + bobot(d), 0);
  for (const d of daftar) if ((sisa -= bobot(d)) < 0) return d;
  return daftar.at(-1)!;
}
