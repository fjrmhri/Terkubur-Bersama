import { JARINGAN } from '../../data/jaringan';
import type { Potret, PotretPemain } from './simulasi';

const MAKS_POTRET = 20;
const MAKS_TERUSAN_MS = 100;
const LANGKAH_MASUKAN = 1000 / JARINGAN.masukanPerDetik;
/** Selisih jam pemain yang berubah lebih dari ini berarti ia baru tersambung lagi. */
const LOMPAT_JAM = 250;

const campur = (a: number, b: number, t: number) => a + (b - a) * t;
const campurSudut = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/** Menahan potret host 100 milidetik supaya gerak teman dan monster terlihat halus. */
export class Penyangga {
  private daftar: Potret[] = [];
  private selisih = Infinity;
  /** Jarak antara jam potret dan jam masukan setiap pemain, dalam milidetik. */
  private readonly jam = new Map<number, number>();

  get terakhir(): Potret | null {
    return this.daftar.at(-1) ?? null;
  }

  /** Mengembalikan false kalau potret datang terlambat dan dibuang. */
  tambah(p: Potret, kini: number): boolean {
    const akhir = this.terakhir;
    if (akhir && p.waktu <= akhir.waktu) {
      if (akhir.waktu - p.waktu < 1_000) return false;
      this.kosongkan();
    }
    const selisih = kini - p.waktu;
    if (!(Math.abs(selisih - this.selisih) < 1_000)) this.selisih = selisih;
    else if (selisih < this.selisih) this.selisih = selisih;
    else this.selisih += (selisih - this.selisih) * 0.02;
    this.daftar.push(p);
    for (const q of p.pemain) {
      const [baru, lama] = [p.waktu - q.nomor * LANGKAH_MASUKAN, this.jam.get(q.id) ?? Infinity];
      this.jam.set(q.id, baru > lama || Math.abs(baru - lama) > LOMPAT_JAM ? baru : lama + (baru - lama) * 0.02);
    }
    if (this.daftar.length > MAKS_POTRET) this.daftar.shift();
    return true;
  }

  kosongkan(): void {
    this.daftar = [];
    this.jam.clear();
    this.selisih = Infinity;
  }

  /**
   * Satu langkah simulasi memakai satu atau dua masukan pemain, jadi jarak yang ditempuhnya tidak rata menurut jam potret.
   * Karena itu letak pemain dibaca menurut jam masukannya sendiri.
   */
  private langkahPemain(akhir: PotretPemain, t: number): [PotretPemain | null, PotretPemain, number] {
    const jam = this.jam.get(akhir.id) ?? 0;
    const pada = (p: PotretPemain) => p.nomor * LANGKAH_MASUKAN + jam;
    let q: PotretPemain | null = null;
    for (let i = this.daftar.length - 1; i >= 0; i--) {
      const p = this.daftar[i]!.pemain.find((o) => o.id === akhir.id);
      if (!p) break;
      if (q && p.nomor < q.nomor && (pada(p) <= t || i === 0)) return [p, q, Math.min(1 + MAKS_TERUSAN_MS / (pada(q) - pada(p)), Math.max(0, (t - pada(p)) / (pada(q) - pada(p))))];
      if (!q || p.nomor < q.nomor) q = p;
    }
    return [null, q ?? akhir, 0];
  }

  ambil(kini: number): Potret | null {
    const d = this.daftar;
    if (d.length < 2) return d[0] ?? null;
    const t = kini - this.selisih - JARINGAN.penghalusanMs;
    let i = d.length - 2;
    while (i > 0 && d[i]!.waktu > t) i--;
    const a = d[i]!;
    const b = d[i + 1]!;
    const rentang = b.waktu - a.waktu;
    const f = Math.min(1 + MAKS_TERUSAN_MS / rentang, Math.max(0, (t - a.waktu) / rentang));
    return {
      waktu: t,
      tempat: b.tempat,
      monster: b.monster.map((q) => {
        const p = a.monster.find((o) => o.id === q.id);
        return p ? { ...q, x: campur(p.x, q.x, f), z: campur(p.z, q.z, f), arah: campurSudut(p.arah, q.arah, f) } : q;
      }),
      pemain: b.pemain.map((akhir) => {
        const [p, q, f] = this.langkahPemain(akhir, t);
        if (!p) return akhir;
        return {
          ...q,
          x: campur(p.x, q.x, f),
          y: campur(p.y, q.y, Math.min(f, 1)),
          z: campur(p.z, q.z, f),
          putar: campurSudut(p.putar, q.putar, f),
          angguk: campur(p.angguk, q.angguk, f),
        };
      }),
    };
  }
}
