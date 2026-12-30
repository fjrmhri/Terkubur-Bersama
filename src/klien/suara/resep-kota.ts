import type { IdBunyi } from '../../data/bunyi';
import { desir, gedebuk, geraman, LOGAM, remah } from './bahan-bunyi';
import { amplop, campur, denting, derak, derau, goyah, jenuh, nada, petik, pudar, rongga, saring, sinus, type Gelombang } from './sintesis';

const MULUT_ANAK = [[620, 4, 1], [1_450, 5, 0.8], [3_100, 6, 0.4]] as const;
const MULUT_RATU = [[540, 4, 1], [1_180, 5, 0.9], [2_700, 6, 0.5]] as const;

/** Satu letupan batuk: udara yang pecah di tenggorokan sempit, dengan sedikit suara di belakangnya. */
const batuk = (f: number, seed: number): Gelombang =>
  campur(0.3, [pudar(rongga(derau(0.3, seed), MULUT_ANAK), 0.004, 0.045), 0, 2.4], [pudar(rongga(nada((t) => f * (1.2 - t * 1.4), 0.3, (n) => 1 / n, 24), MULUT_ANAK), 0.01, 0.05), 0.012, 0.8]);

/** Tarikan atau embusan napas lewat mulut. */
const hela = (lama: number, dari: number, ke: number, seed: number): Gelombang =>
  amplop(rongga(derau(lama, seed), [[(t) => dari + ((ke - dari) * t) / lama, 2.4, 1], [2_600, 3, 0.4]]), [0, 0], [lama * 0.45, 1], [lama, 0]);

/** Mata kapak yang bergetar di atas batu. */
const seretan = (lama: number, seed: number): Gelombang => {
  const g = goyah(13, seed);
  const kasar = saring(derak(lama, (t) => 240 + 170 * Math.abs(g(t)), 0.004, seed + 1), 'pita', (t) => 2_100 + 700 * g(t * 0.6), 2.6);
  const dengung = rongga(derau(lama, seed + 2), [[610, 26, 1], [1_490, 30, 0.8], [2_870, 34, 0.6]]);
  return amplop(campur(lama, [kasar, 0, 1.6], [dengung, 0, 2.2], [saring(derau(lama, seed + 3), 'bawah', 300), 0, 0.6]), [0, 0], [lama * 0.12, 1], [lama * 0.8, 0.7], [lama, 0]);
};

/** Kotak musik kecil: bilah besi pendek yang dipetik. */
const bilah = (f: number, lama: number): Gelombang => denting(f, lama, [[1, 1, 0.55], [3.02, 0.35, 0.2], [6.1, 0.2, 0.08], [11.2, 0.08, 0.03]]);

const jeritRatu = (lama: number, f: number, seed: number): Gelombang => {
  const g = goyah(7, seed);
  return amplop(geraman(lama, (t) => f * (1 + 0.55 * Math.sin(Math.min(1, t * 1.6) * 1.9) + 0.05 * g(t) + 0.03 * Math.sin(t * 41)), 0.09, seed + 3, MULUT_RATU), [0, 0], [0.09, 1], [lama * 0.6, 0.85], [lama, 0]);
};

export const RESEP_KOTA = {
  langkahAbu: () => campur(0.3, [gedebuk(84, 0.18), 0, 0.7], [amplop(saring(derau(0.24, 1_401), 'pita', 900, 0.8), [0, 0], [0.03, 1], [0.24, 0]), 0, 0.9], [remah(0.12, 2_100, 1_402), 0.006, 0.8]),
  batukKecil: () => campur(1.1, [batuk(420, 1_411), 0, 1], [batuk(400, 1_413), 0.27, 0.8], [hela(0.4, 1_500, 900, 1_415), 0.55, 0.5]),
  asapPindah: () => campur(0.7, [desir(0.65, 380, 1_500, 1_421, 1), 0, 1], [remah(0.4, 1_700, 1_422), 0.05, 0.5]),
  napasTeman: () => campur(1.7, [hela(0.7, 700, 1_300, 1_431), 0, 0.8], [hela(0.8, 1_100, 560, 1_432), 0.82, 1]),
  /** Kulit yang ditarik lepas, lalu mulut yang terbuka terlalu lebar. */
  wajahLepas: () => campur(1.5, [amplop(jenuh(saring(derak(0.5, (t) => 160 + 900 * t, 0.006, 1_441), 'pita', (t) => 900 + 2_600 * t, 1.6), 2.4), [0, 0.3], [0.45, 1], [0.5, 0]), 0, 1.5], [jeritRatu(1.1, 330, 1_443), 0.34, 0.9], [gedebuk(70, 0.4), 0.34, 0.8]),
  gigitPeniru: () => campur(0.8, [geraman(0.55, (t) => 180 + 260 * t, 0.2, 1_451, MULUT_RATU), 0, 1], [pudar(saring(derak(0.2, 420, 0.004, 1_454), 'pita', 1_900, 2), 0.001, 0.05), 0.5, 2.2], [gedebuk(120, 0.14), 0.5, 0.9]),
  kapakSeret: () => campur(1.9, [seretan(1.8, 1_461), 0, 1], [gedebuk(58, 0.3), 0.02, 0.5]),
  kapakAyun: () => campur(1.5, [seretan(0.3, 1_471), 0, 0.7], [desir(0.7, 180, 1_500, 1_474, 1.1), 0.25, 1.4], [denting(310, 1, LOGAM), 0.86, 0.5], [gedebuk(62, 0.4), 0.86, 1.2]),
  baraMendesis: () => campur(1.4, [amplop(saring(derau(1.3, 1_481), 'atas', (t) => 2_600 - 900 * t), [0, 0], [1.1, 1], [1.3, 0]), 0, 0.7], [saring(derak(1.3, (t) => 20 + 110 * t, 0.006, 1_482), 'pita', 1_700, 1.2), 0, 2], [amplop(saring(derau(1.3, 1_483), 'bawah', 170), [0, 0], [1.2, 1], [1.3, 0]), 0, 0.9]),
  letusBara: () => campur(1.3, [pudar(jenuh(saring(derau(1.2, 1_491), 'bawah', (t) => 1_900 * Math.exp(-t * 3.4) + 160), 2.2), 0.004, 0.26), 0, 1.4], [gedebuk(60, 0.5), 0, 1], [saring(derak(1.1, (t) => 160 * Math.exp(-t * 2.6), 0.005, 1_492), 'pita', 2_300, 1), 0.05, 1.8]),
  /** Abu yang berputar naik, dengan bisikan yang tidak membentuk kata. */
  larutAbu: () => {
    const g = goyah(9, 1_501);
    const bisik = rongga(derau(2.6, 1_502), [[(t) => 700 + 380 * g(t), 7, 1], [(t) => 1_700 + 600 * g(t + 2), 8, 0.8]]);
    return campur(2.7, [amplop(bisik, [0, 0], [1.4, 1], [2.6, 0]), 0, 1.3], [amplop(saring(derau(2.6, 1_503), 'pita', (t) => 260 * 2 ** (t * 1.1), 1.2), [0, 0], [1.9, 1], [2.6, 0]), 0, 1], [amplop(sinus((t) => 110 - 14 * t, 2.6), [0, 0], [1, 1], [2.6, 0]), 0, 0.25]);
  },
  tawaRatu: () => campur(1.9, ...[0, 0.26, 0.5, 0.72, 0.93, 1.13].map((t, i) => [amplop(geraman(0.24, (s) => (470 - i * 34) * (1 - s * 0.7), 0.06, 1_511 + i * 4, MULUT_RATU), [0, 0], [0.03, 1], [0.24, 0]), t, 1 - i * 0.1] as const), [hela(0.6, 1_400, 700, 1_540), 1.28, 0.4]),
  raungRatu: () => campur(2.8, [jeritRatu(2.4, 390, 1_551), 0, 1], [jeritRatu(2.2, 262, 1_561), 0.05, 0.7], [amplop(saring(derau(2.6, 1_571), 'bawah', 420), [0, 0], [0.3, 1], [2.6, 0]), 0, 0.8]),
  kotakMusikJauh: () => campur(3.8, ...([[0, 1_174.7], [0.55, 1_396.9], [1.1, 1_318.5], [1.65, 1_046.5], [2.4, 1_108.7]] as const).map(([t, f], i) => [bilah(f * (1 - i * 0.006), 1.3), t, 0.9 - i * 0.12] as const), [petik(293.7, 1.2, 0.4, 1_581), 2.42, 0.25]),
} as const satisfies Partial<Record<IdBunyi, () => Gelombang>>;
