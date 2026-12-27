import { Group, PointLight, type Vector3 } from 'three';
import { kedip, type SumberCahaya } from './rupa-ruangan';

const BANYAK = 6;
const JAUH = 24;

/**
 * Sejumlah lampu tetap yang dipindahkan ke sumber cahaya terdekat.
 * Jumlahnya tidak pernah berubah, jadi shader tidak dikompilasi ulang saat berpindah tempat.
 */
export class KumpulanLampu {
  readonly grup = new Group();
  private readonly lampu = Array.from({ length: BANYAK }, () => ({ cahaya: new PointLight(0xffffff, 0, 9, 1.7), milik: null as SumberCahaya | null, kuat: 0 }));

  constructor() {
    this.grup.add(...this.lampu.map((l) => l.cahaya));
  }

  gerak(waktu: number, dt: number, mata: Vector3, sumber: readonly SumberCahaya[], redup = 1): void {
    const jarak = (s: SumberCahaya) => Math.hypot(s.x - mata.x, s.z - mata.z);
    const ingin = sumber.filter((s) => s.terang > 0 && jarak(s) < JAUH).sort((a, b) => jarak(a) - jarak(b)).slice(0, BANYAK);
    const sisa = ingin.filter((s) => !this.lampu.some((l) => l.milik === s));
    for (const l of this.lampu) {
      const tetap = !!l.milik && ingin.includes(l.milik);
      l.kuat += ((tetap ? 1 : 0) - l.kuat) * Math.min(1, dt * 5);
      if (!tetap && l.kuat < 0.04) {
        l.kuat = 0;
        l.milik = sisa.shift() ?? null;
        if (l.milik) l.cahaya.color.set(l.milik.warna);
      }
      if (l.milik) l.cahaya.position.set(l.milik.x, l.milik.y, l.milik.z);
      l.cahaya.intensity = l.milik ? l.milik.terang * l.kuat * redup * kedip(waktu, l.milik.fase) : 0;
    }
  }

  kosongkan(): void {
    for (const l of this.lampu) {
      l.milik = null;
      l.kuat = 0;
    }
  }
}
