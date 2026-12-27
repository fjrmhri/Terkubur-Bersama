import { kapasitas } from '../../bersama/simpanan';
import { BANGUNAN } from '../../data/markas';
import { bilangan } from './biaya';
import { BarisTingkat, isiUlang, PapanNama, type Halaman } from './halaman';
import type { Konteks } from './layar-markas';
import { el } from './unsur';

export type TempatHasil = 'gudang' | 'kebun' | 'kandang';

/** Gudang, Kebun, dan Kandang: satu papan kayu untuk setiap tingkat, dan yang berlaku menyala. */
export class PapanHasil implements Halaman {
  readonly unsur: HTMLElement;
  private readonly papan: PapanNama;
  private readonly tingkat: BarisTingkat;
  private readonly keterangan = el('p', { class: 'keterangan-hasil' });
  private readonly daftar = el('ol', { class: 'papan-tingkat' });

  constructor(private readonly di: TempatHasil, tutup: () => void) {
    this.papan = new PapanNama(di, tutup);
    this.tingkat = new BarisTingkat(di, false);
    this.unsur = el('section', { class: `layar-benda papan-hasil ${di}`, 'aria-label': BANGUNAN[di].nama }, this.papan.unsur, el('div', { class: 'badan-papan' }, this.daftar, this.keterangan), this.tingkat.unsur);
  }

  atur(k: Konteks): void {
    this.papan.atur(k);
    this.tingkat.atur(k);
    const kini = k.markas.bangunan[this.di];
    isiUlang(this.daftar, ...BANGUNAN[this.di].tingkat.map((teks, i) =>
      el('li', { class: i + 1 === kini ? 'berlaku' : i + 1 < kini ? 'lewat' : '' }, el('small', {}, `Tingkat ${i + 1}`), el('b', {}, teks), el('span', {}, i + 1 === kini ? 'Berlaku sekarang' : i + 1 < kini ? 'Sudah lewat' : 'Belum terbuka'))));
    this.keterangan.textContent = this.di === 'gudang'
      ? `Setiap bahan bisa disimpan sampai ${bilangan(kapasitas(k.markas))}. Kelebihannya hilang saat tim pulang.`
      : 'Hasilnya masuk ke gudang setiap kali ekspedisi selesai.';
  }
}
