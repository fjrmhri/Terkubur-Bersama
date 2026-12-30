import type { Lagu } from './bentuk';

const petikan = (a: string, b: string, c: string, d: string) => `${a}:0.5@0.9 ${b}@0.5 ${c}@0.6 ${d}@0.75 ${b}@0.5 ${c}@0.55 ${d}@0.7 ${b}@0.45`;

const MARKAS: Lagu = {
  ketuk: 63,
  lapis: {
    tenang: [
      {
        alat: 'gitar', kuat: 0.8,
        nada: [
          petikan('D3', 'A3', 'D4', 'F4'), petikan('Bb2', 'F3', 'Bb3', 'D4'), petikan('F2', 'C3', 'A3', 'C4'), petikan('C3', 'G3', 'C4', 'E4'),
          petikan('D3', 'A3', 'D4', 'F4'), petikan('G2', 'D3', 'Bb3', 'D4'), petikan('A2', 'E3', 'A3', 'C#4'), 'D3:0.5@0.9 A3@0.5 D4@0.6 F4@0.7 A4:2@0.6',
        ].join(' | '),
      },
      { alat: 'gitar', nada: '-:32 | A4:1.5@0.7 G4:0.5@0.5 F4:2@0.6 | D4:1@0.6 F4:3@0.6 | A4:1.5@0.7 C5:0.5@0.6 A4:2@0.6 | G4:4@0.6 | F4:1.5@0.6 E4:0.5@0.5 D4:2@0.6 | Bb4:1@0.6 A4:1@0.6 G4:2@0.6 | E4:1@0.5 F4:1@0.5 E4:2@0.5 | D4:4@0.6', kuat: 0.7 },
      { alat: 'cello', nada: 'D3:4 Bb2:4 | F2:4 C3:4 | D3:4 G2:4 | A2:4 D2:4', kuat: 0.28 },
    ],
  },
};
export default MARKAS;
