import type { Titik } from '../../bersama/ruangan';
import type { JenisBahaya } from './kejadian';
import type { PemainSimulasi, Simulasi } from './simulasi';

export interface Bahaya extends Titik {
  jenis: JenisBahaya;
  r: number;
  sisa: number;
  kena: (p: PemainSimulasi[]) => void;
}

/** Lingkaran di lantai yang memberi waktu menyingkir sebelum bahayanya datang. */
export class DaftarBahaya {
  isi: Bahaya[] = [];

  constructor(private readonly sim: Simulasi) {}

  pasang(b: Omit<Bahaya, 'sisa'>, lama: number): void {
    this.isi.push({ ...b, sisa: lama });
    this.sim.catat({ j: 'bahaya', jenis: b.jenis, x: b.x, z: b.z, r: b.r, lama });
  }

  langkah(dt: number): void {
    const datang: Bahaya[] = [];
    this.isi = this.isi.filter((b) => (b.sisa -= dt) > 0 || (datang.push(b), false));
    for (const b of datang) b.kena(this.sim.berdiri.filter((p) => Math.hypot(p.gerak.x - b.x, p.gerak.z - b.z) <= b.r));
  }

  kosongkan(): void {
    this.isi = [];
  }
}
