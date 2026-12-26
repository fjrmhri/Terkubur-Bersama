import { dataAnomali } from '../data/anomali';
import { dataBekal, type IdBekal } from '../data/bekal';
import type { Debuff } from '../data/debuff';
import { durabilityMaks } from './armor';
import type { KeadaanTim } from './perlengkapan';

/** Keadaan tubuh yang menentukan apakah sebuah bekal ada gunanya. */
export interface TubuhBekal {
  nyawa: number;
  nyawaMaks: number;
  stamina: number;
  staminaMaks: number;
  debuff: readonly Debuff[];
  /** Sisa durability armor. */
  armor: number;
}

/** Debuff yang dihapus Penawar. */
export const DITAWAR = ['racun', 'terkutuk'] as const satisfies readonly Debuff[];

/** Alasan sebuah bekal belum bisa dipakai, atau null kalau bisa. Dihitung sama di host dan klien. */
export function tolakBekal(tim: KeadaanTim, id: number, bekal: IdBekal, t: TubuhBekal): string | null {
  const b = tim.pemain[id];
  if (tim.babak !== 'dungeon' || tim.tempat.jenis === 'markas' || !b) return 'Bekal hanya bisa dipakai di dalam dungeon.';
  if (b.hantu) return 'Hantu tidak bisa memakai bekal.';
  if (bekal === 'potionNyawa') return t.nyawa >= t.nyawaMaks ? 'Nyawamu masih penuh.' : null;
  if (bekal === 'potionAmarah' || bekal === 'potionSenyap') return null;
  if (bekal === 'penawar') return DITAWAR.some((d) => t.debuff.includes(d)) ? null : 'Kamu tidak terkena Racun atau Terkutuk.';
  if (bekal === 'rotiAsap') return t.stamina >= t.staminaMaks - 1 ? 'Staminamu masih penuh.' : null;
  if (bekal === 'supTulang') return b.lelah ? null : 'Batas staminamu masih penuh.';
  if (bekal === 'kitReparasi') {
    if (!b.armor || t.armor <= 0) return 'Tidak ada armor yang bisa diperbaiki.';
    return t.armor >= durabilityMaks(b.armor) ? 'Armormu belum aus.' : null;
  }
  if (b.penangkal.includes(bekal)) return `${dataBekal(bekal).nama} sudah aktif di dungeon ini.`;
  const cocok = (tim.ekspedisi?.anomali ?? []).some((a) => dataAnomali(a).penangkal === bekal);
  return cocok ? null : `${dataBekal(bekal).nama} tidak berguna di dungeon ini.`;
}
