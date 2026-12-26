import type { Benda, Ruangan, Titik } from '../data/ruangan-uji';

const SEL = 0.5;
const LANGKAH_RENDAH = 0.35;
const BUNDAR = new Set(['pilar', 'pohon']);

/** Jarak dari titik ke tepi benda pada bidang lantai; nol kalau di dalamnya. */
function jarakKeBenda(b: Benda, x: number, z: number): number {
  const dx = x - b.x;
  const dz = z - b.z;
  if (BUNDAR.has(b.jenis)) return Math.max(0, Math.hypot(dx, dz) - b.lebar / 2);
  const c = Math.cos(b.putar ?? 0);
  const s = Math.sin(b.putar ?? 0);
  const lx = Math.abs(dx * c - dz * s) - b.lebar / 2;
  const lz = Math.abs(dx * s + dz * c) - b.dalam / 2;
  return Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
}

/** Kisi jalan untuk monster dengan pencarian A*. */
export class Kisi {
  readonly sisi: number;
  private readonly asal: number;
  private readonly buntu: Uint8Array;

  constructor(ruangan: Ruangan, jariJari: number, tinggi: number) {
    this.sisi = Math.round(ruangan.ukuran / SEL);
    this.asal = -ruangan.ukuran / 2 + SEL / 2;
    this.buntu = new Uint8Array(this.sisi * this.sisi);
    const halangan = ruangan.benda.filter((b) => {
      const dasar = b.dasar ?? 0;
      return dasar < tinggi && dasar + b.tinggi > LANGKAH_RENDAH;
    });
    for (let i = 0; i < this.buntu.length; i++) {
      const p = this.pusat(i);
      if (halangan.some((b) => jarakKeBenda(b, p.x, p.z) < jariJari)) this.buntu[i] = 1;
    }
  }

  bebas(p: Titik): boolean {
    const i = this.indeks(p);
    return i >= 0 && !this.buntu[i];
  }

  /** Titik belok menuju tujuan tanpa posisi awal. Kosong kalau tidak ada jalan. */
  cari(dari: Titik, ke: Titik): Titik[] {
    const awal = this.terdekatBebas(dari);
    const akhir = this.terdekatBebas(ke);
    if (awal < 0 || akhir < 0) return [];
    const n = this.sisi;
    const biaya = new Float32Array(n * n).fill(Infinity);
    const asal = new Int32Array(n * n).fill(-1);
    const tutup = new Uint8Array(n * n);
    const ax = akhir % n;
    const az = (akhir / n) | 0;
    const taksir = (i: number) => {
      const dx = Math.abs((i % n) - ax);
      const dz = Math.abs(((i / n) | 0) - az);
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
    };
    const antre = new Tumpukan();
    biaya[awal] = 0;
    antre.masuk(awal, taksir(awal));
    while (antre.ada) {
      const i = antre.keluar();
      if (i === akhir) break;
      if (tutup[i]) continue;
      tutup[i] = 1;
      const x = i % n;
      const z = (i / n) | 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          if (!this.bukaSel(x + dx, z + dz)) continue;
          if (dx && dz && !(this.bukaSel(x + dx, z) && this.bukaSel(x, z + dz))) continue;
          const j = i + dx + dz * n;
          const baru = biaya[i]! + (dx && dz ? 1.414 : 1);
          if (baru < biaya[j]!) {
            biaya[j] = baru;
            asal[j] = i;
            antre.masuk(j, baru + taksir(j));
          }
        }
      }
    }
    if (awal !== akhir && asal[akhir] === -1) return [];
    const jalur: Titik[] = [];
    for (let i = akhir; i !== -1 && i !== awal; i = asal[i]!) jalur.push(this.pusat(i));
    jalur.reverse();
    if (this.bebas(ke)) jalur[Math.max(0, jalur.length - 1)] = { x: ke.x, z: ke.z };
    return this.luruskan(dari, jalur);
  }

  private luruskan(dari: Titik, jalur: Titik[]): Titik[] {
    const hasil: Titik[] = [];
    let sini = dari;
    let i = 0;
    while (i < jalur.length) {
      let jauh = i;
      for (let j = jalur.length - 1; j > i; j--) {
        if (this.garisBebas(sini, jalur[j]!)) {
          jauh = j;
          break;
        }
      }
      sini = jalur[jauh]!;
      hasil.push(sini);
      i = jauh + 1;
    }
    return hasil;
  }

  private garisBebas(a: Titik, b: Titik): boolean {
    const langkah = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (SEL / 2));
    for (let i = 1; i <= langkah; i++) {
      const t = i / langkah;
      if (!this.bebas({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
    }
    return true;
  }

  private terdekatBebas(p: Titik): number {
    const n = this.sisi;
    const cx = Math.min(n - 1, Math.max(0, Math.round((p.x - this.asal) / SEL)));
    const cz = Math.min(n - 1, Math.max(0, Math.round((p.z - this.asal) / SEL)));
    for (let r = 0; r < n; r++) {
      let terbaik = -1;
      let jarak = Infinity;
      for (let z = cz - r; z <= cz + r; z++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r || !this.bukaSel(x, z)) continue;
          const q = this.pusat(x + z * n);
          const d = Math.hypot(q.x - p.x, q.z - p.z);
          if (d < jarak) {
            jarak = d;
            terbaik = x + z * n;
          }
        }
      }
      if (terbaik >= 0) return terbaik;
    }
    return -1;
  }

  private bukaSel(x: number, z: number): boolean {
    return x >= 0 && z >= 0 && x < this.sisi && z < this.sisi && !this.buntu[x + z * this.sisi];
  }

  private indeks(p: Titik): number {
    const x = Math.round((p.x - this.asal) / SEL);
    const z = Math.round((p.z - this.asal) / SEL);
    return x < 0 || z < 0 || x >= this.sisi || z >= this.sisi ? -1 : x + z * this.sisi;
  }

  private pusat(i: number): Titik {
    return { x: this.asal + (i % this.sisi) * SEL, z: this.asal + ((i / this.sisi) | 0) * SEL };
  }
}

/** Antrean prioritas biner berisi nomor sel. */
class Tumpukan {
  private readonly isi: { i: number; p: number }[] = [];

  get ada(): boolean {
    return this.isi.length > 0;
  }

  masuk(i: number, p: number): void {
    const t = this.isi;
    let k = t.push({ i, p }) - 1;
    while (k > 0) {
      const induk = (k - 1) >> 1;
      if (t[induk]!.p <= t[k]!.p) break;
      [t[induk], t[k]] = [t[k]!, t[induk]!];
      k = induk;
    }
  }

  keluar(): number {
    const t = this.isi;
    const puncak = t[0]!;
    const akhir = t.pop()!;
    if (t.length) {
      t[0] = akhir;
      let k = 0;
      for (;;) {
        const kiri = 2 * k + 1;
        if (kiri >= t.length) break;
        const anak = kiri + 1 < t.length && t[kiri + 1]!.p < t[kiri]!.p ? kiri + 1 : kiri;
        if (t[k]!.p <= t[anak]!.p) break;
        [t[anak], t[k]] = [t[k]!, t[anak]!];
        k = anak;
      }
    }
    return puncak.i;
  }
}
