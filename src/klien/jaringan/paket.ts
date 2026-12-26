import type { Masukan } from '../../bersama/gerak';
import { KEADAAN_MONSTER } from '../../bersama/otak-monster';
import type { Potret, PotretPemain } from './simulasi';

/** Paket biner untuk kanal gerak, supaya data gerak tetap kecil. */
const JENIS_MASUKAN = 1;
const JENIS_POTRET = 2;
const BYTE_MASUKAN = 16;
const BYTE_KEPALA = 25;
const BYTE_PEMAIN = 55;
const SKALA_VOLUME = 50;
const SKALA_JARAK = 10;

const keByte = (n: number, skala: number) => Math.min(255, Math.max(0, Math.round(n * skala)));
const bit = (...nilai: boolean[]) => nilai.reduce((b, n, i) => b | (n ? 1 << i : 0), 0);

export function tulisMasukan(daftar: readonly Masukan[]): ArrayBuffer {
  const data = new DataView(new ArrayBuffer(2 + daftar.length * BYTE_MASUKAN));
  data.setUint8(0, JENIS_MASUKAN);
  data.setUint8(1, daftar.length);
  daftar.forEach((m, i) => {
    const o = 2 + i * BYTE_MASUKAN;
    data.setUint32(o, m.nomor);
    data.setInt8(o + 4, m.maju);
    data.setInt8(o + 5, m.samping);
    data.setUint8(o + 6, bit(m.lari, m.jongkok, m.lompat, m.hindar));
    data.setUint8(o + 7, keByte(m.volume, SKALA_VOLUME));
    data.setFloat32(o + 8, m.putar);
    data.setFloat32(o + 12, m.angguk);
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
      volume: data.getUint8(o + 7) / SKALA_VOLUME,
      putar,
      angguk,
    });
  }
  return hasil;
}

const ANGKA_PEMAIN = [
  'x', 'y', 'z', 'vy', 'putar', 'angguk', 'sisaHindar', 'jedaHindar', 'sisaDorong', 'arahX', 'arahZ',
] as const satisfies readonly (keyof PotretPemain)[];

export function tulisPotret(p: Potret): ArrayBuffer {
  const data = new DataView(new ArrayBuffer(BYTE_KEPALA + p.pemain.length * BYTE_PEMAIN));
  data.setUint8(0, JENIS_POTRET);
  data.setFloat64(1, p.waktu);
  data.setUint8(9, KEADAAN_MONSTER.indexOf(p.monster.keadaan));
  data.setFloat32(10, p.monster.x);
  data.setFloat32(14, p.monster.z);
  data.setFloat32(18, p.monster.arah);
  data.setUint8(22, keByte(p.monster.laju, SKALA_JARAK));
  data.setUint8(23, keByte(p.monster.ancang, 100));
  data.setUint8(24, p.pemain.length);
  p.pemain.forEach((q, i) => {
    const o = BYTE_KEPALA + i * BYTE_PEMAIN;
    data.setUint32(o, q.id);
    data.setUint32(o + 4, q.nomor);
    ANGKA_PEMAIN.forEach((k, n) => data.setFloat32(o + 8 + n * 4, q[k]));
    data.setUint8(o + 52, bit(q.menapak, q.jongkok));
    data.setUint8(o + 53, keByte(q.volume, SKALA_VOLUME));
    data.setUint8(o + 54, keByte(q.jarakSuara, SKALA_JARAK));
  });
  return data.buffer as ArrayBuffer;
}

export function bacaPotret(paket: ArrayBuffer): Potret | null {
  const data = new DataView(paket);
  if (data.byteLength < BYTE_KEPALA || data.getUint8(0) !== JENIS_POTRET) return null;
  const jumlah = data.getUint8(24);
  const keadaan = KEADAAN_MONSTER[data.getUint8(9)];
  if (!keadaan || data.byteLength !== BYTE_KEPALA + jumlah * BYTE_PEMAIN) return null;
  const pemain: PotretPemain[] = [];
  for (let i = 0; i < jumlah; i++) {
    const o = BYTE_KEPALA + i * BYTE_PEMAIN;
    const angka = Object.fromEntries(ANGKA_PEMAIN.map((k, n) => [k, data.getFloat32(o + 8 + n * 4)])) as Record<
      (typeof ANGKA_PEMAIN)[number],
      number
    >;
    const bendera = data.getUint8(o + 52);
    pemain.push({
      ...angka,
      id: data.getUint32(o),
      nomor: data.getUint32(o + 4),
      menapak: !!(bendera & 1),
      jongkok: !!(bendera & 2),
      volume: data.getUint8(o + 53) / SKALA_VOLUME,
      jarakSuara: data.getUint8(o + 54) / SKALA_JARAK,
    });
  }
  return {
    waktu: data.getFloat64(1),
    monster: {
      keadaan,
      x: data.getFloat32(10),
      z: data.getFloat32(14),
      arah: data.getFloat32(18),
      laju: data.getUint8(22) / SKALA_JARAK,
      ancang: data.getUint8(23) / 100,
    },
    pemain,
  };
}
