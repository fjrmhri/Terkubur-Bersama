import type { BufferGeometry } from 'three';
import type { Benda } from '../../bersama/ruangan';
import { bangku, hiasBiara, lengkungLorong, patung, type Acak, type Perabot, type Persegi } from './perabot';
import { atapGua, bongkahEs, dindingGua, gerobakBijih, hiasTambang, lorongTambang, penyangga, pilarGua } from './perabot-tambang';
import { cerobong, dindingKota, gerobakKota, hiasKota, lorongKota, puing, tiangKota } from './perabot-kota';
import { atapTakhta, dindingTakhta, hiasTakhta, kolom, lorongTakhta, penggaliBerlutut, tiangTakhta, tumpukanHarta } from './perabot-takhta';
import type { Tema } from './tema';

export type Kosong = (x: number, z: number) => boolean;
const tanpaApi = (potongan: BufferGeometry[]): Perabot => ({ potongan, api: [] });

/** Bentuk benda dan hiasan setiap wilayah. Yang tidak diisi memakai bentuk hutan. */
export interface Hiasan {
  dinding?: (b: Benda, a: Acak, t: Tema) => Perabot;
  pilar?: (b: Benda, a: Acak, t: Tema) => Perabot;
  /** Huruf `T`, `n`, dan `b` di potongan ruangan. */
  tiang?: (b: Benda, a: Acak, t: Tema) => Perabot;
  perabot?: (b: Benda, a: Acak, t: Tema) => Perabot;
  batu?: (b: Benda, a: Acak, t: Tema) => Perabot;
  ruang?: (r: Persegi, a: Acak, kosong: Kosong, t: Tema, pintu: Kosong) => Perabot;
  lorong?: (l: Persegi, a: Acak, t: Tema) => BufferGeometry[];
  /** Langit-langit. Tidak menjatuhkan bayangan supaya ruangannya tetap terbaca. */
  atap?: (l: Persegi, t: Tema) => BufferGeometry;
}

export const HIASAN: Record<Tema['hiasan'], Hiasan> = {
  hutan: {},
  biara: { tiang: patung, perabot: bangku, ruang: hiasBiara, lorong: lengkungLorong },
  tambang: {
    dinding: (b, a, t) => tanpaApi(dindingGua(b, a, t)), pilar: (b, a, t) => tanpaApi(pilarGua(b, a, t)), tiang: penyangga, perabot: gerobakBijih, batu: (b, a, t) => tanpaApi(bongkahEs(b, a, t)),
    ruang: hiasTambang, lorong: lorongTambang, atap: atapGua,
  },
  kota: { dinding: dindingKota, pilar: cerobong, tiang: tiangKota, perabot: gerobakKota, batu: puing, ruang: hiasKota, lorong: lorongKota },
  takhta: { dinding: dindingTakhta, pilar: kolom, tiang: tiangTakhta, perabot: penggaliBerlutut, batu: tumpukanHarta, ruang: hiasTakhta, lorong: lorongTakhta, atap: atapTakhta },
};
