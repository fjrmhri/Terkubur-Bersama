import { AdditiveBlending, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, NormalBlending, RingGeometry, type BufferGeometry } from 'three';
import type { JenisBahaya, Kejadian } from '../jaringan/kejadian';
import { gabungBersama, olah } from './bentuk';
import { akarLancip } from './rupa-dasar';

type Letusan = 'paku' | 'gelombang' | 'debu' | 'tangan' | 'batu' | 'api';
const RUPA: Record<JenisBahaya, { warna: number; letusan: Letusan }> = {
  akar: { warna: 0xff7a3a, letusan: 'paku' },
  sulur: { warna: 0xf04a2c, letusan: 'paku' },
  tumbuh: { warna: 0xa8b04a, letusan: 'debu' },
  teriakan: { warna: 0x8fd0f0, letusan: 'gelombang' },
  racun: { warna: 0xa6d04a, letusan: 'debu' },
  air: { warna: 0x6fe0dc, letusan: 'tangan' },
  batu: { warna: 0xffa24a, letusan: 'batu' },
  getar: { warna: 0xffd27a, letusan: 'debu' },
  bara: { warna: 0xff6a24, letusan: 'api' },
};
const LAMA_LETUS = 0.75;

const paku = () => Array.from({ length: 11 }, (_, i) => {
  const s = i * 2.4;
  const r = i ? 0.28 + (i % 3) * 0.24 : 0;
  const [x, z] = [Math.cos(s) * r, Math.sin(s) * r];
  const t = 1.5 - r * 0.9;
  return olah(akarLancip([[x, -0.1, z], [x * 1.15, t * 0.5, z * 1.1], [x * 1.5 + 0.1, t, z * 1.4]], 0.11, 0.012, 6, 5), { warna: i % 2 ? 0x4a3b29 : 0x2c2218, goyang: 0.03, ragam: 0.35 });
});

/** Tangan orang tenggelam yang menjulur dari air. */
const tangan = () => Array.from({ length: 7 }, (_, i) => {
  const s = i * 2.4 + 0.6;
  const r = i ? 0.32 + (i % 3) * 0.2 : 0;
  const [x, z] = [Math.cos(s) * r, Math.sin(s) * r];
  const t = 1.25 - r * 0.6;
  const warna = i % 2 ? 0xb4beb0 : 0x8f9c92;
  return [
    olah(akarLancip([[x, -0.1, z], [x * 1.05 + 0.04, t * 0.5, z], [x * 0.95, t, z * 0.95]], 0.075, 0.05, 6, 6), { warna, goyang: 0.012, ragam: 0.25 }),
    ...[-2, -1, 0, 1, 2].map((j) => olah(akarLancip([[x * 0.95 + j * 0.02, t, z * 0.95], [x * 0.93 + j * 0.05, t + 0.12, z * 0.92 - 0.02], [x * 0.85 + j * 0.055, t + 0.22 - Math.abs(j) * 0.025, z * 0.8]], 0.02, 0.008, 4, 4), { warna, goyang: 0.003 })),
  ];
}).flat();

/** Bijih runcing yang menyembul dari lantai. */
const batu = () => Array.from({ length: 10 }, (_, i) => {
  const s = i * 2.4 + 0.3;
  const r = i ? 0.3 + (i % 3) * 0.22 : 0;
  const t = 1.3 - r * 0.8;
  return olah(new ConeGeometry(0.17 + (i % 2) * 0.05, t, 5).translate(0, t * 0.42, 0), { warna: [0x4b5056, 0x9a5a2c, 0x33383e, 0x8fb6c8][i % 4]!, goyang: 0.03, ragam: 0.35, posisi: [Math.cos(s) * r, 0, Math.sin(s) * r], putar: [Math.sin(s) * r * 0.7, 0, -Math.cos(s) * r * 0.7] });
});

/** Lidah api dari retakan lantai. Menyala sendiri, jadi tidak ikut gelap. */
const api = () => Array.from({ length: 12 }, (_, i) => {
  const s = i * 2.4 + 0.2;
  const r = i ? 0.2 + (i % 4) * 0.2 : 0;
  const t = 1.7 - r * 1.1;
  return olah(new ConeGeometry(0.2 - r * 0.06, t, 5).translate(0, t * 0.45, 0), { warna: [0xffb347, 0xff7a2a, 0xe8481c][i % 3]!, goyang: 0.04, ragam: 0.2, posisi: [Math.cos(s) * r, 0, Math.sin(s) * r], putar: [Math.sin(s) * r * 0.35, i, -Math.cos(s) * r * 0.35] });
});
const BAHAN_BARA = new MeshBasicMaterial({ vertexColors: true, fog: false });

const NAIK: Partial<Record<Letusan, () => BufferGeometry[]>> = { paku, tangan, batu, api };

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
    if (NAIK[this.jenis]) {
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
    const naik = NAIK[this.jenis];
    if (naik) {
      this.letusan = gabungBersama(`bahaya:${this.jenis}`, naik, this.jenis === 'api' ? BAHAN_BARA : undefined);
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
