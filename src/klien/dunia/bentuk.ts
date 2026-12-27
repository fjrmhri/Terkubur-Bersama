import {
  BufferAttribute,
  Color,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  BufferGeometry,
  CanvasTexture,
  type ColorRepresentation,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { beriPermukaan } from './permukaan';

/** Angka acak -1 sampai 1 yang tetap untuk satu titik, supaya sisi yang bertemu tidak renggang. */
function acakTitik(x: number, y: number, z: number, biji: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + biji * 53.3) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

export interface Olahan {
  warna: ColorRepresentation;
  /** Besar pergeseran titik supaya permukaan tidak rata, dalam meter. */
  goyang?: number;
  /** Beda terang antar sisi, 0 sampai 1. */
  ragam?: number;
  posisi?: [number, number, number];
  putar?: [number, number, number];
  skala?: [number, number, number];
}

const warnaSementara = new Color();

/** Menyiapkan potongan low-poly: sisi datar, titik digeser, dan warna per sisi. */
export function olah(asal: BufferGeometry, o: Olahan): BufferGeometry {
  const g = asal.index ? asal.toNonIndexed() : asal;
  g.deleteAttribute('uv');
  const p = g.getAttribute('position');
  const goyang = o.goyang ?? 0;
  if (goyang) {
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 1000) / 1000) as [number, number, number];
      p.setXYZ(i, x + acakTitik(x, y, z, 1) * goyang, y + acakTitik(x, y, z, 2) * goyang, z + acakTitik(x, y, z, 3) * goyang);
    }
  }
  const m = new Matrix4();
  if (o.skala) g.applyMatrix4(m.makeScale(...o.skala));
  if (o.putar) {
    g.applyMatrix4(m.makeRotationX(o.putar[0]));
    g.applyMatrix4(m.makeRotationZ(o.putar[2]));
    g.applyMatrix4(m.makeRotationY(o.putar[1]));
  }
  if (o.posisi) g.applyMatrix4(m.makeTranslation(...o.posisi));
  g.computeVertexNormals();
  const warna = new Float32Array(p.count * 3);
  const ragam = o.ragam ?? 0.18;
  for (let i = 0; i < p.count; i += 3) {
    const terang = 1 + acakTitik(p.getX(i), p.getY(i), p.getZ(i), 4) * ragam;
    warnaSementara.set(o.warna).multiplyScalar(terang);
    for (let j = 0; j < 3; j++) warnaSementara.toArray(warna, (i + j) * 3);
  }
  g.setAttribute('color', new BufferAttribute(warna, 3));
  return g;
}

/** Mewarnai ulang setiap titik menurut posisinya. */
export function warnaiTitik(g: BufferGeometry, pilih: (titik: Vector3, warna: Color) => void): BufferGeometry {
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  const titik = new Vector3();
  for (let i = 0; i < p.count; i++) {
    warnaSementara.fromBufferAttribute(c as BufferAttribute, i);
    pilih(titik.fromBufferAttribute(p as BufferAttribute, i), warnaSementara);
    c.setXYZ(i, warnaSementara.r, warnaSementara.g, warnaSementara.b);
  }
  return g;
}

/** Menyimpan terang dari satu sumber cahaya ke warna titik. */
export function panggangCahaya(g: BufferGeometry, sumber: Vector3, redam = 26): void {
  const n = g.getAttribute('normal');
  const arah = new Vector3();
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  for (let i = 0; i < p.count; i++) {
    arah.set(sumber.x - p.getX(i), sumber.y - p.getY(i), sumber.z - p.getZ(i));
    const jarak = arah.length();
    const hadap = Math.abs(arah.normalize().dot(new Vector3(n.getX(i), n.getY(i), n.getZ(i))));
    const terang = 0.24 + (0.95 * (0.25 + 0.75 * hadap)) / (1 + jarak * jarak * redam);
    c.setXYZ(i, c.getX(i) * terang * 1.5, c.getY(i) * terang * 1.12, c.getZ(i) * terang * 0.8);
  }
}

export const BAHAN_DASAR = beriPermukaan(new MeshLambertMaterial({ vertexColors: true, flatShading: true }));

/** Menggabungkan potongan menjadi satu mesh supaya hanya digambar sekali. */
export function gabung(potongan: BufferGeometry[], bahan: Material = BAHAN_DASAR): Mesh {
  const g = mergeGeometries(potongan);
  for (const p of potongan) p.dispose();
  const mesh = new Mesh(g, bahan);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Membuang segitiga yang tidak akan terlihat. `buang` menerima arah hadap dan titik tengahnya. */
export function buangSisi(g: BufferGeometry, buang: (arah: Vector3, tengah: Vector3) => boolean): BufferGeometry {
  const [arah, titik] = [g.getAttribute('normal'), g.getAttribute('position')];
  const [n, t] = [new Vector3(), new Vector3()];
  const sisa: number[] = [];
  for (let i = 0; i < titik.count; i += 3) {
    n.fromBufferAttribute(arah as BufferAttribute, i);
    t.set(0, 0, 0);
    for (let k = i; k < i + 3; k++) t.set(t.x + titik.getX(k) / 3, t.y + titik.getY(k) / 3, t.z + titik.getZ(k) / 3);
    if (!buang(n, t)) sisa.push(i, i + 1, i + 2);
  }
  for (const [nama, a] of Object.entries(g.attributes)) {
    const isi = new Float32Array(sisa.length * a.itemSize);
    sisa.forEach((i, ke) => isi.set((a.array as Float32Array).subarray(i * a.itemSize, (i + 1) * a.itemSize), ke * a.itemSize));
    g.setAttribute(nama, new BufferAttribute(isi, a.itemSize));
  }
  return g;
}

/** Menerima titik tengah dan puncak sebuah segitiga. */
export type Saringan = (x: number, z: number, puncak: number) => boolean;
const SISI_PETAK = 12;

/**
 * Seperti `gabung`, tetapi hasilnya satu mesh untuk setiap petak lantai.
 * Petak di belakang kamera atau di luar jangkauan bayangan tidak ikut digambar.
 * Segitiga yang ditolak `terlihat` dibuang, misalnya sisi luar tembok.
 */
export function gabungPetak(potongan: BufferGeometry[], bahan: Material = BAHAN_DASAR, terlihat: Saringan | null = null): Mesh[] {
  const utuh = gabung(potongan, bahan).geometry;
  const p = utuh.getAttribute('position');
  const petak = new Map<string, number[]>();
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (terlihat && !terlihat(x, z, Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)))) continue;
    const kunci = `${Math.floor(x / SISI_PETAK)}:${Math.floor(z / SISI_PETAK)}`;
    const isi = petak.get(kunci);
    if (isi) isi.push(i);
    else petak.set(kunci, [i]);
  }
  const hasil = [...petak.values()].map((awal) => {
    const g = new BufferGeometry();
    for (const [nama, a] of Object.entries(utuh.attributes)) {
      const n = a.itemSize * 3;
      const isi = new Float32Array(awal.length * n);
      awal.forEach((i, ke) => isi.set((a.array as Float32Array).subarray(i * a.itemSize, i * a.itemSize + n), ke * n));
      g.setAttribute(nama, new BufferAttribute(isi, a.itemSize));
    }
    const mesh = new Mesh(g, bahan);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });
  utuh.dispose();
  return hasil;
}

let pendarBersama: CanvasTexture | null = null;
/** Bulatan putih bertepi lembut, untuk uap, pendar, dan denyut. */
export function teksturPendar(): CanvasTexture {
  if (pendarBersama) return pendarBersama;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 64;
  const c = kanvas.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return (pendarBersama = new CanvasTexture(kanvas));
}

const geometriBersama = new Map<string, BufferGeometry>();

/** Seperti `gabung`, tetapi bentuknya dibuat sekali lalu dipakai bersama oleh semua yang memakai kunci sama. */
export function gabungBersama(kunci: string, buat: () => BufferGeometry[], bahan: Material = BAHAN_DASAR): Mesh {
  const lama = geometriBersama.get(kunci);
  const mesh = lama ? new Mesh(lama, bahan) : gabung(buat(), bahan);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = kunci;
  geometriBersama.set(kunci, mesh.geometry);
  return mesh;
}
