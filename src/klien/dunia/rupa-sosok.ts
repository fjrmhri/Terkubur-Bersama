import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, type Vector3 } from 'three';
import { RUPA_TEROR } from '../../data/teror';
import { RupaPemain } from './rupa-pemain';

/** Kabut yang sedikit lebih terang di belakang sosok, supaya bentuknya terbaca di tempat gelap. */
function gambarKabut(): CanvasTexture {
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 64;
  const c = kanvas.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(Math.cos((Math.PI * i) / 8) + 1) / 2})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(kanvas);
}

/** Sosok bertudung tanpa wajah dan tanpa lentera yang berdiri di dalam kabut, lalu larut saat didekati atau ditatap. */
export class RupaSosok {
  readonly grup = new Group();
  private readonly rupa = new RupaPemain('#000000', '', null);
  private readonly bahan = new MeshBasicMaterial({ color: 0x020202, transparent: true, opacity: 0 });
  private readonly kabut = new Sprite(new SpriteMaterial({ map: gambarKabut(), transparent: true, depthWrite: false, fog: false }));
  private sisa = 0;
  private umur = 0;
  private ditatap = 0;
  private pekat = 0;
  private di = { x: 0, z: 0 };

  /** Dibentuk sejak tempatnya dipasang, supaya shadernya sudah siap sebelum ia muncul. */
  constructor() {
    this.grup.add(this.rupa.grup);
    this.gelapkan();
    this.kabut.scale.set(...RUPA_TEROR.sosok.kabut.ukuran, 1);
    this.grup.add(this.kabut);
    this.grup.visible = false;
  }

  muncul(x: number, z: number, lama: number, warnaKabut: Color): void {
    this.di = { x, z };
    this.kabut.material.color.copy(warnaKabut).multiplyScalar(RUPA_TEROR.sosok.kabut.terang);
    this.sisa = lama;
    this.umur = this.ditatap = this.pekat = 0;
  }

  get terlihat(): boolean {
    return this.grup.visible;
  }

  gerak(dt: number, waktu: number, mata: Vector3, putar: number): void {
    const { dekat, tatap, sudutTatap, muncul, larut } = RUPA_TEROR.sosok;
    if (this.sisa <= 0 && this.pekat <= 0) {
      this.grup.visible = false;
      return;
    }
    const [dx, dz] = [this.di.x - mata.x, this.di.z - mata.z];
    const jarak = Math.hypot(dx, dz);
    const sudut = Math.acos(Math.min(1, Math.max(-1, (-dx * Math.sin(putar) - dz * Math.cos(putar)) / Math.max(0.01, jarak))));
    this.umur += dt;
    this.sisa -= dt;
    if (sudut < sudutTatap && this.umur > muncul) this.ditatap += dt;
    if (jarak < dekat || this.ditatap > tatap) this.sisa = 0;
    this.pekat = this.sisa > 0 ? Math.min(1, this.pekat + dt / muncul) : Math.max(0, this.pekat - dt / larut);
    this.grup.visible = this.pekat > 0;
    this.bahan.opacity = this.pekat;
    this.kabut.material.opacity = this.pekat * RUPA_TEROR.sosok.kabut.pekat;
    this.kabut.position.set(this.di.x + (dx / Math.max(0.01, jarak)) * 0.7, 1.25, this.di.z + (dz / Math.max(0.01, jarak)) * 0.7);
    this.rupa.gerak({ x: this.di.x, y: 0, z: this.di.z, putar: Math.atan2(dx, dz), angguk: -0.12, jongkok: false }, waktu * 0.25, dt * 0.25, mata, 0);
  }

  lepas(): void {
    this.rupa.lepas();
    this.bahan.dispose();
    this.kabut.material.map?.dispose();
    this.kabut.material.dispose();
    this.grup.removeFromParent();
  }

  /** Semua bagiannya satu warna. Lentera, nama, dan tandanya tidak digambar. */
  private gelapkan(): void {
    this.rupa.grup.traverse((o) => {
      if (o instanceof Sprite) o.scale.setScalar(0);
      if (!(o instanceof Mesh)) return;
      o.castShadow = o.receiveShadow = false;
      o.material = this.bahan;
    });
  }
}
