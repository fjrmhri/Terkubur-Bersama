import { DATA_STAT, dataSenjata, ID_SENJATA, JENIS_STAT, type IdSenjata, type JenisSenjata, type Rarity } from '../data/senjata';
import { TANDA_JENIS } from '../data/tanda';
import { WILAYAH, type NomorWilayah } from '../data/wilayah';
import { ambilAcak, kocok, type Acak } from './acak';
import type { Senjata } from './perlengkapan';
import type { Simpul } from './peta';

export function acakRarity(acak: Acak, wilayah: NomorWilayah): Rarity {
  let sisa = acak();
  const peluang = WILAYAH[wilayah].peluangRarity;
  for (let i = 0; i < 3; i++) {
    sisa -= peluang[i]!;
    if (sisa < 0) return i as Rarity;
  }
  return 3;
}

/** Baris stat acak tanpa jenis yang berulang, sebanyak rarity ditambah satu. */
function acakStat(acak: Acak, banyak: number): Senjata['stat'] {
  const sisa = [...JENIS_STAT];
  return Array.from({ length: banyak }, () => {
    const jenis = sisa.splice(Math.floor(acak() * sisa.length), 1)[0]!;
    const { min, maks, langkah } = DATA_STAT[jenis];
    const n = Math.floor(acak() * (Math.round((maks - min) / langkah) + 1));
    return { jenis, nilai: Math.round((min + n * langkah) * 100) / 100 };
  });
}

export function buatSenjata(acak: Acak, n: number, id: IdSenjata, level: number, rarity: Rarity): Senjata {
  const data = dataSenjata(id);
  return { n, id, level, rarity, stat: acakStat(acak, rarity + 1), tanda: data.tandaTetap ?? ambilAcak(acak, TANDA_JENIS[data.jenis]) };
}

export const senjataBerjenis = (jenis: JenisSenjata): IdSenjata[] => ID_SENJATA.filter((id) => dataSenjata(id).jenis === jenis);

/**
 * Isi meja bersama. Setiap jenis senjata yang tertulis di peta muncul minimal sekali kalau tempatnya cukup,
 * dan tidak ada jenis lain yang ikut muncul.
 */
export function isiMeja(acak: Acak, simpul: Pick<Simpul, 'senjata' | 'jenis'>, wilayah: NomorWilayah, banyak: number, nomorAwal: number): Senjata[] {
  const urutan = kocok(acak, simpul.senjata).slice(0, banyak);
  while (urutan.length < banyak) urutan.push(ambilAcak(acak, simpul.senjata));
  const dipakai = new Set<IdSenjata>();
  return urutan.map((jenis, i) => {
    const semua = senjataBerjenis(jenis);
    const baru = semua.filter((id) => !dipakai.has(id));
    const id = ambilAcak(acak, baru.length ? baru : semua);
    dipakai.add(id);
    const rarity = Math.min(3, acakRarity(acak, wilayah) + (simpul.jenis === 'elite' ? 1 : 0)) as Rarity;
    return buatSenjata(acak, nomorAwal + i, id, WILAYAH[wilayah].levelSenjata, rarity);
  });
}
