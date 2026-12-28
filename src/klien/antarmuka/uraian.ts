import { RARITY, type Rarity } from '../../data/senjata';
import { el } from './unsur';

/** Penjelasan selalu ditutup titik. Di data, efeknya ditulis tanpa titik karena sering disambung kalimat lain. */
export const kalimat = (teks: string): string => (/[.!?]$/.test(teks) ? teks : `${teks}.`);

/** Rarity, level, dan jenis, ditulis sama di semua layar. */
export function barisMutu(rarity: Rarity, level: number, ...lain: string[]): HTMLElement {
  const r = RARITY[rarity];
  return el('p', { class: 'baris-mutu', style: `--rarity:${r.warna}` }, el('b', {}, r.nama), [`Level ${level}`, ...lain].join(' · '));
}

/** Satu butir daftar: ikon, nama, lalu gunanya di baris yang sama. */
export const butir = (ikon: Node, nama: string, guna: string): HTMLElement => el('li', {}, ikon, el('p', {}, el('b', {}, `${nama}. `), kalimat(guna)));

/** Judul kecil, lalu penjelasannya. */
export const uraian = (judul: string | (Node | string)[], ...isi: (Node | string | null | false)[]): HTMLElement =>
  el('div', { class: 'uraian' }, el('h4', {}, ...(typeof judul === 'string' ? [judul] : judul)), ...isi.map((i) => (typeof i === 'string' ? el('p', {}, kalimat(i)) : i)));
