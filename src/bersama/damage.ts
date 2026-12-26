import { BATAS_BUFF, CRITICAL, TITIK_LEMAH } from '../data/karakter';
import { LEVEL_SENJATA, RARITY, type Rarity } from '../data/senjata';

/** Damage senjata sebelum buff: dasar × level × rarity. */
export function damageSenjata(dasar: number, level: number, rarity: Rarity): number {
  return dasar * (1 + LEVEL_SENJATA.damagePerLevel * (level - 1)) * RARITY[rarity].damage;
}

export const batasiBuffDamage = (jumlah: number) => Math.min(BATAS_BUFF.damage, jumlah);
export const batasiKurangDamage = (jumlah: number) => Math.min(BATAS_BUFF.kurangDamage, Math.max(0, jumlah));
export const batasiCritical = (jumlah: number) => Math.min(BATAS_BUFF.critical, Math.max(0, jumlah));

export interface Hantaman {
  /** Damage senjata atau jurus sebelum buff. */
  damage: number;
  /** Semua tambahan damage yang berlaku untuk hantaman ini. */
  buff: number;
  critical: boolean;
  titikLemah: boolean;
}

export function damageAkhir({ damage, buff, critical, titikLemah }: Hantaman): number {
  return damage * (1 + batasiBuffDamage(buff)) * (critical ? CRITICAL.pengali : 1) * (titikLemah ? TITIK_LEMAH.pengali : 1);
}

/** Beberapa sumber pengurang damage dikalikan sisanya, lalu dibatasi. */
export function gabungKurang(...sumber: number[]): number {
  return batasiKurangDamage(1 - sumber.reduce((sisa, s) => sisa * (1 - s), 1));
}
