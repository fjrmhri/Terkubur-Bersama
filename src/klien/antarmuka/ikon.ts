import { TEKS_ISYARAT, type Isyarat } from '../../data/isyarat';
import { dataAnomali, type IdAnomali } from '../../data/anomali';
import { dataBekal, type IdBekal } from '../../data/bekal';
import { DATA_DEBUFF, type Debuff } from '../../data/debuff';
import type { Irama } from '../../data/senjata';
import { NAMA_TANDA, WARNA_TANDA, type Tanda } from '../../data/tanda';

const NS = 'http://www.w3.org/2000/svg';

export function svg(jalur: string, warna = 'currentColor', judul = ''): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.classList.add('ikon');
  s.style.color = warna;
  if (judul) {
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', judul);
  } else s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', jalur);
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('fill-rule', 'evenodd');
  s.append(p);
  return s;
}

/** Bentuknya berbeda-beda supaya tetap terbaca tanpa warna. */
const JALUR_TANDA: Record<Tanda, string> = {
  api: 'M12 1.5c1 3.6 5.8 6.4 5.8 12A5.9 5.9 0 0 1 12 22.5 5.9 5.9 0 0 1 6.2 13.5c0-2.3 1.2-3.9 2.5-5.3.3 1.5 1 2.3 1.9 2.7C10.2 7.6 10.5 4 12 1.5z',
  es: 'M12 1.5l5.5 6.3L15 22.5H9L6.5 7.8zm0 3.4L9.4 8.2 11 19h2l1.6-10.8z',
  darah: 'M12 1.5c3.5 5 6.5 8.5 6.5 13a6.5 6.5 0 0 1-13 0c0-4.5 3-8 6.5-13z',
  cahaya: 'M12 1.5c2 2.5 2.7 3.8 2.7 5.2a2.7 2.7 0 0 1-5.4 0c0-1.4.7-2.7 2.7-5.2zM8.5 11h7v11.5h-7z',
  gema: 'M12 2.5c4 0 6 3 6 7.5 0 4 .8 5.3 2.2 7H3.8C5.2 15.3 6 14 6 10c0-4.5 2-7.5 6-7.5zM9.5 18.5h5a2.5 2.5 0 0 1-5 0z',
  bayangan: 'M15.5 2a10.2 10.2 0 1 0 5.8 15.3A8.8 8.8 0 0 1 15.5 2z',
};

export const ikonTanda = (t: Tanda) => svg(JALUR_TANDA[t], WARNA_TANDA[t], `Tanda ${NAMA_TANDA[t]}`);

const JALUR_IRAMA: Record<Irama, string> = {
  serang: 'M19.5 2.5l2 2-9.8 9.8 2 2-1.5 1.5-2.3-2.3-4.5 6H3v-2.4l6-4.5-2.3-2.3 1.5-1.5 2 2z',
  bertahan: 'M12 1.8l8 3v6.7c0 5-3.3 8.7-8 10.7-4.7-2-8-5.7-8-10.7V4.8z',
  lari: 'M13.5 2l-2 7.5h7L8.5 22l2.5-8.5H5z',
};
export const ikonIrama = (i: Irama) => svg(JALUR_IRAMA[i]);

const TELINGA = 'M12 2c4.5 0 7 3 7 7 0 3-1.5 4.5-3 6s-1.5 3-2 4.5S12 22 10 22c-2.5 0-4-2-4-4h2.5c0 1 .6 1.7 1.5 1.7 1.2 0 1.6-1 2-2.4.5-1.6 1.2-2.6 2.4-3.8 1.2-1.2 2.1-2.5 2.1-4.5 0-2.7-1.6-4.6-4.5-4.6S7.5 6.3 7.5 9H5c0-4 2.5-7 7-7z';
const SALJU = 'M11 2h2v20h-2zM2.8 7.9l1-1.7 17.4 10-1 1.7zM20.2 6.2l1 1.7-17.4 10-1-1.7z';
const PERISAI_RETAK = 'M12 1.8l8 3v6.7c0 5-3.3 8.7-8 10.7-4.7-2-8-5.7-8-10.7V4.8zM12.5 5l-2.3 5 3 1.5-2.7 6.5 5.3-7.6-3.1-1.5z';
const GELOMBANG = 'M3 15c3-3 6 2 9 0s6-2 9 0v2.5c-3-2-6 2-9 0s-6-2-9 0zM3 19.5c3-3 6 2 9 0s6-2 9 0V22c-3-2-6 2-9 0s-6-2-9 0z';

const JALUR_ANOMALI: Record<IdAnomali, string> = {
  gelapTotal: 'M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7S5 17 2 12zm10-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3.5 2.5l18 18-1.3 1.3-18-18z',
  kabutRacun: 'M3 5c3-3 6 2 9 0s6-2 9 0v2.5c-3-2-6 2-9 0s-6-2-9 0zM3 11c3-3 6 2 9 0s6-2 9 0v2.5c-3-2-6 2-9 0s-6-2-9 0zM3 17c3-3 6 2 9 0s6-2 9 0v2.5c-3-2-6 2-9 0s-6-2-9 0z',
  rawaDarah: `M12 1.5c2 2.9 3.8 5 3.8 7.6a3.8 3.8 0 0 1-7.6 0c0-2.6 1.8-4.7 3.8-7.6z${GELOMBANG}`,
  dindingBertelinga: TELINGA,
  karat: PERISAI_RETAK,
  beku: SALJU,
  cerminTerkutuk: 'M12 2c4 0 6.5 3.4 6.5 8S16 18 12 18s-6.5-3.4-6.5-8S8 2 12 2zm0 2.3c-2.6 0-4.2 2.4-4.2 5.7s1.6 5.7 4.2 5.7 4.2-2.4 4.2-5.7-1.6-5.7-4.2-5.7zM11 18h2v2.5h3V22H8v-1.5h3z',
  bulanDarah: 'M12 1.5a7.5 7.5 0 0 1 4 13.8v3.2a1.2 1.2 0 0 1-2.4 0v-2.2l-1.1.2v5a1.2 1.2 0 0 1-2.4 0v-5.3A7.5 7.5 0 0 1 12 1.5zM9.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4.5 3.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
};
export const ikonAnomali = (a: IdAnomali) => svg(JALUR_ANOMALI[a], 'currentColor', dataAnomali(a).nama);

const BOTOL = 'M9.5 1.5h5V7l4.6 10.2c1 2.4-.5 5.3-3.2 5.3H8.1c-2.7 0-4.2-2.9-3.2-5.3L9.5 7z';
const JALUR_BEKAL: Record<IdBekal, string> = {
  potionNyawa: `${BOTOL}M11 11.5V14H8.5v2H11v2.5h2V16h2.5v-2H13v-2.5z`,
  potionSenyap: `${BOTOL}M8 14l8 0v2.2H8z`,
  potionAmarah: `${BOTOL}M12.8 10.5l-4 6h2.7l-1 4 4.6-6h-2.8z`,
  penawar: `${BOTOL}M12 11c2 2 3.2 3.2 3.2 5a3.2 3.2 0 0 1-6.4 0c0-1.8 1.2-3 3.2-5z`,
  rotiAsap: 'M12 5c5.5 0 10 2.6 10 6 0 1.7-.9 2.9-2 3.6V19H4v-4.4c-1.1-.7-2-1.9-2-3.6 0-3.4 4.5-6 10-6zM8 9l-1.6 3 1.6.8L9.6 9.800zm4.5 0l-1.6 3 1.6.8 1.6-3zm4.5 0l-1.6 3 1.6.8 1.6-3z',
  supTulang: 'M2 11h20c0 4.5-2.5 7.5-6 8.800V22H8v-2.200C4.5 18.5 2 15.5 2 11zM8 2c1.5 2-1 3.5 0 7H6.500C5 5.5 7.5 4.5 8 2zm5 0c1.5 2-1 3.5 0 7h-1.500C10 5.5 12.5 4.5 13 2zm5 0c1.5 2-1 3.5 0 7h-1.500C15 5.5 17.5 4.5 18 2z',
  kitReparasi: 'M14.5 2a6 6 0 0 1 5.8 7.600L22 11.300l-3 3-1.7-1.700L8 22l-4-4 9.4-9.300A6 6 0 0 1 14.5 2zm0 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  obor: 'M12 1c2.5 3 4 4.7 4 7.2a4 4 0 0 1-8 0C8 5.7 9.5 4 12 1zM8.5 13h7l-1.2 3h-4.6zM10.5 17h3l-.6 6h-1.8z',
  masker: 'M4 7c4-2.5 12-2.5 16 0v5.5c0 4.5-4 7.5-8 7.5s-8-3-8-7.5zM7.5 11v1.5h9V11zm0 3.5V16h9v-1.5zM1.5 7.5L4 8v4L2.2 11zm21 0L20 8v4l1.8-1z',
  sepatuBot: 'M7 2h7.5v10.5l5.5 3c1 .6 1.5 1.5 1.5 3V20H7zM7 21h14.5v1.5H7z',
  loncengPengalih: JALUR_TANDA.gema,
  minyakPelapis: 'M10 1.5h4V6l3 4v11.5a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l3-4zM9 13v5.5h6V13z',
  jubahBulu: 'M12 2c2 0 3.5 1 4 3l4 16c-2.5 1-5 1.5-8 1.5S6.5 22 4 21L8 5c.5-2 2-3 4-3zm0 3.5a1.8 1.8 0 0 0-1.8 2L12 20l1.8-12.5a1.8 1.8 0 0 0-1.8-2z',
  jimat: 'M11 1h2v5.1a8 8 0 1 1-2 0zM12 8.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z',
};
export const ikonBekal = (b: IdBekal) => svg(JALUR_BEKAL[b], 'currentColor', dataBekal(b).nama);

const JALUR_DEBUFF: Record<Debuff, string> = {
  berdarah: JALUR_TANDA.darah,
  racun: 'M10 1.5h4V7l5.5 11c.9 2-.4 4.5-2.7 4.5H7.2c-2.3 0-3.6-2.5-2.7-4.5L10 7zM8.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm5.5 1a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  membeku: SALJU,
  terkutuk: 'M12 2l10.5 19h-21zm0 7.5c-2.3 0-4.2 2.3-5 4.5.8 2.2 2.7 4 5 4s4.2-1.8 5-4c-.8-2.2-2.7-4.5-5-4.5zm0 2.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  tuli: `${TELINGA}M3.2 1.8l19 19-1.4 1.4-19-19z`,
  dihisap: 'M12 1.500c3.600 0 6 2.600 6 6 0 3-2 4.200-2 7 0 4 2.500 4.500 2.500 6.500 0 1-1 1.500-2 1.500-3.600 0-6.500-3-6.500-8 0-2.500 1-3.500 1-5-2.500.500-5-.500-5-3.500C6 3.200 8.600 1.500 12 1.500zm-1.800 3.200a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM5 12c1.500 2.400 2.500 3.800 2.500 5.500a2.700 2.700 0 0 1-5.400 0C2.100 15.800 3.500 14.400 5 12z',
  terikat: 'M12 5a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 0 1 12 5zM7 23v-7c0-2.8 2-4.5 5-4.5s5 1.7 5 4.5v7zM3 23C2 15 4 10 9 9c4-.8 7-3 7.5-8l2 .3C18 8 14.5 10.5 10 11.3 6 12 4.5 16 5.5 23zm18 0c1-6-1-10-6-12.5l1-1.7C22 11.5 24 16 23 23z',
};
export const ikonDebuff = (d: Debuff) => svg(JALUR_DEBUFF[d], 'currentColor', DATA_DEBUFF[d].nama);

/** Dipakai juga di atas kepala teman, jadi jalurnya dibuka. */
export const JALUR_ISYARAT: Record<Isyarat, string> = {
  tunjuk: 'M2 10h12.5a1.6 1.6 0 0 1 0 3.2H10c2.5.3 3.5 1.3 3.3 2.8 0 2.7-2.3 4.5-5.3 4.5H6c-2.2 0-4-1.5-4-4zM17 6l5.5 5.6L17 17.2z',
  serang: 'M20.5 2l1.5 1.5-.8 5L12.5 17l2 2-1.5 1.5-3-2.3L6.5 22 2 17.5 5.8 14 3.5 11 5 9.5l2 2L15.5 2.8z',
  tolong: 'M7 11V4.5a1.3 1.3 0 0 1 2.6 0V10V2.8a1.3 1.3 0 0 1 2.6 0V10V4a1.3 1.3 0 0 1 2.6 0v7l1.5-2.5c1-1.5 3-.6 2.3 1.2l-3 7.3c-.7 2-2.2 3-4.4 3-3 0-4.2-2-4.2-5zM20 1h2.5l-.5 5h-1.5zM21.25 7.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  diam: 'M10.7 1.5a1.5 1.5 0 0 1 3 0V11h1.6c2 0 3.2 1.2 3.2 3v3c0 3.3-2 5.5-5.3 5.5-3.5 0-5.4-1.8-6.4-4.5l-1.3-3.5c-.5-1.5 1-2.5 2.2-1.5l3 2.5z',
  mundur: 'M11 3v5h5.5c3 0 5.5 2.5 5.5 5.5S19.5 19 16.5 19H8v-3h8.5a2.5 2.5 0 0 0 0-5H11v5L2 9.5z',
  kumpul: 'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM10.7 1h2.6v3H16l-4 4.2L8 4h2.7zM10.7 23h2.6v-3H16l-4-4.2L8 20h2.7zM1 10.7v2.6h3V16l4.2-4L4 8v2.7zM23 10.7v2.6h-3V16l-4.2-4L20 8v2.7z',
};
export const ikonIsyarat = (i: Isyarat) => svg(JALUR_ISYARAT[i], 'currentColor', TEKS_ISYARAT[i]);

const RETAKAN = ['M13 2.5l-2.5 5 3 2.5-1.5 3', 'M19 7l-4.5 3.5 1 3.5-3.5 3', 'M4.5 12l4 1 1 3.5 2 1.5'];
/** Perisai yang makin retak saat durability armor berkurang. `sisa` 0 sampai 1. */
export function ikonArmor(sisa: number, warna: string): SVGSVGElement {
  const s = svg('M12 1.8l8 3v6.7c0 5-3.3 8.7-8 10.7-4.7-2-8-5.7-8-10.7V4.8z', warna, `Durability ${Math.round(sisa * 100)}%`);
  RETAKAN.slice(0, Math.ceil((1 - sisa) * 4 - 0.2)).forEach((d) => {
    const p = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ d, fill: 'none', stroke: '#14110f', 'stroke-width': '1.6' })) p.setAttribute(k, v);
    s.append(p);
  });
  return s;
}
