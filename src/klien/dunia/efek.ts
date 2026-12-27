import {
  AdditiveBlending,
  NormalBlending,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  Quaternion,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  TetrahedronGeometry,
  Vector3,
} from 'three';
import type { Pengaturan } from '../../data/pengaturan';
import type { JenisArea, JenisPeluru, Kejadian } from '../jaringan/kejadian';
import { BAHAN_DASAR, gabungBersama, teksturPendar } from './bentuk';
import { ZonaBahaya } from './rupa-bahaya';
import type { SumberCahaya } from './rupa-ruangan';
import { RupaRuntuh } from './rupa-runtuh';
import { anakPanah, kapakLempar } from './rupa-senjata';

const MAKS_PERCIKAN = 1200;
/** Banyak percikan yang dipakai saat angka di berkas ini ditulis. */
const PERCIKAN_PATOKAN = 260;
/** Peluru dari kayu dan besi: tidak menyala dan memakai bentuk bersama. */
const BENDA = (j: JenisPeluru): j is 'panah' | 'kapak' => j === 'panah' || j === 'kapak';
const WARNA_PELURU: Record<Exclude<JenisPeluru, 'panah'>, number> = { bola: 0xff9a4a, tanda: 0xb8e0a8, cahaya: 0xffe6a0, kapak: 0x9a9488 };
const WARNA_AREA: Record<JenisArea, number> = {
  api: 0xff7a2a, panah: 0xcbb98c, cahaya: 0xffdc8a, ledakan: 0xffa050, doa: 0xf0ce6a, irama: 0xc79a4a, pancingan: 0xd2473a, perisai: 0x9fd0b0,
  uap: 0xbccace, jeritan: 0x8fd0f0, umpan: 0xb08ae0, tunjuk: 0xf0ce6a, racun: 0x8fb03a, asap: 0x4a454d,
};
const WARNA_BOLA = 0xff5a48;
const WARNA_PECAH: Record<Extract<Kejadian, { j: 'pecah' }>['jenis'], number> = { lonceng: 0x9a7a3e, es: 0xbfe0ec };
const ABU = 0x5c565a;
/** Pengganti darah kalau gore dimatikan. */
const DEBU = 0x6a6152;
const GUMPALAN_UAP = 12;
/** Seluruh arena berguncang saat atap jatuh. */
const JAUH_RUNTUH = 30;
const BERKABUT: ReadonlySet<JenisArea> = new Set(['uap', 'racun', 'asap']);
/** Area yang menyala di lantai selama umurnya, bukan gelombang sekali lewat. */
const MENETAP: ReadonlySet<JenisArea> = new Set(['api', 'cahaya', 'panah', 'uap', 'umpan', 'tunjuk', 'racun', 'asap']);
/** Area yang ikut menerangi sekitarnya. */
const TERANG_AREA: Partial<Record<JenisArea, number>> = { api: 8, cahaya: 14, umpan: 3 };

const BAHAN_PENDAR_BOLA = new SpriteMaterial({ color: WARNA_BOLA, transparent: true, blending: AdditiveBlending, depthWrite: false });

interface Percik {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  sisa: number;
  lama: number;
  besar: number;
  berat: number;
}

interface Peluru {
  rupa: Mesh;
  arah: Vector3;
  laju: number;
  jenis: JenisPeluru;
  umur: number;
}

interface Area {
  jenis: JenisArea;
  rupa: Mesh<BufferGeometry, MeshBasicMaterial>;
  r: number;
  umur: number;
  lama: number;
  cahaya: SumberCahaya | null;
  uap: Sprite[];
}

interface Bola {
  rupa: Mesh<BufferGeometry, MeshBasicMaterial>;
  cahaya: SumberCahaya;
  sisa: number;
}

/** Peluru, percikan, area sihir, dan kilat. Hanya tampilan; hasilnya dihitung host. */
export class Efek {
  readonly grup = new Group();
  private readonly percik: Percik[] = [];
  private readonly butir = new InstancedMesh(new TetrahedronGeometry(1, 0), new MeshBasicMaterial({ fog: true }), MAKS_PERCIKAN);
  private readonly peluru = new Map<number, Peluru>();
  private area: Area[] = [];
  private zona: ZonaBahaya[] = [];
  private runtuh: RupaRuntuh | null = null;
  /** Dipanggil saat bahaya bos meletus, dengan jaraknya dari titik tengah. */
  onLetus: (x: number, z: number, r: number) => void = () => {};
  private readonly bola = new Map<number, Bola>();
  private petir: { garis: LineSegments; sisa: number }[] = [];
  private readonly kilat = new PointLight(0xffb070, 0, 14, 1.6);
  private kuatKilat = 0;
  private kuatNyala = 1;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private berikut = 0;
  private percikan: number = PERCIKAN_PATOKAN;

  constructor() {
    this.butir.frustumCulled = false;
    const putih = new Color(1, 1, 1);
    for (let i = 0; i < MAKS_PERCIKAN; i++) {
      this.butir.setMatrixAt(i, this.m.makeScale(0, 0, 0));
      this.butir.setColorAt(i, putih);
    }
    this.grup.add(this.butir, this.kilat);
  }

  aturPercikan(banyak: number): void {
    this.percikan = Math.min(MAKS_PERCIKAN, banyak);
    this.butir.count = this.percikan;
    this.percik.length = Math.min(this.percik.length, this.percikan);
    this.berikut %= this.percikan;
  }

  terima(k: Kejadian, { gore, kilatan }: Pick<Pengaturan, 'gore' | 'kilatan'>): void {
    this.kuatNyala = kilatan;
    if (k.j === 'kena') this.semburkan(k.x, k.y, k.z, k.keras ? 16 : 9, gore ? 0x7a1812 : DEBU, k.keras ? 3.4 : 2.4, 0.026);
    else if (k.j === 'pecah') this.semburkan(k.x, 2, k.z, 45, WARNA_PECAH[k.jenis], 4.5, 0.07);
    else if (k.j === 'terbongkar') this.semburkan(k.x, 1.2, k.z, 34, ABU, 2.8, 0.06);
    else if (k.j === 'mati') this.semburkan(k.x, 0.8, k.z, 26, gore ? 0x5a140e : DEBU, 3, 0.04);
    else if (k.j === 'luka' && k.hasil !== 'kena') return;
    else if (k.j === 'peluru') this.lepaskan(k);
    else if (k.j === 'habis') {
      const p = this.peluru.get(k.n);
      if (!p) return;
      this.semburkan(k.x, k.y, k.z, BENDA(p.jenis) ? 4 : 12, BENDA(p.jenis) ? 0x8a7a5c : WARNA_PELURU[p.jenis], 1.8, 0.02);
      if (p.jenis === 'bola') this.nyalakan(k.x, k.y, k.z, 9, WARNA_PELURU.bola);
      this.buang(k.n);
    } else if (k.j === 'area') this.bentangkan(k);
    else if (k.j === 'bola') this.jatuhkanBola(k);
    else if (k.j === 'bolaHabis') this.buangBola(k.n);
    else if (k.j === 'petir') this.sambar(k.dari, k.ke);
    else if (k.j === 'bahaya') {
      const z = new ZonaBahaya(k);
      this.zona.push(z);
      this.grup.add(z.grup);
    } else if (k.j === 'runtuh') {
      this.buangRuntuh();
      if (k.lama) this.grup.add((this.runtuh = new RupaRuntuh(k.x, k.z, k.r, k.lama)).grup);
    }
  }

  gerak(dt: number, waktu: number): void {
    this.gerakPercik(dt);
    for (const [n, p] of this.peluru) {
      p.umur += dt;
      p.rupa.position.addScaledVector(p.arah, p.laju * dt);
      if (p.jenis === 'kapak') p.rupa.rotateX(-dt * 13);
      if (!BENDA(p.jenis)) {
        p.rupa.scale.setScalar(1 + 0.15 * Math.sin(waktu * 30));
        if (p.jenis === 'bola' && Math.random() < dt * 40) this.semburkan(p.rupa.position.x, p.rupa.position.y, p.rupa.position.z, 1, 0xff7a2a, 0.5, 0.022, 0.4);
      }
      if (p.umur > 3) this.buang(n);
    }
    this.area = this.area.filter((a) => this.gerakArea(a, dt, waktu));
    this.zona = this.zona.filter((z) => this.gerakZona(z, dt, waktu));
    if (this.runtuh) this.gerakRuntuh(this.runtuh, dt, waktu);
    for (const [n, b] of this.bola) {
      b.sisa -= dt;
      b.rupa.position.y = 0.55 + Math.sin(waktu * 2.6 + n) * 0.09;
      b.rupa.rotation.y = waktu * 1.6;
      b.rupa.scale.setScalar((1 + 0.08 * Math.sin(waktu * 6)) * Math.min(1, b.sisa));
      if (b.sisa <= 0) this.buangBola(n);
    }
    this.petir = this.petir.filter((p) => {
      p.sisa -= dt;
      if (p.sisa > 0) return true;
      p.garis.removeFromParent();
      p.garis.geometry.dispose();
      return false;
    });
    this.kuatKilat = Math.max(0, this.kuatKilat - dt * 34);
    this.kilat.intensity = this.kuatKilat;
  }

  semburkan(x: number, y: number, z: number, banyak: number, warna: number, laju: number, besar: number, naik = 0): void {
    const c = new Color(warna);
    const kali = Math.min(2.4, (this.percikan / PERCIKAN_PATOKAN) ** 0.7);
    const butir = Math.floor(banyak * kali + Math.random());
    for (let i = 0; i < butir; i++) {
      const s = Math.random() * Math.PI * 2;
      const v = laju * (0.35 + Math.random() * 0.65);
      const t = Math.random() * 0.9;
      const lama = 0.35 + Math.random() * 0.45;
      const n = this.berikut;
      this.berikut = (n + 1) % this.percikan;
      this.percik[n] = {
        x, y, z, vx: Math.cos(s) * v * (1 - t * 0.5), vy: naik ? naik * (0.6 + Math.random()) : v * t, vz: Math.sin(s) * v * (1 - t * 0.5),
        sisa: lama, lama, besar: besar * (0.6 + Math.random() * 0.8), berat: naik ? -0.4 : 7,
      };
      this.butir.setColorAt(n, c);
    }
    this.butir.instanceColor!.needsUpdate = true;
  }

  kosongkan(): void {
    for (const n of [...this.peluru.keys()]) this.buang(n);
    for (const a of this.area) this.buangArea(a);
    this.area = [];
    for (const z of this.zona) z.lepas();
    this.zona = [];
    this.buangRuntuh();
    for (const n of [...this.bola.keys()]) this.buangBola(n);
  }

  /** Cahaya dari area dan bola nyawa, untuk dipinjami lampu. */
  get sumber(): SumberCahaya[] {
    return [...this.area.flatMap((a) => a.cahaya ?? []), ...[...this.bola.values()].map((b) => b.cahaya), ...(this.runtuh ? [this.runtuh.cahaya] : [])];
  }

  private nyalakan(x: number, y: number, z: number, kuat: number, warna: number): void {
    this.kilat.position.set(x, y + 0.3, z);
    this.kilat.color.setHex(warna);
    this.kuatKilat = Math.max(this.kuatKilat, kuat * this.kuatNyala);
  }

  private gerakPercik(dt: number): void {
    const letak = new Vector3();
    const skala = new Vector3();
    for (let i = 0; i < this.percik.length; i++) {
      const p = this.percik[i];
      if (!p || p.sisa <= -1) continue;
      p.sisa -= dt;
      if (p.sisa <= 0) {
        p.sisa = -1;
        this.butir.setMatrixAt(i, this.m.makeScale(0, 0, 0));
        continue;
      }
      p.vy -= p.berat * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.02, p.y + p.vy * dt);
      p.z += p.vz * dt;
      this.q.setFromAxisAngle(letak.set(0.4, 0.7, 0.6).normalize(), p.sisa * 14 + i);
      this.butir.setMatrixAt(i, this.m.compose(letak.set(p.x, p.y, p.z), this.q, skala.setScalar(p.besar * Math.min(1, (p.sisa / p.lama) * 2))));
    }
    this.butir.instanceMatrix.clearUpdateRanges();
    this.butir.instanceMatrix.addUpdateRange(0, this.percikan * 16);
    this.butir.instanceMatrix.needsUpdate = true;
  }

  private lepaskan(k: Extract<Kejadian, { j: 'peluru' }>): void {
    const rupa =
      BENDA(k.jenis)
        ? gabungBersama(`peluru:${k.jenis}`, k.jenis === 'panah' ? anakPanah : kapakLempar, BAHAN_DASAR)
        : new Mesh(new IcosahedronGeometry(k.jenis === 'bola' ? 0.11 : 0.07, 1), new MeshBasicMaterial({ color: WARNA_PELURU[k.jenis], fog: false }));
    const arah = new Vector3(k.dx, k.dy, k.dz);
    rupa.castShadow = false;
    // Muncul sedikit di kanan bawah mata, dari ujung senjata.
    rupa.position.set(k.x, k.y - 0.1, k.z).addScaledVector(arah, 0.7).add(new Vector3(-k.dz, 0, k.dx).normalize().multiplyScalar(0.16));
    rupa.lookAt(rupa.position.clone().sub(arah));
    this.grup.add(rupa);
    this.peluru.set(k.n, { rupa, arah, laju: k.laju, jenis: k.jenis, umur: 0 });
  }

  private buang(n: number): void {
    const p = this.peluru.get(n);
    if (!p) return;
    this.peluru.delete(n);
    p.rupa.removeFromParent();
    if (BENDA(p.jenis)) return;
    p.rupa.geometry.dispose();
    (p.rupa.material as MeshBasicMaterial).dispose();
  }

  private bentangkan(k: Extract<Kejadian, { j: 'area' }>): void {
    const warna = WARNA_AREA[k.jenis];
    const bahan = new MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.5, blending: k.jenis === 'asap' ? NormalBlending : AdditiveBlending, depthWrite: false, side: DoubleSide });
    const bentuk =
      k.jenis === 'perisai' ? new IcosahedronGeometry(1.05, 1).scale(0.75, 1, 0.75).translate(0, 0.95, 0)
      : MENETAP.has(k.jenis) ? new RingGeometry(k.jenis === 'cahaya' || BERKABUT.has(k.jenis) ? 0.05 : k.r * 0.93, k.r, 40).rotateX(-Math.PI / 2)
      : new CylinderGeometry(1, 1, 0.35, 40, 1, true).translate(0, 0.18, 0);
    const rupa = new Mesh<BufferGeometry, MeshBasicMaterial>(bentuk, bahan);
    rupa.position.set(k.x, k.jenis === 'ledakan' ? 0.05 : k.y + 0.06, k.z);
    rupa.renderOrder = 6;
    this.grup.add(rupa);
    if (k.jenis === 'tunjuk') {
      const tiang = new Mesh(new CylinderGeometry(0.05, 0.16, 3.2, 8, 1, true).translate(0, 1.6, 0), bahan);
      tiang.renderOrder = 6;
      rupa.add(tiang);
    }
    const terang = TERANG_AREA[k.jenis];
    const cahaya = terang ? { x: k.x, y: k.y + 1.7, z: k.z, terang, warna, fase: k.x } : null;
    this.area.push({ jenis: k.jenis, rupa, r: k.r, umur: 0, lama: k.lama, cahaya, uap: BERKABUT.has(k.jenis) ? this.kepulkan(rupa, k.r, warna) : [] });
    if (k.jenis === 'ledakan') {
      this.nyalakan(k.x, k.y + 0.5, k.z, 26, warna);
      this.semburkan(k.x, k.y + 0.2, k.z, 40, 0xff8a3a, 6, 0.05);
    } else if (k.jenis === 'doa' || k.jenis === 'irama' || k.jenis === 'pancingan') this.nyalakan(k.x, k.y + 1, k.z, 10, warna);
  }

  private gerakArea(a: Area, dt: number, waktu: number): boolean {
    a.umur += dt;
    if (a.umur >= a.lama) {
      this.buangArea(a);
      return false;
    }
    const sisa = a.lama - a.umur;
    const bahan = a.rupa.material;
    const { x, z } = a.rupa.position;
    if (a.jenis === 'perisai') bahan.opacity = 0.1 * Math.min(1, sisa) * (1 + 0.3 * Math.sin(waktu * 5));
    else if (MENETAP.has(a.jenis)) {
      bahan.opacity = (a.jenis === 'cahaya' || BERKABUT.has(a.jenis) ? 0.09 : 0.35) * Math.min(1, sisa * 2) * (0.85 + 0.15 * Math.sin(waktu * 9));
      const s = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * a.r;
      if (a.jenis === 'api' && Math.random() < dt * 60) this.semburkan(x + Math.cos(s) * r, 0.05, z + Math.sin(s) * r, 1, 0xff7a2a, 0.3, 0.05, 1.4);
      a.uap.forEach((u, i) => {
        u.position.y += dt * 0.22;
        u.material.rotation += dt * (i % 2 ? 0.2 : -0.15);
        u.material.opacity = 0.34 * Math.min(1, a.umur * 2.5, sisa);
      });
      if (a.jenis === 'umpan' && Math.random() < dt * 14) this.semburkan(x, 0.4 + Math.random() * 1.2, z, 1, WARNA_AREA.umpan, 1.4, 0.03, 0.3);
      if (a.jenis === 'panah' && Math.random() < dt * 45) this.jatuhkanPanah(x + Math.cos(s) * r, z + Math.sin(s) * r);
    } else {
      const t = a.umur / a.lama;
      const r = Math.max(0.05, a.r * (1 - (1 - t) ** 3));
      a.rupa.scale.set(r, 1 + t, r);
      bahan.opacity = 0.5 * (1 - t);
    }
    return true;
  }

  private gerakZona(z: ZonaBahaya, dt: number, waktu: number): boolean {
    const hasil = z.gerak(dt, waktu);
    const { x, z: pz } = z.grup.position;
    if (hasil === 'letus') {
      this.onLetus(x, pz, z.r);
      if (z.jenis === 'api') {
        this.nyalakan(x, 0.8, pz, 16, 0xff7a2a);
        this.semburkan(x, 0.3, pz, 26, 0xffa040, 2.4, 0.045, 3.4);
      } else this.semburkan(x, 0.2, pz, z.jenis === 'gelombang' ? 0 : 22, z.jenis === 'tangan' ? 0x8fb4b0 : 0x3d3021, 3.6, z.jenis === 'tangan' ? 0.035 : 0.06, 2.4);
    }
    if (hasil !== 'habis') return true;
    z.lepas();
    return false;
  }

  private gerakRuntuh(r: RupaRuntuh, dt: number, waktu: number): void {
    const hasil = r.gerak(dt, waktu);
    if (hasil === 'habis') return this.buangRuntuh();
    const jatuh = hasil === 'jatuh';
    if (jatuh) this.onLetus(r.grup.position.x, r.grup.position.z, JAUH_RUNTUH);
    // Debu gugur dari retakan, makin rapat menjelang jatuh.
    for (let i = jatuh ? 14 : Math.random() < dt * 22 ? 1 : 0; i > 0; i--) {
      const [x, z] = r.titikDebu();
      this.semburkan(x, jatuh ? 0.3 : 4.6, z, jatuh ? 9 : 5, 0x6d6a64, jatuh ? 3 : 0.5, 0.05);
    }
  }

  private buangRuntuh(): void {
    this.runtuh?.lepas();
    this.runtuh = null;
  }

  private jatuhkanPanah(x: number, z: number): void {
    const n = -1 - Math.floor(Math.random() * 1e9);
    this.lepaskan({ j: 'peluru', n, jenis: 'panah', oleh: 0, x, y: 5, z, dx: 0.05, dy: -1, dz: 0.05, laju: 26 });
    const p = this.peluru.get(n)!;
    // Habis saat menyentuh lantai.
    p.umur = 3 - 5 / 26;
  }

  private jatuhkanBola(k: Extract<Kejadian, { j: 'bola' }>): void {
    const rupa = new Mesh<BufferGeometry, MeshBasicMaterial>(new IcosahedronGeometry(0.085, 1), new MeshBasicMaterial({ color: 0xffc4b0 }));
    const pendar = new Sprite(BAHAN_PENDAR_BOLA);
    BAHAN_PENDAR_BOLA.map ??= teksturPendar();
    pendar.scale.setScalar(0.75);
    rupa.add(pendar);
    rupa.position.set(k.x, 0.55, k.z);
    this.grup.add(rupa);
    this.bola.set(k.n, { rupa, sisa: k.lama, cahaya: { x: k.x, y: 0.9, z: k.z, terang: 3.5, warna: WARNA_BOLA, fase: k.n } });
  }

  private buangBola(n: number): void {
    const b = this.bola.get(n);
    if (!b) return;
    this.bola.delete(n);
    b.rupa.removeFromParent();
    b.rupa.geometry.dispose();
    b.rupa.material.dispose();
  }

  private kepulkan(rupa: Mesh, r: number, warna: number): Sprite[] {
    return Array.from({ length: GUMPALAN_UAP }, (_, i) => {
      const u = new Sprite(new SpriteMaterial({ map: teksturPendar(), color: warna, transparent: true, opacity: 0, depthWrite: false }));
      const s = (i / GUMPALAN_UAP) * Math.PI * 2 + Math.random();
      const j = r * 0.75 * Math.sqrt(Math.random());
      u.position.set(Math.cos(s) * j, 0.5 + Math.random() * 1.1, Math.sin(s) * j);
      u.scale.setScalar(r * (0.55 + Math.random() * 0.4));
      rupa.add(u);
      return u;
    });
  }

  private buangArea(a: Area): void {
    for (const u of a.uap) u.material.dispose();
    for (const c of a.rupa.children) if (c instanceof Mesh) c.geometry.dispose();
    a.rupa.removeFromParent();
    a.rupa.geometry.dispose();
    a.rupa.material.dispose();
  }

  private sambar(dari: [number, number, number], ke: [number, number, number]): void {
    const titik: Vector3[] = [];
    const a = new Vector3(...dari);
    const b = new Vector3(...ke);
    let lalu = a;
    for (let i = 1; i <= 7; i++) {
      const t = a.clone().lerp(b, i / 7);
      if (i < 7) t.add(new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5));
      titik.push(lalu, t);
      lalu = t;
    }
    const garis = new LineSegments(new BufferGeometry().setFromPoints(titik), new LineBasicMaterial({ color: 0xbfe2ff, fog: false }));
    garis.frustumCulled = false;
    this.grup.add(garis);
    this.petir.push({ garis, sisa: 0.16 });
    this.nyalakan(b.x, b.y, b.z, 12, 0x9fd0ff);
  }
}
