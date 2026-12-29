import { buatAcak } from '../../bersama/acak';
import type { IdBunyi } from '../../data/bunyi';
import type { RuangSuara } from '../../data/ruang-suara';
import { desir, gedebuk, geraman, KACA, langkah, LOGAM, LONCENG, remah, tetesan } from './bahan-bunyi';
import { RESEP_BIARA } from './resep-biara';
import { RESEP_KOTA } from './resep-kota';
import { RESEP_TAKHTA } from './resep-takhta';
import { RESEP_TAMBANG } from './resep-tambang';
import { RESEP_TEROR } from './resep-teror';
import {
  amplop, buat, campur, denting, derak, derau, gergaji, goyah, jenuh, LAJU, nada, petik, pudar, rapikan, rongga, saring, sinus, ulangi, type Gelombang,
} from './sintesis';

/** Setiap bunyi dibentuk dari rumus, jadi permainan tidak perlu mengunduh berkas suara. */
export const RESEP: Record<IdBunyi, () => Gelombang> = {
  langkahTanah: langkah(92, 1_300, 11),
  langkahBatu: langkah(130, 2_900, 21),
  mendarat: () => campur(0.4, [gedebuk(74, 0.4), 0, 1.2], [remah(0.2, 1_100, 31), 0, 1.2]),

  pedang: () => campur(0.42, [desir(0.3, 700, 3_600, 41), 0, 1.4], [denting(1_850, 0.4, LOGAM), 0.09, 0.1]),
  busur: () => campur(0.5, [petik(98, 0.4, 0.25, 51), 0, 0.9], [desir(0.22, 2_600, 900, 52), 0.02, 0.9], [remah(0.04, 2_400, 53), 0, 0.8]),
  mage: () => campur(0.7, [desir(0.6, 220, 1_500, 61, 0.9), 0, 1.5], [amplop(sinus((t) => 180 + 420 * t, 0.6), [0, 0], [0.1, 0.6], [0.6, 0]), 0, 0.4], [remah(0.5, 1_900, 62), 0.05, 0.7]),
  scholar: () => campur(0.7, [denting(620, 0.7, KACA), 0, 0.3], [amplop(nada((t) => 310 + 40 * Math.sin(t * 40), 0.6, (n) => 1 / n ** 2, 6), [0, 0], [0.08, 0.6], [0.6, 0]), 0, 0.6], [desir(0.4, 900, 2_600, 71), 0, 0.5]),
  perisai: () => campur(0.4, [desir(0.22, 300, 900, 81), 0, 1], [gedebuk(120, 0.3), 0.08, 0.7], [denting(420, 0.3, LOGAM), 0.08, 0.2]),
  buku: () => campur(0.8, [amplop(saring(derau(0.16, 91), 'atas', 2_200), [0, 0], [0.03, 1], [0.16, 0]), 0, 0.4], [amplop(rongga(nada((t) => 220 * (1 + 0.006 * Math.sin(t * 36)), 0.7, (n) => 1 / n, 20), [[620, 5, 1], [1_100, 6, 0.6]]), [0, 0], [0.12, 1], [0.7, 0]), 0.05, 1.6]),
  lonceng: () => denting(330, 2.2, LONCENG),
  jurus: () => campur(0.9, [desir(0.7, 180, 2_200, 101, 0.8), 0, 1.4], [gedebuk(64, 0.7), 0.18, 1.1], [denting(520, 0.8, LONCENG), 0.18, 0.2]),
  kapak: () => campur(0.4, [desir(0.34, 420, 1_400, 111), 0, 1.5]),
  benturan: () => campur(0.35, [gedebuk(150, 0.25), 0, 1], [remah(0.16, 1_700, 121), 0, 1.4], [pudar(saring(derau(0.2, 122), 'pita', 900, 1), 0.001, 0.02), 0, 1.2]),

  tandaApi: () => campur(0.6, [desir(0.55, 300, 900, 131, 0.6), 0, 1.2], [remah(0.5, 2_600, 132), 0.03, 1]),
  tandaEs: () => campur(0.7, [denting(2_100, 0.6, KACA), 0, 0.5], [denting(2_760, 0.5, KACA), 0.06, 0.35], [remah(0.2, 5_200, 141), 0, 0.5]),
  tandaDarah: () => campur(0.4, [saring(derak(0.35, 260, 0.012, 151), 'bawah', (t) => 1_500 - 2_800 * t, 1.6), 0, 1.6], [gedebuk(80, 0.2), 0, 0.5]),
  tandaCahaya: () => campur(1, ...[1_046, 1_318, 1_568].map((f, i) => [denting(f, 0.9, [[1, 1, 0.3], [2, 0.3, 0.15]]), i * 0.05, 0.5] as const)),
  tandaGema: () => denting(196, 1.6, LONCENG),
  tandaBayangan: () => amplop(saring(derau(0.5, 161), 'pita', (t) => 2_600 - 3_600 * t, 2.2), [0, 0], [0.36, 1], [0.5, 0]),

  kena: () => campur(0.3, [gedebuk(110, 0.25), 0, 1.1], [saring(derak(0.2, 420, 0.006, 171), 'bawah', 1_500, 1.2), 0, 1.4], [pudar(saring(derau(0.15, 172), 'pita', 1_100, 0.9), 0.001, 0.018), 0, 1]),
  kenaKeras: () => campur(0.45, [gedebuk(78, 0.4), 0, 1.4], [saring(derak(0.3, 520, 0.008, 181), 'bawah', 2_100, 1.4), 0, 1.5], [pudar(saring(derau(0.2, 182), 'pita', 1_900, 0.8), 0.001, 0.03), 0, 1.4]),
  luka: () => campur(0.6, [gedebuk(66, 0.5), 0, 1.5], [pudar(saring(derau(0.3, 191), 'bawah', 900), 0.001, 0.05), 0, 1.2], [amplop(geraman(0.35, (t) => 128 - 90 * t, 0.05, 192), [0, 0], [0.04, 1], [0.35, 0]), 0.04, 0.5]),
  tahan: () => campur(0.5, [gedebuk(140, 0.3), 0, 1.1], [denting(310, 0.45, LOGAM), 0, 0.45], [remah(0.1, 1_500, 201), 0, 1]),
  tangkis: () => campur(0.9, [denting(1_240, 0.9, LOGAM), 0, 0.6], [denting(1_870, 0.7, LOGAM), 0.012, 0.35], [remah(0.05, 4_800, 211), 0, 1]),
  gugur: () => campur(1.2, [gedebuk(58, 0.6), 0.25, 1.5], [remah(0.3, 1_000, 221), 0.25, 1], [amplop(geraman(0.5, (t) => 118 - 80 * t, 0.06, 222), [0, 0], [0.08, 1], [0.5, 0]), 0, 0.6]),
  bangkit: () => campur(1.6, ...[294, 440, 587].map((f, i) => [amplop(nada(f, 1.2, (n) => 1 / n ** 2, 6), [0, 0], [0.35, 1], [1.2, 0]), i * 0.14, 0.4] as const), [desir(1.2, 400, 2_600, 231), 0, 0.4]),
  sembuh: () => campur(1, ...[523, 659, 784].map((f, i) => [denting(f, 0.9, [[1, 1, 0.28], [2, 0.25, 0.14], [3, 0.1, 0.08]]), i * 0.07, 0.5] as const)),
  debuff: () => campur(1.3, [denting(116, 1.3, LONCENG), 0, 0.8], [desir(0.9, 900, 200, 241), 0, 0.5]),
  armorRetak: () => campur(0.4, [remah(0.07, 3_200, 251), 0, 1.4], [remah(0.1, 2_100, 252), 0.12, 1.1], [denting(760, 0.3, LOGAM), 0, 0.25]),
  armorHancur: () => campur(1.1, [gedebuk(90, 0.4), 0, 1.2], ...[0, 0.05, 0.13, 0.2, 0.31, 0.46].map((t, i) => [denting(520 + i * 233, 0.5, LOGAM), t, 0.4 - i * 0.04] as const), [remah(0.5, 2_800, 261), 0, 1.6]),
  jantung: () => campur(0.62, [gedebuk(66, 0.26), 0, 1.3], [gedebuk(56, 0.3), 0.24, 1]),
  napas: () => campur(1.5, [amplop(saring(derau(0.6, 271), 'pita', (t) => 900 + 900 * t, 1.2), [0, 0], [0.4, 0.8], [0.6, 0]), 0, 1], [amplop(saring(derau(0.7, 272), 'pita', (t) => 1_100 - 700 * t, 1), [0, 0], [0.12, 1], [0.7, 0]), 0.68, 1]),

  api: () => campur(1.1, [desir(1, 160, 700, 281, 0.5), 0, 1.6], [remah(0.9, 2_100, 282), 0.05, 0.9]),
  ledakan: () => campur(1.4, [gedebuk(48, 1.1), 0, 1.7], [pudar(saring(derau(1.3, 291), 'bawah', (t) => 3_200 * Math.exp(-t * 4) + 120), 0.002, 0.16), 0, 1.6], [remah(0.8, 1_500, 292), 0.05, 0.8]),
  cahaya: () => campur(1.4, ...[392, 587, 784].map((f, i) => [amplop(nada((t) => f * (1 + 0.003 * Math.sin(t * 30)), 1.3, (n) => 1 / n ** 2, 5), [0, 0], [0.4, 1], [1.3, 0]), i * 0.05, 0.4] as const)),
  petir: () => campur(0.9, [jenuh(derak(0.35, (t) => 2_600 * Math.exp(-t * 9), 0.004, 301), 3), 0, 1], [pudar(saring(derau(0.8, 302), 'bawah', 700), 0.004, 0.12), 0.02, 1.4]),
  uap: () => amplop(saring(derau(1.3, 311), 'atas', (t) => 2_600 - 1_000 * t), [0, 0], [0.1, 1], [1.3, 0]),
  jeritan: () => amplop(geraman(0.8, (t) => 520 + 260 * Math.sin(t * 4), 0.04, 321, [[900, 5, 1], [1_800, 6, 0.8], [3_100, 6, 0.4]]), [0, 0], [0.08, 1], [0.8, 0]),
  umpan: () => amplop(geraman(0.9, (t) => 210 + 25 * Math.sin(t * 9), 0.02, 331, [[600, 6, 1], [1_100, 6, 0.7]]), [0, 0], [0.15, 1], [0.7, 0.8], [0.9, 0]),
  bola: () => denting(698, 0.6, [[1, 1, 0.18], [1.5, 0.6, 0.14], [2, 0.3, 0.1]]),

  pintu: () => campur(1.8, [amplop(saring(derak(1.5, 340, 0.012, 341), 'pita', (t) => 380 + 90 * Math.sin(t * 7), 1.1), [0, 0], [0.2, 1], [1.3, 0.8], [1.5, 0]), 0, 1.8], [amplop(saring(derau(1.5, 342), 'bawah', 170), [0, 0], [0.2, 1], [1.5, 0]), 0, 1.6], [gedebuk(60, 0.4), 1.36, 1.5]),
  peti: () => campur(1, [amplop(rongga(gergaji((t) => 90 + 60 * t + 14 * Math.sin(t * 60), 0.55), [[700, 6, 1], [1_500, 7, 0.6]]), [0, 0], [0.1, 1], [0.55, 0]), 0, 1.4], [gedebuk(110, 0.3), 0.5, 1.2], [denting(900, 0.4, LOGAM), 0.02, 0.2]),
  panen: () => campur(0.6, [remah(0.3, 1_900, 351), 0, 1.6], [gedebuk(130, 0.2), 0.02, 0.7], [remah(0.2, 1_200, 352), 0.26, 1.2]),
  altar: () => campur(3.4, [denting(147, 3.4, LONCENG), 0, 0.9], [denting(220, 3, LONCENG), 0.3, 0.6], [denting(294, 2.6, LONCENG), 0.6, 0.5]),
  gelombang: () => campur(2.4, ...[98, 147].map((f, i) => [amplop(rongga(gergaji((t) => f * (1 + 0.004 * Math.sin(t * 30) - 0.05 * Math.exp(-t * 9)), 2.2), [[420, 2, 1], [900, 3, 0.6], [1_600, 4, 0.25]]), [0, 0], [0.25, 1], [1.6, 0.9], [2.2, 0]), i * 0.05, 1] as const)),

  gesekAkar: () => amplop(rongga(derak(0.9, (t) => 260 + 240 * Math.sin(t * 13), 0.006, 361), [[480, 2, 1.4], [1_250, 2.5, 1], [2_600, 3, 0.4]]), [0, 0], [0.2, 1], [0.55, 0.7], [0.9, 0]),
  serangAkar: () => campur(0.5, [desir(0.24, 500, 2_100, 371), 0, 1.1], [rongga(derak(0.35, 700, 0.005, 372), [[900, 2, 1], [2_100, 3, 0.7]]), 0.04, 1.6], [gedebuk(130, 0.2), 0.16, 0.7]),
  hentakKaki: () => campur(0.3, [gedebuk(105, 0.26), 0, 1.4], [pudar(saring(derau(0.1, 381), 'pita', 1_500, 1.2), 0.001, 0.01), 0, 1.1], [remah(0.1, 900, 382), 0.01, 0.9]),
  serudukRusa: () => campur(1.3, [amplop(geraman(1.1, (t) => 150 + 210 * Math.min(1, t * 2.4) - 90 * t, 0.12, 391, [[520, 4, 1], [1_350, 5, 0.8], [2_700, 6, 0.4]]), [0, 0], [0.15, 1], [0.7, 0.8], [1.1, 0]), 0, 1]),
  dengusRusa: () => campur(0.6, [amplop(saring(derau(0.5, 401), 'pita', (t) => 700 - 500 * t, 1.4), [0, 0], [0.05, 1], [0.2, 0.5], [0.5, 0]), 0, 1.8], [amplop(geraman(0.4, () => 74, 0.16, 402), [0, 0], [0.06, 1], [0.4, 0]), 0, 0.6]),
  decak: () => campur(0.5, ...[0, 0.11, 0.2, 0.34].map((t, i) => [pudar(rongga(derau(0.05, 411 + i), [[1_250 + i * 120, 9, 1], [2_900, 8, 0.5]]), 0.0008, 0.007), t, 2] as const)),
  langkahTelinga: () => campur(0.3, [gedebuk(84, 0.22), 0, 0.8], [saring(derak(0.2, 300, 0.01, 421), 'bawah', 1_000, 1.3), 0.01, 1]),
  serangTelinga: () => campur(1, [amplop(geraman(0.8, (t) => 420 - 260 * t, 0.2, 431, [[800, 4, 1], [1_900, 5, 0.9], [3_400, 5, 0.5]]), [0, 0], [0.05, 1], [0.8, 0]), 0, 1.1], [desir(0.35, 300, 1_800, 432), 0.3, 0.9]),
  curiga: () => campur(0.9, [amplop(saring(derau(0.7, 441), 'pita', (t) => 500 + 1_300 * t, 3), [0, 0], [0.6, 1], [0.7, 0]), 0, 1.6], [denting(311, 0.8, KACA), 0.05, 0.25]),
  matiKecil: () => campur(0.7, [rongga(derak(0.6, (t) => 900 * Math.exp(-t * 5), 0.006, 451), [[700, 2, 1.2], [1_900, 3, 0.8]]), 0, 1.6], [amplop(geraman(0.4, (t) => 260 - 340 * t, 0.12, 452), [0, 0], [0.03, 1], [0.4, 0]), 0, 0.5]),
  matiBesar: () => campur(1.8, [amplop(geraman(1.2, (t) => 130 - 62 * t, 0.14, 461), [0, 0], [0.08, 1], [0.8, 0.6], [1.2, 0]), 0, 1], [gedebuk(48, 0.7), 1, 1.5], [remah(0.5, 1_000, 462), 1, 1.2]),

  langkahRaksasa: () => campur(0.9, [gedebuk(42, 0.8), 0, 1.6], [saring(derak(0.6, 240, 0.014, 471), 'bawah', 700), 0.03, 1.1]),
  raungIbuAkar: () => campur(2.8, [amplop(geraman(2.5, (t) => 72 + 40 * Math.sin(Math.min(1, t) * 2.2) - 10 * t, 0.1, 481, [[260, 3, 1.2], [610, 4, 1], [1_250, 5, 0.6], [2_600, 5, 0.3]]), [0, 0], [0.35, 1], [1.7, 0.85], [2.5, 0]), 0, 1], [amplop(geraman(2.3, (t) => 290 + 120 * Math.sin(t * 1.9), 0.06, 482, [[900, 5, 1], [2_100, 6, 0.6]]), [0, 0], [0.7, 0.6], [2.3, 0]), 0.1, 0.4], [rongga(derak(2.4, 160, 0.012, 483), [[420, 3, 1], [1_100, 3, 0.7]]), 0.1, 1]),
  raungBesar: () => amplop(geraman(1.6, (t) => 96 + 50 * Math.sin(t * 2.4), 0.14, 491, [[300, 3, 1], [760, 4, 0.9], [1_700, 5, 0.5]]), [0, 0], [0.18, 1], [1, 0.8], [1.6, 0]),
  ayunBesar: () => campur(1.1, [desir(0.8, 120, 620, 501, 0.9), 0, 2], [rongga(derak(0.8, 220, 0.01, 502), [[520, 3, 1], [1_300, 4, 0.6]]), 0, 1.2]),
  akarNaik: () => campur(1.3, [amplop(saring(derau(1.2, 511), 'bawah', (t) => 90 + 170 * t), [0, 0], [1.1, 1], [1.2, 0]), 0, 1.7], [amplop(rongga(derak(1.2, (t) => 100 + 700 * t, 0.007, 512), [[560, 2, 1], [1_500, 3, 0.7]]), [0, 0.1], [1.1, 1], [1.2, 0]), 0, 1.3]),
  letusTanah: () => campur(1, [gedebuk(56, 0.7), 0, 1.7], [pudar(saring(derau(0.7, 521), 'bawah', (t) => 2_100 * Math.exp(-t * 6) + 150), 0.002, 0.07), 0, 1.5], [remah(0.6, 1_300, 522), 0.04, 1.4]),
  semburan: () => campur(1.1, [desir(0.9, 260, 1_900, 531, 0.8), 0, 1.6], [saring(derak(0.8, 420, 0.012, 532), 'bawah', 1_800, 1.4), 0.05, 1.2]),
  panggilan: () => amplop(geraman(2.2, (t) => 58 + 24 * Math.min(1, t), 0.03, 541, [[210, 4, 1.2], [430, 5, 0.9], [880, 6, 0.4]]), [0, 0], [0.5, 1], [1.5, 0.8], [2.2, 0]),
  teriakan: () => campur(1.8, [amplop(geraman(1.6, (t) => 640 + 220 * Math.sin(t * 3) - 120 * t, 0.09, 551, [[1_100, 5, 1], [2_300, 6, 0.9], [3_700, 6, 0.6]]), [0, 0], [0.06, 1], [1.1, 0.9], [1.6, 0]), 0, 1], [amplop(geraman(1.6, (t) => 160 - 30 * t, 0.2, 552), [0, 0], [0.1, 1], [1.6, 0]), 0, 0.7]),

  derit: () => {
    const g = goyah(9, 561);
    return amplop(rongga(gergaji((t) => 62 + 26 * g(t) + 34 * Math.sin(t * 2.6), 1.5), [[640, 9, 1], [1_180, 10, 0.8], [1_950, 10, 0.4]]), [0, 0], [0.4, 1], [1, 0.6], [1.5, 0]);
  },
  burungHantu: () => campur(1.6, ...([[0, 0.22], [0.42, 0.16], [0.64, 0.7]] as const).map(([t, lama]) => [amplop(nada((u) => 392 * (1 + 0.03 * Math.sin((u / lama) * 3.1)), lama, (n) => [1, 0.12, 0.05][n - 1] ?? 0, 3), [0, 0], [lama * 0.25, 1], [lama, 0]), t, 0.8] as const)),

  kertas: () => campur(0.34, [amplop(saring(derau(0.3, 571), 'pita', (t) => 2_300 + 2_400 * t, 0.7), [0, 0], [0.05, 0.8], [0.14, 0.35], [0.2, 0.9], [0.3, 0]), 0, 1], [remah(0.24, 4_200, 572), 0.02, 0.5]),
  kayu: () => campur(0.16, [denting(410, 0.15, [[1, 1, 0.022], [2.6, 0.5, 0.012], [5.1, 0.2, 0.006]]), 0, 1], [pudar(saring(derau(0.05, 581), 'pita', 1_800, 1), 0.0008, 0.005), 0, 0.6]),
  lilin: () => campur(0.6, [desir(0.4, 500, 2_400, 591, 0.7), 0, 1.2], [remah(0.35, 3_100, 592), 0.1, 0.6]),
  besi: () => campur(0.5, [denting(560, 0.5, LOGAM), 0, 0.6], [denting(730, 0.35, LOGAM), 0.07, 0.4], [remah(0.04, 2_600, 601), 0, 0.8]),
  ...RESEP_BIARA,
  ...RESEP_TAMBANG,
  ...RESEP_KOTA,
  ...RESEP_TAKHTA,
  ...RESEP_TEROR,
};

export type IdLatar = NonNullable<RuangSuara['latar']>;
/** Bunyi latar yang terus diulang. */
export const LATAR: Record<IdLatar, () => Gelombang> = {
  anginHutan: () => {
    const [a, b] = [goyah(0.45, 701), goyah(1.1, 702)];
    const x = derau(12, 703);
    const embus = saring(x, 'pita', (t) => 230 + 110 * a(t) + 40 * b(t), 1.7).map((v, i) => v * (0.62 + 0.38 * a(i / LAJU + 5)));
    return ulangi(campur(12, [embus, 0, 1.2], [saring(saring(x, 'pita', (t) => 520 + 160 * b(t), 4), 'bawah', 900), 0, 0.16], [saring(x, 'bawah', 110), 0, 0.7]), 2);
  },
  /** Gemuruh lidah api, desis tipis, dan letupan kayu yang jarang. Letupan yang rapat dan tinggi terdengar seperti hujan. */
  apiUnggun: () => {
    const lama = 13;
    const [a, b, acak] = [goyah(2.1, 711), goyah(0.7, 712), buatAcak(713)];
    const x = derau(lama, 714);
    const lidah = saring(saring(x, 'pita', (t) => 210 + 70 * a(t), 1.1), 'bawah', 520).map((v, i) => v * (0.68 + 0.32 * a(i / LAJU) + 0.2 * b(i / LAJU)));
    const desis = saring(derau(lama, 715), 'pita', 1_700, 0.7).map((v, i) => v * Math.max(0, 0.45 + 0.55 * b(i / LAJU + 9)) ** 3);
    const letupan = Array.from({ length: 21 }, (_, i) => {
      const besar = acak() ** 2;
      const bunyi = pudar(rongga(derau(0.16, 720 + i), [[1_500 - 900 * besar, 3, 1], [380, 2.5, 0.5 + besar]]), 0.0008, 0.006 + 0.016 * besar);
      return [bunyi, acak() * (lama - 0.3), 0.7 + 2.2 * besar] as const;
    });
    return ulangi(campur(lama, [lidah, 0, 2.4], [saring(x, 'bawah', 95), 0, 0.8], [desis, 0, 0.11], ...letupan, [gedebuk(150, 0.2), 4.2, 0.35], [gedebuk(120, 0.24), 9.6, 0.3]), 1);
  },
  /** Angin yang ditarik lubang tambang, dengan kayu dan es yang sesekali berderak. */
  anginTambang: () => {
    const [a, b] = [goyah(0.35, 731), goyah(0.8, 732)];
    const x = derau(11, 733);
    const derakan = [1.1, 3.8, 4.1, 7.4, 9.2].map((t, i) => [denting(1_500 + ((i * 577) % 1_300), 0.4, KACA), t, 0.05] as const);
    return ulangi(campur(11, [saring(x, 'pita', (t) => 150 + 60 * a(t), 3.4), 0, 1.6], [saring(x, 'pita', (t) => 480 + 190 * b(t), 7), 0, 0.34], [saring(x, 'bawah', 90), 0, 0.8], ...derakan), 1.4);
  },
  /** Air yang pelan bergerak di lorong batu, dengan tetesan dari langit-langit. */
  airBiara: () => {
    const [a, b] = [goyah(0.6, 721), goyah(1.4, 722)];
    const x = derau(11, 723);
    const tetes = [0.4, 1.9, 2.3, 4.1, 5.6, 6.2, 8.3, 9.5].map((t, i) => [tetesan(620 + ((i * 347) % 700), 0.8), t, 0.5 + (i % 3) * 0.2] as const);
    return ulangi(campur(11, [saring(x, 'bawah', (t) => 210 + 90 * a(t)), 0, 0.8], [saring(x, 'pita', (t) => 620 + 260 * b(t), 2.4), 0, 0.12], ...tetes), 1.2);
  },
  /** Ruangan besar yang tertutup: dengung rendah, dan paduan suara yang nyaris tidak ada. */
  balairung: () => {
    const [a, b] = [goyah(0.3, 751), goyah(0.7, 752)];
    const x = derau(12, 753);
    const lagu = [147, 220, 174.6].map((f, i) => [amplop(rongga(derau(12, 761 + i), [[f, 60, 1], [f * 2, 60, 0.5]]), [0, 0.4], [3 + i * 2, 1], [8 + i, 0.3], [12, 0.4]), 0, 0.5] as const);
    return ulangi(campur(12, [saring(x, 'bawah', (t) => 120 + 40 * a(t)), 0, 1.1], [saring(x, 'pita', (t) => 420 + 160 * b(t), 5), 0, 0.2], ...lagu), 1.6);
  },
  /** Angin yang menyusup di jendela kosong, abu yang jatuh, dan kayu yang masih membara. */
  anginKota: () => {
    const [a, b] = [goyah(0.4, 741), goyah(1.3, 742)];
    const x = derau(11, 743);
    return ulangi(campur(11, [saring(x, 'pita', (t) => 240 + 120 * a(t), 2), 0, 1.3], [saring(x, 'pita', (t) => 760 + 220 * b(t), 9), 0, 0.26], [saring(derak(11, 2, 0.012, 744), 'pita', 850, 0.9), 0, 1.3]), 1.4);
  },
};

export const bentukBunyi = (id: IdBunyi): Gelombang => rapikan(RESEP[id]());

/** Gema ruangan: derau yang memudar, makin lama makin gelap. */
export function bentukGema(lama: number, gelap: number, seed: number): Gelombang {
  const x = saring(derau(lama, seed), 'bawah', (t) => 7_000 * Math.exp((-t / lama) * 3 * gelap) + 300);
  const awal = goyah(90, seed + 1);
  return buat(lama, (t, i) => x[i]! * Math.exp((-t / lama) * 6.2) * (t < 0.04 ? Math.max(0, awal(t)) : 1));
}
