import { dataArmor, DEF_PEMBAGI, KELAS_ARMOR, LEVEL_ARMOR, PENGALI_EFEK_ARMOR, type DataArmor } from '../data/armor';
import type { JenisSenjata, Rarity } from '../data/senjata';
import type { Ubahan } from '../data/ubahan';
import type { Armor } from './perlengkapan';

type Ukuran = Pick<Armor, 'id' | 'level' | 'rarity'>;
const kaliLevel = (level: number) => 1 + LEVEL_ARMOR.perLevel * (level - 1);

export const durabilityMaks = (a: Ukuran): number => Math.round(KELAS_ARMOR[dataArmor(a.id).kelas].durability * kaliLevel(a.level));

export function defArmor(a: Ukuran): number {
  const data = dataArmor(a.id);
  return KELAS_ARMOR[data.kelas].def * kaliLevel(a.level) + (data.def ?? 0) * PENGALI_EFEK_ARMOR[a.rarity];
}

export const kurangDariDef = (def: number): number => def / (def + DEF_PEMBAGI);

/** Efek kedua hanya hidup saat memegang senjata yang cocok. */
export const armorCocok = (data: DataArmor, jenis: JenisSenjata | null): boolean => data.untuk === null || data.untuk === jenis;

const kalikan = (u: Ubahan, kali: number) => Object.fromEntries(Object.entries(u).map(([k, n]) => [k, n * kali])) as Ubahan;

/** Semua pengaruh satu armor. Armor yang hancur tidak memberi apa pun. */
export function ubahanArmor(a: Armor | null, jenis: JenisSenjata | null): Ubahan[] {
  if (!a || a.sisa <= 0) return [];
  const data = dataArmor(a.id);
  const dasar: Ubahan = { kurang: kurangDariDef(defArmor(a)), kecepatan: KELAS_ARMOR[data.kelas].kecepatan };
  return armorCocok(data, jenis) ? [dasar, kalikan(data.ubah, PENGALI_EFEK_ARMOR[a.rarity]), data.rugi ?? {}] : [dasar];
}

export function teksEfekArmor(id: Armor['id'], rarity: Rarity): string {
  const data = dataArmor(id);
  const n = data.def ?? Math.abs(Object.values(data.ubah)[0] ?? 0) * 100;
  return data.efek.replace('{}', (n * PENGALI_EFEK_ARMOR[rarity]).toLocaleString('id-ID', { maximumFractionDigits: 1 }));
}
