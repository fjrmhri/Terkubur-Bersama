import { LAGU_PENGUBURAN, LAGU_PENGUBURAN_RENDAH, LAGU_PENGUBURAN_TINGGI, ulangNada, type Lagu } from './bentuk';

/** Kota Abu: waltz dari kotak musik yang rusak, dan biola yang nadanya meleset setengah. */
const KOTA: Lagu = {
  ketuk: 66,
  lapis: {
    tenang: [
      { alat: 'kotakMusik', nada: 'D5:1@0.9 A5:1@0.5 F5:1@0.6 | E5:1@0.8 C#5:2@0.6 | F5:1@0.8 D5:1@0.5 Bb4:1@0.6 | A4:3@0.7 | -:3 | D5:1@0.7 F5:1@0.5 G#5:1@0.7 | A5:3@0.6 | -:6', kuat: 0.6 },
      { alat: 'biola', nada: '-:3 A4:3@0.5 G#4:3@0.6 | A4:6@0.4 -:6 | F4:3@0.5 E4:3@0.5 Eb4:6@0.55 -:9', kuat: 0.55 },
      { alat: 'cello', nada: 'D2:9@0.5 -:6 | Bb1:6@0.45 A1:6@0.5 -:6', kuat: 0.55 },
      { alat: 'kotakMusik', nada: LAGU_PENGUBURAN_TINGGI, kuat: 0.3, setiap: 3 },
    ],
    waspada: [
      { alat: 'detak', nada: 'G1:1@1 G1:1@0.5 -:1', kuat: 0.9 },
      { alat: 'biola', nada: 'Eb5:3@0.4 D5:3@0.5 -:3 | E5:2@0.4 Eb5:4@0.5 -:4', kuat: 0.6 },
      { alat: 'kotakMusik', nada: 'D5:0.5@0.7 -:2.5 | C#5:0.5@0.6 -:4.5', kuat: 0.6 },
    ],
    bertarung: [
      { alat: 'genderang', nada: 'C2:1@1 C2:0.5@0.5 C2:0.5@0.6 C2:0.5@0.8 C2:0.5@0.5', kuat: 0.85 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.5@1 A2:0.25@0.5 A2:0.25@0.6 D3:0.5@0.7 A2:0.5@0.5 F2:0.5@0.8 A2:0.5@0.5', 2)} | ${ulangNada('Bb1:0.5@1 F2:0.25@0.5 F2:0.25@0.6 Bb2:0.5@0.7 F2:0.5@0.5 A1:0.5@0.8 E2:0.5@0.5', 2)}`, kuat: 0.75 },
      { alat: 'biola', nada: 'D5:0.5@0.8 C#5:0.5@0.6 D5:0.5@0.7 F5:1.5@0.9 | E5:0.5@0.8 Eb5:0.5@0.7 D5:2@0.8 | A4:0.5@0.7 Bb4:0.5@0.7 G#4:2@0.9', kuat: 0.6 },
    ],
    bos: [
      { alat: 'genderang', nada: 'C2:1@1 C2:1@0.6 C2:0.5@0.8 C2:0.5@0.6 | C2:1@1 C2:0.5@0.7 C2:0.5@0.6 C2:1@0.9', kuat: 1 },
      { alat: 'celloPendek', nada: `${ulangNada('D2:0.5@1 D3:0.5@0.6 A2:0.5@0.7', 4)} | ${ulangNada('Bb1:0.5@1 Bb2:0.5@0.6 F2:0.5@0.7', 4)} | ${ulangNada('A1:0.5@1 A2:0.5@0.6 E2:0.5@0.7', 4)}`, kuat: 0.8 },
      { alat: 'biola', nada: 'D5:3@0.9 F5:1.5@0.8 E5:1.5@0.8 | Eb5:3@0.9 D5:3@0.8 | C#5:3@0.9 E5:1.5@0.8 G5:1.5@0.9', kuat: 0.55 },
      { alat: 'kotakMusik', nada: 'D5:0.5@0.7 F5:0.5@0.5 A5:0.5@0.6 G#5:0.5@0.7 F5:0.5@0.5 D5:0.5@0.5', kuat: 0.4 },
      { alat: 'paduan', nada: LAGU_PENGUBURAN, kuat: 0.75 },
      { alat: 'cello', nada: LAGU_PENGUBURAN_RENDAH, kuat: 0.5 },
    ],
  },
};
export default KOTA;
