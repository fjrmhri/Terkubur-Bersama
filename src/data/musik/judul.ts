import { LAGU_PENGUBURAN, type Lagu } from './bentuk';

/** Layar judul, lobi, dan cerita di atas perkamen. */
const JUDUL: Lagu = {
  ketuk: 52,
  lapis: {
    tenang: [
      { alat: 'paduan', nada: LAGU_PENGUBURAN, kuat: 0.7 },
      { alat: 'cello', nada: 'D2:4 A1:4 | Bb1:4 A1:4 | D2:4 C2:4 | A1:4 D2:4', kuat: 0.7 },
      { alat: 'lonceng', nada: 'D3:16 -:16', kuat: 0.8 },
    ],
  },
};
export default JUDUL;
