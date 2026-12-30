import { describe, expect, it } from 'vitest';
import { teksEfekArmor } from '../../bersama/armor';
import { ANOMALI } from '../../data/anomali';
import { ID_ARMOR } from '../../data/armor';
import { NAMA_BAHAN } from '../../data/bahan';
import { dataBekal, ID_BEKAL } from '../../data/bekal';
import { GABUNGAN } from '../../data/gabungan';
import { dataKartu, ID_KARTU } from '../../data/kartu';
import { LOKASI } from '../../data/lokasi';
import { BANGUNAN, UPGRADE } from '../../data/markas';
import { DATA_JENIS, dataSenjata, ID_SENJATA } from '../../data/senjata';
import { EFEK_TANDA, PENGARUH_TANDA } from '../../data/tanda';

const nama = [
  ...Object.values(NAMA_BAHAN), ...ID_BEKAL.map((b) => dataBekal(b).nama), ...ID_KARTU.map((k) => dataKartu(k).nama), ...ID_SENJATA.map((s) => dataSenjata(s).nama),
  ...Object.values(DATA_JENIS).flatMap((j) => [j.nama, j.jurus.nama]), ...[LOKASI, BANGUNAN, UPGRADE, ANOMALI].flatMap((d) => Object.values(d).map((i) => i.nama)),
];
const efek = [
  ...ID_BEKAL.map((b) => dataBekal(b).efek), ...ID_KARTU.map((k) => dataKartu(k).efek), ...ID_SENJATA.map((s) => dataSenjata(s).efek), ...ID_ARMOR.map((a) => teksEfekArmor(a, 0)),
  ...Object.values(DATA_JENIS).map((j) => j.jurus.keterangan), ...[UPGRADE, ANOMALI, GABUNGAN].flatMap((d) => Object.values(d).map((i) => i.efek)),
  ...Object.values(EFEK_TANDA).flatMap((t) => [t.kecil.efek, t.besar.efek]), ...Object.values(PENGARUH_TANDA).flatMap((p) => Object.values(p).map((t) => t!.efek)),
];

describe('penulisan', () => {
  it('nama benda memakai huruf besar di setiap kata', () => {
    const salah = nama.filter((n: string) => n.split(' ').some((k) => !['dan', 'yang'].includes(k) && k[0] !== k[0]!.toUpperCase()));
    expect(salah).toEqual([]);
  });

  it('efek diawali huruf besar atau angka, tanpa titik di akhir, dan tanpa titik koma', () => {
    expect(efek.filter((e) => !/^[A-Z0-9+]/.test(e) || /[.;]$/.test(e) || e.includes(';'))).toEqual([]);
  });
});
