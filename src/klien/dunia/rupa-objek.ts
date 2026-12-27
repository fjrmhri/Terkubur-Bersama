import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { buatAcak } from '../../bersama/acak';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Objek, Ruangan } from '../../bersama/ruangan';
import type { Bahan } from '../../data/bahan';
import { gabung, olah } from './bentuk';
import { lentera } from './lentera';
import { batangLilin, type SumberCahaya } from './rupa-ruangan';
import type { Tema } from './tema';

const BESI = 0x2c2622;
const KUNINGAN = 0x8a6a2e;
const TINGGI_PINTU = 3.4;
const NYALA_ALTAR = 0x7fb4d8;

type Acak = () => number;

interface RupaObjek {
  grup: Group;
  /** `n` adalah 0 untuk keadaan awal dan 1 setelah dipakai. */
  atur(n: number, waktu: number): void;
}

function pintu(o: Objek, t: Tema): RupaObjek {
  const grup = new Group();
  const p: BufferGeometry[] = [];
  const kayu = new Color(t.kayu).lerp(new Color(0x55564f), 0.55);
  const papan = 6;
  for (let i = 0; i < papan; i++) {
    const l = o.lebar! / papan;
    p.push(olah(new BoxGeometry(l - 0.03, TINGGI_PINTU - (i % 2) * 0.12, 0.13, 1, 4, 1), { warna: kayu, goyang: 0.015, ragam: 0.3, posisi: [(i + 0.5) * l - o.lebar! / 2, TINGGI_PINTU / 2, 0] }));
  }
  for (const y of [0.6, 1.7, 2.8]) p.push(olah(new BoxGeometry(o.lebar! - 0.05, 0.16, 0.2), { warna: BESI, goyang: 0.008, posisi: [0, y, 0] }));
  for (const s of [-1, 1]) p.push(olah(new TorusGeometry(0.13, 0.022, 5, 10), { warna: KUNINGAN, posisi: [0.22, 1.25, s * 0.13] }));
  const daun = gabung(p);
  grup.add(daun);
  return { grup, atur: (n) => {
    daun.position.y = -(1 - n) * (TINGGI_PINTU + 0.1);
    daun.visible = n > 0.01;
  } };
}

function peti(t: Tema): RupaObjek {
  const grup = new Group();
  const [l, d] = [1.05, 0.66];
  const badan = [olah(new BoxGeometry(l, 0.42, d), { warna: t.kayu, goyang: 0.012, posisi: [0, 0.21, 0] })];
  const tutup = [olah(new CylinderGeometry(d / 2, d / 2, l, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), { warna: t.kayu, goyang: 0.012, posisi: [0, 0, d / 2] })];
  for (const x of [-0.42, 0, 0.42]) {
    badan.push(olah(new BoxGeometry(0.08, 0.44, d + 0.03), { warna: KUNINGAN, goyang: 0.004, posisi: [x, 0.22, 0] }));
    tutup.push(olah(new CylinderGeometry(d / 2 + 0.015, d / 2 + 0.015, 0.08, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), { warna: KUNINGAN, posisi: [x, 0, d / 2] }));
  }
  tutup.push(olah(new BoxGeometry(0.14, 0.16, 0.05), { warna: 0xc79a45, posisi: [0, -0.02, d + 0.02] }));
  badan.push(olah(new BoxGeometry(l - 0.12, 0.02, d - 0.12), { warna: 0x14100c, posisi: [0, 0.425, 0] }));
  const atas = gabung(tutup);
  atas.position.set(0, 0.43, -d / 2);
  grup.add(gabung(badan), atas);
  return { grup, atur: (n) => atas.rotation.set(-n * 1.9, 0, 0) };
}

function gerbang(t: Tema): RupaObjek {
  const grup = new Group();
  const p: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) p.push(olah(new BoxGeometry(0.62, 0.6, 0.62), { warna: i % 2 ? t.batuGelap : t.batu, goyang: 0.035, posisi: [s * 1.35, 0.3 + i * 0.6, 0] }));
    p.push(batangLilin(0.22, 0.05).translate(s * 0.95, 0, 0.55), batangLilin(0.34, 0.06).translate(s * 1.12, 0, 0.7));
  }
  for (let i = 0; i < 7; i++) {
    const s = (i / 6) * Math.PI;
    p.push(olah(new BoxGeometry(0.72, 0.5, 0.62), { warna: i % 2 ? t.batu : t.batuGelap, goyang: 0.035, putar: [0, 0, s + Math.PI / 2], posisi: [Math.cos(s) * 1.35, 3 + Math.sin(s) * 0.95, 0] }));
  }
  const gelap = new Mesh(new PlaneGeometry(2.15, 3.7).translate(0, 1.8, -0.12), new MeshBasicMaterial({ color: 0x050403, fog: false }));
  const tirai = new Mesh(
    new PlaneGeometry(2.1, 3.4, 1, 6).translate(0, 1.7, 0),
    new MeshBasicMaterial({ color: 0xe0b060, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }),
  );
  grup.add(gabung(p), gelap, tirai);
  return { grup, atur: (_, w) => {
    tirai.material.opacity = 0.14 + 0.05 * Math.sin(w * 1.7) + 0.02 * Math.sin(w * 4.1);
  } };
}

/** Titik panen. Setelah diambil hanya tersisa bekasnya. */
function sumber(bahan: Bahan, t: Tema, a: Acak): RupaObjek {
  const grup = new Group();
  const isi: BufferGeometry[] = [];
  const bekas: BufferGeometry[] = [];
  const n = (min: number, maks: number) => min + (maks - min) * a();
  if (bahan === 'kayu') {
    for (let i = 0; i < 6; i++) {
      const y = 0.13 + Math.floor(i / 3) * 0.22;
      isi.push(olah(new CylinderGeometry(0.11, 0.13, n(1.1, 1.5), 7), { warna: 0x6b5034, goyang: 0.015, ragam: 0.3, putar: [0, n(-0.12, 0.12), Math.PI / 2], posisi: [0, y, ((i % 3) - 1) * 0.25] }));
    }
    bekas.push(olah(new CylinderGeometry(0.26, 0.34, 0.34, 8), { warna: 0x5a432c, goyang: 0.03, posisi: [0.2, 0.15, -0.5] }));
  } else if (bahan === 'batu') {
    for (let i = 0; i < 5; i++) isi.push(olah(new IcosahedronGeometry(n(0.2, 0.42), 0), { warna: 0x8b9183, goyang: 0.05, posisi: [n(-0.45, 0.45), n(0.12, 0.42), n(-0.4, 0.4)], putar: [a() * 3, a() * 3, 0] }));
    bekas.push(olah(new IcosahedronGeometry(0.5, 1), { warna: t.batuGelap, goyang: 0.06, skala: [1.2, 0.25, 1], posisi: [0, 0.02, 0] }));
  } else if (bahan === 'herbal') {
    for (let i = 0; i < 9; i++) {
      const [x, z, y] = [n(-0.4, 0.4), n(-0.4, 0.4), n(0.3, 0.62)];
      isi.push(olah(new CylinderGeometry(0.012, 0.018, y, 4), { warna: 0x5f7a45, posisi: [x, y / 2, z] }));
      isi.push(olah(new ConeGeometry(0.075, 0.12, 5), { warna: 0xa9c4e8, ragam: 0.1, putar: [Math.PI, 0, 0], posisi: [x, y + 0.04, z] }));
    }
    for (let i = 0; i < 8; i++) bekas.push(olah(new ConeGeometry(0.05, 0.24, 3), { warna: 0x55693c, putar: [n(-0.8, 0.8), a() * 6, n(-0.8, 0.8)], posisi: [n(-0.4, 0.4), 0.08, n(-0.4, 0.4)] }));
  } else {
    for (let i = 0; i < 6; i++) {
      const [x, z, r, y] = [n(-0.4, 0.4), n(-0.4, 0.4), n(0.1, 0.19), n(0.14, 0.3)];
      isi.push(olah(new CylinderGeometry(r * 0.35, r * 0.45, y, 6), { warna: 0xcbb994, posisi: [x, y / 2, z] }));
      isi.push(olah(new SphereGeometry(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), { warna: 0xa8573a, goyang: 0.008, posisi: [x, y - 0.02, z] }));
    }
    bekas.push(olah(new IcosahedronGeometry(0.4, 1), { warna: t.tanah, goyang: 0.05, skala: [1, 0.2, 1], posisi: [0, 0, 0] }));
  }
  const utuh = gabung(isi);
  grup.add(utuh, gabung(bekas));
  return { grup, atur: (k) => {
    utuh.visible = k < 0.98;
    utuh.scale.setScalar(Math.max(0.01, 1 - k * 0.6));
  } };
}

function altar(t: Tema, a: Acak): RupaObjek {
  const grup = new Group();
  const p = [
    olah(new BoxGeometry(2.3, 0.2, 1.4), { warna: t.batuGelap, goyang: 0.03, posisi: [0, 0.1, 0] }),
    olah(new BoxGeometry(1.6, 0.62, 0.86), { warna: t.batu, goyang: 0.03, posisi: [0, 0.5, 0] }),
    olah(new BoxGeometry(2.2, 0.18, 1.25, 4, 1, 2), { warna: t.batuGelap, goyang: 0.03, posisi: [0, 0.91, 0] }),
    olah(new CylinderGeometry(0.32, 0.18, 0.2, 9, 1, true), { warna: KUNINGAN, goyang: 0.01, posisi: [0, 1.1, 0] }),
  ];
  const api = new Group();
  for (let i = 0; i < 6; i++) p.push(batangLilin(0.12 + a() * 0.2, 0.045).translate((i < 3 ? -1 : 1) * (0.62 + a() * 0.35), 1, (a() - 0.5) * 0.9));
  const nyala = (r: number, tinggi: number, warna: number) => new Mesh(new ConeGeometry(r, tinggi, 6).translate(0, tinggi / 2, 0), new MeshBasicMaterial({ color: warna, fog: false, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  api.add(nyala(0.2, 0.75, 0x3f76a8), nyala(0.11, 0.45, 0xcfe8ff));
  api.position.y = 1.08;
  grup.add(gabung(p), api);
  return { grup, atur: (_, w) => api.scale.set(1 + 0.08 * Math.sin(w * 6.1), 1 + 0.16 * Math.sin(w * 8.3) + 0.08 * Math.sin(w * 19), 1) };
}

function pedagang(t: Tema): RupaObjek {
  const grup = new Group();
  const kain = 0x4a2f3d;
  const p: BufferGeometry[] = [
    // Gerobak dengan atap kain.
    olah(new BoxGeometry(2.4, 0.14, 1.15), { warna: t.kayu, goyang: 0.012, posisi: [0, 0.72, 0] }),
    olah(new BoxGeometry(2.4, 0.3, 0.08), { warna: t.kayu, goyang: 0.012, posisi: [0, 0.9, 0.56] }),
    olah(new BoxGeometry(2.4, 0.3, 0.08), { warna: t.kayu, goyang: 0.012, posisi: [0, 0.9, -0.56] }),
  ];
  for (const x of [-0.8, 0.8]) for (const z of [-0.68, 0.68]) p.push(olah(new TorusGeometry(0.4, 0.055, 5, 12), { warna: 0x2f271f, goyang: 0.01, posisi: [x, 0.42, z] }), olah(new BoxGeometry(0.72, 0.05, 0.04), { warna: 0x2f271f, posisi: [x, 0.42, z] }), olah(new BoxGeometry(0.05, 0.72, 0.04), { warna: 0x2f271f, posisi: [x, 0.42, z] }));
  for (const x of [-1.1, 1.1]) for (const z of [-0.5, 0.5]) p.push(olah(new CylinderGeometry(0.03, 0.035, 1.3, 5), { warna: t.kayu, posisi: [x, 1.4, z] }));
  p.push(olah(new CylinderGeometry(0.72, 0.72, 2.5, 9, 3, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), { warna: kain, goyang: 0.05, posisi: [0, 1.95, 0], skala: [1, 0.55, 1] }));
  const dagangan = [0x8a4a3a, 0xa8b0b4, 0x6f8f5a, 0xc79a45];
  for (let i = 0; i < 9; i++) p.push(olah(i % 2 ? new CylinderGeometry(0.06, 0.09, 0.24, 6) : new BoxGeometry(0.2, 0.18, 0.2), { warna: dagangan[i % 4]!, posisi: [-0.95 + i * 0.24, 0.9, 0.2 - (i % 3) * 0.22] }));
  // Pedagang berkerudung di samping gerobak.
  const [x, z] = [0.55, 1.35];
  p.push(
    olah(new ConeGeometry(0.42, 1.35, 9, 3), { warna: 0x2d2430, goyang: 0.03, posisi: [x, 0.67, z] }),
    olah(new SphereGeometry(0.2, 8, 6), { warna: 0x241c27, goyang: 0.02, posisi: [x, 1.42, z], skala: [1, 1.15, 1.05] }),
    olah(new SphereGeometry(0.13, 7, 5), { warna: 0x0b090b, posisi: [x, 1.4, z + 0.1] }),
    olah(new CylinderGeometry(0.05, 0.08, 0.6, 5), { warna: 0x2d2430, putar: [-0.9, 0, 0.3], posisi: [x - 0.3, 1.02, z + 0.2] }),
  );
  const { grup: lampu, api } = lentera();
  lampu.position.set(-1.1, 1.65, 0.62);
  grup.add(gabung(p), lampu);
  return { grup, atur: (_, w) => api.gerak(w) };
}

/** Benda yang bisa dipakai, digambar terpisah karena bentuknya berubah saat dipakai. */
export class RupaSemuaObjek {
  readonly grup = new Group();
  readonly sumber: SumberCahaya[] = [];
  private readonly isi: { o: Objek; rupa: RupaObjek; kini: number; tuju: number }[] = [];

  constructor(ruangan: Ruangan, tema: Tema) {
    const a = buatAcak(ruangan.seed ^ 0x51f3);
    for (const o of ruangan.objek) {
      const rupa = this.buat(o, tema, a);
      if (!rupa) continue;
      rupa.grup.position.set(o.x, 0, o.z);
      rupa.grup.rotation.y = o.putar;
      this.grup.add(rupa.grup);
      this.isi.push({ o, rupa, kini: 0, tuju: 0 });
    }
  }

  atur(tim: KeadaanTim, langsung: boolean): void {
    for (const b of this.isi) {
      b.tuju = tim.objek[b.o.id] ? 1 : 0;
      if (langsung) b.kini = b.tuju;
    }
  }

  gerak(dt: number, waktu: number, x: number, z: number): void {
    for (const b of this.isi) {
      b.rupa.grup.visible = Math.hypot(b.o.x - x, b.o.z - z) < 40;
      if (!b.rupa.grup.visible) continue;
      b.kini += Math.sign(b.tuju - b.kini) * Math.min(Math.abs(b.tuju - b.kini), dt / 0.9);
      b.rupa.atur(b.kini * b.kini * (3 - 2 * b.kini), waktu);
    }
  }

  lepas(): void {
    this.grup.removeFromParent();
    this.grup.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
  }

  private buat(o: Objek, t: Tema, a: Acak): RupaObjek | null {
    const terang = (y: number, terang: number, warna: number, maju = 0) =>
      this.sumber.push({ x: o.x + Math.sin(o.putar) * maju, y, z: o.z + Math.cos(o.putar) * maju, terang, warna, fase: a() * 9 });
    switch (o.jenis) {
      case 'pintu': return pintu(o, t);
      case 'peti': return peti(t);
      case 'sumber': return sumber(o.bahan!, t, a);
      case 'gerbang': terang(1.7, 7, 0xe8bd74, 0.9); return gerbang(t);
      case 'altar': terang(1.9, 9, NYALA_ALTAR); return altar(t, a);
      case 'pedagang': terang(1.9, 7, t.api, 1.2); return pedagang(t);
      default: return null;
    }
  }
}
