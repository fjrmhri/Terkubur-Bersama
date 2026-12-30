import { ID_GABUNGAN, dataGabungan } from '../../src/data/gabungan';
import { dataKartu, ID_KARTU, type IdKartu } from '../../src/data/kartu';
import { dataSenjata, ID_SENJATA, type IdSenjata } from '../../src/data/senjata';
import { NAMA_TANDA, TANDA, type Tanda } from '../../src/data/tanda';
import type { NomorWilayah } from '../../src/data/wilayah';
import { alat, ukur, zirah, type HasilUkur } from './ukur';

/** Bagian yang diukur bersamaan di proses berbeda. */
export type Bagian = 'teman' | 'sendiri' | 'regu';
export type Kelompok = 'senjata' | 'sendiri' | 'tanda' | 'gabungan' | 'kartu';

export interface Catatan extends HasilUkur {
  kelompok: Kelompok;
  /** Yang diuji, atau `-` untuk tim pembanding. */
  nama: string;
  wilayah: NomorWilayah;
  regu: number;
  seed: number;
}

/** Tiga teman tetap. Orang keempat bergantian memakai semua senjata. */
const TIGA_TEMAN: IdSenjata[][] = [
  ['janjiAlgojo', 'gerbangBesi', 'kitabLuka'],
  ['mataPemburu', 'tongkatBadai', 'kitabRatapan'],
  ['taringGerhana', 'tongkatNaskah', 'pohonDuka'],
];
/** Regu yang senjatanya tetap. Yang bergantian hanya tanda atau kartunya. */
const REGU: IdSenjata[][] = [
  ['janjiAlgojo', 'gerbangBesi', 'kitabLuka', 'tongkatBadai'],
  ['taringGerhana', 'uratBangkai', 'tongkatNaskah', 'pohonDuka'],
];

const kartuTim = (t: Tanda): IdKartu => ID_KARTU.find((k) => dataKartu(k).tanda === t && dataKartu(k).tim)!;

export function ukurWilayah(wilayah: NomorWilayah, bagian: Bagian, seedAwal: number): Catatan[] {
  const semua: Catatan[] = [];
  const deret = (n: number) => Array.from({ length: n }, (_, i) => seedAwal + i);
  const catat = (kelompok: Kelompok, nama: string, regu: number, seed: number, tim: Parameters<typeof ukur>[0]) =>
    semua.push({ kelompok, nama, wilayah, regu, seed, ...ukur(tim, wilayah, seed) });

  if (bagian === 'teman') {
    for (const [i, teman] of TIGA_TEMAN.entries()) {
      for (const seed of deret(5)) {
        for (const id of ID_SENJATA) catat('senjata', dataSenjata(id).nama, i, seed, [...teman, id].map((s) => ({ senjata: alat(s, wilayah) })));
      }
    }
    return semua;
  }
  if (bagian === 'sendiri') {
    for (const seed of deret(5)) for (const id of ID_SENJATA) catat('sendiri', dataSenjata(id).nama, 0, seed, [{ senjata: alat(id, wilayah) }]);
    return semua;
  }

  for (const [i, regu] of REGU.entries()) {
    for (const seed of deret(4)) {
      /** Senjata dan armor memakai tanda yang sama, atau dua tanda berbeda supaya tidak ada yang aktif. */
      const tim = (tanda: (n: number) => Tanda | null, kartu: IdKartu[] = []) =>
        regu.map((s, n) => ({ senjata: { ...alat(s, wilayah), tanda: tanda(n) ?? 'api' }, armor: zirah(wilayah, tanda(n) ?? 'es'), kartu }));
      catat('tanda', '-', i, seed, tim(() => null));
      for (const t of TANDA) {
        catat('tanda', `${NAMA_TANDA[t]}, efek kecil`, i, seed, tim(() => t));
        catat('tanda', `${NAMA_TANDA[t]}, efek besar`, i, seed, tim(() => t, [kartuTim(t)]));
      }
      for (const g of ID_GABUNGAN) {
        const { tanda } = dataGabungan(g);
        catat('gabungan', tanda.map((t) => NAMA_TANDA[t]).join(' + '), i, seed, tim((n) => tanda[n % 2]!));
      }
      const polos = regu.map((s) => ({ senjata: alat(s, wilayah) }));
      catat('kartu', '-', i, seed, polos);
      for (const k of ID_KARTU) catat('kartu', dataKartu(k).nama, i, seed, polos.map((b) => ({ ...b, kartu: [k] })));
    }
  }
  return semua;
}
