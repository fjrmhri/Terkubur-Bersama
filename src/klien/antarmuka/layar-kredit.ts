import lisensiRapier from '../../../aset/lisensi/rapier.txt?url&no-inline';
import lisensiThree from '../../../aset/lisensi/three.txt?url&no-inline';
import lisensiAlegreya from '../../../aset/huruf/OFL-alegreya-sans.txt?url&no-inline';
import lisensiImFell from '../../../aset/huruf/OFL-im-fell-english.txt?url&no-inline';
import { KREDIT, PEMBUAT, type IdLisensi } from '../../data/kredit';
import { el, tombol } from './unsur';

const NASKAH: Record<IdLisensi, string> = { three: lisensiThree, rapier: lisensiRapier, alegreyaSans: lisensiAlegreya, imFell: lisensiImFell };

/** Pembuat, huruf, dan pustaka yang dipakai, beserta naskah lisensinya. */
export class LayarKredit {
  private readonly tutupTombol = tombol('Tutup', () => this.tutup(), { utama: true, id: 'tutup-kredit' });
  readonly unsur = el('div', { class: 'menu kredit', role: 'dialog', 'aria-label': 'Kredit', hidden: true },
    el('div', { class: 'lembar' },
      el('h2', { class: 'penuh' }, 'Kredit'),
      el('p', { class: 'penuh' }, `Permainan dibuat oleh ${PEMBUAT}. Ruangan, monster, senjata, musik, dan semua bunyi dibentuk langsung oleh kodenya, tanpa model atau rekaman dari luar.`),
      ...KREDIT.map((k) => el('section', {},
        el('h3', {}, k.judul),
        ...k.isi.map((i) => el('div', { class: 'karya' },
          el('strong', {}, i.nama),
          el('span', {}, `${i.guna}, oleh ${i.pembuat}`),
          el('a', { href: NASKAH[i.naskah], target: '_blank', rel: 'noopener' }, `Lisensi ${i.lisensi}`),
        )),
      )),
      el('div', { class: 'sebaris penuh' }, this.tutupTombol),
    ),
  );

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.tutup();
    }, true);
  }

  buka(): void {
    this.unsur.hidden = false;
    this.tutupTombol.focus();
  }

  tutup(): void {
    this.unsur.hidden = true;
  }
}
