import {
  BoxGeometry,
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
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
  /** Seberapa logam permukaannya, 0 sampai 1. Logam memantulkan cahaya dan langit. */
  logam?: number;
  /** Seberapa menyala dengan warnanya sendiri, misalnya bara. Tidak bisa sekaligus logam. */
  pijar?: number;
  /** Beda terang antar sisi, 0 sampai 1. */
  ragam?: number;
  /** Beda terangnya berubah halus antar titik, untuk bentuk bulat yang arah hadapnya dihaluskan. */
  menyatu?: boolean;
  posisi?: [number, number, number];
  putar?: [number, number, number];
  skala?: [number, number, number];
}

const warnaSementara = new Color();

/** Benda tanpa tepi tajam, misalnya bola dan tabung. */
const TANPA_TEPI = [9, 9, 18, 18] as const;

/** Letak setiap titik di sisi baloknya beserta ukuran sisi itu, dalam meter. Dipakai untuk membulatkan tepinya saat digambar. */
function tepiBalok(asal: BufferGeometry, banyak: number, skala: readonly [number, number, number]): Float32Array {
  const hasil = new Float32Array(banyak * 4);
  for (let i = 0; i < banyak; i++) hasil.set(TANPA_TEPI, i * 4);
  const uv = asal.getAttribute('uv');
  if (!(asal instanceof BoxGeometry) || !uv) return hasil;
  const p = asal.parameters;
  const [l, t, d] = [p.width * skala[0], p.height * skala[1], p.depth * skala[2]];
  const [sl, st, sd] = [p.widthSegments ?? 1, p.heightSegments ?? 1, p.depthSegments ?? 1];
  const sisi = [[d, t, sd * st], [d, t, sd * st], [l, d, sl * sd], [l, d, sl * sd], [l, t, sl * st], [l, t, sl * st]] as const;
  let i = 0;
  for (const [u, v, petak] of sisi) for (let k = 0; k < petak * 6 && i < banyak; k++, i++) {
    const ke = asal.index ? asal.index.getX(i) : i;
    hasil.set([uv.getX(ke) * u, uv.getY(ke) * v, u, v], i * 4);
  }
  return hasil;
}

/** Letak tekstur di bidang yang paling dihadap setiap segitiga. Disimpan di titiknya, supaya mutu Sedang tidak menghitungnya di setiap titik gambar. */
function letakBidang(g: BufferGeometry): Float32Array {
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  const hasil = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    if (y > x && y > z) hasil.set([p.getX(i), p.getZ(i)], i * 2);
    else if (x > z) hasil.set([p.getZ(i), p.getY(i)], i * 2);
    else hasil.set([p.getX(i), p.getY(i)], i * 2);
  }
  return hasil;
}

/** Kelompok titik yang arah hadapnya diratakan, supaya tabung dan bola tampak bulat dan sisi balok tetap rata walau digoyang. */
function kelompokSudut(asal: BufferGeometry): ArrayLike<number> | null {
  const { index } = asal;
  const sisi = (asal as BufferGeometry & { parameters?: { radialSegments?: number } }).parameters?.radialSegments ?? 8;
  if (!index || sisi < 5) return null;
  if (asal instanceof BoxGeometry) return index.array;
  // Sambungan di belakang tabung punya titik kembar.
  const [p, n] = [asal.getAttribute('position'), asal.getAttribute('normal')];
  const temu = new Map<string, number>();
  const ganti = Array.from({ length: p.count }, (_, i) => {
    const kunci = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i) * 0.002, n.getY(i) * 0.002, n.getZ(i) * 0.002].map((v) => Math.round(v * 1e3)).join();
    const ada = temu.get(kunci) ?? i;
    temu.set(kunci, ada);
    return ada;
  });
  return Array.from(index.array, (i) => ganti[i]!);
}

function ratakanArah(g: BufferGeometry, kelompok: ArrayLike<number>): void {
  const n = g.getAttribute('normal');
  const jumlah = new Map<number, Vector3>();
  for (let i = 0; i < n.count; i++) {
    const k = kelompok[i]!;
    let j = jumlah.get(k);
    if (!j) jumlah.set(k, (j = new Vector3()));
    j.set(j.x + n.getX(i), j.y + n.getY(i), j.z + n.getZ(i));
  }
  for (const j of jumlah.values()) j.normalize();
  for (let i = 0; i < n.count; i++) {
    const { x, y, z } = jumlah.get(kelompok[i]!)!;
    if (x || y || z) n.setXYZ(i, x, y, z);
  }
}

/** Bongkahan batu dari balok yang sudut-sudutnya sudah aus. `bulat` 0 untuk balok dan 1 untuk bola. */
export function bongkah(l: number, t: number, d: number, bulat = 0.45, ruas = 4): BufferGeometry {
  const g = new BoxGeometry(2, 2, 2, ruas, ruas, ruas);
  const p = g.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p as BufferAttribute, i);
    const jauh = 1.12 / v.length();
    p.setXYZ(i, ((v.x * (1 + (jauh - 1) * bulat)) * l) / 2, ((v.y * (1 + (jauh - 1) * bulat)) * t) / 2, ((v.z * (1 + (jauh - 1) * bulat)) * d) / 2);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const satu = mergeVertices(g, 1e-4);
  satu.computeVertexNormals();
  return satu;
}

/** Menyiapkan potongan low-poly: sisi datar, titik digeser, dan warna per sisi. */
export function olah(asal: BufferGeometry, o: Olahan): BufferGeometry {
  const sudut = kelompokSudut(asal);
  const g = asal.index ? asal.toNonIndexed() : asal;
  const tepi = tepiBalok(asal, g.getAttribute('position').count, o.skala ?? [1, 1, 1]);
  g.setAttribute('tepi', new BufferAttribute(tepi, 4));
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
  g.setAttribute('bidang', new BufferAttribute(letakBidang(g), 2));
  if (sudut) ratakanArah(g, sudut);
  const warna = new Float32Array(p.count * 4).fill(1 - (o.logam ?? 0) + (o.pijar ?? 0));
  const ragam = o.ragam ?? 0.18;
  // Sisi balok sewarna penuh, dan benda bulat berubah halus antar titik, supaya garis segitiganya tidak terlihat.
  const petak = asal instanceof BoxGeometry && asal.index ? 6 : asal.index || o.menyatu ? 1 : 3;
  for (let i = 0; i < p.count; i += petak) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 1000) / 1000) as [number, number, number];
    warnaSementara.set(o.warna).multiplyScalar(1 + acakTitik(x, y, z, 4) * ragam);
    for (let j = 0; j < petak; j++) warnaSementara.toArray(warna, (i + j) * 4);
  }
  // Bagian keempat di bawah satu berarti logam, dan di atasnya berarti menyala.
  g.setAttribute('color', new BufferAttribute(warna, 4));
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

/** Benda makin gelap ke arah lantai, terutama sisi tegaknya, supaya terasa berpijak. Tersimpan di warna titik, jadi tidak menambah biaya gambar. */
export function gelapkanKaki(g: BufferGeometry, tinggi: number, kuat: number): void {
  const [p, n, c] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')];
  for (let i = 0; i < p.count; i++) {
    const y = Math.min(1, Math.max(0, p.getY(i) / tinggi));
    // Yang menyala sendiri tidak ikut gelap.
    if (y === 1 || c.getW(i) > 1) continue;
    const terang = 1 - kuat * (1 - y) ** 2 * (1 - 0.6 * Math.max(0, n.getY(i)));
    c.setXYZ(i, c.getX(i) * terang, c.getY(i) * terang, c.getZ(i) * terang);
  }
}

export const BAHAN_DASAR = beriPermukaan(new MeshLambertMaterial({ vertexColors: true }), 1, true, 0.5);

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
