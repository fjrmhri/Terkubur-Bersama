import { damageSenjata } from '../../bersama/damage';
import type { Senjata } from '../../bersama/perlengkapan';
import { DATA_JENIS, DATA_STAT, dataSenjata, RARITY, type IdSenjata, type JenisStat, type Rarity } from '../../data/senjata';
import { NAMA_TANDA, PENGARUH_TANDA, type Tanda } from '../../data/tanda';
import { ikonTanda } from './ikon';
import { barisMutu, uraian } from './uraian';
import { el } from './unsur';

export const angka = (n: number, desimal = 1): string => n.toLocaleString('id-ID', { maximumFractionDigits: desimal });

export function teksStat(jenis: JenisStat, nilai: number): string {
  return DATA_STAT[jenis].teks.replace('{}', angka(jenis === 'bunuh' ? nilai : nilai * 100, 0));
}

/** Angka dasar senjata pada level dan rarity tertentu, dipakai di meja dan di Arsip. */
export function angkaSenjata(id: IdSenjata, level: number, rarity: Rarity): [string, string][] {
  const jenis = DATA_JENIS[dataSenjata(id).jenis];
  return [['Damage', angka(damageSenjata(jenis.damage, level, rarity))], ['Jeda serangan', `${angka(jenis.jeda)} detik`], ['Cooldown jurus', `${angka(jenis.jurus.cooldown)} detik`]];
}

export const uraianTanda = (t: Tanda, efek = 'Dihitung bersama tanda senjata, armor, dan kartumu'): HTMLElement => uraian([ikonTanda(t), `Tanda ${NAMA_TANDA[t]}`], efek);

export const daftarAngka = (isi: readonly (readonly [string, Node | string])[]): HTMLElement => el('dl', { class: 'angka' }, ...isi.flatMap(([n, a]) => [el('dt', {}, n), el('dd', {}, a)]));

/** Keterangan lengkap satu senjata di meja. */
export function kartuSenjata(s: Senjata, kaki: Node | null = null): HTMLElement {
  const data = dataSenjata(s.id);
  const jenis = DATA_JENIS[data.jenis];
  const r = RARITY[s.rarity];
  return el('article', { class: 'kartu-senjata', style: `--rarity:${r.warna}` },
    el('h3', {}, data.nama),
    barisMutu(s.rarity, s.level, jenis.nama),
    daftarAngka([['Peran', jenis.peran], ...angkaSenjata(s.id, s.level, s.rarity)]),
    uraian('Efek khas', data.efek),
    uraian(`Jurus ${jenis.jurus.nama}`, jenis.jurus.keterangan),
    s.stat.length > 0 && uraian('Bonus', el('ul', { class: 'stat' }, ...s.stat.map((b) => el('li', {}, teksStat(b.jenis, b.nilai))))),
    uraianTanda(s.tanda, PENGARUH_TANDA[data.jenis][s.tanda]?.efek),
    kaki,
  );
}
