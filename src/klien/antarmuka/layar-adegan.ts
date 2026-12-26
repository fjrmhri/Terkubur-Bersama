import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Anggota } from '../../bersama/pesan';
import { simpulKini } from '../../bersama/tempat';
import { LAMA_ADEGAN, narasiAdegan } from '../../data/adegan';
import { dataBos } from '../../data/bos';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import { adalahCerita, gambarCerita } from './cerita';
import { el } from './unsur';

/** Nama bos muncul setelah gerakan khasnya. */
const NAMA_BOS_DI = 4.4;

/** Lapisan cutscene: cerita di perkamen, narasi, nama bos, dan tombol lewati. */
export class LayarAdegan {
  onLewati: () => void = () => {};
  private readonly kanvas = el('canvas', { class: 'cerita', 'aria-hidden': 'true' });
  private readonly narasi = el('p', { class: 'narasi', role: 'status' });
  private readonly bos = el('div', { class: 'nama-bos' });
  private readonly setuju = el('span', {});
  private readonly lewati = el('button', { type: 'button', class: 'lewati', id: 'lewati', click: () => this.onLewati() }, el('kbd', {}, 'Spasi'), this.setuju);
  readonly unsur = el('section', { class: 'adegan', hidden: true, 'aria-label': 'Cutscene' }, this.kanvas, this.bos, this.narasi, this.lewati);
  private tim: KeadaanTim | null = null;
  private warna: string[] = [];

  constructor() {
    addEventListener('keydown', (e) => {
      if (this.unsur.hidden || e.code !== 'Space' || e.repeat || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      this.onLewati();
    });
  }

  /** Cerita menutupi seluruh dunia, jadi dunia tidak perlu digambar. */
  get menutupi(): boolean {
    const a = this.tim?.adegan;
    return !!a && adalahCerita(a.jenis) && a.jenis !== 'kalah';
  }

  atur(tim: KeadaanTim | null, id: number, anggota: readonly Anggota[]): void {
    this.tim = tim;
    const a = tim?.adegan;
    this.unsur.hidden = !a;
    if (!a) return;
    this.warna = anggota.map((p) => WARNA_PEMAIN[p.tempat % WARNA_PEMAIN.length]!);
    this.kanvas.hidden = !adalahCerita(a.jenis);
    this.unsur.classList.toggle('tiga-dimensi', !adalahCerita(a.jenis));
    const banyak = Math.max(1, anggota.length);
    const sudah = a.lewati.includes(id);
    this.setuju.textContent = banyak === 1 ? 'Lewati' : `${sudah ? 'Menunggu temanmu' : 'Lewati'} (${a.lewati.length}/${banyak})`;
    this.lewati.classList.toggle('sudah', sudah);
  }

  gerak(waktu: number): void {
    const a = this.tim?.adegan;
    if (!a) return;
    const t = Math.min(LAMA_ADEGAN[a.jenis], Math.max(0, (waktu - a.mulai) / 1000));
    if (!this.kanvas.hidden) gambarCerita(this.kanvas, a.jenis, a.wilayah, t, this.warna);
    const teks = narasiAdegan(a.jenis, a.wilayah).findLast((n) => n.di <= t)?.teks ?? '';
    if (this.narasi.textContent !== teks) {
      this.narasi.textContent = teks;
      if (teks) this.narasi.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    }
    const jenis = a.jenis === 'bos' && t >= NAMA_BOS_DI ? simpulKini(this.tim!)?.bos : null;
    if (this.bos.hidden !== !jenis) {
      this.bos.hidden = !jenis;
      if (jenis) this.bos.replaceChildren(el('strong', {}, dataBos(jenis).nama), el('span', {}, dataBos(jenis).julukan));
    }
  }
}
