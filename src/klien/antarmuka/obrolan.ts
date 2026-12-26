import { BATAS_TEKS } from '../../data/jaringan';
import { el } from './unsur';

const LAMA_TAMPIL = 9_000;
const MAKS_BARIS = 60;

/** Chat teks. Unsur yang sama dipindahkan dari lobi ke layar permainan. */
export class Obrolan {
  readonly unsur: HTMLElement;
  onKirim: (teks: string) => void = () => {};
  onSelesai: () => void = () => {};
  private readonly daftar = el('ul', { 'aria-live': 'polite' });
  private readonly masukan = el('input', { type: 'text', maxlength: String(BATAS_TEKS.chat), placeholder: 'Tulis pesan, lalu Enter', 'aria-label': 'Pesan chat', autocomplete: 'off' });

  constructor() {
    const form = el('form', {
      submit: (e: Event) => {
        e.preventDefault();
        const teks = this.masukan.value.trim();
        this.masukan.value = '';
        if (teks) this.onKirim(teks);
        this.tutup();
      },
    }, this.masukan);
    this.masukan.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.tutup();
    });
    this.unsur = el('div', { class: 'obrolan' }, this.daftar, form);
  }

  get mengetik(): boolean {
    return this.unsur.classList.contains('mengetik');
  }

  buka(): void {
    this.unsur.classList.add('mengetik');
    this.masukan.focus();
  }

  tutup(): void {
    if (!this.mengetik) return;
    this.unsur.classList.remove('mengetik');
    this.masukan.blur();
    this.onSelesai();
  }

  tambah(nama: string | null, teks: string, warna = ''): void {
    const pengirim = nama === null ? null : el('b', warna ? { style: `--warna:${warna}` } : {}, `${nama}: `);
    const baris = el('li', { class: nama === null ? 'redup' : '' }, pengirim, teks);
    this.daftar.append(baris);
    while (this.daftar.childElementCount > MAKS_BARIS) this.daftar.firstElementChild!.remove();
    this.daftar.scrollTop = this.daftar.scrollHeight;
    setTimeout(() => baris.classList.add('lama'), LAMA_TAMPIL);
  }

  kosongkan(): void {
    this.daftar.replaceChildren();
  }
}
