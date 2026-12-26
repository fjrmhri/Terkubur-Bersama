import { damageSenjata } from '../../bersama/damage';
import type { Senjata } from '../../bersama/perlengkapan';
import { DATA_JENIS, DATA_STAT, dataSenjata, RARITY, type JenisStat } from '../../data/senjata';
import { NAMA_TANDA, PENGARUH_TANDA } from '../../data/tanda';
import { ikonTanda } from './ikon';
import { el } from './unsur';

export const angka = (n: number, desimal = 1): string => n.toLocaleString('id-ID', { maximumFractionDigits: desimal });

export function teksStat(jenis: JenisStat, nilai: number): string {
  return DATA_STAT[jenis].teks.replace('{}', angka(jenis === 'bunuh' ? nilai : nilai * 100, 0));
}

/** Keterangan lengkap satu senjata, dipakai di meja dan di Arsip. */
export function kartuSenjata(s: Senjata, kaki: Node | null = null): HTMLElement {
  const data = dataSenjata(s.id);
  const jenis = DATA_JENIS[data.jenis];
  const r = RARITY[s.rarity];
  return el('article', { class: 'kartu-senjata', style: `--rarity:${r.warna}` },
    el('h3', {}, data.nama),
    el('p', { class: 'rarity' }, `${r.nama}, level ${s.level}`),
    el('p', { class: 'redup' }, `${jenis.nama} · ${jenis.peran}`),
    el('dl', { class: 'angka' },
      el('dt', {}, 'Damage'), el('dd', {}, angka(damageSenjata(jenis.damage, s.level, s.rarity))),
      el('dt', {}, 'Jeda'), el('dd', {}, `${angka(jenis.jeda)} dtk`),
      el('dt', {}, jenis.jurus.nama), el('dd', {}, `${angka(jenis.jurus.cooldown)} dtk`),
    ),
    el('p', { class: 'redup kecil' }, jenis.jurus.keterangan),
    el('p', { class: 'khas' }, data.efek),
    el('ul', { class: 'stat' }, ...s.stat.map((b) => el('li', {}, teksStat(b.jenis, b.nilai)))),
    el('p', { class: 'baris-tanda' }, ikonTanda(s.tanda), `Tanda ${NAMA_TANDA[s.tanda]}`),
    el('p', { class: 'redup kecil' }, PENGARUH_TANDA[data.jenis][s.tanda]?.efek ?? ''),
    kaki,
  );
}
