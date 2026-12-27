import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { batasUpgrade, biayaTingkat, bisaBuat, cukup, hargaUpgrade, kapasitas, type Markas } from '../../bersama/simpanan';
import { dataBekal, ID_BEKAL, type IdBekal } from '../../data/bekal';
import {
  BANGUNAN, dataPotongan, ID_UPGRADE, IKAN_JADI_MAKANAN, MAKAN_BERSAMA, TINGKAT_MAKS, UPGRADE, type IdBangunan, type IdPotongan, type IdSantai,
} from '../../data/markas';
import { hargaPedagang } from '../jaringan/ekspedisi';
import type { AksiTim } from '../jaringan/simulasi';
import { bilangan, biaya, daftarBahan, teksBahan } from './biaya';
import { BukuArsip } from './buku-arsip';
import type { Halaman, Pemotret } from './halaman';
import { ikonBekal } from './ikon';
import { layarArena, layarKedai } from './layar-santai';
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
const HALAMAN: Partial<Record<JenisLayar, (tutup: () => void) => Halaman>> = {
  mejaPeta: (tutup) => new MejaPeta(tutup),
  arsip: (tutup) => new BukuArsip(tutup),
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
    this.halaman = HALAMAN[jenis]?.(() => this.tutup()) ?? null;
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
      case 'altarJiwa': return altar(k);
      case 'dapur': return [...dapur(k), resep('dapur', k)];
      case 'alkimia':
      case 'bengkel': return [resep(jenis, k)];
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

function resep(di: IdBangunan, { markas: m, lakukan }: Konteks): HTMLElement {
  return el('ul', { class: 'para-resep' }, ...ID_BEKAL.filter((b) => dataBekal(b).buat.di === di).map((b: IdBekal) => {
    const d = dataBekal(b);
    const buka = bisaBuat(m, b);
    return el('li', { class: buka ? '' : 'terkunci', 'data-resep': b }, ikonBekal(b),
      el('span', { class: 'isi-resep' }, el('b', {}, d.nama, el('span', { class: 'redup' }, ` punya ${m.bekal[b] ?? 0}`)), el('small', {}, d.efek), buka ? biaya(m, d.resep) : el('span', { class: 'redup kecil' }, `Butuh tingkat ${d.buat.tingkat}`)),
      ...(buka ? [1, 5].map((n) => tombol(`Buat ${n}`, () => lakukan({ a: 'racik', id: b, banyak: n }), { kecil: true, bisa: cukup(m, d.resep, n) })) : []),
    );
  }));
}

function dapur({ markas: m, lakukan }: Konteks): HTMLElement[] {
  const nyawa = MAKAN_BERSAMA.nyawa[m.bangunan.dapur]!;
  const persen = Math.round(nyawa * 100);
  const sudah = m.makan >= nyawa;
  return [el('div', { class: 'dua-kolom' },
    el('section', {}, el('h3', {}, 'Makan bersama'), el('p', {}, sudah ? `Tim sudah kenyang. Nyawa +${Math.round(m.makan * 100)}% di ekspedisi berikutnya.` : `Nyawa seluruh tim +${persen}% di ekspedisi berikutnya.`),
      el('div', { class: 'sebaris' }, tombol('Makan bersama', () => lakukan({ a: 'makan' }), { bisa: !sudah && cukup(m, MAKAN_BERSAMA.biaya) }), biaya(m, MAKAN_BERSAMA.biaya))),
    el('section', {}, el('h3', {}, 'Ikan'), el('p', {}, m.ikan ? `Ada ${m.ikan} ikan dari kolam.` : 'Belum ada ikan. Memancinglah di kolam.'),
      el('div', { class: 'sebaris' }, tombol('Masak satu ikan', () => lakukan({ a: 'masakIkan' }), { bisa: m.ikan > 0 && m.bahan.makanan + IKAN_JADI_MAKANAN <= kapasitas(m) }), el('span', { class: 'redup' }, `Menjadi ${IKAN_JADI_MAKANAN} bahan makanan`))),
  )];
}

function altar({ markas: m, lakukan }: Konteks): HTMLElement[] {
  return [
    el('p', { class: 'redup' }, 'Upgrade dibeli dengan Jiwa dan berlaku untuk seluruh tim.'),
    el('ul', { class: 'para-resep' }, ...ID_UPGRADE.map((u) => {
      const { nama, efek, maks } = UPGRADE[u];
      const kini = m.upgrade[u];
      const harga = hargaUpgrade(u, kini + 1);
      const batas = batasUpgrade(m, u);
      return el('li', {}, el('span', { class: 'tingkat-jiwa', 'aria-label': `Tingkat ${kini} dari ${maks}` }, `${kini}/${maks}`),
        el('span', { class: 'isi-resep' }, el('b', {}, nama), el('small', {}, `${efek} per tingkat`)),
        kini >= maks ? el('span', { class: 'redup' }, 'Penuh') : kini >= batas ? el('span', { class: 'redup kecil' }, 'Butuh Altar Jiwa tingkat berikutnya') : tombol(`${bilangan(harga)} Jiwa`, () => lakukan({ a: 'upgrade', id: u }), { kecil: true, bisa: m.jiwa >= harga }));
    })),
  ];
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
