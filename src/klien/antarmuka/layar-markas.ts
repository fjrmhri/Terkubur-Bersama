import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { biayaTingkat, cukup, kapasitas, type Markas } from '../../bersama/simpanan';
import { dataBekal, ID_BEKAL } from '../../data/bekal';
import {
  BANGUNAN, dataPotongan, TINGKAT_MAKS, type IdBangunan, type IdPotongan, type IdSantai,
} from '../../data/markas';
import { hargaPedagang } from '../jaringan/ekspedisi';
import type { KejadianOlah } from '../dunia/olahan';
import type { AksiTim } from '../jaringan/simulasi';
import { bilangan, biaya, daftarBahan, teksBahan } from './biaya';
import { AltarJiwa } from './altar-jiwa';
import { BukuArsip } from './buku-arsip';
import type { Halaman, Pemotret } from './halaman';
import { ikonBekal } from './ikon';
import { layarArena, layarKedai } from './layar-santai';
import { MejaKerja } from './meja-kerja';
import { MejaPeta } from './meja-peta';
import { el, tombol } from './unsur';

export type JenisLayar = IdBangunan | Extract<IdSantai, 'arena' | 'kedai'> | 'pedagang';

export interface Konteks {
  tim: KeadaanTim;
  markas: Markas;
  id: number;
  host: boolean;
  anggota: readonly Anggota[];
  lakukan: (a: AksiTim) => void;
}

/** Bangunan yang layarnya berupa bendanya sendiri. */
const HALAMAN: Partial<Record<JenisLayar, (tutup: () => void, olah: (k: KejadianOlah) => void) => Halaman>> = {
  mejaPeta: (tutup) => new MejaPeta(tutup),
  arsip: (tutup) => new BukuArsip(tutup),
  dapur: (tutup, olah) => new MejaKerja('dapur', tutup, olah),
  alkimia: (tutup, olah) => new MejaKerja('alkimia', tutup, olah),
  bengkel: (tutup, olah) => new MejaKerja('bengkel', tutup, olah),
  altarJiwa: (tutup, olah) => new AltarJiwa(tutup, olah),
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
    this.halaman = HALAMAN[jenis]?.(() => this.tutup(), (k) => this.olah(k)) ?? null;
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
        halaman.unsur.querySelector<HTMLButtonElement>('.tutup')?.focus({ preventScroll: true });
      }
      return;
    }
    // Isinya diganti utuh, jadi letak gulir dan fokus dikembalikan sesudahnya.
    const { scrollTop } = this.unsur;
    const lama = [...this.unsur.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    const isi = this.isi(jenis, k);
    if (baru) isi.classList.add('buka');
    this.unsur.replaceChildren(isi);
    this.unsur.scrollTop = scrollTop;
    if (baru) this.unsur.querySelector<HTMLButtonElement>('.tutup')?.focus();
    else if (lama >= 0) [...this.unsur.querySelectorAll('button')][lama]?.focus();
  }

  private isi(jenis: JenisLayar, k: Konteks): HTMLElement {
    const { markas: m } = k;
    const nama = jenis === 'pedagang' ? 'Pedagang' : dataPotongan(jenis as IdPotongan).nama;
    const tingkat = jenis in BANGUNAN ? m.bangunan[jenis as IdBangunan] : 0;
    return el('section', { class: `babak lembar markas ${jenis}` },
      el('header', {},
        el('h2', {}, nama, tingkat > 0 && el('small', {}, `Tingkat ${tingkat}`)),
        el('button', { type: 'button', class: 'tombol kecil tutup', click: () => this.tutup() }, el('kbd', {}, 'E'), ' Tutup'),
      ),
      jenis !== 'kedai' && jenis !== 'arena' && jenis !== 'pedagang' && daftarBahan(m),
      ...this.badan(jenis, k),
      jenis in BANGUNAN && kaki(jenis as IdBangunan, k),
    );
  }

  private badan(jenis: JenisLayar, k: Konteks): (HTMLElement | false)[] {
    switch (jenis) {
      case 'arena': return layarArena(k);
      case 'kedai': return layarKedai(k);
      case 'pedagang': return pedagang(k);
      case 'gudang': return [el('p', {}, `Setiap bahan bisa disimpan sampai ${bilangan(kapasitas(k.markas))}. Kelebihannya hilang saat tim pulang.`)];
      default: return [el('p', {}, `${dataPotongan(jenis).nama} memberi ${BANGUNAN[jenis].tingkat[k.markas.bangunan[jenis] - 1]} setiap kali ekspedisi selesai.`)];
    }
  }
}

/** Keterangan tingkat dan tombol menaikkannya. */
function kaki(id: IdBangunan, { markas: m, lakukan }: Konteks): HTMLElement {
  const kini = m.bangunan[id];
  const data = BANGUNAN[id];
  const daftar = el('ol', { class: 'para-tingkat' }, ...data.tingkat.map((t, i) => el('li', { class: i < kini ? 'aktif' : '' }, t)));
  if (kini >= TINGKAT_MAKS) return el('footer', {}, daftar, el('p', { class: 'redup' }, 'Sudah di tingkat tertinggi.'));
  const harga = biayaTingkat(id, kini + 1);
  return el('footer', {}, daftar, el('div', { class: 'sebaris' }, tombol(`Naikkan ke tingkat ${kini + 1}`, () => lakukan({ a: 'tingkat', id }), { bisa: cukup(m, harga), id: 'naik-tingkat' }), biaya(m, harga)));
}

function pedagang({ tim, id, lakukan }: Konteks): HTMLElement[] {
  const e = tim.ekspedisi!;
  const penuh = !tim.pemain[id]!.bekal.includes(null);
  return [
    el('p', {}, 'Bekal ditukar dengan bahan yang terkumpul di ekspedisi ini.'),
    el('p', { class: 'redup' }, `Terkumpul: ${teksBahan(e.hasil) || 'belum ada bahan'}.${penuh ? ' Slot bekalmu penuh.' : ''}`),
    el('ul', { class: 'para-resep' }, ...ID_BEKAL.map((b) => {
      const harga = hargaPedagang(b);
      const bisa = !penuh && Object.entries(harga).every(([n, v]) => (e.hasil[n as keyof typeof harga] ?? 0) >= v);
      return el('li', {}, ikonBekal(b), el('span', { class: 'isi-resep' }, el('b', {}, dataBekal(b).nama), el('small', {}, dataBekal(b).efek)), el('span', { class: 'redup' }, teksBahan(harga)), tombol('Tukar', () => lakukan({ a: 'beli', id: b }), { kecil: true, bisa }));
    })),
  ];
}
