import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { buatAcak } from '../../bersama/acak';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Objek, Ruangan } from '../../bersama/ruangan';
import type { Bahan } from '../../data/bahan';
import type { Cicilan } from '../cicil';
import { bongkah, gabung, olah } from './bentuk';
import { logam, putaran } from './bentuk-halus';
import { buatPedagang } from './rupa-pedagang';
import { gerbang, JAUH_RINCI, pintu, tanpaBayangan, type RupaObjek } from './rupa-pintu';
import { batangLilin, type SumberCahaya } from './rupa-ruangan';
import type { Tema } from './tema';

const BESI = 0x4e4a46;
/** Lebih jauh dari ini tertutup kabut. */
const JAUH_TAMPIL = 32;
const NYALA_ALTAR = 0x7fb4d8;

type Acak = () => number;

function peti(t: Tema): RupaObjek {
  const grup = new Group();
  const [l, h, d] = [1.05, 0.42, 0.66];
  const kayu = new Color(t.kayu).lerp(new Color(0x6a4428), 0.6);
  const papan = (w: number, tinggi: number, p: number, x: number, y: number, z: number, terang = 1, putar = 0) => olah(new BoxGeometry(w, tinggi, p, 2, 1, 1), { warna: kayu.clone().multiplyScalar(terang), goyang: 0.005, ragam: 0.14, putar: [putar, 0, 0], posisi: [x, y, z] });
  const badan: BufferGeometry[] = [];
  /** Besi di badan dan di tutupnya, dan harta yang baru terlihat setelah terbuka. */
  const [besi, besiTutup, harta]: BufferGeometry[][] = [[], [], []];
  for (const y of [0, 1, 2]) for (const z of [-1, 1]) badan.push(papan(l, h / 3 - 0.012, 0.05, 0, (y + 0.5) * (h / 3), z * (d / 2 - 0.025), 0.9 + y * 0.07));
  for (const x of [-1, 1]) badan.push(papan(0.05, h, d - 0.08, x * (l / 2 - 0.025), h / 2, 0, 0.85));
  badan.push(papan(l - 0.08, 0.04, d - 0.08, 0, 0.03, 0, 0.7));
  harta!.push(olah(new BoxGeometry(l - 0.12, 0.05, d - 0.12, 7, 1, 5), { warna: 0xb08030, logam: 0.9, goyang: 0.03, ragam: 0.4, posisi: [0, 0.28, 0] }));
  for (let i = 0; i < 26; i++) harta!.push(olah(i % 5 ? new CylinderGeometry(0.026, 0.026, 0.007, 8) : new IcosahedronGeometry(0.03, 0), { warna: i % 5 ? 0xd0a040 : [0xd05a6a, 0x5ab0e0, 0x7ad08a][i % 3]!, ...(i % 5 ? { logam: 0.9 } : { pijar: 0.5 }), putar: [Math.sin(i * 5), i, Math.cos(i * 3)], posisi: [Math.sin(i * 2.4) * 0.38, 0.32 + (i % 3) * 0.012, Math.cos(i * 3.7) * 0.19] }));
  const tutup: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const s = ((i + 0.5) / 6) * Math.PI;
    tutup.push(papan(l, 0.04, d * 0.27, 0, Math.sin(s) * d * 0.44, d / 2 - Math.cos(s) * d * 0.47, 0.9 + (i % 2) * 0.1, s - Math.PI / 2));
  }
  for (const x of [-1, 1]) tutup.push(olah(new CylinderGeometry(d / 2 - 0.03, d / 2 - 0.03, 0.05, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), { warna: kayu, ragam: 0.1, posisi: [x * (l / 2 - 0.03), 0, d / 2] }));
  const paku = (x: number, y: number, z: number) => logam(new IcosahedronGeometry(0.014, 0), 0xb08a42, { posisi: [x, y, z] });
  for (const x of [-0.4, 0.4]) {
    for (const z of [-1, 1]) besi!.push(logam(new BoxGeometry(0.085, h + 0.012, 0.014), BESI, { posisi: [x, h / 2, z * (d / 2 + 0.006)] }));
    for (const y of [0.09, 0.32]) besi!.push(paku(x, y, d / 2 + 0.015));
    besiTutup!.push(logam(new CylinderGeometry(d / 2 + 0.014, d / 2 + 0.014, 0.085, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), BESI, { posisi: [x, 0, d / 2] }));
    for (const s of [0.5, 1.1, 2]) besiTutup!.push(paku(x, Math.sin(s) * (d / 2 + 0.017), d / 2 + Math.cos(s) * (d / 2 + 0.017)));
  }
  for (const y of [0.012, h - 0.02]) for (const s of [-1, 1]) besi!.push(logam(new BoxGeometry(l + 0.03, 0.035, 0.018), BESI, { posisi: [0, y, s * (d / 2 + 0.008)] }), logam(new BoxGeometry(0.018, 0.035, d + 0.03), BESI, { posisi: [s * (l / 2 + 0.008), y, 0] }));
  besiTutup!.push(logam(new BoxGeometry(0.15, 0.17, 0.03), 0xb08a42, { posisi: [0, -0.03, d + 0.022] }), logam(new TorusGeometry(0.032, 0.009, 5, 12), 0xd0a850, { posisi: [0, -0.02, d + 0.042] }), olah(new CylinderGeometry(0.011, 0.011, 0.006, 8), { warna: 0x0a0806, putar: [Math.PI / 2, 0, 0], posisi: [0, -0.07, d + 0.04] }));
  for (const x of [-1, 1]) besi!.push(logam(new TorusGeometry(0.07, 0.011, 4, 8, Math.PI).rotateX(Math.PI).rotateY(Math.PI / 2), BESI, { posisi: [x * (l / 2 + 0.018), 0.27, 0] }));
  const atas = new Group();
  const [logamBawah, logamAtas, isi] = [besi, besiTutup, harta].map((g) => tanpaBayangan(gabung(g!)));
  atas.position.set(0, h + 0.01, -d / 2);
  atas.add(gabung(tutup), logamAtas!);
  grup.add(gabung(badan), logamBawah!, isi!, atas);
  return { grup, atur: (n, _w, _arah, jauh) => {
    atas.rotation.set(-n * 1.9, 0, 0);
    isi!.visible = n > 0.01;
    logamBawah!.visible = logamAtas!.visible = jauh < JAUH_RINCI;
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
    for (let i = 0; i < 5; i++) isi.push(olah(bongkah(n(0.36, 0.7), n(0.32, 0.6), n(0.36, 0.66), 0.55, 3), { warna: 0x8b9183, goyang: 0.03, ragam: 0.06, posisi: [n(-0.45, 0.45), n(0.12, 0.42), n(-0.4, 0.4)], putar: [a() * 3, a() * 3, 0] }));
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
    olah(new BoxGeometry(2.3, 0.2, 1.4, 4, 1, 3), { warna: t.batuGelap, goyang: 0.015, ragam: 0.1, posisi: [0, 0.1, 0] }),
    olah(new BoxGeometry(1.95, 0.12, 1.1, 4, 1, 2), { warna: t.batu, goyang: 0.012, ragam: 0.1, posisi: [0, 0.26, 0] }),
    olah(new BoxGeometry(1.5, 0.52, 0.78), { warna: t.batu, goyang: 0.01, posisi: [0, 0.56, 0] }),
    olah(new BoxGeometry(2.2, 0.16, 1.22, 5, 1, 3), { warna: t.batuGelap, goyang: 0.012, ragam: 0.1, posisi: [0, 0.91, 0] }),
    logam(putaran([[0, 1], [0.13, 1], [0.15, 1.02], [0.06, 1.05], [0.055, 1.1], [0.2, 1.16], [0.31, 1.25], [0.34, 1.33], [0.315, 1.33], [0.27, 1.26], [0.1, 1.17], [0, 1.16]], 20), 0xa8843c),
    // Bekas persembahan yang mengering di atas meja.
    olah(new IcosahedronGeometry(0.42, 2), { warna: 0x3a0f0c, goyang: 0.03, ragam: 0.05, skala: [1.5, 0.012, 0.8], posisi: [0.2, 0.992, 0.2] }),
  ];
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(olah(new BoxGeometry(0.2, 0.5, 0.2), { warna: t.batuGelap, goyang: 0.008, posisi: [x * 0.82, 0.57, z * 0.42] }));
  // Aksara yang menyala di sisi depan dan belakang.
  for (const z of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.2;
    p.push(olah(new BoxGeometry(0.018, 0.2, 0.012), { warna: 0x6ab8f0, pijar: 1.1, posisi: [x, 0.57, z * 0.392] }), olah(new BoxGeometry(0.08, 0.018, 0.012), { warna: 0x6ab8f0, pijar: 1.1, putar: [0, 0, (i % 3) * 0.7 - 0.7], posisi: [x + 0.02, 0.6 - (i % 2) * 0.07, z * 0.392] }));
  }
  const api = new Group();
  for (let i = 0; i < 10; i++) {
    const [x, z, h] = [(i < 5 ? -1 : 1) * (0.55 + a() * 0.45), (a() - 0.5) * 0.95, 0.1 + a() * 0.24];
    p.push(batangLilin(h, 0.034 + a() * 0.018).translate(x, 0.985, z), olah(putaran([[0, 0], [0.011, 0.012], [0.012, 0.03], [0.004, 0.056], [0, 0.066]], 7), { warna: 0x7ac0ff, pijar: 1.6, ragam: 0, posisi: [x, 1 + h, z] }));
  }
  const nyala = (r: number, tinggi: number, warna: number) => new Mesh(putaran([[0, 0], [r * 0.75, tinggi * 0.08], [r, tinggi * 0.25], [r * 0.7, tinggi * 0.5], [r * 0.28, tinggi * 0.78], [0, tinggi]], 12), new MeshBasicMaterial({ color: warna, fog: false, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false }));
  api.add(nyala(0.23, 0.8, 0x16385c), nyala(0.18, 0.62, 0x1c4a78), nyala(0.13, 0.46, 0x3a7ab0), nyala(0.07, 0.28, 0xc0e4ff));
  api.position.y = 1.24;
  grup.add(gabung(p), api);
  return { grup, atur: (_, w) => {
    api.children.forEach((m, i) => {
      m.scale.set(1 + 0.08 * Math.sin(w * 6.1 + i), 1 + 0.16 * Math.sin(w * 8.3 + i * 2) + 0.08 * Math.sin(w * 19), 1);
      m.rotation.set(Math.sin(w * 3.1 + i) * 0.06, w * 0.6, Math.cos(w * 2.7 + i) * 0.06);
    });
  } };
}

function pedagang(): RupaObjek {
  const { grup, gerak, angguk } = buatPedagang();
  return { grup, angguk, atur: (_, w, arah, jauh) => gerak(w, arah, jauh) };
}

/** Benda yang bisa dipakai, digambar terpisah karena bentuknya berubah saat dipakai. */
export class RupaSemuaObjek {
  readonly grup = new Group();
  readonly sumber: SumberCahaya[] = [];
  private readonly isi: { o: Objek; rupa: RupaObjek; kini: number; tuju: number }[] = [];

  constructor(private readonly ruangan: Ruangan, private readonly tema: Tema) {}

  *susun(): Cicilan {
    const { ruangan, tema } = this;
    const a = buatAcak(ruangan.seed ^ 0x51f3);
    for (const o of ruangan.objek) {
      yield;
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
      b.rupa.grup.visible = Math.hypot(b.o.x - x, b.o.z - z) < JAUH_TAMPIL;
      if (!b.rupa.grup.visible) continue;
      b.kini += Math.sign(b.tuju - b.kini) * Math.min(Math.abs(b.tuju - b.kini), dt / (b.rupa.lama ?? 0.9));
      const sudut = Math.atan2(x - b.o.x, z - b.o.z) - b.o.putar;
      b.rupa.atur(b.kini * b.kini * (3 - 2 * b.kini), waktu, Math.atan2(Math.sin(sudut), Math.cos(sudut)), Math.hypot(b.o.x - x, b.o.z - z));
    }
  }

  /** Pedagang mengangguk setelah dagangannya laku. */
  angguk(): void {
    for (const b of this.isi) b.rupa.angguk?.();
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
      case 'pedagang': terang(1.5, 6.5, t.api, 1.6); return pedagang();
      default: return null;
    }
  }
}
