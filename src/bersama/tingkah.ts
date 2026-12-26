import { BANYAK_CATATAN, CATATAN_TINGKAH, TINGKAH, type Tingkah } from '../data/tingkah';

export type HitunganTingkah = Partial<Record<Tingkah, number>>;

export function tambahTingkah(semua: Record<string, HitunganTingkah>, nama: string, jenis: Tingkah, jumlah: number): void {
  const milik = (semua[nama] ??= {});
  milik[jenis] = (milik[jenis] ?? 0) + jumlah;
}

/** Kalimat untuk pemain yang paling menonjol. Pemain yang belum disebut didahulukan. */
export function catatanLucu(semua: Record<string, HitunganTingkah>): string[] {
  const juara = TINGKAH.flatMap((jenis) => {
    const [nama, isi] = Object.entries(semua).sort(([a, x], [b, y]) => (y[jenis] ?? 0) - (x[jenis] ?? 0) || a.localeCompare(b))[0] ?? [];
    const angka = Math.round(isi?.[jenis] ?? 0);
    return nama && angka >= CATATAN_TINGKAH[jenis].min ? [{ nama, teks: CATATAN_TINGKAH[jenis].teks(nama, angka) }] : [];
  });
  const pilihan: typeof juara = [];
  while (juara.length && pilihan.length < BANYAK_CATATAN) {
    const baru = juara.findIndex((j) => !pilihan.some((p) => p.nama === j.nama));
    pilihan.push(...juara.splice(Math.max(0, baru), 1));
  }
  return pilihan.map((p) => p.teks);
}
