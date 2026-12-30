import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Markas } from '../../bersama/simpanan';
import { dataPotongan, type IdBangunan, type IdSantai } from '../../data/markas';
import type { KejadianOlah } from '../dunia/olahan';
import type { AksiTim } from '../jaringan/simulasi';
import { AltarJiwa } from './altar-jiwa';
import { BukuArsip } from './buku-arsip';
import type { Halaman, Pemotret } from './halaman';
import { Lapak } from './lapak';
import { layarArena, layarKedai } from './layar-santai';
import { MejaKerja } from './meja-kerja';
import { MejaPeta } from './meja-peta';
import { PapanHasil } from './papan-hasil';
import { pasRancangan } from './pas-layar';
import { el } from './unsur';

type LayarLembar = Extract<IdSantai, 'arena' | 'kedai'>;
type LayarBenda = IdBangunan | 'pedagang';
export type JenisLayar = LayarBenda | LayarLembar;

export interface Konteks {
  tim: KeadaanTim;
  markas: Markas;
  id: number;
  host: boolean;
  anggota: readonly Anggota[];
  lakukan: (a: AksiTim) => void;
}

const berupaBenda = (j: JenisLayar): j is LayarBenda => j in HALAMAN;
/** Bangunan yang layarnya berupa bendanya sendiri. */
const HALAMAN: Record<LayarBenda, (tutup: () => void, olah: (k: KejadianOlah) => void) => Halaman> = {
  mejaPeta: (tutup) => new MejaPeta(tutup),
  arsip: (tutup) => new BukuArsip(tutup),
  dapur: (tutup, olah) => new MejaKerja('dapur', tutup, olah),
  alkimia: (tutup, olah) => new MejaKerja('alkimia', tutup, olah),
  bengkel: (tutup, olah) => new MejaKerja('bengkel', tutup, olah),
  altarJiwa: (tutup, olah) => new AltarJiwa(tutup, olah),
  gudang: (tutup) => new PapanHasil('gudang', tutup),
  kebun: (tutup) => new PapanHasil('kebun', tutup),
  kandang: (tutup) => new PapanHasil('kandang', tutup),
  pedagang: (tutup, olah) => new Lapak(tutup, olah),
};

/** Satu layar untuk setiap bangunan, kedai, arena, dan Pedagang di dungeon. */
export class LayarMarkas {
  readonly unsur = el('div', { class: 'pilihan-tim layar-markas', hidden: true });
  onAksi: (a: AksiTim) => void = () => {};
  /** Dipanggil setelah layar dibuka atau ditutup, untuk melepas atau mengunci kursor. */
  onTukar: () => void = () => {};
  onChat: () => void = () => {};
  /** Kamera dipindahkan seketika, karena pemain tidak mau menunggu. */
  onLangsung: () => void = () => {};
  potret: Pemotret = () => {};
  /** Yang baru dibuat atau dibeli, supaya terlihat di bangunannya. */
  olah: (k: KejadianOlah) => void = () => {};
  private jenis: JenisLayar | null = null;
  private konteks: Konteks | null = null;
  private halaman: Halaman | null = null;
  /** Selama kamera masih mendekat, isinya belum tampil. */
  private menunggu = 0;

  constructor() {
    addEventListener('keydown', (e) => {
      if (!this.terbuka || e.repeat || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (this.menunggu && e.code === 'KeyE') this.tampilkanSekarang();
        else this.tutup();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        this.onChat();
      }
    }, { capture: true });
    this.unsur.addEventListener('pointerdown', () => this.menunggu && this.tampilkanSekarang());
    addEventListener('resize', () => this.halaman && pasRancangan(this.halaman.unsur));
  }

  get terbuka(): boolean {
    return this.jenis !== null;
  }

  get kini(): JenisLayar | null {
    return this.jenis;
  }

  /** `jeda` adalah lama kamera mendekat, dalam detik. */
  buka(jenis: JenisLayar, jeda = 0): void {
    this.jenis = jenis;
    if (jenis === 'kedai') this.onAksi({ a: 'kedai', lakukan: 'ikut' });
    this.unsur.hidden = false;
    this.halaman = berupaBenda(jenis) ? HALAMAN[jenis](() => this.tutup(), (k) => this.olah(k)) : null;
    this.unsur.classList.toggle('benda', !!this.halaman);
    this.unsur.classList.toggle('mendekat', jeda > 0);
    this.unsur.replaceChildren();
    if (jeda > 0) this.menunggu = window.setTimeout(() => this.isiSetelahDekat(), jeda * 1000);
    else this.tampilkan(true);
    this.onTukar();
  }

  /** Dipanggil setiap bingkai sebelum dunia digambar. */
  gerak(dt: number): void {
    if (!this.menunggu) this.halaman?.gerak?.(dt, this.potret);
  }

  private isiSetelahDekat(): void {
    clearTimeout(this.menunggu);
    this.menunggu = 0;
    this.unsur.classList.remove('mendekat');
    this.tampilkan(true);
  }

  private tampilkanSekarang(): void {
    this.onLangsung();
    this.isiSetelahDekat();
  }

  tutup(kabari = true): void {
    if (!this.jenis) return;
    if (kabari && this.jenis === 'kedai') this.onAksi({ a: 'kedai', lakukan: 'pergi' });
    if (kabari && this.jenis === 'arena') this.onAksi({ a: 'duel', lakukan: 'pergi' });
    this.jenis = null;
    this.halaman = null;
    clearTimeout(this.menunggu);
    this.menunggu = 0;
    this.unsur.hidden = true;
    this.unsur.replaceChildren();
    this.onTukar();
  }

  atur(k: Konteks | null): void {
    this.konteks = k;
    if (!this.jenis) return;
    // Layar bangunan ditutup sendiri saat tim berpindah tempat atau duelnya dimulai.
    const cocok = k && (this.jenis === 'pedagang' ? k.tim.tempat.jenis === 'dungeon' && k.tim.babak === 'dungeon' : k.tim.tempat.jenis === 'markas');
    if (!cocok || (this.jenis === 'arena' && k.tim.santai.duel.babak !== 'pilih')) this.tutup(false);
    else this.tampilkan(false);
  }

  private tampilkan(baru: boolean): void {
    const k = this.konteks;
    const { jenis } = this;
    if (!k || !jenis || this.menunggu) return;
    if (this.halaman) {
      const { halaman } = this;
      halaman.atur(k);
      if (!halaman.unsur.isConnected) {
        halaman.unsur.classList.add('buka');
        this.unsur.replaceChildren(halaman.unsur);
        pasRancangan(halaman.unsur);
        halaman.unsur.querySelector<HTMLButtonElement>('.tutup')?.focus({ preventScroll: true });
      }
      return;
    }
    // Isinya diganti utuh, jadi letak gulir dan fokus dikembalikan sesudahnya.
    const { scrollTop } = this.unsur;
    const lama = [...this.unsur.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    if (berupaBenda(jenis)) return;
    const isi = this.isi(jenis, k);
    if (baru) isi.classList.add('buka');
    this.unsur.replaceChildren(isi);
    this.unsur.scrollTop = scrollTop;
    if (baru) this.unsur.querySelector<HTMLButtonElement>('.tutup')?.focus();
    else if (lama >= 0) [...this.unsur.querySelectorAll('button')][lama]?.focus();
  }

  /** Kedai dan Arena tetap berupa lembar, karena isinya permainan. */
  private isi(jenis: LayarLembar, k: Konteks): HTMLElement {
    const badan = jenis === 'arena' ? layarArena : layarKedai;
    return el('section', { class: `babak lembar markas ${jenis}` },
      el('header', {},
        el('h2', {}, dataPotongan(jenis).nama),
        el('button', { type: 'button', class: 'tombol kecil tutup', click: () => this.tutup() }, el('kbd', {}, 'E'), ' Tutup'),
      ),
      ...badan(k),
    );
  }
}
