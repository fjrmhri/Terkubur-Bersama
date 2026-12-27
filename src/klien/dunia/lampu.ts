import { Group, PointLight, type Vector3 } from 'three';
import { LAMPU_DUNIA } from '../../data/tampilan';
import { kedip, type SumberCahaya } from './rupa-ruangan';

const JAUH = 24;
const JANGKAU = 9;
const PETA_BAYANG = 512;
/** Bayangan api dihitung setiap sekian bingkai. */
const JEDA_BAYANG = 4;

interface Lampu {
  cahaya: PointLight;
  milik: SumberCahaya | null;
  kuat: number;
}

/**
 * Sejumlah lampu tetap yang dipindahkan ke sumber cahaya terdekat.
 * Jumlahnya hanya berubah saat pilihan grafik atau jumlah pemain berubah, jadi shader tidak dikompilasi ulang saat berpindah tempat.
 */
export class KumpulanLampu {
  readonly grup = new Group();
  readonly cahaya: readonly PointLight[];
  private readonly lampu: Lampu[] = Array.from({ length: LAMPU_DUNIA.maks }, () => ({ cahaya: new PointLight(0xffffff, 0, JANGKAU, 1.7), milik: null, kuat: 0 }));
  private pakai: number = LAMPU_DUNIA.maks;
  /** Lampu pertama sebanyak ini menjatuhkan bayangan, dan selalu dipasang di api terdekat. */
  private berbayang = 0;
  private ke = 0;

  constructor() {
    this.cahaya = this.lampu.map((l) => l.cahaya);
    this.grup.add(...this.cahaya);
    for (const { shadow } of this.cahaya) {
      shadow.mapSize.set(PETA_BAYANG, PETA_BAYANG);
      shadow.camera.near = 0.4;
      shadow.camera.far = JANGKAU;
      shadow.bias = -0.006;
      shadow.normalBias = 0.06;
      shadow.autoUpdate = false;
    }
  }

  atur(banyak: number, berbayang: number): void {
    this.pakai = banyak;
    this.berbayang = Math.min(berbayang, banyak);
    this.lampu.forEach((l, i) => {
      l.cahaya.visible = i < banyak;
      l.cahaya.castShadow = i < this.berbayang;
      if (l.cahaya.visible) return;
      l.milik = null;
      l.kuat = 0;
    });
  }

  gerak(waktu: number, dt: number, mata: Vector3, sumber: readonly SumberCahaya[], redup = 1): void {
    const jarak = (s: SumberCahaya) => Math.hypot(s.x - mata.x, s.z - mata.z);
    const ingin = sumber.filter((s) => s.terang > 0 && jarak(s) < JAUH).sort((a, b) => jarak(a) - jarak(b)).slice(0, this.pakai);
    const golongan = [
      { lampu: this.lampu.slice(0, this.berbayang), ingin: ingin.slice(0, this.berbayang) },
      { lampu: this.lampu.slice(this.berbayang, this.pakai), ingin: ingin.slice(this.berbayang) },
    ];
    const perbarui = this.ke++ % JEDA_BAYANG === 0;
    for (const g of golongan) {
      const sisa = g.ingin.filter((s) => !g.lampu.some((l) => l.milik === s));
      for (const l of g.lampu) {
        const tetap = !!l.milik && g.ingin.includes(l.milik);
        l.kuat += ((tetap ? 1 : 0) - l.kuat) * Math.min(1, dt * 5);
        if (!tetap && l.kuat < 0.04) {
          l.kuat = 0;
          l.milik = sisa.shift() ?? null;
          if (l.milik) l.cahaya.color.set(l.milik.warna);
          l.cahaya.shadow.needsUpdate = true;
        }
        if (l.milik) l.cahaya.position.set(l.milik.x, l.milik.y, l.milik.z);
        if (perbarui) l.cahaya.shadow.needsUpdate = true;
        l.cahaya.intensity = l.milik ? l.milik.terang * l.kuat * redup * kedip(waktu, l.milik.fase) : 0;
      }
    }
  }

  kosongkan(): void {
    for (const l of this.lampu) {
      l.milik = null;
      l.kuat = 0;
    }
  }
}
