import { ID_GABUNGAN, dataGabungan, MAKS_GABUNGAN, type IdGabungan } from '../data/gabungan';
import { dataKartu, type IdKartu } from '../data/kartu';
import { AMBANG_TANDA, TANDA, type Tanda } from '../data/tanda';
import type { Bawaan, KeadaanTim } from './perlengkapan';

export interface TandaAktif {
  tanda: Tanda;
  besar: boolean;
}

/** Banyak barang untuk setiap tanda. Kartu tim hanya dihitung untuk pemain yang memilihnya. */
export function hitungTanda(b: Bawaan, kartuTim: readonly IdKartu[] = []): Record<Tanda, number> {
  const n = Object.fromEntries(TANDA.map((t) => [t, 0])) as Record<Tanda, number>;
  if (b.senjata) n[b.senjata.tanda]++;
  if (b.armor && b.armor.sisa > 0) n[b.armor.tanda]++;
  for (const k of [...b.kartu, ...kartuTim]) n[dataKartu(k).tanda]++;
  return n;
}

/** Tanda terbanyak yang cukup untuk aktif. Lebih dari satu berarti seri dan pemain memilih. */
export function tandaTerbanyak(n: Record<Tanda, number>): Tanda[] {
  const puncak = Math.max(...Object.values(n));
  return puncak >= AMBANG_TANDA.kecil ? TANDA.filter((t) => n[t] === puncak) : [];
}

export function tandaAktif(b: Bawaan, kartuTim: readonly IdKartu[] = []): TandaAktif | null {
  const n = hitungTanda(b, kartuTim);
  const calon = tandaTerbanyak(n);
  if (!calon.length) return null;
  const milikSenjata = b.senjata?.tanda;
  const tanda = calon.find((t) => t === b.pilihTanda) ?? calon.find((t) => t === milikSenjata) ?? calon[0]!;
  return { tanda, besar: n[tanda] >= AMBANG_TANDA.besar };
}

/** Kartu tim yang masih berlaku di lapis ini, semuanya atau hanya milik satu pemain. */
export function kartuTimAktif(tim: KeadaanTim, oleh?: number): IdKartu[] {
  const e = tim.ekspedisi;
  return e ? e.kartuTim.filter((k) => k.sampai >= e.lapis && (oleh === undefined || k.oleh === oleh)).map((k) => k.id) : [];
}

/** Tanda yang dianggap dimiliki pemain untuk gabungan. Pemain solo boleh memakai semua tandanya yang cukup. */
export function tandaGabungan(tim: KeadaanTim, id: number): Tanda[] {
  const b = tim.pemain[id];
  if (!b) return [];
  const kartu = kartuTimAktif(tim, id);
  if (Object.keys(tim.pemain).length > 1) {
    const aktif = tandaAktif(b, kartu);
    return aktif ? [aktif.tanda] : [];
  }
  const n = hitungTanda(b, kartu);
  return TANDA.filter((t) => n[t] >= AMBANG_TANDA.kecil);
}

export function gabunganTersedia(tim: KeadaanTim): IdGabungan[] {
  const milik = new Set(Object.keys(tim.pemain).flatMap((id) => tandaGabungan(tim, Number(id))));
  return ID_GABUNGAN.filter((id) => dataGabungan(id).tanda.every((t) => milik.has(t)));
}

export const maksGabungan = (tim: KeadaanTim): number => (Object.keys(tim.pemain).length > 1 ? MAKS_GABUNGAN : 1);

/** Gabungan yang hidup: pilihan tim dulu, lalu sisanya menurut urutan daftar. */
export function gabunganAktif(tim: KeadaanTim): IdGabungan[] {
  const tersedia = gabunganTersedia(tim);
  const dipilih = (tim.ekspedisi?.gabungan ?? []).filter((id) => tersedia.includes(id));
  return [...dipilih, ...tersedia.filter((id) => !dipilih.includes(id))].slice(0, maksGabungan(tim));
}
