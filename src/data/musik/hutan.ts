import { LAGU_PENGUBURAN_RENDAH, ulangNada, type Lagu } from './bentuk';

/** Hutan Bangkai: cello rendah dan kayu yang berderit. */
const HUTAN: Lagu = {
  ketuk: 56,
  lapis: {
    tenang: [
      { alat: 'cello', nada: 'D2:8@0.8 A1:4@0.6 F2:4@0.5 | D2:8@0.8 Bb1:6@0.6 A1:2@0.5', kuat: 0.8 },
      { alat: 'cello', nada: '-:3 D3:5@0.5 -:4 Eb3:4@0.45 | -:6 C3:6@0.5 -:5', kuat: 0.55 },
      { alat: 'kayu', nada: '-:5 D3:1@0.8 -:9 D3:1@0.5 -:7', kuat: 0.7 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.3, setiap: 3 },
    ],
    waspada: [
      { alat: 'detak', nada: 'G1:1@1 G1:1@0.55 -:2', kuat: 0.9 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.25@0.3 D2@0.4 D2@0.5 D2@0.4', 4)} | -:4`, kuat: 0.6 },
      { alat: 'cello', nada: 'Eb3:6@0.6 D3:2@0.4 -:8 | F3:5@0.5 Eb3:3@0.4 -:7', kuat: 0.5 },
    ],
    bertarung: [
      { alat: 'celloPendek', nada: 'D2:0.25@1 D2@0.6 D2@0.6 F2@0.9 D2@0.6 D2@0.6 Eb2@0.9 D2@0.6 | D2@1 D2@0.6 D2@0.6 A2@0.9 D2@0.6 D2@0.6 Ab2@0.9 G2@0.7', kuat: 0.85 },
      { alat: 'genderang', nada: 'C2:0.75@1 C2:0.75@0.65 C2:0.5@0.8', kuat: 0.8 },
      { alat: 'cello', nada: 'D3:2@0.8 Eb3:2@0.8 | F3:3@0.9 Eb3:1@0.7 | D3:4@0.8 | -:4', kuat: 0.6 },
    ],
    bos: [
      { alat: 'genderang', nada: 'C2:0.5@1 C2:0.25@0.55 C2:0.25@0.65 C2:0.5@0.9 C2:0.5@0.7', kuat: 1 },
      { alat: 'celloPendek', nada: 'D2+A2:0.25@1 D2@0.5 D2@0.6 D2@0.5 D2+Ab2@0.9 D2@0.5 D2@0.6 D2@0.5 | D2+G2@1 D2@0.5 D2@0.6 F2@0.7 Eb2@0.9 D2@0.5 C#2@0.8 D2@0.6', kuat: 0.85 },
      { alat: 'paduan', nada: 'D3+Eb3:4@0.8 D3+F3:4@0.8 | C3+Eb3:4@0.8 A2+D3:4@0.8', kuat: 0.6 },
      { alat: 'cello', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.75 },
    ],
  },
};
export default HUTAN;
