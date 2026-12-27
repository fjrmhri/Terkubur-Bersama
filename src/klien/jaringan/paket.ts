import type { Masukan } from '../../bersama/gerak';
import { KEADAAN_MONSTER } from '../../bersama/monster';
import { ID_MONSTER } from '../../data/monster';
import type { Potret, PotretMonster, PotretPemain } from './simulasi';

/** Paket biner untuk kanal gerak, supaya data gerak tetap kecil. */
const JENIS_MASUKAN = 1;
const JENIS_POTRET = 2;
const BYTE_MASUKAN = 17;
const BYTE_KEPALA = 12;
const SKALA_VOLUME = 50;

type Bentuk = 'u8' | 'u16' | 'i16' | 'u32' | 'f32';
const UKURAN: Record<Bentuk, number> = { u8: 1, u16: 2, i16: 2, u32: 4, f32: 4 };
const BATAS: Record<Bentuk, [number, number] | null> = { u8: [0, 255], u16: [0, 65_535], i16: [-32_768, 32_767], u32: null, f32: null };
/** Nama angka, bentuk penyimpanannya, dan pengalinya sebelum dibulatkan. */
type Kolom<K> = readonly [K, Bentuk, number?];

const KOLOM_PEMAIN = [
  ['id', 'u32'], ['nomor', 'u32'],
  ['x', 'f32'], ['y', 'f32'], ['z', 'f32'], ['vy', 'f32'], ['putar', 'f32'], ['angguk', 'f32'],
  ['sisaHindar', 'f32'], ['jedaHindar', 'f32'], ['sisaDorong', 'f32'], ['arahX', 'f32'], ['arahZ', 'f32'],
  ['stamina', 'u16', 200], ['jedaStamina', 'u16', 1000], ['jedaSerang', 'u16', 1000], ['jedaJurus', 'u16', 1000],
  ['tarik', 'u16', 1000], ['sisaKombo', 'u16', 1000], ['sisaAncang', 'u16', 1000], ['sisaTangkis', 'u16', 1000],
  ['kombo', 'u8'], ['volume', 'u8', SKALA_VOLUME], ['jarakSuara', 'u8', 7],
  ['nyawa', 'u16'], ['nyawaMaks', 'u16'], ['perisai', 'u16'], ['cepat', 'u8', 100], ['irama', 'u8'], ['kerja', 'u8', 200],
  ['debuff', 'u8'], ['ramuan', 'u8'], ['armor', 'u8'], ['terang', 'u8', 10], ['jedaPalsu', 'u8', 8],
] as const satisfies readonly Kolom<keyof PotretPemain>[];
const BENDERA_PEMAIN = ['menapak', 'jongkok', 'menahan', 'lelah', 'serangLalu', 'jurusLalu', 'jatuh', 'sembunyi', 'hantu', 'dikursi'] as const satisfies readonly (keyof PotretPemain)[];

const KOLOM_MONSTER = [
  ['id', 'u16'], ['x', 'i16', 100], ['z', 'i16', 100], ['arah', 'i16', 10_000], ['laju', 'u8', 10], ['ancang', 'u8', 100],
  ['gerakan', 'u8'], ['nyawa', 'u32'], ['nyawaMaks', 'u32'], ['efek', 'u16'], ['bagian', 'u8'], ['lapis', 'u8', 200], ['terkait', 'u32'],
] as const satisfies readonly Kolom<keyof PotretMonster>[];

const panjang = (kolom: readonly Kolom<string>[]) => kolom.reduce((n, [, b]) => n + UKURAN[b], 0);
const BYTE_PEMAIN = panjang(KOLOM_PEMAIN) + 2;
const BYTE_MONSTER = panjang(KOLOM_MONSTER) + 2;

const bit = (...nilai: boolean[]) => nilai.reduce((b, n, i) => b | (n ? 1 << i : 0), 0);

function tulis(data: DataView, o: number, kolom: readonly Kolom<string>[], isi: Record<string, unknown>): number {
  for (const [nama, bentuk, skala] of kolom) {
    let n = isi[nama] as number;
    const batas = BATAS[bentuk];
    if (batas) n = Math.min(batas[1], Math.max(batas[0], Math.round(n * (skala ?? 1))));
    if (bentuk === 'u8') data.setUint8(o, n);
    else if (bentuk === 'u16') data.setUint16(o, n);
    else if (bentuk === 'i16') data.setInt16(o, n);
    else if (bentuk === 'u32') data.setUint32(o, n);
    else data.setFloat32(o, n);
    o += UKURAN[bentuk];
  }
  return o;
}

function baca(data: DataView, o: number, kolom: readonly Kolom<string>[]): Record<string, number> {
  const hasil: Record<string, number> = {};
  for (const [nama, bentuk, skala] of kolom) {
    const n =
      bentuk === 'u8' ? data.getUint8(o)
      : bentuk === 'u16' ? data.getUint16(o)
      : bentuk === 'i16' ? data.getInt16(o)
      : bentuk === 'u32' ? data.getUint32(o)
      : data.getFloat32(o);
    hasil[nama] = n / (skala ?? 1);
    o += UKURAN[bentuk];
  }
  return hasil;
}

export function tulisMasukan(daftar: readonly Masukan[]): ArrayBuffer {
  const data = new DataView(new ArrayBuffer(2 + daftar.length * BYTE_MASUKAN));
  data.setUint8(0, JENIS_MASUKAN);
  data.setUint8(1, daftar.length);
  daftar.forEach((m, i) => {
    const o = 2 + i * BYTE_MASUKAN;
    data.setUint32(o, m.nomor);
    data.setInt8(o + 4, m.maju);
    data.setInt8(o + 5, m.samping);
    data.setUint8(o + 6, bit(m.lari, m.jongkok, m.lompat, m.hindar, m.serang, m.tahan, m.jurus, m.interaksi));
    data.setUint8(o + 7, Math.min(255, Math.max(0, Math.round(m.volume * SKALA_VOLUME))));
    data.setFloat32(o + 8, m.putar);
    data.setFloat32(o + 12, m.angguk);
    data.setUint8(o + 16, m.irama);
  });
  return data.buffer as ArrayBuffer;
}

/** Mengembalikan null kalau paket rusak atau bukan paket masukan. */
export function bacaMasukan(paket: ArrayBuffer): Masukan[] | null {
  const data = new DataView(paket);
  if (data.byteLength < 2 || data.getUint8(0) !== JENIS_MASUKAN) return null;
  const jumlah = data.getUint8(1);
  if (data.byteLength !== 2 + jumlah * BYTE_MASUKAN) return null;
  const hasil: Masukan[] = [];
  for (let i = 0; i < jumlah; i++) {
    const o = 2 + i * BYTE_MASUKAN;
    const tombol = data.getUint8(o + 6);
    const putar = data.getFloat32(o + 8);
    const angguk = data.getFloat32(o + 12);
    if (!Number.isFinite(putar) || !Number.isFinite(angguk)) return null;
    hasil.push({
      nomor: data.getUint32(o),
      maju: Math.sign(data.getInt8(o + 4)),
      samping: Math.sign(data.getInt8(o + 5)),
      lari: !!(tombol & 1),
      jongkok: !!(tombol & 2),
      lompat: !!(tombol & 4),
      hindar: !!(tombol & 8),
      serang: !!(tombol & 16),
      tahan: !!(tombol & 32),
      jurus: !!(tombol & 64),
      interaksi: !!(tombol & 128),
      irama: data.getUint8(o + 16) % 3,
      volume: data.getUint8(o + 7) / SKALA_VOLUME,
      putar,
      angguk,
    });
  }
  return hasil;
}

const bulatkanSudut = (s: number) => Math.atan2(Math.sin(s), Math.cos(s));

export function tulisPotret(p: Potret): ArrayBuffer {
  const data = new DataView(new ArrayBuffer(BYTE_KEPALA + p.pemain.length * BYTE_PEMAIN + p.monster.length * BYTE_MONSTER));
  data.setUint8(0, JENIS_POTRET);
  data.setFloat64(1, p.waktu);
  data.setUint8(9, p.pemain.length);
  data.setUint8(10, p.monster.length);
  data.setUint8(11, p.tempat);
  let o = BYTE_KEPALA;
  for (const q of p.pemain) {
    o = tulis(data, o, KOLOM_PEMAIN, q as unknown as Record<string, unknown>);
    data.setUint16(o, bit(...BENDERA_PEMAIN.map((b) => q[b])));
    o += 2;
  }
  for (const m of p.monster) {
    o = tulis(data, o, KOLOM_MONSTER, { ...m, arah: bulatkanSudut(m.arah) });
    data.setUint8(o++, ID_MONSTER.indexOf(m.jenis));
    data.setUint8(o++, KEADAAN_MONSTER.indexOf(m.keadaan));
  }
  return data.buffer as ArrayBuffer;
}

export function bacaPotret(paket: ArrayBuffer): Potret | null {
  const data = new DataView(paket);
  if (data.byteLength < BYTE_KEPALA || data.getUint8(0) !== JENIS_POTRET) return null;
  const banyakPemain = data.getUint8(9);
  const banyakMonster = data.getUint8(10);
  if (data.byteLength !== BYTE_KEPALA + banyakPemain * BYTE_PEMAIN + banyakMonster * BYTE_MONSTER) return null;
  const pemain: PotretPemain[] = [];
  const monster: PotretMonster[] = [];
  let o = BYTE_KEPALA;
  for (let i = 0; i < banyakPemain; i++) {
    const angka = baca(data, o, KOLOM_PEMAIN);
    const bendera = data.getUint16(o + BYTE_PEMAIN - 2);
    pemain.push({ ...angka, ...Object.fromEntries(BENDERA_PEMAIN.map((b, n) => [b, !!(bendera & (1 << n))])) } as unknown as PotretPemain);
    o += BYTE_PEMAIN;
  }
  for (let i = 0; i < banyakMonster; i++) {
    const jenis = ID_MONSTER[data.getUint8(o + BYTE_MONSTER - 2)];
    const keadaan = KEADAAN_MONSTER[data.getUint8(o + BYTE_MONSTER - 1)];
    if (!jenis || !keadaan) return null;
    monster.push({ ...baca(data, o, KOLOM_MONSTER), jenis, keadaan } as unknown as PotretMonster);
    o += BYTE_MONSTER;
  }
  return { waktu: data.getFloat64(1), tempat: data.getUint8(11), monster, pemain };
}
