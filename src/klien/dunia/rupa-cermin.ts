import { Group, Mesh, MeshLambertMaterial, type Vector3 } from 'three';
import { buatAcak } from '../../bersama/acak';
import type { Ruangan, Titik } from '../../bersama/ruangan';
import { ANGKA_ANOMALI } from '../../data/anomali';
import { RupaPemain } from './rupa-pemain';

const LAJU = 2.1;
/** Setiap siluet pindah ruangan setelah selama ini, dalam detik. */
const LAMA_RUANGAN = 40;
const LAMA_MUNCUL = 1.2;

export interface WajahPalsu {
  warna: string;
  nama: string;
}

/** Letak bolak-balik di sepanjang titik jaga satu ruangan. */
function letak(jalan: readonly Titik[], jarak: number): Titik & { putar: number } {
  const ruas = jalan.slice(1).map((b, i) => ({ a: jalan[i]!, b, d: Math.hypot(b.x - jalan[i]!.x, b.z - jalan[i]!.z) }));
  const panjang = ruas.reduce((n, r) => n + r.d, 0);
  const s = jarak % (panjang * 2);
  const mundur = s > panjang;
  let sisa = mundur ? panjang * 2 - s : s;
  const r = ruas.find((q) => (sisa <= q.d ? true : ((sisa -= q.d), false))) ?? ruas.at(-1)!;
  const t = Math.min(1, sisa / r.d);
  const arah = mundur ? -1 : 1;
  return { x: r.a.x + (r.b.x - r.a.x) * t, z: r.a.z + (r.b.z - r.a.z) * t, putar: Math.atan2(-(r.b.x - r.a.x) * arah, -(r.b.z - r.a.z) * arah) };
}

/**
 * Siluet palsu dari Cermin Terkutuk. Letaknya dihitung dari seed dan jam simulasi, jadi semua pemain
 * melihatnya di tempat yang sama tanpa data tambahan dari host.
 */
export class RupaCermin {
  readonly grup = new Group();
  private readonly siluet: RupaPemain[];
  private readonly jalan: Titik[][];
  private bahan: MeshLambertMaterial | null = null;

  /** Dengan jimat, siluetnya tembus pandang dan tidak bernama. */
  constructor(private readonly ruangan: Ruangan, wajah: readonly WajahPalsu[], tembus: boolean) {
    this.jalan = ruangan.bagian.filter((b) => b.jenis !== 'persenjataan' && b.jaga.length > 1).map((b) => b.jaga.slice(0, 5));
    this.siluet = Array.from({ length: this.jalan.length ? ANGKA_ANOMALI.cerminTerkutuk.siluet : 0 }, (_, i) => {
      const { warna, nama } = wajah[i % wajah.length]!;
      const r = new RupaPemain(warna, tembus ? '' : nama, null);
      if (tembus) this.pudarkan(r);
      this.grup.add(r.grup);
      return r;
    });
  }

  gerak(waktuSimulasi: number, waktu: number, dt: number, mata: Vector3, pandang: number): void {
    this.siluet.forEach((r, i) => {
      const t = waktuSimulasi / 1000 + (i * LAMA_RUANGAN) / this.siluet.length;
      const babak = Math.floor(t / LAMA_RUANGAN);
      const di = t - babak * LAMA_RUANGAN;
      const acak = buatAcak(this.ruangan.seed ^ (babak * 7919 + i * 104729));
      const jalan = this.jalan[Math.floor(acak() * this.jalan.length)]!;
      const { x, z, putar } = letak(jalan, acak() * 20 + di * LAJU);
      r.gerak({ x, y: 0, z, putar, angguk: 0, jongkok: false }, waktu, dt, mata, 1, pandang);
      r.grup.scale.setScalar(Math.min(1, di / LAMA_MUNCUL, (LAMA_RUANGAN - di) / LAMA_MUNCUL));
    });
  }

  lepas(): void {
    for (const r of this.siluet) r.lepas();
    this.bahan?.dispose();
    this.grup.removeFromParent();
  }

  private pudarkan(r: RupaPemain): void {
    r.grup.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = false;
      if (!(o.material instanceof MeshLambertMaterial)) {
        o.visible = false;
        return;
      }
      this.bahan ??= Object.assign(o.material.clone(), { transparent: true, opacity: 0.22, depthWrite: false });
      o.material = this.bahan;
    });
  }
}
