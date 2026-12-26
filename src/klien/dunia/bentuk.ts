import {
  BufferAttribute,
  Color,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
  CanvasTexture,
  type ColorRepresentation,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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

export const BAHAN_DASAR = new MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** Menggabungkan potongan menjadi satu mesh supaya hanya digambar sekali. */
export function gabung(potongan: BufferGeometry[], bahan: Material = BAHAN_DASAR): Mesh {
  const g = mergeGeometries(potongan);
  for (const p of potongan) p.dispose();
  const mesh = new Mesh(g, bahan);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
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
  geometriBersama.set(kunci, mesh.geometry);
  return mesh;
}
