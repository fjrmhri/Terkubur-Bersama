import { AdditiveBlending, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, NormalBlending, RingGeometry, type BufferGeometry } from 'three';
import type { JenisBahaya, Kejadian } from '../jaringan/kejadian';
import { gabungBersama, olah } from './bentuk';
import { akarLancip } from './rupa-dasar';

type Letusan = 'paku' | 'gelombang' | 'debu';
const RUPA: Record<JenisBahaya, { warna: number; letusan: Letusan }> = {
  akar: { warna: 0xff7a3a, letusan: 'paku' },
  sulur: { warna: 0xf04a2c, letusan: 'paku' },
  tumbuh: { warna: 0xa8b04a, letusan: 'debu' },
  teriakan: { warna: 0x8fd0f0, letusan: 'gelombang' },
};
const LAMA_LETUS = 0.75;

const paku = () => Array.from({ length: 11 }, (_, i) => {
  const s = i * 2.4;
  const r = i ? 0.28 + (i % 3) * 0.24 : 0;
  const [x, z] = [Math.cos(s) * r, Math.sin(s) * r];
  const t = 1.5 - r * 0.9;
  return olah(akarLancip([[x, -0.1, z], [x * 1.15, t * 0.5, z * 1.1], [x * 1.5 + 0.1, t, z * 1.4]], 0.11, 0.012, 6, 5), { warna: i % 2 ? 0x4a3b29 : 0x2c2218, goyang: 0.03, ragam: 0.35 });
});

/** Lingkaran di lantai yang terisi sampai bahayanya datang. */
export class ZonaBahaya {
  readonly grup = new Group();
  private readonly isi: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly cincin: Mesh<BufferGeometry, MeshBasicMaterial>;
  private letusan: Mesh | null = null;
  private umur = 0;
  readonly jenis: Letusan;
  private meletus = false;

  constructor(private readonly k: Extract<Kejadian, { j: 'bahaya' }>) {
    const { warna, letusan } = RUPA[k.jenis];
    this.jenis = letusan;
    const bahan = (opacity: number) => new MeshBasicMaterial({ color: warna, transparent: true, opacity, depthWrite: false, side: DoubleSide, blending: NormalBlending, toneMapped: false });
    this.isi = new Mesh(new CircleGeometry(k.r, 36).rotateX(-Math.PI / 2), bahan(0.24));
    this.cincin = new Mesh(new RingGeometry(k.r - Math.min(0.12, k.r * 0.12), k.r, 48).rotateX(-Math.PI / 2), bahan(0.85));
    this.grup.add(this.isi, this.cincin);
    this.isi.renderOrder = 5;
    this.cincin.renderOrder = 6;
    this.grup.position.set(k.x, 0.07, k.z);
  }

  /** Mengembalikan 'letus' tepat saat bahayanya datang, dan 'habis' setelah hilang. */
  gerak(dt: number, waktu: number): 'jalan' | 'letus' | 'habis' {
    this.umur += dt;
    const { lama, r } = this.k;
    if (this.umur < lama) {
      const t = this.umur / lama;
      this.isi.scale.setScalar(Math.max(0.01, t));
      this.isi.material.opacity = 0.2 + 0.25 * t;
      this.cincin.material.opacity = 0.6 + 0.35 * Math.sin(waktu * (8 + t * 16));
      return 'jalan';
    }
    const awal = !this.meletus;
    if (awal) this.letuskan();
    const t = (this.umur - lama) / LAMA_LETUS;
    this.isi.material.opacity = this.cincin.material.opacity = Math.max(0, 0.5 - t);
    if (this.jenis === 'paku') {
      const naik = t < 0.15 ? t / 0.15 : 1 - Math.max(0, t - 0.45) / 0.55;
      this.letusan!.position.y = -1.6 * (1 - Math.max(0, naik));
    } else if (this.jenis === 'gelombang') {
      const s = Math.max(0.05, r * (1 - (1 - Math.min(1, t)) ** 3));
      this.letusan!.scale.set(s, 1, s);
      (this.letusan!.material as MeshBasicMaterial).opacity = 0.6 * Math.max(0, 1 - t);
    }
    if (t >= 1) return 'habis';
    return awal ? 'letus' : 'jalan';
  }

  private letuskan(): void {
    this.meletus = true;
    this.isi.scale.setScalar(1);
    if (this.jenis === 'paku') {
      this.letusan = gabungBersama('bahaya:paku', paku);
      this.letusan.scale.setScalar(this.k.r);
    } else if (this.jenis === 'gelombang') {
      this.letusan = new Mesh(new CylinderGeometry(1, 1, 2.4, 40, 1, true).translate(0, 1.2, 0), new MeshBasicMaterial({ color: RUPA[this.k.jenis].warna, transparent: true, opacity: 0.6, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
    }
    if (this.letusan) this.grup.add(this.letusan);
  }

  get r(): number {
    return this.k.r;
  }

  lepas(): void {
    this.grup.removeFromParent();
    for (const m of [this.isi, this.cincin, ...(this.jenis === 'gelombang' && this.letusan ? [this.letusan as Mesh<BufferGeometry, MeshBasicMaterial>] : [])]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
