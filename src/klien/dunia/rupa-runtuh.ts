import { AdditiveBlending, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, RingGeometry, Vector3, type BufferGeometry } from 'three';
import { BAHAN_DASAR, olah } from './bentuk';
import type { SumberCahaya } from './rupa-ruangan';

const WARNA = 0xffc65a;
const BANYAK_BATU = 110;
const JAUH_BATU = 19;
const TINGGI_JATUH = 7.5;
const LAMA_JATUH = 0.42;
const LAMA_SISA = 2.6;

interface Batu {
  x: number;
  z: number;
  tunda: number;
  besar: number;
  putar: number;
}

/** Atap yang retak lalu jatuh, dengan cahaya di satu pilar yang tetap bertahan. */
export class RupaRuntuh {
  readonly grup = new Group();
  readonly cahaya: SumberCahaya;
  private readonly tiang: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly cincin: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly batu: InstancedMesh;
  private readonly letak: Batu[] = [];
  private umur = 0;
  private jatuh = false;

  constructor(private readonly x: number, private readonly z: number, r: number, private readonly lama: number) {
    const bahan = () => new MeshBasicMaterial({ color: WARNA, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
    this.tiang = new Mesh(new CylinderGeometry(r * 0.75, r, 7, 28, 1, true).translate(0, 3.5, 0), bahan());
    this.cincin = new Mesh(new RingGeometry(r * 0.94, r, 48).rotateX(-Math.PI / 2).translate(0, 0.07, 0), bahan());
    this.tiang.renderOrder = this.cincin.renderOrder = 6;
    this.grup.position.set(x, 0, z);
    this.batu = new InstancedMesh(olah(new DodecahedronGeometry(1, 0), { warna: 0x555b62, goyang: 0.16, ragam: 0.4 }), BAHAN_DASAR, BANYAK_BATU);
    this.batu.frustumCulled = false;
    this.batu.visible = false;
    for (let i = 0; i < BANYAK_BATU; i++) {
      const s = Math.random() * Math.PI * 2;
      const d = Math.sqrt((r + 0.6) ** 2 + Math.random() * (JAUH_BATU ** 2 - (r + 0.6) ** 2));
      this.letak.push({ x: Math.cos(s) * d, z: Math.sin(s) * d, tunda: Math.random() * 0.35, besar: 0.12 + Math.random() ** 2 * 0.5, putar: Math.random() * 6 });
    }
    this.grup.add(this.tiang, this.cincin, this.batu);
    this.cahaya = { x, y: 2.6, z, terang: 0, warna: WARNA, fase: 0 };
  }

  /** Mengembalikan titik debu yang gugur, atau 'jatuh' tepat saat atapnya runtuh. */
  gerak(dt: number, waktu: number): 'jalan' | 'jatuh' | 'habis' {
    this.umur += dt;
    const sisa = this.lama - this.umur;
    const denyut = 0.75 + 0.25 * Math.sin(waktu * (5 + 9 * Math.min(1, this.umur / this.lama)));
    const kuat = sisa > 0 ? Math.min(1, this.umur * 3) : Math.max(0, 1 + sisa);
    this.tiang.material.opacity = 0.26 * kuat * denyut;
    this.cincin.material.opacity = 0.9 * kuat * denyut;
    this.cahaya.terang = 16 * kuat;
    if (sisa > 0) return 'jalan';
    this.gerakBatu(-sisa);
    if (!this.jatuh) {
      this.jatuh = true;
      this.batu.visible = true;
      return 'jatuh';
    }
    return -sisa > LAMA_SISA ? 'habis' : 'jalan';
  }

  /** Titik acak di luar tempat aman, untuk debu yang gugur sebelum atapnya jatuh. */
  titikDebu(): [number, number] {
    const b = this.letak[Math.floor(Math.random() * BANYAK_BATU)]!;
    return [this.x + b.x * 0.8, this.z + b.z * 0.8];
  }

  private gerakBatu(t: number): void {
    const m = new Matrix4();
    const [q, sumbu, di, skala] = [new Quaternion(), new Vector3(0.5, 0.6, 0.62), new Vector3(), new Vector3()];
    this.letak.forEach((b, i) => {
      const n = Math.max(0, t - b.tunda) / LAMA_JATUH;
      const y = n < 1 ? TINGGI_JATUH * (1 - n * n) : 0;
      const hilang = Math.min(1, Math.max(0, (LAMA_SISA - t) / 0.7));
      this.batu.setMatrixAt(i, m.compose(di.set(b.x, y + b.besar * 0.3, b.z), q.setFromAxisAngle(sumbu, b.putar + Math.min(n, 1) * 5), skala.setScalar(b.besar * hilang)));
    });
    this.batu.instanceMatrix.needsUpdate = true;
  }

  lepas(): void {
    this.grup.removeFromParent();
    for (const m of [this.tiang, this.cincin]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.batu.geometry.dispose();
    this.batu.dispose();
  }
}
