import { LAGU_PENGUBURAN, LAGU_PENGUBURAN_RENDAH, LAGU_PENGUBURAN_TINGGI, ulangNada, type Lagu } from './bentuk';

/** Iringan pemakaman: satu pukulan berat, dua pukulan menyusul. */
const GENDERANG = 'C2:2@1 C2:0.5@0.45 C2:0.5@0.55 C2:1@0.8';
const BAS = 'D2+A2:4@0.9 | C2+G2:4@0.8 | Bb1+F2:4@0.85 | A1+E2:4@0.9 | D2+A2:4@0.9 | G1+D2:4@0.9 | A1+E2:4@1 | D2+A2:4@0.9';

/** Takhta Kosong: arak-arakan pemakaman. Lagu penguburannya baru terdengar utuh di hadapan raja. */
const TAKHTA: Lagu = {
  ketuk: 60,
  lapis: {
    tenang: [
      { alat: 'genderang', nada: `${GENDERANG} | -:4 | ${GENDERANG} | -:8`, kuat: 0.45 },
      { alat: 'organ', nada: 'D3+A3:8@0.5 | -:4 | Bb2+F3:8@0.45 | A2+E3:8@0.5 -:4', kuat: 0.5 },
      { alat: 'cello', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.55 },
      { alat: 'paduan', nada: 'D4:6@0.4 -:6 | F4:5@0.4 E4:7@0.45 -:8', kuat: 0.5 },
    ],
    waspada: [
      { alat: 'detak', nada: 'G1:1@1 G1:1@0.5 -:1', kuat: 0.95 },
      { alat: 'paduan', nada: 'Eb4:5@0.6 D4:3@0.5 -:3', kuat: 0.6 },
      { alat: 'organ', nada: 'D2+Eb3:6@0.5 -:5', kuat: 0.5 },
    ],
    bertarung: [
      { alat: 'genderang', nada: 'C2:1@1 C2:0.5@0.6 C2:0.5@0.7 C2:1@0.9 C2:0.5@0.6 C2:0.5@0.6', kuat: 0.9 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.5@1 D2:0.25@0.5 D2:0.25@0.6 A2:0.5@0.8 F2:0.5@0.6', 2)} | ${ulangNada('Bb1:0.5@1 Bb1:0.25@0.5 Bb1:0.25@0.6 F2:0.5@0.8 D2:0.5@0.6', 2)} | ${ulangNada('A1:0.5@1 A1:0.25@0.5 A1:0.25@0.6 E2:0.5@0.8 C#2:0.5@0.6', 2)}`, kuat: 0.8 },
      { alat: 'organ', nada: 'D3+F3:4@0.7 | D3+Bb2:4@0.7 | C#3+A2:4@0.8', kuat: 0.55 },
    ],
    bos: [
      { alat: 'genderang', nada: `${GENDERANG} | C2:1@1 C2:0.5@0.7 C2:0.5@0.7 C2:0.5@0.9 C2:0.25@0.6 C2:0.25@0.7 C2:1@1`, kuat: 1 },
      { alat: 'cello', nada: BAS, kuat: 0.85 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN, kuat: 1 },
      { alat: 'biola', nada: LAGU_PENGUBURAN_TINGGI, kuat: 0.55 },
      { alat: 'organ', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.6 },
      { alat: 'celloPendek', nada: ulangNada('D2:0.5@0.9 A2:0.25@0.5 A2:0.25@0.5 D3:0.5@0.7 A2:0.5@0.6', 4), kuat: 0.5 },
      { alat: 'lonceng', nada: 'D3:16@0.9 A2:16@0.8', kuat: 0.7 },
    ],
  },
};
export default TAKHTA;
