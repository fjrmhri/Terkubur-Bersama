import { cukup, kapasitas, type Markas } from '../../bersama/simpanan';
import { BAHAN, NAMA_BAHAN, type Bahan, type Hasil } from '../../data/bahan';
import { el } from './unsur';

export const bilangan = (n: number): string => n.toLocaleString('id-ID');
export const teksBahan = (h: Hasil): string => BAHAN.filter((b) => h[b]).map((b) => `${bilangan(h[b]!)} ${NAMA_BAHAN[b]}`).join(', ');

/** Daftar biaya. Bahan yang kurang diberi tanda dan jumlah yang dimiliki. */
export function biaya(m: Markas, h: Hasil, kali = 1): HTMLElement {
  return el('span', { class: 'biaya' }, ...BAHAN.filter((b) => h[b]).map((b) => {
    const ada = cukup(m, { [b]: h[b]! * kali });
    return el('span', { class: ada ? '' : 'kurang' }, `${bilangan(h[b]! * kali)} ${NAMA_BAHAN[b]}`, ada ? '' : ` (punya ${bilangan(m.bahan[b])})`);
  }));
}

/** Isi gudang seluruhnya. Bahan yang sudah mencapai batas diberi tanda. */
export function daftarBahan(m: Markas): HTMLElement {
  const batas = kapasitas(m);
  const satu = (nama: string, n: number, penuh: boolean) => el('li', { class: penuh ? 'penuh-gudang' : '' }, el('span', { class: 'redup' }, nama), el('b', {}, bilangan(n)));
  return el('ul', { class: 'daftar-bahan', 'aria-label': `Isi gudang, batas ${batas} setiap bahan` }, ...BAHAN.map((b: Bahan) => satu(NAMA_BAHAN[b], m.bahan[b], m.bahan[b] >= batas)), satu('Jiwa', m.jiwa, false));
}
