import type { Anggota } from '../../bersama/pesan';
import { VOLUME } from '../../data/suara';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { StatusHost } from '../jaringan/sesi';
import type { PotretPemain } from '../jaringan/simulasi';
import type { ModeBicara } from '../suara/mikrofon';
import { pilihanMode } from './layar-lobi';
import { Telinga } from './telinga';
import { el } from './unsur';

const TUTS: [string, string][] = [
  ['W A S D', 'Bergerak'],
  ['Shift', 'Berlari'],
  ['C', 'Jongkok atau berdiri'],
  ['Spasi', 'Melompat'],
  ['F', 'Menghindar'],
  ['V', 'Tahan untuk bicara, di mode tekan'],
  ['T', 'Chat'],
  ['Esc', 'Membuka menu ini'],
];

/** HUD dan menu selama berada di ruangan. */
export class LayarMain {
  readonly unsur: HTMLElement;
  readonly tempatObrolan = el('div');
  onLanjut: () => void = () => {};
  onMode: (m: ModeBicara) => void = () => {};
  onBisukan: (id: number) => void = () => {};
  onKeluar: () => void = () => {};
  private readonly telinga = new Telinga();
  private readonly teman = el('ul', { class: 'anggota teman' });
  private readonly barisTeman = new Map<number, HTMLElement>();
  private readonly mik = el('p', { class: 'mik' });
  private readonly luka = el('div', { class: 'luka' });
  /** Browser hanya mengunci kursor setelah pemain mengeklik, jadi yang dimulai host perlu diajak dulu. */
  private readonly ajakan = el('button', { type: 'button', class: 'ajakan', id: 'ajakan', click: () => this.onLanjut() }, 'Permainan dimulai. Klik untuk bangun.');
  private readonly menu: HTMLElement;
  private readonly tempatMode = el('div');
  private readonly daftarBisu = el('ul', { class: 'anggota' });

  constructor() {
    this.telinga.svg.classList.add('telinga');
    this.menu = el('div', { class: 'menu', role: 'dialog', 'aria-label': 'Menu' },
      el('div', { class: 'lembar' },
        el('h2', { class: 'penuh' }, 'Ruangan uji'),
        el('section', {}, el('dl', { class: 'tuts' }, ...TUTS.flatMap(([t, f]) => [el('dt', {}, t), el('dd', {}, f)]))),
        el('section', {}, this.tempatMode, this.daftarBisu),
        el('div', { class: 'sebaris penuh' },
          el('button', { type: 'button', class: 'tombol utama', id: 'lanjut', click: () => this.onLanjut() }, 'Lanjutkan'),
          el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
        ),
      ),
    );
    this.unsur = el('main', { class: 'layar main' }, this.luka, el('div', { class: 'bidik' }), this.teman, this.telinga.svg, this.mik, this.tempatObrolan, this.menu, this.ajakan);
    this.ajakan.hidden = true;
  }

  aturMenu(terbuka: boolean): void {
    this.menu.hidden = !terbuka;
    this.ajakan.hidden = true;
  }

  ajak(): void {
    this.menu.hidden = true;
    this.ajakan.hidden = false;
  }

  aturMode(mode: ModeBicara): void {
    this.tempatMode.replaceChildren(pilihanMode('mode-menu', mode, (m) => this.onMode(m)));
  }

  perbaruiAnggota(anggota: readonly Anggota[], idSaya: number, bisu: (id: number) => boolean): void {
    const lain = anggota.filter((a) => a.id !== idSaya);
    this.barisTeman.clear();
    this.teman.replaceChildren(
      ...lain.map((a) => {
        const li = el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama));
        this.barisTeman.set(a.id, li);
        return li;
      }),
    );
    this.daftarBisu.replaceChildren(
      ...lain.map((a) =>
        el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` },
          el('span', { class: 'sebaris' }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama)),
          el('button', { type: 'button', class: 'tombol kecil', click: () => this.onBisukan(a.id) }, bisu(a.id) ? 'Bunyikan' : 'Bisukan'),
        ),
      ),
    );
  }

  aturMikrofon(keadaan: { ada: boolean; terbuka: boolean; mode: ModeBicara }): void {
    this.mik.textContent = !keadaan.ada ? 'Tanpa mikrofon' : keadaan.mode === 'tekan' ? 'V' : '';
    this.mik.classList.toggle('nyala', keadaan.ada && keadaan.terbuka);
  }

  gerak(dt: number, jarakSuara: number, pemain: readonly PotretPemain[]): void {
    this.telinga.atur(jarakSuara, dt);
    for (const [id, baris] of this.barisTeman) {
      const p = pemain.find((q) => q.id === id);
      baris.classList.toggle('bicara', (p?.volume ?? 0) >= VOLUME.ambang);
      baris.classList.toggle('redup', !p);
    }
  }

  terpukul(): void {
    this.luka.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
  }
}

export function teksStatus(terputus: boolean, status: StatusHost): string {
  if (terputus) return 'Sambungan ke server putus. Menyambung lagi…';
  if (status === 'menyambung') return 'Menyambung ke host…';
  if (status === 'gagal') return 'Koneksi langsung ke host gagal. Jaringanmu atau jaringan host mungkin memblokirnya. Coba jaringan lain.';
  return '';
}
