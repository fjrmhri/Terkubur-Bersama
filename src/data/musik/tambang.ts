import { LAGU_PENGUBURAN, LAGU_PENGUBURAN_RENDAH, ulangNada, type Lagu } from './bentuk';

/** Tambang Beku: irama logam yang dipukul berulang dan dengung es di atasnya. */
const TAMBANG: Lagu = {
  ketuk: 58,
  lapis: {
    tenang: [
      { alat: 'dengungEs', nada: 'D3:9@0.7 -:3 A2:8@0.6 | Eb3:7@0.5 -:4 D3:9@0.6 -:4', kuat: 0.8 },
      { alat: 'landasan', nada: 'D3:4@0.6 D3:4@0.35 -:7 A3:5@0.4 -:4', kuat: 0.45 },
      { alat: 'cello', nada: 'D2:10@0.5 -:6 | C2:7@0.45 -:6 | -:9', kuat: 0.6 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.3, setiap: 3 },
    ],
    waspada: [
      { alat: 'detak', nada: 'G1:1@1 G1:1@0.5 -:2', kuat: 0.9 },
      { alat: 'dengungEs', nada: 'A3:6@0.7 Bb3:5@0.6 -:4', kuat: 0.8 },
      { alat: 'landasan', nada: 'D3:0.5@0.6 -:2.5 | D3:0.5@0.5 D3:0.5@0.3 -:4', kuat: 0.6 },
    ],
    bertarung: [
      { alat: 'landasan', nada: 'D3:1@0.9 A3:0.5@0.5 D3:0.5@0.6 | D3:0.75@0.9 D3:0.25@0.5 F3:1@0.7', kuat: 0.7 },
      { alat: 'genderang', nada: 'C2:0.5@1 C2:0.25@0.5 C2:0.25@0.7 C2:0.5@0.8 C2:0.5@0.5', kuat: 0.85 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.25@0.9 D2@0.5 F2@0.7 D2@0.5', 2)} | ${ulangNada('Eb2:0.25@0.9 Eb2@0.5 G2@0.7 Eb2@0.5', 2)} | ${ulangNada('C2:0.25@0.9 C2@0.5 Eb2@0.7 C2@0.5', 2)}`, kuat: 0.75 },
      { alat: 'dengungEs', nada: 'D4:4@0.8 Eb4:4@0.8 | -:4', kuat: 0.7 },
    ],
    bos: [
      { alat: 'genderang', nada: 'C2:0.5@1 C2:0.5@0.7 C2:1@0.9 | C2:0.5@1 C2:0.25@0.6 C2:0.25@0.7 C2:1@0.9', kuat: 1 },
      { alat: 'landasan', nada: '-:1 D3:1@1 -:1 D3:0.5@1 D3:0.5@0.6 | -:1 F3:1@0.9 -:1 C#3:1@1', kuat: 0.8 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.5@1 D2:0.25@0.6 A2:0.25@0.7', 4)} | ${ulangNada('Bb1:0.5@1 Bb1:0.25@0.6 F2:0.25@0.7', 4)} | ${ulangNada('A1:0.5@1 A1:0.25@0.6 E2:0.25@0.7', 4)}`, kuat: 0.8 },
      { alat: 'cello', nada: 'D2+A2:4@0.9 | Bb1+F2:4@0.9 | A1+E2:4@1', kuat: 0.8 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN, kuat: 0.8 },
    ],
  },
};
export default TAMBANG;
