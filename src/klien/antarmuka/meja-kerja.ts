import { NAMA_BAHAN, type Bahan } from '../../data/bahan';
import { bisaBuat, cukup, kapasitas, type Markas } from '../../bersama/simpanan';
import { dataBekal, ID_BEKAL, type IdBekal } from '../../data/bekal';
import { BANGUNAN, IKAN_JADI_MAKANAN, MAKAN_BERSAMA } from '../../data/markas';
import { WARNA_BEKAL } from '../../data/tampilan';
import type { KejadianOlah } from '../dunia/olahan';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import { biaya } from './biaya';
import { BarisTingkat, isiUlang, kurangiGerak, PapanNama, type Halaman } from './halaman';
import { ikonBekal } from './ikon';
import type { Konteks } from './layar-markas';
import { kalimat } from './uraian';
import { el, tombol } from './unsur';

export type TempatResep = 'dapur' | 'alkimia' | 'bengkel';
const warnaCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
/** Botol di Meja Alkimia penuh kalau persediaannya sebanyak ini. */
const BOTOL_PENUH = 10;

/** Dapur, Meja Alkimia, dan Bengkel Perkakas: kartu resep di atas, dan bendanya sendiri bekerja di bawahnya. */
export class MejaKerja implements Halaman {
  readonly unsur: HTMLElement;
  private readonly papan: PapanNama;
  private readonly tingkat: BarisTingkat;
  private readonly tali = el('ul', { class: 'tali-resep' });
  private readonly pusat = el('div', { class: 'pusat-olah', 'aria-hidden': 'true' });
  private readonly sisi = el('div', { class: 'perjamuan' });
  private readonly resep: readonly IdBekal[];
  private punya: Partial<Record<IdBekal, number>> | null = null;
  private bahan: Markas['bahan'] | null = null;
  private kenyang = 0;
  private barusanMakan = false;

  constructor(private readonly di: TempatResep, tutup: () => void, private readonly olah: (k: KejadianOlah) => void) {
    this.papan = new PapanNama(di, tutup);
    this.tingkat = new BarisTingkat(di);
    this.resep = ID_BEKAL.filter((b) => dataBekal(b).buat.di === di);
    this.unsur = el('section', { class: `layar-benda meja-kerja ${di}`, 'aria-label': BANGUNAN[di].nama }, this.papan.unsur, el('div', { class: 'badan-kerja' }, this.tali, this.pusat, di === 'dapur' && this.sisi), this.tingkat.unsur);
  }

  atur(k: Konteks): void {
    this.papan.atur(k);
    this.tingkat.atur(k);
    const { bekal, makan, bahan } = k.markas;
    const dulu = this.punya;
    // Bekal yang dikembalikan teman ke rak juga menambah persediaan, tetapi tidak memakai bahan.
    const terpakai = (b: IdBekal) => Object.keys(dataBekal(b).resep).some((n) => bahan[n as Bahan] < (this.bahan?.[n as Bahan] ?? 0));
    this.punya = Object.fromEntries(this.resep.map((b) => [b, bekal[b] ?? 0]));
    isiUlang(this.tali, ...this.resep.map((b, i) => this.kartu(b, i, k)));
    // Yang dibuat teman juga terlihat, karena dibaca dari isi gudangnya.
    if (dulu) for (const b of this.resep) if ((bekal[b] ?? 0) > dulu[b]! && terpakai(b)) this.jadi(b, (bekal[b] ?? 0) - dulu[b]!);
    this.bahan = { ...bahan };
    if (this.di !== 'dapur') return;
    if (dulu && makan > this.kenyang) {
      this.barusanMakan = true;
      this.olah({ jenis: 'makan' });
    }
    this.kenyang = makan;
    this.aturPerjamuan(k);
  }

  private kartu(b: IdBekal, i: number, { markas: m, lakukan }: Konteks): HTMLElement {
    const d = dataBekal(b);
    const buka = bisaBuat(m, b);
    const punya = m.bekal[b] ?? 0;
    return el('li', { class: `kartu-resep ${buka ? '' : 'terkunci'}`, 'data-resep': b, style: `--urut:${i};--cairan:${warnaCss(WARNA_BEKAL[b])};--isi:${Math.min(1, punya / BOTOL_PENUH)}` },
      this.di === 'alkimia' ? el('span', { class: 'botol', 'aria-hidden': 'true' }, el('i', {})) : ikonBekal(b),
      el('b', {}, d.nama, el('small', {}, `Punya ${punya}`)),
      el('p', {}, kalimat(d.efek)),
      buka ? biaya(m, d.resep) : el('span', { class: 'syarat' }, `Butuh ${BANGUNAN[this.di].nama} tingkat ${d.buat.tingkat}.`),
      buka && el('div', { class: 'sebaris' }, ...[1, 5].map((n) => tombol(`Buat ${n}`, () => lakukan({ a: 'racik', id: b, banyak: n }), { kecil: true, bisa: cukup(m, d.resep, n) }))));
  }

  /** Bahannya masuk ke bendanya, lalu hasilnya terbang ke kartunya. */
  private jadi(b: IdBekal, banyak: number): void {
    this.olah({ jenis: 'buat', resep: dataBekal(b).resep, warna: WARNA_BEKAL[b] });
    const kartu = this.tali.querySelector(`[data-resep="${b}"]`);
    if (!kartu || kurangiGerak()) return;
    const [dari, ke, alas] = [this.pusat, kartu, this.unsur.parentElement ?? this.unsur].map((u) => u.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
    const hasil = el('span', { class: 'hasil-olah', 'aria-hidden': 'true' }, ikonBekal(b), `+${banyak}`);
    // Di luar layarnya, supaya letaknya tidak ikut diperkecil bersama isinya.
    (this.unsur.parentElement ?? this.unsur).append(hasil);
    const di = (r: DOMRect, y: number, skala: number) => `translate(${r.left + r.width / 2 - alas.left}px, ${r.top + r.height * y - alas.top}px) translate(-50%, -50%) scale(${skala})`;
    void hasil.animate([
      { transform: di(dari, 0.62, 0.4), opacity: 0 }, { transform: di(dari, 0.3, 1.25), opacity: 1, offset: 0.4 }, { transform: di(dari, 0.26, 1.2), opacity: 1, offset: 0.6 }, { transform: di(ke, 0.3, 0.6), opacity: 0.2 },
    ], { duration: 1_100, delay: 450, fill: 'backwards', easing: 'ease-in-out' }).finished.then(() => hasil.remove(), () => {});
  }

  private aturPerjamuan({ markas: m, anggota, lakukan }: Konteks): void {
    const nyawa = MAKAN_BERSAMA.nyawa[m.bangunan.dapur]!;
    const sudah = m.makan >= nyawa;
    const mangkuk = anggota.map((a, i) => el('li', { class: `mangkuk ${m.makan > 0 ? 'terisi' : ''} ${this.barusanMakan ? 'baru' : ''}`, style: `--warna:${WARNA_PEMAIN[a.tempat]};--urut:${i}` }, el('i', { 'aria-hidden': 'true' }), el('span', {}, a.nama)));
    this.barusanMakan = false;
    isiUlang(this.sisi,
      el('section', { class: 'makan-bersama' },
        el('ul', { class: 'para-mangkuk' }, ...mangkuk),
        el('div', {}, el('h3', {}, 'Makan bersama'), el('p', {}, m.makan > 0 ? `Tim sudah kenyang. Nyawa +${Math.round(m.makan * 100)}% di ekspedisi berikutnya.` : `Nyawa seluruh tim +${Math.round(nyawa * 100)}% di ekspedisi berikutnya.`),
          el('div', { class: 'sebaris' }, tombol('Makan bersama', () => lakukan({ a: 'makan' }), { bisa: !sudah && cukup(m, MAKAN_BERSAMA.biaya) }), biaya(m, MAKAN_BERSAMA.biaya)))),
      el('section', { class: 'ikan' }, el('h3', {}, 'Ikan'), el('p', {}, m.ikan ? `Ada ${m.ikan} ikan dari kolam.` : 'Belum ada ikan. Memancinglah di kolam.'),
        el('div', { class: 'sebaris' }, tombol('Masak satu ikan', () => lakukan({ a: 'masakIkan' }), { bisa: m.ikan > 0 && m.bahan.makanan + IKAN_JADI_MAKANAN <= kapasitas(m) }), el('span', {}, `Menjadi ${IKAN_JADI_MAKANAN} ${NAMA_BAHAN.makanan}`))));
  }
}
