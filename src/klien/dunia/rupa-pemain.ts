import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, IcosahedronGeometry, LatheGeometry, PointLight, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector2, type Mesh, type Vector3 } from 'three';
import { BADAN } from '../../data/gerak';
import { gabung, olah } from './bentuk';
import { lentera, type Api } from './rupa-ruangan';

/** Warna kain dan nama menurut tempat 0 sampai 3. */
export const WARNA_PEMAIN = ['#D9A441', '#6AA5CC', '#D0654C', '#93B058'] as const;

const KAIN = 0x2b2723;
const KAIN_GELAP = 0x191613;
const KULIT = 0x8f8069;

const TINGGI_NAMA = 0.17;
const JARAK_NAMA = { penuh: 9, hilang: 18 };

/** Nama melayang di atas kepala. Tertutup dinding, supaya tidak membocorkan posisi teman. */
function papanNama(nama: string, warna: string): Sprite {
  const kanvas = document.createElement('canvas');
  const c = kanvas.getContext('2d')!;
  const huruf = '700 44px "Alegreya Sans", sans-serif';
  c.font = huruf;
  kanvas.width = Math.ceil(c.measureText(nama).width) + 24;
  kanvas.height = 60;
  c.font = huruf;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 9;
  c.strokeStyle = 'rgba(10,8,7,0.85)';
  c.strokeText(nama, kanvas.width / 2, 31);
  c.fillStyle = warna;
  c.fillText(nama, kanvas.width / 2, 31);
  const papan = new Sprite(new SpriteMaterial({ map: new CanvasTexture(kanvas), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  papan.scale.set((TINGGI_NAMA * kanvas.width) / kanvas.height, TINGGI_NAMA, 1);
  return papan;
}

/** Orang terkutuk berjubah dengan lentera di tangan kanan. Menghadap ke -z. */
export class RupaPemain {
  readonly grup = new Group();
  private readonly badan = new Group();
  private readonly jubah: Mesh;
  private readonly kepala = new Group();
  private readonly tangan = new Group();
  private readonly kaki: Mesh[] = [];
  private readonly api: Api;
  private readonly papan: Sprite;
  private fase = 0;
  private rendah = 0;
  private laju = 0;
  private lalu: { x: number; z: number } | null = null;

  constructor(warnaNama: string, nama: string, private readonly cahaya: PointLight | null) {
    // Cahaya lentera jingga memakan hijau dan biru. Diimbangi supaya warna pemain tetap bisa dibedakan.
    const warna = new Color(warnaNama).multiply(new Color(0.3, 0.6, 1.7));
    const profil = [[0.4, 0.12], [0.37, 0.35], [0.29, 0.75], [0.25, 1.05], [0.27, 1.25], [0.21, 1.4], [0.1, 1.48]].map(([r, y]) => new Vector2(r, y));
    this.jubah = gabung([
      olah(new LatheGeometry(profil, 9), { warna: KAIN, goyang: 0.035, ragam: 0.25 }),
      olah(new LatheGeometry([[0.275, 0.92], [0.285, 0.99]].map(([r, y]) => new Vector2(r, y)), 9), { warna, goyang: 0.008 }),
      olah(new BoxGeometry(0.09, 0.5, 0.03), { warna, goyang: 0.012, posisi: [0.1, 0.68, -0.3], putar: [-0.12, 0, 0.06] }),
      // Kain kafan yang terseret di belakang.
      olah(new BoxGeometry(0.5, 0.9, 0.05, 3, 4, 1), { warna: KAIN_GELAP, goyang: 0.05, posisi: [0, 0.72, 0.3], putar: [0.22, 0, 0] }),
    ]);
    const tudung = gabung([
      olah(new IcosahedronGeometry(0.21, 1), { warna: KAIN, goyang: 0.02, skala: [0.95, 1.12, 1.1], posisi: [0, 0.12, 0.03] }),
      olah(new TorusGeometry(0.135, 0.035, 5, 9), { warna, goyang: 0.008, skala: [1, 1.2, 1], posisi: [0, 0.1, -0.16], putar: [-0.12, 0, 0] }),
      olah(new SphereGeometry(0.13, 7, 6), { warna: 0x050404, skala: [0.95, 1.15, 0.6], posisi: [0, 0.1, -0.15] }),
      olah(new BoxGeometry(0.08, 0.05, 0.04), { warna: KULIT, goyang: 0.01, posisi: [0, 0.015, -0.2] }),
    ]);
    this.kepala.add(tudung);
    this.kepala.position.y = 1.46;

    const lengan = gabung([
      olah(new CylinderGeometry(0.1, 0.06, 0.5, 6), { warna: KAIN, goyang: 0.015, putar: [1.25, 0, 0], posisi: [0, 0, -0.22] }),
      olah(new BoxGeometry(0.07, 0.08, 0.1), { warna: KULIT, goyang: 0.01, posisi: [0, -0.08, -0.48] }),
    ]);
    const kiri = gabung([
      olah(new CylinderGeometry(0.1, 0.07, 0.55, 6), { warna: KAIN, goyang: 0.015, putar: [0.25, 0, -0.12], posisi: [-0.27, 1.05, -0.06] }),
      olah(new BoxGeometry(0.06, 0.13, 0.08), { warna: KULIT, goyang: 0.012, posisi: [-0.31, 0.74, -0.14] }),
    ]);
    const { grup: lampu, api } = lentera();
    this.api = api;
    lampu.position.set(0, -0.42, -0.5);
    this.tangan.add(lengan, lampu);
    this.tangan.position.set(0.25, 1.22, 0);
    for (const x of [-0.12, 0.12]) {
      const k = gabung([olah(new BoxGeometry(0.12, 0.14, 0.28), { warna: KAIN_GELAP, goyang: 0.015, posisi: [0, 0.07, -0.05] })]);
      k.position.x = x;
      this.kaki.push(k);
    }
    this.badan.add(this.jubah, this.kepala, this.tangan, kiri);
    this.papan = papanNama(nama, warnaNama);
    this.grup.add(this.badan, ...this.kaki, this.papan);
    if (cahaya) {
      cahaya.position.set(0.25, 1.05, -0.62);
      this.grup.add(cahaya);
    }
  }

  /** `kuat` adalah terang lentera, 0 sampai 1. */
  gerak(p: { x: number; y: number; z: number; putar: number; angguk: number; jongkok: boolean }, waktu: number, dt: number, mata: Vector3, kuat = 1): void {
    if (this.lalu && dt > 0) {
      const v = Math.hypot(p.x - this.lalu.x, p.z - this.lalu.z) / dt;
      this.laju += (Math.min(v, 8) - this.laju) * Math.min(1, dt * 10);
    }
    this.lalu = { x: p.x, z: p.z };
    this.grup.position.set(p.x, p.y, p.z);
    this.grup.rotation.y = p.putar;
    this.fase += dt * (2.5 + this.laju * 1.9);
    const ayun = Math.min(1, this.laju / 3.5);
    const s = Math.sin(this.fase);
    this.rendah += ((p.jongkok ? 1 : 0) - this.rendah) * Math.min(1, dt * 12);
    const tinggi = 1 - this.rendah * (1 - BADAN.tinggiJongkok / BADAN.tinggiBerdiri);
    this.badan.scale.y = tinggi;
    this.badan.position.y = Math.abs(s) * 0.035 * ayun + Math.sin(waktu * 1.4) * 0.006;
    this.badan.rotation.set(-0.06 * ayun - this.rendah * 0.25, 0, s * 0.03 * ayun);
    this.kepala.rotation.x = Math.max(-0.7, Math.min(0.7, p.angguk * 0.7));
    this.tangan.rotation.x = Math.max(-0.5, Math.min(0.6, p.angguk * 0.6)) + s * 0.05 * ayun;
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase + i * Math.PI);
      k.position.z = f * 0.28 * ayun;
      k.position.y = Math.max(0, Math.cos(this.fase + i * Math.PI)) * 0.12 * ayun;
    });
    this.papan.position.y = 1.86 * tinggi + 0.2;
    const jarak = mata.distanceTo(this.grup.position);
    this.papan.material.opacity = Math.min(1, Math.max(0, (JARAK_NAMA.hilang - jarak) / (JARAK_NAMA.hilang - JARAK_NAMA.penuh)));
    this.api.gerak(waktu, kuat);
    if (this.cahaya) {
      this.cahaya.position.y = 1.05 * tinggi;
      this.cahaya.intensity = 7 * kuat * (0.9 + 0.1 * Math.sin(waktu * 8.3));
    }
  }

  lepas(): void {
    if (this.cahaya) {
      this.cahaya.intensity = 0;
      this.cahaya.removeFromParent();
    }
    this.papan.material.map?.dispose();
    this.papan.material.dispose();
    this.grup.removeFromParent();
    this.grup.traverse((o) => (o as Mesh).geometry?.dispose());
  }
}
