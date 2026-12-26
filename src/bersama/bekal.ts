import { dataAnomali } from '../data/anomali';
import { dataBekal, type IdBekal } from '../data/bekal';
import type { KeadaanTim } from './perlengkapan';

/** Alasan sebuah bekal belum bisa dipakai, atau null kalau bisa. Dihitung sama di host dan klien. */
export function tolakBekal(tim: KeadaanTim, id: number, bekal: IdBekal): string | null {
  const b = tim.pemain[id];
  if (tim.babak !== 'dungeon' || tim.tempat.jenis === 'markas' || !b) return 'Bekal hanya bisa dipakai di dalam dungeon.';
  if (b.penangkal.includes(bekal)) return `${dataBekal(bekal).nama} sudah aktif di dungeon ini.`;
  const cocok = (tim.ekspedisi?.anomali ?? []).some((a) => dataAnomali(a).penangkal === bekal);
  return cocok ? null : `${dataBekal(bekal).nama} tidak berguna di dungeon ini.`;
}
