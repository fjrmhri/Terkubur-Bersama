import { wilayahTertinggi } from '../../bersama/dungeon';
import { maksAnomali } from '../../bersama/peta';
import { pilihHost } from '../../bersama/pesan';
import { bisaDikutuk, levelDariXp } from '../../bersama/simpanan';
import { dataBekal, ID_BEKAL, type IdBekal } from '../../data/bekal';
import { bosAsli, dataBos } from '../../data/bos';
import { KUTUKAN, TINGKAT_KUTUKAN, type TingkatKutukan } from '../../data/kutukan';
import { WILAYAH, type NomorWilayah } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import { BarisTingkat, isiUlang, PapanNama, type Halaman } from './halaman';
import { ikonBekal } from './ikon';
import type { Konteks } from './layar-markas';
import { gambarPeta, LETAK_WILAYAH } from './peta-kulit';
import { kalimat } from './uraian';
import { el, tombol } from './unsur';

const SEMUA_WILAYAH = Object.keys(WILAYAH).map(Number) as NomorWilayah[];
const persen = (n: number) => `${Math.round(n * 100)}%`;
/** Letak bidak di perkemahan dan di tujuan, dalam persen dari lembar peta, menurut tempat duduk pemainnya. */
const BARIS_KEMAH = [-4.6, -1.5, 1.6, 4.7];
const BARIS_TUJUAN = [[-6.5, 9], [-2.2, 11], [2.2, 11], [6.5, 9]] as const;

export function teksKutukan(wilayah: NomorWilayah, t: TingkatKutukan): string {
  if (!t) return wilayah < 5 ? 'Bos aslinya sudah mati. Yang menunggu di ujung hanya sisanya, dan ia memberi Serpihan Jantung.' : 'Raja bangkit lagi, tetapi jantungnya sudah hancur. Ia hanya memberi Serpihan Jantung.';
  return `Nyawa monster +${persen(KUTUKAN.nyawa * t)}, damage monster +${persen(KUTUKAN.damage * t)}, bahan +${persen(KUTUKAN.bahan * t)}, dan sampai ${maksAnomali(wilayah, t)} anomali per dungeon. ${dataBos(bosAsli(wilayah)).nama} kembali dengan Jantung utuh.`;
}

/** Peta kulit di atas meja: memilih tujuan, mengisi tas, dan berangkat. */
export class MejaPeta implements Halaman {
  readonly unsur: HTMLElement;
  private readonly papan: PapanNama;
  private readonly tingkat = new BarisTingkat('mejaPeta');
  private readonly lembar = el('canvas', { 'aria-hidden': 'true' });
  private readonly wilayah = el('div', { class: 'para-wilayah' });
  private readonly bidak = new Map<number, HTMLElement>();
  private readonly peta = el('div', { class: 'peta-kulit' });
  private readonly keterangan = el('div', { class: 'keterangan-wilayah', role: 'status' });
  private readonly kutukan = el('section', { class: 'kutukan' });
  private readonly regu = el('ul', { class: 'anggota regu-peta' });
  private readonly tas = el('div', { class: 'isi-tas' });
  private readonly guna = el('p', { class: 'guna-bekal' });
  private readonly cap = el('div', { class: 'cap-berangkat' });
  private konteks!: Konteks;
  private tertinggi = 0;
  private sorot: NomorWilayah | null = null;

  constructor(tutup: () => void) {
    this.papan = new PapanNama('mejaPeta', tutup);
    this.peta.append(this.lembar, this.wilayah, this.keterangan, this.cap);
    this.unsur = el('section', { class: 'layar-benda meja-peta', 'aria-label': 'Meja Peta' }, this.papan.unsur,
      el('div', { class: 'atas-meja' },
        el('div', { class: 'sisi-peta' }, this.peta, this.kutukan, this.regu),
        el('aside', { class: 'tas' }, this.tas, this.guna)),
      this.tingkat.unsur);
  }

  atur(k: Konteks): void {
    this.konteks = k;
    this.papan.atur(k);
    this.tingkat.atur(k);
    const tertinggi = wilayahTertinggi(k.markas);
    if (tertinggi !== this.tertinggi) gambarPeta(this.lembar, (this.tertinggi = tertinggi));
    this.aturWilayah();
    this.aturBidak();
    this.aturKutukan();
    this.aturTas();
    this.aturCap();
  }

  private aturWilayah(): void {
    const { tim, host, lakukan } = this.konteks;
    isiUlang(this.wilayah, ...SEMUA_WILAYAH.map((n) => {
      const buka = n <= this.tertinggi;
      const [x, y] = LETAK_WILAYAH[n];
      const sorot = (ke: NomorWilayah | null) => () => {
        this.sorot = ke;
        this.aturKeterangan();
      };
      // Tetap bisa difokus walau terkunci, supaya syarat membukanya bisa dibaca.
      return el('button', {
        type: 'button', class: `wilayah ${buka ? '' : 'terkunci'} ${tim.tujuan === n ? 'dipilih' : ''}`, style: `left:${x}%;top:${y}%`, 'aria-disabled': String(!buka || !host), 'aria-pressed': String(tim.tujuan === n), 'data-wilayah': String(n),
        click: () => buka && host && lakukan({ a: 'tujuan', wilayah: n }), pointerenter: sorot(n), pointerleave: sorot(null), focus: sorot(n), blur: sorot(null),
      }, el('span', { class: 'nama-wilayah' }, WILAYAH[n].nama, el('small', {}, buka ? teksLevel(n) : 'Terkunci')));
    }));
    this.aturKeterangan();
  }

  private aturKeterangan(): void {
    const { tim, host } = this.konteks;
    const n = this.sorot ?? tim.tujuan;
    const w = WILAYAH[n];
    const buka = n <= this.tertinggi;
    this.keterangan.replaceChildren(
      el('b', {}, n === tim.tujuan ? `Tujuan: ${w.nama}` : w.nama),
      el('span', {}, buka ? `${w.suasana}. ${teksLevel(n)}.` : `Kalahkan bos ${WILAYAH[(n - 1) as NomorWilayah].nama} untuk membuka wilayah ini.`),
      ...(!host ? [el('small', {}, 'Tujuan dipilih oleh host.')] : []));
  }

  /** Bidak yang siap berjalan ke tujuan. Host selalu menunggu di sana. */
  private aturBidak(): void {
    const { tim, anggota, markas: m } = this.konteks;
    const idHost = pilihHost(anggota);
    for (const [id, b] of this.bidak) if (!anggota.some((a) => a.id === id)) {
      b.remove();
      this.bidak.delete(id);
    }
    for (const a of anggota) {
      let b = this.bidak.get(a.id);
      if (!b) {
        b = el('span', { class: 'bidak', style: `--warna:${WARNA_PEMAIN[a.tempat]}`, 'aria-hidden': 'true' }, el('i', {}));
        this.bidak.set(a.id, b);
        this.peta.append(b);
      }
      const maju = a.id === idHost || tim.siap.includes(a.id);
      const [x, y] = LETAK_WILAYAH[maju ? tim.tujuan : 0];
      const [dx, dy] = maju ? BARIS_TUJUAN[a.tempat]! : [BARIS_KEMAH[a.tempat]!, 7];
      b.style.left = `${x + dx}%`;
      b.style.top = `${y + dy}%`;
    }
    isiUlang(this.regu, ...anggota.map((a) => {
      const lv = levelDariXp(m.anggota[tim.pemain[a.id]?.nama ?? '']?.xp ?? 0);
      const siap = a.id === idHost ? 'Host' : tim.siap.includes(a.id) ? 'Siap' : 'Belum siap';
      return el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` }, el('span', { class: 'api' }), el('span', { class: 'nama' }, a.nama, el('small', { class: 'redup' }, `Level ${lv.level} · ${lv.sisa}/${lv.butuh} XP`)), el('span', { class: siap === 'Siap' ? 'tanda-siap' : 'redup' }, siap));
    }));
  }

  private aturKutukan(): void {
    const { tim, markas: m, host, lakukan } = this.konteks;
    this.kutukan.hidden = !bisaDikutuk(m);
    if (this.kutukan.hidden) return;
    isiUlang(this.kutukan, el('h3', {}, 'Tingkat Kutukan'),
      el('div', { class: 'sama' }, ...TINGKAT_KUTUKAN.map((t) =>
        el('button', { type: 'button', class: `tombol kecil ${tim.kutukan === t ? 'dipilih' : ''}`, disabled: !host, 'aria-pressed': String(tim.kutukan === t), 'data-kutukan': String(t), click: () => lakukan({ a: 'kutukan', tingkat: t }) }, t ? String(t) : 'Tanpa'))),
      el('p', { class: 'redup' }, teksKutukan(tim.tujuan, tim.kutukan)));
  }

  private aturTas(): void {
    const { tim, markas: m, id, lakukan } = this.konteks;
    const { bekal } = tim.pemain[id]!;
    const penuh = !bekal.includes(null);
    const ada = ID_BEKAL.filter((b) => m.bekal[b]);
    const jelaskan = (b: IdBekal | null) => () => this.jelaskan(b);
    const dengar = (b: IdBekal) => ({ pointerenter: jelaskan(b), pointerleave: jelaskan(null), focus: jelaskan(b), blur: jelaskan(null) });
    isiUlang(this.tas,
      el('h3', {}, 'Tasmu', el('small', { class: 'redup' }, `${bekal.filter((b) => b).length} dari ${bekal.length} slot`)),
      el('ol', { class: 'slot-tas' }, ...bekal.map((b, i) => el('li', {}, el('kbd', {}, String((i + 1) % 10)),
        b ? el('button', { type: 'button', class: 'isi-slot', title: 'Kembalikan ke gudang', click: () => lakukan({ a: 'turunkan', slot: i }), ...dengar(b) }, ikonBekal(b), dataBekal(b).nama) : el('span', { class: 'redup' }, 'Kosong')))),
      el('h3', {}, 'Rak bekal', penuh && el('small', { class: 'redup' }, 'tas penuh')),
      ada.length
        ? el('ul', { class: 'rak-bekal' }, ...ada.map((b) => el('li', {}, el('button', { type: 'button', class: 'botol-bekal', disabled: penuh, 'data-bekal': b, click: () => lakukan({ a: 'muat', id: b }), ...dengar(b) }, ikonBekal(b), el('b', {}, `×${m.bekal[b]}`), el('span', {}, dataBekal(b).nama)))))
        : el('p', { class: 'redup' }, 'Kosong. Buat bekal di dapur, Meja Alkimia, atau Bengkel Perkakas.'));
    if (!this.guna.textContent) this.jelaskan(null);
  }

  private jelaskan(b: IdBekal | null): void {
    this.guna.replaceChildren(...(b ? [el('b', {}, dataBekal(b).nama), ` ${kalimat(dataBekal(b).efek)}`] : ['Klik bekal di rak untuk membawanya, atau klik isi tas untuk mengembalikannya. Isi tas hilang kalau seluruh tim gugur.']));
  }

  private aturCap(): void {
    const { tim, id, host, anggota, lakukan } = this.konteks;
    const idHost = pilihHost(anggota);
    const belum = anggota.filter((a) => a.id !== idHost && !tim.siap.includes(a.id));
    const siap = tim.siap.includes(id);
    const tekan = host
      ? tombol('Berangkat', () => lakukan({ a: 'berangkat' }), { bisa: !belum.length, id: 'berangkat' })
      : tombol(siap ? 'Batal siap' : 'Siap', () => lakukan({ a: 'siap' }), { id: 'siap-berangkat' });
    tekan.className = `cap-lilin ${!host && !siap ? 'belum' : ''}`;
    if (host) tekan.setAttribute('aria-label', `Berangkat ke ${WILAYAH[tim.tujuan].nama}`);
    isiUlang(this.cap, el('p', { role: 'status' }, belum.length ? `Menunggu ${belum.map((a) => a.nama).join(', ')} siap.` : host ? '' : 'Semua siap. Menunggu host berangkat.'), tekan);
  }
}

function teksLevel(n: NomorWilayah): string {
  const [a, b] = WILAYAH[n].level;
  return a === b ? `Level ${a}` : `Level ${a} sampai ${b}`;
}
