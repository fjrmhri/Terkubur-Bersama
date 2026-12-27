export type IdAlat = 'cello' | 'celloPendek' | 'biola' | 'paduan' | 'gitar' | 'genderang' | 'detak' | 'kayu' | 'lonceng' | 'organ' | 'tetes' | 'landasan' | 'dengungEs' | 'kotakMusik';

/** Lapis yang saling menyatu menurut tingkat bahaya. */
export const LAPIS_MUSIK = ['tenang', 'waspada', 'bertarung', 'bos'] as const;
export type LapisMusik = (typeof LAPIS_MUSIK)[number];

export interface SuaraMusik {
  alat: IdAlat;
  /** Baris nada menurut aturan `bacaNada`. Setiap suara berputar sendiri, jadi panjang yang berbeda membuat musiknya tidak cepat berulang. */
  nada: string;
  kuat?: number;
  /** Hanya dimainkan sekali setiap sekian putaran. */
  setiap?: number;
}

export interface Lagu {
  /** Ketukan per menit. */
  ketuk: number;
  lapis: Partial<Record<LapisMusik, readonly SuaraMusik[]>>;
}

export const ulangNada = (baris: string, kali: number): string => Array.from({ length: kali }, () => baris).join(' | ');

/** Lagu penguburan: samar di setiap wilayah, dan utuh saat melawan Raja yang Dikubur. */
export const LAGU_PENGUBURAN = 'D4:2 E4:1 F4 | E4:3 C4:1 | D4:2 A3:1 Bb3 | A3:4 | D4:2 F4:1 A4 | G4:2 F4:1 E4 | F4 E4 C#4:2 | D4:4';
/** Satu oktaf lebih tinggi, untuk kotak musik. */
export const LAGU_PENGUBURAN_TINGGI = 'D5:2 E5:1 F5 | E5:3 C5:1 | D5:2 A4:1 Bb4 | A4:4 | D5:2 F5:1 A5 | G5:2 F5:1 E5 | F5 E5 C#5:2 | D5:4';
export const LAGU_PENGUBURAN_RENDAH = 'D3:2 E3:1 F3 | E3:3 C3:1 | D3:2 A2:1 Bb2 | A2:4 | D3:2 F3:1 A3 | G3:2 F3:1 E3 | F3 E3 C#3:2 | D3:4';
