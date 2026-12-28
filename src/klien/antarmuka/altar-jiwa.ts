import { batasUpgrade, hargaUpgrade } from '../../bersama/simpanan';
import { ID_UPGRADE, UPGRADE, type IdUpgrade } from '../../data/markas';
import type { KejadianOlah } from '../dunia/olahan';
import { bilangan } from './biaya';
import { BarisTingkat, isiUlang, PapanNama, type Halaman } from './halaman';
import type { Konteks } from './layar-markas';
import { el, tombol } from './unsur';

/** Satu lempeng batu untuk setiap upgrade, dengan lilin sebanyak tingkatnya. */
export class AltarJiwa implements Halaman {
  readonly unsur: HTMLElement;
  private readonly papan: PapanNama;
  private readonly tingkat = new BarisTingkat('altarJiwa');
  private readonly lempeng = el('ul', { class: 'para-lempeng' });
  private dulu: Record<IdUpgrade, number> | null = null;

  constructor(tutup: () => void, private readonly olah: (k: KejadianOlah) => void) {
    this.papan = new PapanNama('altarJiwa', tutup);
    this.unsur = el('section', { class: 'layar-benda altar-jiwa', 'aria-label': 'Altar Jiwa' }, this.papan.unsur, el('div', { class: 'badan-altar' }, this.lempeng), this.tingkat.unsur);
  }

  atur(k: Konteks): void {
    const { markas: m, lakukan } = k;
    this.papan.atur(k);
    this.tingkat.atur(k);
    const { dulu } = this;
    isiUlang(this.lempeng, ...ID_UPGRADE.map((u) => {
      const { nama, efek, maks } = UPGRADE[u];
      const kini = m.upgrade[u];
      const harga = hargaUpgrade(u, kini + 1);
      return el('li', { class: `lempeng ${kini >= maks ? 'penuh' : ''}`, 'data-upgrade': u },
        el('h3', {}, nama), el('p', {}, `${efek} per tingkat.`),
        el('span', { class: 'lilin-jiwa', role: 'img', 'aria-label': `Tingkat ${kini} dari ${maks}` }, ...Array.from({ length: maks }, (_, i) => el('i', { class: `${i < kini ? 'nyala' : ''} ${dulu && i >= dulu[u] && i < kini ? 'baru' : ''}` }))),
        kini >= maks ? el('span', { class: 'syarat' }, 'Sudah penuh.') : kini >= batasUpgrade(m, u) ? el('span', { class: 'syarat' }, `Butuh Altar Jiwa tingkat ${m.bangunan.altarJiwa + 1}.`) : el('div', { class: 'sebaris' }, tombol('Naikkan', () => lakukan({ a: 'upgrade', id: u }), { kecil: true, bisa: m.jiwa >= harga }), el('span', { class: 'biaya' }, el('span', { class: m.jiwa >= harga ? '' : 'kurang' }, `${bilangan(harga)} Jiwa`))));
    }));
    if (dulu && ID_UPGRADE.some((u) => m.upgrade[u] > dulu[u])) this.olah({ jenis: 'jiwa' });
    this.dulu = { ...m.upgrade };
  }
}
