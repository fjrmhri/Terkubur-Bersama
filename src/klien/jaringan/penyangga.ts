import { JARINGAN } from '../../data/jaringan';
import type { Potret } from './simulasi';

const MAKS_POTRET = 20;
const MAKS_TERUSAN_MS = 100;

const campur = (a: number, b: number, t: number) => a + (b - a) * t;
const campurSudut = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

/** Menahan potret host 100 milidetik supaya gerak teman dan monster terlihat halus. */
export class Penyangga {
  private daftar: Potret[] = [];
  private selisih = Infinity;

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
    if (this.daftar.length > MAKS_POTRET) this.daftar.shift();
    return true;
  }

  kosongkan(): void {
    this.daftar = [];
    this.selisih = Infinity;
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
      pemain: b.pemain.map((q) => {
        const p = a.pemain.find((o) => o.id === q.id);
        if (!p) return q;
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
