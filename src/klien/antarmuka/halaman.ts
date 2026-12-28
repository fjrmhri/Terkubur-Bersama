import { biayaTingkat, cukup } from '../../bersama/simpanan';
import { BANGUNAN, TINGKAT_MAKS, type IdBangunan } from '../../data/markas';
import type { Potretan } from '../dunia/juru-potret';
import { biaya, daftarBahan } from './biaya';
import type { Konteks } from './layar-markas';
import { kalimat } from './uraian';
import { el, tombol } from './unsur';

/** Menggambar benda tiga dimensi ke kanvas di dalam layar. */
export type Pemotret = (tujuan: HTMLCanvasElement, apa: Potretan, sudut: number) => void;

/** Layar bangunan yang menetap selama terbuka, jadi animasinya tidak terputus saat keadaan tim berubah. */
export interface Halaman {
  readonly unsur: HTMLElement;
  atur(k: Konteks): void;
  /** Dipanggil setiap bingkai, sebelum dunia digambar. */
  gerak?(dt: number, potret: Pemotret): void;
}

type Isi = Node | string | null | false;
const kurang = matchMedia('(prefers-reduced-motion: reduce)');
export const kurangiGerak = (): boolean => kurang.matches;

/** Mengganti isi wadah. Letak gulir dan tombol yang sedang difokus dikembalikan sesudahnya. */
export function isiUlang(wadah: HTMLElement, ...isi: Isi[]): void {
  const { scrollTop } = wadah;
  const lama = [...wadah.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
  wadah.replaceChildren(...isi.filter((i): i is Node | string => i !== null && i !== false));
  wadah.scrollTop = scrollTop;
  if (lama >= 0) [...wadah.querySelectorAll('button')][lama]?.focus();
}

/** Papan nama di atas layar: nama bangunan, isi gudang, dan tombol tutup. */
export class PapanNama {
  readonly unsur: HTMLElement;
  private readonly tingkat = el('small', {});
  private readonly bahan = el('div', { class: 'isi-gudang' });

  constructor(private readonly id: IdBangunan, tutup: () => void) {
    this.unsur = el('header', { class: 'papan-bangunan' },
      el('h2', {}, BANGUNAN[id].nama, this.tingkat), this.bahan,
      el('button', { type: 'button', class: 'tombol kecil tutup', click: tutup }, el('kbd', {}, 'E'), ' Tutup'));
  }

  atur({ markas: m }: Konteks): void {
    this.tingkat.textContent = `Tingkat ${m.bangunan[this.id]}`;
    this.bahan.replaceChildren(daftarBahan(m));
  }
}

/** Satu baris di bawah layar: guna tingkat sekarang, dan tombol menaikkannya. */
export class BarisTingkat {
  readonly unsur = el('footer', { class: 'baris-tingkat' });

  /** `berguna` menulis guna tingkat ini dan berikutnya. */
  constructor(private readonly id: IdBangunan, private readonly berguna = true) {}

  atur({ markas: m, lakukan }: Konteks): void {
    const kini = m.bangunan[this.id];
    const { tingkat } = BANGUNAN[this.id];
    const guna = (judul: string, teks: string, redup = '') => this.berguna && el('p', { class: `guna-tingkat ${redup}` }, el('small', {}, judul), kalimat(teks));
    const sekarang = guna('Tingkat ini', tingkat[kini - 1] ?? '');
    if (kini >= TINGKAT_MAKS) return isiUlang(this.unsur, sekarang, el('span', { class: 'redup' }, 'Sudah di tingkat tertinggi.'));
    const harga = biayaTingkat(this.id, kini + 1);
    isiUlang(this.unsur, sekarang, guna('Tingkat berikutnya', tingkat[kini]!, 'redup'), tombol(`Naikkan ke tingkat ${kini + 1}`, () => lakukan({ a: 'tingkat', id: this.id }), { kecil: true, bisa: cukup(m, harga), id: 'naik-tingkat' }), biaya(m, harga));
  }
}
