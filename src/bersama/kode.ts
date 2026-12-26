import { BATAS_KODE } from '../data/jaringan';

/** 32 huruf dan angka tanpa 0, 1, I, dan O yang mudah tertukar. */
export const HURUF_KODE = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function buatKode(acak: Uint8Array): string {
  if (acak.length < BATAS_KODE.panjang) throw new Error('Angka acak kurang untuk membuat kode');
  return Array.from(acak.subarray(0, BATAS_KODE.panjang), (b) => HURUF_KODE[b & 31]).join('');
}

/** Mengembalikan kode baku, atau null kalau bentuknya tidak mungkin benar. */
export function bacaKode(teks: string): string | null {
  const kode = teks.toUpperCase().replace(/[\s-]/g, '');
  if (kode.length !== BATAS_KODE.panjang) return null;
  return [...kode].every((h) => HURUF_KODE.includes(h)) ? kode : null;
}
