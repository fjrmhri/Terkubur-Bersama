import { keadaanAwal, langkahGerak, type Fisika, type KeadaanGerak, type Masukan } from '../../bersama/gerak';
import type { Titik3 } from '../../bersama/suara';
import { JARINGAN } from '../../data/jaringan';
import type { PotretPemain } from './simulasi';

const DT = 1 / JARINGAN.masukanPerDetik;
const MAKS_BELUM = 60;
const JARAK_LOMPAT = 3;

/** Menggerakkan karakter sendiri tanpa menunggu host, lalu mencocokkannya dengan hasil host. */
export class Prediksi {
  kini: KeadaanGerak;
  private lalu: KeadaanGerak;
  private belum: Masukan[] = [];
  private koreksi = { x: 0, y: 0, z: 0 };

  constructor(private readonly fisika: Fisika, posisi: Titik3) {
    this.kini = this.lalu = keadaanAwal(posisi.x, posisi.y, posisi.z);
  }

  /** Masukan terbaru yang belum dibalas host, untuk dikirim bersama cadangannya. */
  langkah(m: Masukan): readonly Masukan[] {
    this.lalu = this.kini;
    this.kini = langkahGerak(this.fisika, this.kini, m, DT);
    this.belum.push(m);
    if (this.belum.length > MAKS_BELUM) this.belum.shift();
    return this.belum.slice(-1 - JARINGAN.masukanCadangan);
  }

  cocokkan(p: PotretPemain): void {
    const lama = this.kini;
    this.belum = this.belum.filter((m) => m.nomor > p.nomor);
    let k: KeadaanGerak = { ...p };
    let sebelum = k;
    for (const m of this.belum) {
      sebelum = k;
      k = langkahGerak(this.fisika, k, m, DT);
    }
    this.lalu = sebelum;
    this.kini = k;
    const beda = { x: lama.x - k.x, y: lama.y - k.y, z: lama.z - k.z };
    if (Math.hypot(beda.x, beda.y, beda.z) > JARAK_LOMPAT) this.koreksi = { x: 0, y: 0, z: 0 };
    else {
      this.koreksi.x += beda.x;
      this.koreksi.y += beda.y;
      this.koreksi.z += beda.z;
    }
  }

  /** Posisi halus untuk kamera. `alfa` adalah bagian langkah yang sudah berjalan. */
  posisi(alfa: number, dt: number): Titik3 {
    const pudar = Math.exp(-12 * dt);
    this.koreksi.x *= pudar;
    this.koreksi.y *= pudar;
    this.koreksi.z *= pudar;
    const a = Math.min(1, Math.max(0, alfa));
    return {
      x: this.lalu.x + (this.kini.x - this.lalu.x) * a + this.koreksi.x,
      y: this.lalu.y + (this.kini.y - this.lalu.y) * a + this.koreksi.y,
      z: this.lalu.z + (this.kini.z - this.lalu.z) * a + this.koreksi.z,
    };
  }
}
