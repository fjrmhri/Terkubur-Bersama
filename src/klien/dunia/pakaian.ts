import { Color, ConeGeometry, CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { dataKostum, type DataKostum, type IdKostum } from '../../data/hadiah';
import { olah } from './bentuk';
import { halus, pilih, selongsong, WARNA_TUBUH, type Irisan, type Rinci } from './tubuh-manusia';

/** Tinggi pangkal leher, tempat kepala berputar. */
export const LEHER = 1.46;
/** Tinggi bahu, tempat mantel tergantung. */
export const BAHU = 1.4;

/** Hiasan kostum di atas tudung. Titik nolnya di leher. */
const HIASAN_KEPALA: Record<NonNullable<DataKostum['hiasan']>, (warna: number) => BufferGeometry[]> = {
  mahkota: (warna) => [
    olah(new CylinderGeometry(0.14, 0.128, 0.06, 12, 1, true), { warna, goyang: 0.004, posisi: [0, 0.3, 0.01] }),
    ...Array.from({ length: 7 }, (_, i) => olah(new ConeGeometry(0.024, 0.09, 4), { warna, posisi: [Math.cos((i / 7) * Math.PI * 2) * 0.138, 0.37, 0.01 + Math.sin((i / 7) * Math.PI * 2) * 0.138] })),
  ],
  tanduk: () => [-1, 1].flatMap((s) => [[0.16, 0.42, 0.4, 0.45], [0.3, 0.6, 0.26, 0.9], [0.27, 0.62, 0.3, -0.05]].map(([x, y, l, m]) => olah(new CylinderGeometry(0.012, 0.024, l!, 5), { warna: 0x8a7a58, putar: [0, 0, -s * m!], posisi: [s * x!, y!, 0.04] }))),
  topi: (warna) => [olah(new CylinderGeometry(0.31, 0.33, 0.022, 16), { warna, goyang: 0.012, posisi: [0, 0.285, 0.01] }), olah(new ConeGeometry(0.175, 0.2, 12), { warna, goyang: 0.008, posisi: [0, 0.385, 0.01] })],
  bulu: (warna) => Array.from({ length: 13 }, (_, i) => {
    const s = ((i - 6) / 6) * 1.9;
    return olah(new ConeGeometry(0.036, 0.25, 4), { warna: i % 2 ? warna : 0x1b1e26, goyang: 0.006, putar: [0.9, s, 0], posisi: [Math.sin(s) * 0.2, -0.03, Math.cos(s) * 0.14] });
  }),
  rantai: (warna) => Array.from({ length: 14 }, (_, i) => {
    const s = (i / 14) * Math.PI * 2;
    return olah(new TorusGeometry(0.026, 0.008, 4, 7), { warna, putar: [i % 2 ? 1.2 : 0, 0, 0], posisi: [Math.sin(s) * 0.235, -0.12 - Math.max(0, Math.cos(s)) * 0.1, -Math.cos(s) * 0.185] });
  }),
};

/** Seluruh pakaian satu orang. */
export interface Pakaian {
  /** Baju, tudung bahu, dan sabuk, diukur dari lantai. */
  badan: BufferGeometry[];
  /** Mantel di punggung, tergantung dari bahu. */
  mantel: BufferGeometry[];
  /** Tudung kepala, diukur dari leher. */
  tudung: BufferGeometry[];
}

/** Warna baju: kain kostum yang dicerahkan, supaya lipatannya terlihat di atas mantelnya. */
const cerahkan = (warna: number, kali: number) => new Color(warna).multiplyScalar(kali).getHex();

/** Kain yang sama tanpa lipatan, sabuk, dan kantong. Dari jauh yang terbaca hanya siluet dan warnanya. */
function pakaianJauh(k: DataKostum | null, warna: number, mantel: number, baju: number, i: Record<'rok' | 'bahu' | 'mantel' | 'tudung', Irisan[]>): Pakaian {
  return {
    badan: [
      halus(selongsong(pilih(i.rok, 2, 4, 5, 7), { sisi: 8 }), { warna: baju }, 0.8),
      halus(selongsong(pilih(i.bahu, 0, 2, 3), { sisi: 8 }), { warna: mantel }, 0.8),
      halus(selongsong([[0, 1.035, 0, 0.17, 0.125], [0, 1.095, 0, 0.169, 0.124]], { sisi: 8 }), { warna }),
      halus(selongsong([[0.07, 1.06, -0.13, 0.03, 0.01], [0.092, 0.72, -0.206, 0.04, 0.007]], { sisi: 4 }), { warna }),
    ],
    mantel: [halus(selongsong(pilih(i.mantel, 0, 1, 4), { sisi: 6, busur: [Math.PI * 0.96, Math.PI * 2.04], sumbu: [0, 1, 0], dalam: true }), { warna: mantel }, 0.8)],
    tudung: [
      halus(selongsong(pilih(i.tudung, 0, 2, 4), { sisi: 8, tutup: 'ujung' }), { warna: mantel }, 0.9),
      halus(selongsong([[0, 0.168, -0.112, 0.09, 0.13], [0, 0.168, -0.09, 0.105, 0.147]], { sisi: 8 }), { warna }),
      ...(k?.hiasan ? HIASAN_KEPALA[k.hiasan](k.pinggir) : []),
    ],
  };
}

export function buatPakaian(id: IdKostum | null, warna: Color, tingkat: Rinci): Pakaian {
  const k = id && dataKostum(id);
  const { sabuk, logam } = WARNA_TUBUH;
  const mantel = k ? k.kain : WARNA_TUBUH.mantel;
  const baju = k ? cerahkan(k.kain, 1.7) : WARNA_TUBUH.baju;
  const lipatRok = (i: number, s: number) => 1 + Math.sin(s * 7 + 0.6) * [0, 0, 0, 0, 0, 0.008, 0.03, 0.06][i]!;
  const rok: Irisan[] = [[0, 1.45, 0.005, 0.09, 0.075], [0, 1.4, 0.005, 0.178, 0.105], [0, 1.27, 0, 0.187, 0.13], [0, 1.15, 0, 0.165, 0.118], [0, 1.05, 0, 0.158, 0.113], [0, 0.96, 0, 0.186, 0.138], [0, 0.82, 0, 0.212, 0.165], [0, 0.6, 0, 0.243, 0.202]];
  const lipatBahu = (i: number, s: number) => 1 + Math.sin(s * 6) * [0, 0.01, 0.035, 0.05][i]!;
  const bahu: Irisan[] = [[0, 1.5, 0.004, 0.082, 0.085], [0, 1.45, 0.004, 0.15, 0.112], [0, 1.385, 0.004, 0.25, 0.15], [0, 1.24, 0.004, 0.285, 0.182]];
  const kainMantel: Irisan[] = [[0, 0.02, 0.01, 0.185, 0.125], [0, -0.16, 0.012, 0.232, 0.168], [0, -0.5, 0.02, 0.246, 0.196], [0, -0.85, 0.035, 0.275, 0.228], [0, -1.16, 0.05, 0.305, 0.262]];
  const lubang: Irisan[] = [[0, 0.168, -0.1, 0.092, 0.132], [0, 0.172, -0.075, 0.108, 0.152], [0, 0.178, -0.01, 0.119, 0.163], [0, 0.17, 0.065, 0.114, 0.152], [0, 0.135, 0.125, 0.088, 0.122], [0, 0.09, 0.16, 0.042, 0.07]];
  if (!tingkat) return pakaianJauh(k, warna.getHex(), mantel, baju, { rok, bahu, mantel: kainMantel, tudung: lubang });
  const badan = [
    halus(selongsong(rok, { sisi: 14, lipat: lipatRok }), { warna: baju, ragam: 0.12 }, 0.8),
    halus(selongsong(bahu, { sisi: 14, lipat: lipatBahu, dalam: false }), { warna: mantel, ragam: 0.12 }, 0.8),
    // Selempang pinggang memakai warna pemain, dengan ujung yang menjuntai.
    halus(selongsong([[0, 1.036, 0, 0.17, 0.125], [0, 1.09, 0, 0.169, 0.124], [0, 1.096, 0, 0.158, 0.113]], { sisi: 14 }), { warna: warna.getHex() }, 0.6),
    halus(selongsong([[0.07, 1.06, -0.122, 0.03, 0.012], [0.078, 0.9, -0.16, 0.034, 0.008], [0.092, 0.72, -0.2, 0.04, 0.007]], { sisi: 4 }), { warna: warna.getHex() }, 0.7),
    // Sabuk kulit, gesper, dan kantong.
    halus(selongsong([[0, 0.988, 0, 0.186, 0.138], [0, 1.022, 0, 0.176, 0.13], [0, 1.027, 0, 0.166, 0.12]], { sisi: 14 }), { warna: sabuk }, 0.6),
    halus(new TorusGeometry(0.022, 0.005, 3, 4).rotateZ(Math.PI / 4), { warna: logam, posisi: [-0.03, 1.006, -0.138] }),
    halus(selongsong([[0.165, 0.99, -0.055, 0.034, 0.022], [0.172, 0.955, -0.06, 0.045, 0.032], [0.176, 0.905, -0.062, 0.044, 0.034], [0.176, 0.89, -0.062, 0.03, 0.02]], { sisi: 6, tutup: 'dua' }), { warna: sabuk, ragam: 0.12 }, 0.8),
  ];
  // Hanya di belakang: dari bahu kiri, melewati punggung, ke bahu kanan.
  const lipatMantel = (i: number, s: number) => 1 + Math.sin(s * 8) * [0, 0.015, 0.035, 0.055, 0.07][i]!;
  const busur = [Math.PI * 0.96, Math.PI * 2.04] as const;
  const isiMantel = [halus(selongsong(kainMantel, { sisi: 12, busur, sumbu: [0, 1, 0], lipat: lipatMantel, dalam: true }), { warna: mantel, ragam: 0.14 }, 0.8)];
  if (k) {
    const tepi: Irisan[] = [[0, -1.1, 0.0475, 0.305, 0.262], [0, -1.165, 0.0505, 0.311, 0.268]];
    isiMantel.push(halus(selongsong(tepi, { sisi: 12, busur, sumbu: [0, 1, 0], lipat: (_, s) => lipatMantel(4, s), dalam: true }), { warna: k.pinggir }, 0.8));
    badan.push(halus(selongsong([[0, 1.285, 0.004, 0.279, 0.176], [0, 1.236, 0.004, 0.289, 0.186]], { sisi: 14, lipat: (_, s) => lipatBahu(3, s) }), { warna: k.pinggir }, 0.8));
  }
  // Tudung dibuat dari depan ke belakang, dengan lubang wajah menghadap -z.
  const bibir = (z: number, l: number, t: number): Irisan => [0, 0.168, z, l, t];
  const keBelakang = [0, 0, 1] as const;
  const isiTudung = [
    halus(selongsong(lubang, { sisi: 14, tutup: 'ujung' }), { warna: mantel, ragam: 0.12 }, 0.9),
    halus(selongsong([bibir(-0.03, 0.1, 0.142), bibir(-0.1, 0.089, 0.129)], { sisi: 14 }), { warna: 0x0b0908 }),
    halus(selongsong([bibir(-0.099, 0.0885, 0.1285), bibir(-0.112, 0.092, 0.132), bibir(-0.106, 0.1, 0.141), bibir(-0.088, 0.103, 0.145)], { sisi: 14, sumbu: keBelakang }), { warna: warna.getHex() }, 0.6),
    // Kain leher menutup sela antara tudung dan bahu.
    halus(selongsong([[0, -0.01, 0.004, 0.1, 0.1], [0, 0.03, -0.004, 0.09, 0.092], [0, 0.058, -0.006, 0.072, 0.078]], { sisi: 10, lipat: (i, s) => 1 + Math.sin(s * 5 + i) * 0.05 }), { warna: mantel, ragam: 0.14 }, 0.7),
    ...(k?.hiasan ? HIASAN_KEPALA[k.hiasan](k.pinggir) : []),
  ];
  // Bagian dalam tudung menghadap ke wajah.
  const dalam = isiTudung[1]!;
  for (const a of Object.values(dalam.attributes)) {
    const isi = a.array as Float32Array;
    const n = a.itemSize;
    for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) [isi[i * n + j], isi[(i + 1) * n + j]] = [isi[(i + 1) * n + j]!, isi[i * n + j]!];
  }
  return { badan, mantel: isiMantel, tudung: isiTudung };
}
