import { BufferGeometry, Color, Float32BufferAttribute, Points, PointsMaterial, type Vector3 } from 'three';
import type { Tema } from './tema';

const BANYAK = 620;
/** Kotak di sekitar kamera yang selalu terisi serpihan, dalam meter. */
const KOTAK = [18, 9, 18] as const;
const SEBAGIAN_BARA = 0.12;
/** Serpihan yang terlalu dekat dengan mata tampak sebagai kotak besar, jadi disembunyikan. */
const TERDEKAT = 1.4;

/** Jelaga yang terus turun di sekitar pemain, dengan sedikit bara yang masih menyala. */
export class HujanAbu {
  readonly titik: Points<BufferGeometry, PointsMaterial>;
  private readonly asal: Float32Array;
  private readonly laju: Float32Array;

  constructor() {
    this.asal = Float32Array.from({ length: BANYAK * 3 }, (_, i) => Math.random() * KOTAK[i % 3]!);
    this.laju = Float32Array.from({ length: BANYAK }, () => 0.35 + Math.random() * 0.55);
    const g = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(new Float32Array(BANYAK * 3), 3))
      .setAttribute('color', new Float32BufferAttribute(new Float32Array(BANYAK * 3), 3));
    this.titik = new Points(g, new PointsMaterial({ size: 0.034, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false }));
    this.titik.frustumCulled = false;
    this.titik.visible = false;
  }

  atur(hujan: Tema['hujan']): void {
    this.titik.visible = !!hujan;
    if (!hujan) return;
    const c = this.titik.geometry.getAttribute('color');
    const w = new Color();
    for (let i = 0; i < BANYAK; i++) {
      w.set(i < BANYAK * SEBAGIAN_BARA ? hujan.bara : hujan.abu).multiplyScalar(0.55 + ((i * 7) % 10) / 22);
      c.setXYZ(i, w.r, w.g, w.b);
    }
    c.needsUpdate = true;
  }

  /** Setiap serpihan tetap di tempatnya di dunia, dan pindah ke sisi lain begitu kamera menjauh. */
  gerak(waktu: number, mata: Vector3): void {
    if (!this.titik.visible) return;
    const p = this.titik.geometry.getAttribute('position');
    const pusat = [mata.x, mata.y + 1.5, mata.z] as const;
    const bungkus = (n: number, sumbu: 0 | 1 | 2) => {
      const l = KOTAK[sumbu];
      const r = (((n - pusat[sumbu] + l / 2) % l) + l) % l;
      return pusat[sumbu] + r - l / 2;
    };
    for (let i = 0; i < BANYAK; i++) {
      const v = this.laju[i]!;
      const x = bungkus(this.asal[i * 3]! + Math.sin(waktu * v + i) * 0.35 + waktu * 0.22, 0);
      const z = bungkus(this.asal[i * 3 + 2]! + Math.cos(waktu * v * 0.8 + i * 1.7) * 0.35, 2);
      const dekat = Math.hypot(x - mata.x, z - mata.z) < TERDEKAT;
      p.setXYZ(i, x, dekat ? -50 : bungkus(this.asal[i * 3 + 1]! - waktu * v, 1), z);
    }
    p.needsUpdate = true;
  }
}
