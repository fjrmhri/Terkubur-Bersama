import { KETERANGAN_TOMBOL, namaKode, TOMBOL, type NamaTombol } from '../../data/kontrol';
import { GESER, PENGATURAN_AWAL, SAKELAR, type NamaGeser, type NamaSakelar, type Pengaturan } from '../../data/pengaturan';
import { el, tombol } from './unsur';

const KELOMPOK: readonly { judul: string; geser: NamaGeser[]; sakelar: NamaSakelar[] }[] = [
  { judul: 'Suara', geser: ['musik', 'efek', 'voice'], sakelar: ['kejutan', 'subtitle', 'penunjukSuara'] },
  { judul: 'Tampilan', geser: ['teks', 'pandang', 'kepekaan', 'guncangan', 'kilatan'], sakelar: ['ketajamanOtomatis', 'gore', 'petunjuk'] },
];
/** Tombol yang tidak boleh dipakai: Ctrl + W menutup tab, dan Esc selalu membuka menu. */
const TERLARANG = /^(Control|Meta|Escape|F\d|Digit|Numpad\d|Enter)/;

/** Pengaturan kenyamanan. Setiap perubahan langsung berlaku dan tersimpan di browser ini. */
export class LayarPengaturan {
  onUbah: () => void = () => {};
  onTutup: () => void = () => {};
  private readonly isi = el('div', { class: 'lembar' });
  readonly unsur = el('div', { class: 'menu pengaturan', role: 'dialog', 'aria-label': 'Pengaturan', hidden: true }, this.isi);
  private menunggu: NamaTombol | null = null;
  private pesan = '';

  constructor(private readonly aturan: Pengaturan) {
    // Didengar lebih dulu daripada permainan, supaya tombol yang sedang dipilih tidak ikut dipakai.
    addEventListener('keydown', (e) => {
      if (this.unsur.hidden) return;
      if (this.menunggu) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.code === 'Escape') this.batal('');
        else this.pasang(e.code);
      } else if (e.code === 'Escape') this.tutup();
    }, true);
    this.unsur.addEventListener('mousedown', (e) => {
      if (!this.menunggu) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.pasang(`Mouse${e.button}`);
    }, true);
    this.unsur.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get terbuka(): boolean {
    return !this.unsur.hidden;
  }

  buka(): void {
    this.pesan = '';
    this.unsur.hidden = false;
    this.gambar();
  }

  tutup(): void {
    if (this.unsur.hidden) return;
    this.menunggu = null;
    this.unsur.hidden = true;
    this.onTutup();
  }

  private batal(pesan: string): void {
    this.menunggu = null;
    this.pesan = pesan;
    this.gambar();
  }

  /** Tombol yang sudah dipakai ditukar, jadi tidak ada fungsi yang kehilangan tombol. */
  private pasang(kode: string): void {
    const nama = this.menunggu!;
    if (TERLARANG.test(kode)) {
      this.pesan = `${namaKode(kode)} tidak bisa dipakai. Pilih tombol lain.`;
      return this.gambar();
    }
    const t = this.aturan.tombol;
    const lain = (Object.keys(t) as NamaTombol[]).find((n) => n !== nama && t[n] === kode);
    if (lain) t[lain] = t[nama];
    t[nama] = kode;
    this.onUbah();
    this.batal(lain ? `Ditukar dengan "${KETERANGAN_TOMBOL[lain]}".` : '');
  }

  private geser(n: NamaGeser): HTMLElement {
    const { nama, min, maks, langkah, satuan } = GESER[n];
    const teks = () => (satuan === 'derajat' ? `${this.aturan[n]}°` : `${Math.round(this.aturan[n] * 100)}%`);
    const nilai = el('output', {}, teks());
    const batang = el('input', { type: 'range', id: `atur-${n}`, min: String(min), max: String(maks), step: String(langkah), value: String(this.aturan[n]) });
    batang.addEventListener('input', () => {
      this.aturan[n] = Number(batang.value);
      nilai.textContent = teks();
      this.onUbah();
    });
    return el('label', { class: 'geser' }, el('span', {}, nama), nilai, batang);
  }

  private sakelar(n: NamaSakelar): HTMLElement {
    const { nama, keterangan } = SAKELAR[n];
    const kotak = el('input', { type: 'checkbox', id: `atur-${n}`, checked: this.aturan[n] });
    kotak.addEventListener('change', () => {
      this.aturan[n] = kotak.checked;
      this.onUbah();
    });
    return el('label', { class: 'pilihan' }, kotak, el('span', {}, nama, el('small', { class: 'redup' }, keterangan)));
  }

  private gambar(): void {
    const t = this.aturan.tombol;
    const gulir = this.unsur.scrollTop;
    this.isi.replaceChildren(
      el('h2', { class: 'penuh' }, 'Pengaturan'),
      ...KELOMPOK.map((k) => el('section', {}, el('h3', {}, k.judul), ...k.geser.map((n) => this.geser(n)), ...k.sakelar.map((n) => this.sakelar(n)))),
      el('section', { class: 'penuh' },
        el('h3', {}, 'Tombol'),
        el('p', { class: this.menunggu || this.pesan ? 'pilih-tombol' : 'redup', role: 'status' }, this.pesan || (this.menunggu ? 'Tekan tombol atau klik mouse yang baru. Esc untuk batal.' : 'Klik sebuah tombol untuk menggantinya.')),
        el('div', { class: 'para-tombol' }, ...(Object.keys(TOMBOL) as NamaTombol[]).map((n) =>
          el('button', {
            type: 'button', class: `ganti-tombol ${this.menunggu === n ? 'dipilih' : ''}`, 'data-tombol': n,
            click: () => {
              this.menunggu = n;
              this.pesan = '';
              this.gambar();
            },
          }, el('span', {}, KETERANGAN_TOMBOL[n]), el('kbd', {}, this.menunggu === n ? '…' : namaKode(t[n]))))),
      ),
      el('div', { class: 'sebaris penuh' },
        tombol('Selesai', () => this.tutup(), { utama: true, id: 'tutup-pengaturan' }),
        tombol('Kembalikan semua ke awal', () => {
          Object.assign(this.aturan, PENGATURAN_AWAL, { tombol: Object.assign(t, TOMBOL) });
          this.onUbah();
          this.batal('');
        }),
      ),
    );
    this.unsur.scrollTop = gulir;
  }
}
