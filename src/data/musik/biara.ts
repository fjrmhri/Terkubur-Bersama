import { LAGU_PENGUBURAN, LAGU_PENGUBURAN_RENDAH, ulangNada, type Lagu } from './bentuk';

/** Biara Tenggelam: organ yang kemasukan air, paduan suara jauh, dan tetesan dari langit-langit. */
const BIARA: Lagu = {
  ketuk: 50,
  lapis: {
    tenang: [
      { alat: 'organ', nada: 'D2+A2:12@0.6 -:4 | C2+G2:8@0.5 Bb1+F2:8@0.5 | -:8', kuat: 0.55 },
      { alat: 'paduan', nada: '-:6 A3:4@0.6 Bb3:2@0.5 A3:8@0.6 | -:4 G3:4@0.5 F3:2@0.4 E3:8@0.5 -:4', kuat: 0.4 },
      { alat: 'tetes', nada: 'D5:3@0.9 A5:5@0.5 F5:4@0.7 -:7 E5:2@0.5 Bb5:6@0.4', kuat: 0.8 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.32, setiap: 3 },
    ],
    waspada: [
      { alat: 'detak', nada: 'G1:1@1 G1:1@0.5 -:2', kuat: 0.9 },
      { alat: 'organ', nada: 'D3+Eb3:6@0.5 -:4 | C#3+D3:7@0.5 -:5 | Eb3+F3:4@0.4 -:3', kuat: 0.5 },
      { alat: 'lonceng', nada: 'D3:7@0.7 -:8 Eb3:6@0.5', kuat: 0.5 },
    ],
    bertarung: [
      { alat: 'genderang', nada: 'C2:0.5@1 C2:0.5@0.5 C2:0.25@0.7 C2:0.25@0.5 C2:0.5@0.8', kuat: 0.8 },
      { alat: 'organ', nada: 'D3:0.25@0.9 A2@0.5 D3@0.6 F3@0.8 Eb3@0.9 A2@0.5 D3@0.6 C3@0.7 | D3@0.9 A2@0.5 D3@0.6 G3@0.8 F3@0.9 Eb3@0.6 D3@0.6 C#3@0.8', kuat: 0.6 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.25@0.9 D2@0.5 D2@0.6 D2@0.5', 2)} | ${ulangNada('Bb1:0.25@0.9 Bb1@0.5 Bb1@0.6 Bb1@0.5', 2)} | ${ulangNada('A1:0.25@0.9 A1@0.5 A1@0.6 A1@0.5', 2)}`, kuat: 0.7 },
      { alat: 'paduan', nada: 'D3+A3:4@0.8 | Eb3+Bb3:4@0.8 | -:4', kuat: 0.5 },
    ],
    bos: [
      { alat: 'genderang', nada: 'C2:1@1 C2:0.5@0.6 C2:0.25@0.5 C2:0.25@0.7 | C2:0.75@1 C2:0.25@0.6 C2:1@0.8', kuat: 1 },
      { alat: 'organ', nada: 'D2+D3+F3+A3:4@0.9 | Bb1+D3+F3+Bb3:4@0.9 | C2+Eb3+G3+C4:4@0.9 | A1+C#3+E3+A3:4@1', kuat: 0.5 },
      { alat: 'organ', nada: 'D4:0.25@0.7 F4@0.5 E4@0.6 D4@0.5 C#4@0.7 D4@0.5 A3@0.6 Bb3@0.5 | D4@0.7 F4@0.5 G4@0.6 F4@0.5 Eb4@0.7 D4@0.5 C4@0.6 A3@0.5', kuat: 0.32 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN, kuat: 0.8 },
      { alat: 'lonceng', nada: 'D3:8@0.9 A3:8@0.7', kuat: 0.7 },
    ],
  },
};
export default BIARA;
