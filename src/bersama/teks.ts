import { BATAS_TEKS } from '../data/jaringan';

/** Membuang karakter kendali, karakter tak terlihat, dan pembalik arah tulisan. */
function bersihkan(teks: unknown, maks: number): string {
  if (typeof teks !== 'string') return '';
  const rapi = teks
    .normalize('NFC')
    .replace(/\p{C}/gu, ' ')
    .replace(/\p{M}{3,}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return [...rapi].slice(0, maks).join('').trim();
}

export const bersihkanNama = (teks: unknown) => bersihkan(teks, BATAS_TEKS.nama);
export const bersihkanChat = (teks: unknown) => bersihkan(teks, BATAS_TEKS.chat);
