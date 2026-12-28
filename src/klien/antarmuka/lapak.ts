import { BAHAN, NAMA_BAHAN, type Bahan } from '../../data/bahan';
import { dataBekal, ID_BEKAL, UCAPAN_PEDAGANG, type IdBekal } from '../../data/bekal';
import { WARNA_BEKAL } from '../../data/tampilan';
import type { KejadianOlah } from '../dunia/olahan';
import { hargaPedagang } from '../jaringan/ekspedisi';
import { bilangan } from './biaya';
import { isiUlang, type Halaman } from './halaman';
import { ikonBekal } from './ikon';
import type { Konteks } from './layar-markas';
import { kalimat } from './uraian';
import { el } from './unsur';

const warnaCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const GOLONGAN = { potion: 'Potion', makanan: 'Makanan', perkakas: 'Perkakas', penangkal: 'Penangkal anomali' } as const;
type Golongan = keyof typeof GOLONGAN;

/** Lapak Pedagang: penjualnya terlihat di kiri, dan dagangannya di kanan. */
export class Lapak implements Halaman {
  readonly unsur: HTMLElement;
  private readonly ucapan = el('p', { class: 'ucapan', 'aria-live': 'polite' });
  private readonly bahan = el('ul', { class: 'bahan-lapak', 'aria-label': 'Bahan yang terkumpul di ekspedisi ini' });
  private readonly rak = el('div', { class: 'rak-dagangan' });
  private readonly tas = el('ul', { class: 'tas-lapak' });
  private readonly isiTas = el('small', {});
  private dulu: (IdBekal | null)[] | null = null;
  private terbeli = 0;

  constructor(tutup: () => void, private readonly olah: (k: KejadianOlah) => void) {
    this.ucapan.textContent = UCAPAN_PEDAGANG.sapa[Math.floor(Math.random() * UCAPAN_PEDAGANG.sapa.length)]!;
    this.unsur = el('section', { class: 'layar-benda lapak', 'aria-label': 'Lapak Pedagang' },
      el('header', { class: 'papan-bangunan' }, el('h2', {}, 'Lapak Pedagang')),
      this.ucapan,
      el('div', { class: 'papan-dagangan' }, el('div', { class: 'baris-bahan' }, el('span', {}, 'Terkumpul'), this.bahan, el('button', { type: 'button', class: 'tombol kecil tutup', click: tutup }, el('kbd', {}, 'E'), ' Tutup')), this.rak, el('div', { class: 'baris-tas' }, el('span', {}, 'Bekalmu', this.isiTas), this.tas)),
    );
  }

  atur({ tim, id, lakukan }: Konteks): void {
    const hasil = tim.ekspedisi!.hasil;
    const bekal = tim.pemain[id]!.bekal;
    const penuh = !bekal.includes(null);
    const punya = (b: Bahan) => hasil[b] ?? 0;
    // Slot yang baru terisi berarti barusan membeli.
    const { dulu } = this;
    const baru = dulu ? bekal.findIndex((b, i) => b !== null && dulu[i] === null) : -1;
    if (baru >= 0) {
      this.ucapan.textContent = penuh ? UCAPAN_PEDAGANG.penuh : UCAPAN_PEDAGANG.beli[this.terbeli++ % UCAPAN_PEDAGANG.beli.length]!;
      this.olah({ jenis: 'buat', resep: hargaPedagang(bekal[baru]!), warna: WARNA_BEKAL[bekal[baru]!] });
    }
    this.dulu = [...bekal];
    const ada = BAHAN.filter((b) => punya(b) > 0);
    isiUlang(this.bahan, ...(ada.length ? ada.map((b) => el('li', {}, NAMA_BAHAN[b], el('b', {}, bilangan(punya(b))))) : [el('li', { class: 'redup' }, 'Belum ada bahan. Panen di dungeon untuk mendapatkannya.')]));
    const kartu = (b: IdBekal, i: number) => {
      const d = dataBekal(b);
      const harga = hargaPedagang(b);
      const bahan = BAHAN.filter((n) => harga[n]);
      const cukup = bahan.every((n) => punya(n) >= harga[n]!);
      return el('button', {
        type: 'button', class: `dagangan ${cukup ? 'cukup' : ''}`, disabled: !cukup || penuh, style: `--cairan:${warnaCss(WARNA_BEKAL[b])};--urut:${i}`, 'data-bekal': b,
        click: () => lakukan({ a: 'beli', id: b }),
      },
        ikonBekal(b), el('b', {}, d.nama), el('small', {}, kalimat(d.efek)),
        el('span', { class: 'harga' }, ...bahan.map((n) => el('i', { class: punya(n) >= harga[n]! ? '' : 'kurang' }, `${bilangan(harga[n]!)} ${NAMA_BAHAN[n]}`))));
    };
    isiUlang(this.rak, ...(Object.keys(GOLONGAN) as Golongan[]).map((g) => el('section', { class: `golongan ${g}` }, el('h3', {}, GOLONGAN[g]), el('div', {}, ...ID_BEKAL.filter((b) => dataBekal(b).golongan === g).map(kartu)))));
    this.isiTas.textContent = penuh ? 'penuh' : `${bekal.filter(Boolean).length} dari ${bekal.length}`;
    isiUlang(this.tas, ...bekal.map((b, i) => el('li', { class: b ? (i === baru ? 'terisi baru' : 'terisi') : '', title: b ? dataBekal(b).nama : 'Slot kosong' }, b && ikonBekal(b))));
  }
}
