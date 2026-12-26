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
