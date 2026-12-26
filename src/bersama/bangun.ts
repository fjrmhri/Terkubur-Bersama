import type { Hasil } from '../data/bahan';
import {
  BANGUN, dataHiasan, dataPotongan, golongan, ID_BANGUNAN, ID_POTONGAN, ID_SANTAI, SANTAI, BANGUNAN, TAPAK, type IdBangunan, type IdPotongan, type IdSantai,
} from '../data/markas';
import type { Markas } from './simpanan';
import type { Titik3 } from './suara';

/** Satu potongan markas. Titik x, y, z adalah tengah alasnya. */
export interface Potongan extends Titik3 {
  n: number;
  jenis: IdPotongan;
  /** Putaran dalam langkah 1/24 lingkaran. */
  putar: number;
  /** Bahan yang sudah dimasukkan. Selama belum penuh, potongan ini masih rancangan transparan. */
  isi: number;
}

/** Bentuk ringkas untuk simpanan dan jaringan: jenis, x, y, z, putar, isi. Titiknya dalam sentimeter. */
export type PotonganRingkas = readonly [number, number, number, number, number, number];

export interface Kotak extends Titik3 {
  /** Ukuran penuh. Titiknya di tengah kotak. */
  lebar: number;
  tinggi: number;
  dalam: number;
}

export const SEPEREMPAT = BANGUN.putaran / 4;
export const sudutPutar = (putar: number): number => (putar / BANGUN.putaran) * Math.PI * 2;
export const bernilai = (h: Hasil): number => Object.values(h).reduce((n, v) => n + v, 0);
export const totalIsi = (jenis: IdPotongan): number => bernilai(dataPotongan(jenis).biaya);
export const selesai = (p: Pick<Potongan, 'jenis' | 'isi'>): boolean => p.isi >= totalIsi(p.jenis);

const TEPI: readonly IdPotongan[] = ['dinding', 'pintu', 'jendela', 'pagar'];
const ALAS: readonly IdPotongan[] = ['fondasi', 'lantai'];
const besar = (j: IdPotongan): j is IdBangunan | IdSantai => j in TAPAK;

/** Bahan berikutnya yang dibutuhkan, menurut urutan di biayanya. */
export function kebutuhan(p: Pick<Potongan, 'jenis' | 'isi'>, banyak: number): Hasil {
  const hasil: Hasil = {};
  let lewat = p.isi;
  let sisa = banyak;
  for (const [b, n] of Object.entries(dataPotongan(p.jenis).biaya) as [keyof Hasil, number][]) {
    const kurang = Math.max(0, n - lewat);
    lewat = Math.max(0, lewat - n);
    const ambil = Math.min(kurang, sisa);
    if (ambil) hasil[b] = ambil;
    sisa -= ambil;
  }
  return hasil;
}

/** Bahan yang sudah masuk, dikembalikan saat potongan dibongkar. */
export const isiPotongan = (p: Pick<Potongan, 'jenis' | 'isi'>): Hasil => kebutuhan({ jenis: p.jenis, isi: 0 }, p.isi);

/** Lebar dan dalam tapak setelah diputar. */
export function tapak(p: Pick<Potongan, 'jenis' | 'putar'>): [number, number] {
  const [l, d] = besar(p.jenis) ? TAPAK[p.jenis] : p.jenis === 'tangga' ? [2, 4] : [2, 2];
  return (p.putar / SEPEREMPAT) % 2 === 1 ? [d, l] : [l, d];
}

/** Kunci tempat. Dua potongan dengan kunci yang sama saling menimpa. */
export function kunciTempat(p: Potongan): string[] {
  if (golongan(p.jenis) === 'hiasan') return [];
  if (TEPI.includes(p.jenis)) return [`t:${p.x}:${p.y}:${p.z}`];
  const kelompok = ALAS.includes(p.jenis) ? 'a' : p.jenis === 'atap' ? 'r' : 'i';
  const [l, d] = tapak(p);
  const hasil: string[] = [];
  for (let x = p.x - l / 2 + 1; x < p.x + l / 2; x += 2) for (let z = p.z - d / 2 + 1; z < p.z + d / 2; z += 2) hasil.push(`${kelompok}:${x}:${p.y}:${z}`);
  return hasil;
}

/** Menempelkan titik bidik ke kisi 2 meter. `lantai` adalah nomor lantainya. */
export function tempelKisi(jenis: IdPotongan, titik: { x: number; z: number }, lantai: number, putar: number): Pick<Potongan, 'x' | 'y' | 'z' | 'putar'> {
  const y = lantai * BANGUN.tinggiLantai;
  if (golongan(jenis) === 'hiasan') {
    const bulat = (n: number) => Math.round(n * 20) / 20;
    return { x: bulat(titik.x), y, z: bulat(titik.z), putar };
  }
  // Petak berpusat di titik genap, dan tepinya di titik ganjil.
  const petak = (n: number) => Math.round(n / 2) * 2 + 0;
  if (TEPI.includes(jenis)) {
    const [px, pz] = [petak(titik.x), petak(titik.z)];
    const [dx, dz] = [titik.x - px, titik.z - pz];
    return Math.abs(dx) > Math.abs(dz) ? { x: px + (dx < 0 ? -1 : 1), y, z: pz, putar: SEPEREMPAT } : { x: px, y, z: pz + (dz < 0 ? -1 : 1), putar: 0 };
  }
  const p = Math.round(putar / SEPEREMPAT) * SEPEREMPAT % BANGUN.putaran;
  const [l, d] = tapak({ jenis, putar: p });
  // Tapak dengan jumlah petak genap berpusat di tepi petak.
  const pusat = (n: number, u: number) => ((u / 2) % 2 === 0 ? Math.round((n - 1) / 2) * 2 + 1 : petak(n));
  return { x: pusat(titik.x, l), y, z: pusat(titik.z, d), putar: p };
}

const saling = (a: { x: number; z: number; l: number; d: number }, b: { x: number; z: number; l: number; d: number }) =>
  Math.abs(a.x - b.x) < (a.l + b.l) / 2 - 0.01 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.01;

/** Bentuk dan letak satu potongan masuk akal, tanpa melihat potongan lain. */
export function wajar(p: Potongan): boolean {
  if (!ID_POTONGAN.includes(p.jenis) || ![p.x, p.y, p.z].every(Number.isFinite)) return false;
  if (!Number.isInteger(p.putar) || p.putar < 0 || p.putar >= BANGUN.putaran) return false;
  if (!Number.isInteger(p.isi) || p.isi < 0 || p.isi > totalIsi(p.jenis)) return false;
  const lantai = p.y / BANGUN.tinggiLantai;
  if (golongan(p.jenis) !== 'hiasan') {
    const k = tempelKisi(p.jenis, p, lantai, p.putar);
    if (k.x !== p.x || k.z !== p.z || k.putar !== p.putar) return false;
  }
  if (!Number.isInteger(lantai) || lantai < 0 || lantai > BANGUN.lantaiMaks || (lantai > 0 && besar(p.jenis) && Math.max(...TAPAK[p.jenis]) > 2)) return false;
  if (p.jenis === 'fondasi' && lantai > 0) return false;
  const [l, d] = tapak(p);
  return Math.abs(p.x) + l / 2 <= BANGUN.tepi && Math.abs(p.z) + d / 2 <= BANGUN.tepi;
}

/** Semua potongan di satu markas beserta letaknya. */
export class Bangunan {
  readonly semua = new Map<number, Potongan>();
  private readonly tempat = new Map<string, number>();
  private nomor = 0;

  static dari(ringkas: readonly PotonganRingkas[]): Bangunan {
    const b = new Bangunan();
    for (const r of ringkas) b.pasang(uraikan(r));
    return b;
  }

  ringkas(): PotonganRingkas[] {
    return [...this.semua.values()].map(ringkaskan);
  }

  nomorBaru(): number {
    return this.nomor + 1;
  }

  /** Menambah atau mengganti potongan bernomor sama. */
  pasang(p: Omit<Potongan, 'n'> & { n?: number }): Potongan {
    const baru: Potongan = { ...p, n: p.n ?? this.nomorBaru() };
    this.lepas(baru.n);
    this.nomor = Math.max(this.nomor, baru.n);
    this.semua.set(baru.n, baru);
    for (const k of kunciTempat(baru)) this.tempat.set(k, baru.n);
    return baru;
  }

  lepas(n: number): void {
    const p = this.semua.get(n);
    if (!p) return;
    for (const k of kunciTempat(p)) if (this.tempat.get(k) === n) this.tempat.delete(k);
    this.semua.delete(n);
  }

  cari(jenis: IdPotongan): Potongan | undefined {
    for (const p of this.semua.values()) if (p.jenis === jenis) return p;
    return undefined;
  }

  berdiri(jenis: IdPotongan): boolean {
    const p = this.cari(jenis);
    return !!p && selesai(p);
  }

  /** Alasan rancangan ini tidak bisa ditaruh, atau null kalau bisa. Bangunan besar yang sudah ada dianggap dipindahkan. */
  tolak(p: Potongan, m: Pick<Markas, 'hiasan'>): string | null {
    const pindah = besar(p.jenis) ? this.cari(p.jenis) : undefined;
    if (!wajar(p)) return 'Di luar daerah markas.';
    if (!pindah && this.semua.size >= BANGUN.maksPotongan) return `Markas sudah berisi ${BANGUN.maksPotongan.toLocaleString('id-ID')} potongan.`;
    const { hadiah } = p.jenis in TAPAK || golongan(p.jenis) !== 'hiasan' ? {} : dataHiasan(p.jenis as never);
    if (hadiah && !m.hiasan.includes(p.jenis as never)) return 'Hiasan ini harus dimenangkan dulu.';
    const [l, d] = tapak(p);
    const area = BANGUN.muncul;
    if (golongan(p.jenis) !== 'hiasan' && p.jenis !== 'fondasi' && p.y === 0 && saling({ x: p.x, z: p.z, l, d }, { x: area.x, z: area.z, l: area.lebar, d: area.dalam })) return 'Tempat ini harus tetap kosong untuk pemain yang masuk.';
    for (const k of kunciTempat(p)) {
      const lain = this.tempat.get(k);
      if (lain !== undefined && lain !== p.n && lain !== pindah?.n) return 'Sudah ada potongan di sini.';
    }
    if (p.y > 0 && golongan(p.jenis) !== 'hiasan' && !this.menempel(p)) return 'Harus menempel ke lantai atau dinding di bawahnya.';
    return null;
  }

  /** Potongan di atas lantai dasar harus bersentuhan dengan potongan lain. */
  private menempel(p: Potongan): boolean {
    const [l, d] = tapak(p);
    for (const q of this.semua.values()) {
      if (q.n === p.n || golongan(q.jenis) !== 'struktur') continue;
      const beda = p.y - q.y;
      if (beda !== 0 && beda !== BANGUN.tinggiLantai) continue;
      const [a, b] = tapak(q);
      if (Math.abs(p.x - q.x) <= (l + a) / 2 && Math.abs(p.z - q.z) <= (d + b) / 2) return true;
    }
    return false;
  }
}

export const ringkaskan = (p: Potongan): PotonganRingkas => [ID_POTONGAN.indexOf(p.jenis), Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100), p.putar, p.isi];
export const uraikan = ([j, x, y, z, putar, isi]: PotonganRingkas): Omit<Potongan, 'n'> => ({ jenis: ID_POTONGAN[j]!, x: x / 100, y: y / 100, z: z / 100, putar, isi });

/** Bangunan yang sudah ada di markas baru. */
export function bangunanAwal(): Bangunan {
  const b = new Bangunan();
  const taruh = (jenis: IdPotongan, x: number, z: number, putar = 0) => b.pasang({ jenis, x, y: 0, z, putar, isi: totalIsi(jenis) });
  taruh('apiUnggun', 0, 8);
  taruh('mejaPeta', 0, 0);
  taruh('arsip', -6, 4, SEPEREMPAT);
  taruh('dapur', 6, 4, SEPEREMPAT * 3);
  return b;
}

/** Memeriksa potongan dari luar. Mengembalikan alasan penolakan, atau null kalau wajar. */
export function periksaPotongan(data: unknown, m: Markas): string | null {
  if (!Array.isArray(data) || data.length > BANGUN.maksPotongan) return 'jumlah potongan';
  const b = new Bangunan();
  const dipakai = new Set<string>();
  for (const r of data as unknown[]) {
    if (!Array.isArray(r) || r.length !== 6 || !r.every(Number.isInteger) || !ID_POTONGAN[r[0] as number]) return 'potongan';
    const p = b.pasang(uraikan(r as unknown as PotonganRingkas));
    if (!wajar(p)) return 'letak potongan';
    const kunci = besar(p.jenis) ? [...kunciTempat(p), p.jenis] : kunciTempat(p);
    if (kunci.some((k) => dipakai.has(k))) return 'potongan bertumpuk';
    kunci.forEach((k) => dipakai.add(k));
    if (golongan(p.jenis) === 'hiasan' && dataHiasan(p.jenis as never).hadiah && !m.hiasan.includes(p.jenis as never)) return 'hiasan';
  }
  // Tingkat bangunan harus cocok dengan yang berdiri.
  if (ID_BANGUNAN.some((id) => m.bangunan[id] > 0 !== b.berdiri(id))) return 'bangunan';
  return null;
}

export const AWAL_BERDIRI: readonly IdPotongan[] = [...ID_BANGUNAN.filter((id) => BANGUNAN[id].awal), ...ID_SANTAI.filter((id) => SANTAI[id].awal)];

/** Kotak tabrakan satu potongan, sebelum diputar dan digeser ke tempatnya. */
export function kotakPotongan(jenis: IdPotongan): Kotak[] {
  const k = (x: number, bawah: number, z: number, lebar: number, tinggi: number, dalam: number): Kotak => ({ x, y: bawah + tinggi / 2, z, lebar, tinggi, dalam });
  switch (jenis) {
    case 'fondasi':
    case 'lantai':
      return [k(0, 0, 0, 2, 0.2, 2)];
    case 'dinding':
      return [k(0, 0, 0, 2, 3, 0.2)];
    case 'pintu':
      return [k(-0.8, 0, 0, 0.4, 3, 0.2), k(0.8, 0, 0, 0.4, 3, 0.2), k(0, 2.4, 0, 1.2, 0.6, 0.2)];
    case 'jendela':
      return [k(0, 0, 0, 2, 1.1, 0.2), k(0, 2.1, 0, 2, 0.9, 0.2), k(-0.8, 1.1, 0, 0.4, 1, 0.2), k(0.8, 1.1, 0, 0.4, 1, 0.2)];
    case 'pagar':
      return [k(0, 0, 0, 2, 1.1, 0.12)];
    case 'tangga':
      // Naik ke arah -z, satu anak tangga setiap 40 sentimeter.
      return Array.from({ length: 10 }, (_, i) => k(0, Math.max(0, i * 0.32 - 0.3), 1.8 - i * 0.4, 2, 0.62 - (i ? 0 : 0.3), 0.4));
    case 'atap':
      return Array.from({ length: 4 }, (_, i) => k(0, i * 0.3, 0.75 - i * 0.5, 2, 0.34, 0.5));
    case 'mejaPeta':
      return [k(0, 0, 0, 1.9, 0.9, 1.3)];
    case 'arsip':
      return [k(0, 0, -0.55, 1.8, 2.2, 0.5), k(0, 0, 0.35, 0.8, 1.1, 0.6)];
    case 'dapur':
      return [k(0, 0, -0.2, 1.8, 0.9, 1.1), k(0.5, 0.9, -0.4, 0.6, 1.4, 0.6)];
    case 'alkimia':
      return [k(0, 0, -0.1, 1.8, 0.95, 1)];
    case 'bengkel':
      return [k(0, 0, -0.1, 1.8, 0.95, 1), k(0, 0.95, -0.55, 1.8, 0.9, 0.12)];
    case 'gudang':
      return [k(0, 0, 0, 1.8, 1.5, 1.6)];
    case 'altarJiwa':
      return [k(0, 0, 0, 1.4, 1.1, 1)];
    case 'kebun':
      return [k(-2, 0, 0, 1.4, 0.35, 5), k(0, 0, 0, 1.4, 0.35, 5), k(2, 0, 0, 1.4, 0.35, 5)];
    case 'kandang':
      return [k(0, 0, -2.9, 6, 1.1, 0.15), k(-2.9, 0, 0, 0.15, 1.1, 6), k(2.9, 0, 0, 0.15, 1.1, 6), k(-2, 0, 2.9, 2, 1.1, 0.15), k(2, 0, 2.9, 2, 1.1, 0.15), k(-1.4, 0, -1.7, 2.6, 2.2, 2)];
    case 'apiUnggun':
      return [k(0, 0, 0, 1, 0.4, 1)];
    case 'arena': {
      // Pagar mengelilingi arena, dengan satu bukaan di sisi depan.
      const t = 6.9;
      return [k(0, 0, -t, 14, 1.1, 0.2), k(-t, 0, 0, 0.2, 1.1, 14), k(t, 0, 0, 0.2, 1.1, 14), k(-4, 0, t, 6, 1.1, 0.2), k(4, 0, t, 6, 1.1, 0.2)];
    }
    case 'kedai':
      return [k(0, 0, 0, 1.7, 0.8, 1.7), k(0, 0, -2.5, 4.4, 1.1, 0.7), ...[[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].map(([x, z]) => k(x!, 0, z!, 0.25, 3, 0.25))];
    case 'papanKapak':
      return [k(0, 0, -2.8, 1.7, 2.6, 0.3)];
    case 'kolam':
      return [k(0, 0, 0, 4.6, 0.3, 4.6)];
    default: {
      const { padat } = dataHiasan(jenis);
      return padat ? [k(0, 0, 0, ...padat)] : [];
    }
  }
}
