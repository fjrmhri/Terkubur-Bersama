import { DITAHAN, KELOMPOK_TOMBOL, KETERANGAN_TOMBOL, namaKode, TOMBOL, type NamaTombol } from '../../data/kontrol';
import { GESER, PENGATURAN_AWAL, SAKELAR, TAB, type NamaGeser, type NamaSakelar, type NamaTab, type Pengaturan } from '../../data/pengaturan';
import { BATAS_RESOLUSI, GRAFIK, KUNCI_FPS, MUTU, NAMA_MUTU, PILIHAN, type Mutu, type NamaPilihan } from '../../data/tampilan';
import { el, tombol } from './unsur';

const NAMA_TAB = Object.keys(TAB) as NamaTab[];
const persen = (v: number) => `${Math.round(v * 100)}%`;
const ARAH: readonly NamaTombol[] = ['maju', 'kiri', 'mundur', 'kanan'];
/** Tombol yang tidak boleh dipakai: Ctrl + W menutup tab, dan Esc selalu membuka menu. */
const TERLARANG = /^(Control|Meta|Escape|F\d|Digit|Numpad\d|Enter)/;

/** Pengaturan kenyamanan. Setiap perubahan langsung berlaku dan tersimpan di browser ini. */
export class LayarPengaturan {
  onUbah: () => void = () => {};
  onTutup: () => void = () => {};
  /** Permainan memilihkan mutu grafik lagi. */
  onOtomatis: () => void = () => {};
  /** Kunci FPS yang tidak membagi rata kecepatan layar. */
  kurangMulus: (kunci: number) => boolean = () => false;
  private readonly isi = el('div', { class: 'lembar' });
  readonly unsur = el('div', { class: 'menu pengaturan', role: 'dialog', 'aria-label': 'Pengaturan', hidden: true }, this.isi);
  private menunggu: NamaTombol | null = null;
  private tab: NamaTab = 'grafik';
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

  buka(tab: NamaTab = this.tab): void {
    this.tab = tab;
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
    const { nama, satuan, ...batas } = GESER[n];
    return this.batang(n, nama, batas, (v) => (satuan === 'derajat' ? `${v}°` : persen(v)), this.aturan[n], (v) => {
      this.aturan[n] = v;
    });
  }

  private batang(id: string, nama: string, { min, maks, langkah }: { min: number; maks: number; langkah: number }, teks: (v: number) => string, awal: number, ubah: (v: number) => void): HTMLElement {
    const nilai = el('output', {}, teks(awal));
    const batang = el('input', { type: 'range', id: `atur-${id}`, min: String(min), max: String(maks), step: String(langkah), value: String(awal) });
    batang.addEventListener('input', () => {
      ubah(Number(batang.value));
      nilai.textContent = teks(Number(batang.value));
      this.onUbah();
    });
    return el('label', { class: 'geser' }, el('span', {}, nama), nilai, batang);
  }

  /** Beberapa pilihan berjajar, dan hanya satu yang berlaku. */
  private jajaran<T extends string | number>(id: string, nama: string, isi: readonly (readonly [T, string])[], kini: T | null, pilih: (v: T) => void): HTMLElement {
    return el('div', { class: 'jajaran', role: 'radiogroup', 'aria-label': nama, id: `atur-${id}` }, ...isi.map(([v, teks]) =>
      el('button', { type: 'button', class: v === kini ? 'dipilih' : '', role: 'radio', 'aria-checked': String(v === kini), 'data-nilai': String(v), click: () => {
        pilih(v);
        this.onUbah();
        this.gambar();
        this.isi.querySelector<HTMLElement>(`#atur-${id} [data-nilai="${v}"]`)?.focus();
      } }, teks)));
  }

  private pasangMutu(mutu: Mutu): void {
    Object.assign(this.aturan, { mutu, grafik: { ...GRAFIK[mutu] }, mutuOtomatis: false });
  }

  /** Mengubah satu unsur. Kalau hasilnya persis sama dengan salah satu mutu, namanya dipakai lagi. */
  private ubahGrafik(ubah: Partial<Pengaturan['grafik']>): void {
    const a = this.aturan;
    a.grafik = { ...a.grafik, ...ubah };
    a.mutu = MUTU.find((m) => JSON.stringify(GRAFIK[m]) === JSON.stringify(a.grafik)) ?? 'khusus';
    a.mutuOtomatis = false;
  }

  private tabGrafik(): HTMLElement[] {
    const { mutu, grafik, mutuOtomatis, kunciFps } = this.aturan;
    const keterangan = mutuOtomatis ? 'Dipilih otomatis untuk komputer ini' : mutu === 'khusus' ? 'Khusus, sesuai pilihanmu' : 'Dipilih sendiri';
    return [
      el('section', {},
        el('div', { class: 'kelompok-pilihan' }, el('h3', {}, 'Mutu'),
          this.jajaran('mutu', 'Mutu', MUTU.map((m) => [m, NAMA_MUTU[m]] as const), mutu === 'khusus' ? null : mutu, (m) => this.pasangMutu(m)),
          el('small', { class: 'redup' }, keterangan)),
        el('div', { class: 'kelompok-pilihan' }, el('h3', {}, 'Kunci FPS'),
          this.jajaran('kunciFps', 'Kunci FPS', KUNCI_FPS.map((k) => [k, k ? String(k) : 'Layar'] as const), kunciFps as (typeof KUNCI_FPS)[number], (k) => (this.aturan.kunciFps = k)),
          el('small', { class: 'redup' }, this.kurangMulus(kunciFps) ? 'Kurang mulus di layar ini, karena jeda antar gambarnya tidak sama' : kunciFps ? `Paling banyak ${kunciFps} gambar per detik` : 'Mengikuti kecepatan layar')),
        this.batang('resolusi', 'Resolusi', BATAS_RESOLUSI, persen, grafik.resolusi, (v) => {
          this.ubahGrafik({ resolusi: v });
        }),
        this.geser('pandang'),
        this.sakelar('panelFps'),
      ),
      el('section', {},
        ...(Object.keys(PILIHAN) as NamaPilihan[]).map((n) => el('div', { class: 'baris-pilihan' }, el('span', {}, PILIHAN[n].nama), this.jajaran(n, PILIHAN[n].nama, PILIHAN[n].isi, grafik[n], (v) => this.ubahGrafik({ [n]: v })))),
        this.kotak('efekLayar', 'Efek layar', 'Pendaran, sudut gelap, dan cahaya di kabut', grafik.efekLayar, (v) => {
          this.ubahGrafik({ efekLayar: v });
          this.gambar();
        }),
        this.sakelar('ketajamanOtomatis'),
      ),
    ];
  }

  private sakelar(n: NamaSakelar): HTMLElement {
    const { nama, keterangan } = SAKELAR[n];
    return this.kotak(n, nama, keterangan, this.aturan[n], (v) => {
      this.aturan[n] = v;
    });
  }

  private kotak(id: string, nama: string, keterangan: string, awal: boolean, ubah: (v: boolean) => void): HTMLElement {
    const kotak = el('input', { type: 'checkbox', role: 'switch', id: `atur-${id}`, checked: awal });
    kotak.addEventListener('change', () => {
      ubah(kotak.checked);
      this.onUbah();
    });
    return el('label', { class: 'sakelar' }, el('span', {}, nama, el('small', { class: 'redup' }, keterangan)), kotak);
  }

  private tuts(n: NamaTombol): HTMLElement {
    const pilih = this.menunggu === n;
    return el('button', {
      type: 'button', class: `ganti-tombol ${pilih ? 'dipilih' : ''}`, 'data-tombol': n, 'aria-label': `${KETERANGAN_TOMBOL[n]}, ${namaKode(this.aturan.tombol[n])}. Ganti`,
      click: () => {
        this.menunggu = n;
        this.pesan = '';
        this.gambar();
      },
    }, el('kbd', {}, pilih ? '…' : namaKode(this.aturan.tombol[n])));
  }

  private daftarTombol(): HTMLElement[] {
    const pesan = this.pesan || (this.menunggu ? `Tekan tombol baru untuk ${KETERANGAN_TOMBOL[this.menunggu]}. Esc untuk batal.` : 'Klik tombol untuk menggantinya.');
    return [
      el('p', { class: this.menunggu || this.pesan ? 'pilih-tombol' : 'redup', role: 'status' }, pesan),
      el('div', { class: 'para-tombol' }, ...KELOMPOK_TOMBOL.map((k) => el('section', {},
        el('h3', {}, k.nama),
        k.isi.includes('maju') && el('div', { class: 'baris-tombol' }, el('span', {}, 'Jalan'), el('span', { class: 'arah' }, ...ARAH.map((n) => this.tuts(n)))),
        ...k.isi.filter((n) => !ARAH.includes(n)).map((n) => el('div', { class: 'baris-tombol' }, el('span', {}, KETERANGAN_TOMBOL[n], DITAHAN.has(n) && el('small', { class: 'redup' }, ' tahan')), this.tuts(n))),
      ))),
    ];
  }

  /** Mengembalikan isi satu tab saja, supaya pilihan di tab lain tidak ikut hilang. */
  private kembalikan(): void {
    const { geser, sakelar } = TAB[this.tab];
    const awal = PENGATURAN_AWAL;
    if (this.tab === 'tombol') Object.assign(this.aturan.tombol, TOMBOL);
    else Object.assign(this.aturan, Object.fromEntries([...geser, ...sakelar].map((n) => [n, awal[n]])));
    if (this.tab === 'grafik') {
      this.aturan.kunciFps = awal.kunciFps;
      this.onOtomatis();
    }
    this.onUbah();
    this.batal('');
  }

  private pilihTab(n: NamaTab): void {
    this.tab = n;
    this.batal('');
    this.isi.querySelector<HTMLElement>(`#tab-${n}`)?.focus();
  }

  private gambar(): void {
    const { geser, sakelar } = TAB[this.tab];
    this.isi.replaceChildren(
      el('h2', {}, 'Pengaturan'),
      el('div', { class: 'para-tab', role: 'tablist' }, ...NAMA_TAB.map((n, i) => el('button', {
        type: 'button', class: `tab ${n === this.tab ? 'dipilih' : ''}`, id: `tab-${n}`, role: 'tab', 'aria-selected': String(n === this.tab), 'aria-controls': 'isi-tab', tabindex: n === this.tab ? '0' : '-1',
        click: () => this.pilihTab(n),
        keydown: (e: KeyboardEvent) => {
          const geserTab = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
          if (geserTab) this.pilihTab(NAMA_TAB[(i + geserTab + NAMA_TAB.length) % NAMA_TAB.length]!);
        },
      }, TAB[n].nama))),
      el('div', { class: 'isi-tab', 'data-tab': this.tab, id: 'isi-tab', role: 'tabpanel', 'aria-labelledby': `tab-${this.tab}` },
        ...(this.tab === 'tombol' ? this.daftarTombol() : this.tab === 'grafik' ? this.tabGrafik() : [
          el('section', {}, ...geser.map((n) => this.geser(n))),
          el('section', {}, ...sakelar.map((n) => this.sakelar(n))),
        ])),
      el('div', { class: 'kaki-menu' },
        tombol('Kembalikan ke awal', () => this.kembalikan(), { kecil: true, id: 'kembalikan-tab' }),
        tombol('Selesai', () => this.tutup(), { utama: true, id: 'tutup-pengaturan' }),
      ),
    );
  }
}
