import { RUANGAN_MARKAS } from '../data/ruangan-markas';
import { RUANGAN_UJI } from '../data/ruangan-uji';
import { susunDungeon } from './dungeon';
import type { KeadaanTim } from './perlengkapan';
import { buatPeta, type Peta, type Simpul } from './peta';
import type { Ruangan } from './ruangan';

let petaLalu: Peta | null = null;

/** Peta ekspedisi yang sedang berjalan. Hasil terakhir disimpan karena sering diminta. */
export function petaTim(tim: KeadaanTim): Peta | null {
  const e = tim.ekspedisi;
  if (!e) return null;
  if (petaLalu?.seed !== e.seed || petaLalu.wilayah !== e.wilayah || petaLalu.ulang !== e.ulang || petaLalu.kutukan !== e.kutukan) petaLalu = buatPeta(e.wilayah, e.seed, e);
  return petaLalu;
}

export function simpulKini(tim: KeadaanTim): Simpul | null {
  const e = tim.ekspedisi;
  return (e && petaTim(tim)!.lapis[e.lapis - 1]![e.jalur[e.lapis - 1]!]) ?? null;
}

/** Cabang yang bisa dipilih setelah lokasi ini. */
export function cabangBerikut(tim: KeadaanTim): Simpul[] {
  const kini = simpulKini(tim);
  return kini ? kini.ke.map((k) => petaTim(tim)!.lapis[kini.lapis]![k]!) : [];
}

export function bangunTempat(tim: KeadaanTim): Ruangan {
  const simpul = simpulKini(tim);
  if (tim.tempat.jenis === 'markas') return RUANGAN_MARKAS;
  return tim.tempat.jenis === 'dungeon' && simpul ? susunDungeon(simpul, tim.ekspedisi!.wilayah) : RUANGAN_UJI;
}

/** Pintu Ruang Persenjataan masih tertutup, jadi tim masih memilih perlengkapan. */
export function masihBersiap(tim: KeadaanTim, ruangan: Ruangan): boolean {
  return ruangan.objek.some((o) => o.jenis === 'pintu' && o.bagian === 0 && !!tim.objek[o.id]);
}
