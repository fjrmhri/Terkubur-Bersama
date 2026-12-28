import { SEPEREMPAT, tempelKisi, type Bangunan, type Potongan } from '../../bersama/bangun';
import type { Markas } from '../../bersama/simpanan';
import type { Titik3 } from '../../bersama/suara';
import { namaKode, type NamaTombol } from '../../data/kontrol';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { BANGUN, BANGUNAN, dataHiasan, dataPotongan, golongan, ID_BANGUNAN, ID_HIASAN, ID_SANTAI, ID_STRUKTUR, SANTAI, type IdBangunan, type IdHiasan, type IdPotongan } from '../../data/markas';
import type { AksiMarkas } from '../jaringan/markas';
import { bilangan } from './biaya';
import { titikBidik } from './bidik-markas';
import type { Pemotret } from './halaman';
import { pasRancangan } from './pas-layar';
import { el } from './unsur';

const KATEGORI: readonly { nama: string; isi: readonly IdPotongan[] }[] = [
  { nama: 'Struktur', isi: ID_STRUKTUR },
  { nama: 'Bangunan', isi: ID_BANGUNAN },
  { nama: 'Tempat santai', isi: ID_SANTAI },
  { nama: 'Hiasan', isi: ID_HIASAN },
];
/** Potongan dalam satu halaman daftar. */
const BARIS = 10;
const SUDUT_GAMBAR = -0.62;
/** Ukuran buku beserta tepi, pita, dan ibu jarinya, dalam rem. */
const UKURAN_BUKU = { lebar: 31, tinggi: 30.5 };
const FUNGSI = Object.fromEntries([...Object.entries(BANGUNAN), ...Object.entries(SANTAI)].map(([id, d]) => [id, `${d.fungsi}.`])) as Partial<Record<IdPotongan, string>>;
/** Putaran hiasan setiap kali tombolnya ditekan, dalam langkah 1/24 lingkaran. */
const PUTAR_HIASAN = 2;

/** Pilihan potongan selama mode bangun. Kursor tetap terkunci, jadi semuanya memakai tombol. */
export class ModeBangun {
  readonly unsur = el('section', { class: 'mode-bangun', hidden: true, 'aria-label': 'Mode bangun' });
  onAksi: (a: AksiMarkas) => void = () => {};
  private kategori = 0;
  private readonly pilihan = KATEGORI.map(() => 0);
  private lantai = 0;
  private putar = 0;
  private markas: Markas | null = null;
  private sasaran: Potongan | null = null;
  private rancangan: Potongan | null = null;
  private readonly gambar = el('canvas', { width: '300', height: '190', 'aria-hidden': 'true' });
  private tergambar = '';

  constructor(private readonly tombol: Record<NamaTombol, string>) {
    addEventListener('resize', () => this.paskan());
  }

  get terbuka(): boolean {
    return !this.unsur.hidden;
  }

  atur(markas: Markas | null): void {
    this.markas = markas;
    if (!markas) this.unsur.hidden = true;
    if (this.terbuka) this.tampilkan();
  }

  tukar(): void {
    this.unsur.hidden = this.terbuka || !this.markas;
    if (this.terbuka) this.tampilkan();
  }

  private get daftar(): readonly IdPotongan[] {
    return KATEGORI[this.kategori]!.isi.filter((j) => golongan(j) !== 'hiasan' || !dataHiasan(j as IdHiasan).hadiah || this.markas?.hiasan.includes(j as IdHiasan));
  }

  private get jenis(): IdPotongan {
    return this.daftar[Math.min(this.pilihan[this.kategori]!, this.daftar.length - 1)]!;
  }

  geser(arah: number): void {
    const n = this.daftar.length;
    this.pilihan[this.kategori] = (this.pilihan[this.kategori]! + arah + n) % n;
    this.tampilkan();
  }

  /** Menangani tombol selama mode ini terbuka. Mengembalikan false untuk tombol yang bukan miliknya. */
  tekan(kode: string): boolean {
    if (!this.terbuka) return false;
    const t = this.tombol;
    const angka = /^Digit(\d)$/.exec(kode);
    if (angka) {
      const n = (Number(angka[1]) + 9) % 10;
      if (n < this.daftar.length) this.pilihan[this.kategori] = n;
    } else if (kode === t.jurus) this.kategori = (this.kategori + 1) % KATEGORI.length;
    else if (kode === t.hindar) this.lantai = (this.lantai + 1) % (BANGUN.lantaiMaks + 1);
    else if (kode === t.putar) this.putar = (this.putar + (golongan(this.jenis) === 'hiasan' ? PUTAR_HIASAN : SEPEREMPAT)) % BANGUN.putaran;
    else if (kode === t.serang) this.taruh();
    else if (kode === t.tahan) {
      if (this.sasaran) this.onAksi({ a: 'bongkar', n: this.sasaran.n });
    } else return false;
    this.tampilkan();
    return true;
  }

  /** Menghitung letak rancangan dari bidikan. Mengembalikan juga alasan kalau tidak bisa ditaruh. */
  bidik(mata: Titik3, arah: Titik3, bangunan: Bangunan, sasaran: Potongan | null): { p: Potongan; alasan: string | null } {
    this.sasaran = sasaran;
    const { jenis } = this;
    const letak = tempelKisi(jenis, titikBidik(mata, arah, this.lantai), this.lantai, this.putar);
    const lama = golongan(jenis) === 'bangunan' || golongan(jenis) === 'santai' ? bangunan.cari(jenis) : undefined;
    const p: Potongan = { ...letak, jenis, n: lama?.n ?? bangunan.nomorBaru(), isi: lama?.isi ?? 0 };
    this.rancangan = p;
    return { p, alasan: bangunan.tolak(p, this.markas!) };
  }

  private taruh(): void {
    const r = this.rancangan;
    if (r) this.onAksi({ a: 'rancang', jenis: r.jenis, x: r.x, z: r.z, lantai: this.lantai, putar: r.putar });
  }

  /** Menggambar rancangan di halaman kanan. Hanya sekali setiap kali pilihannya berganti. */
  gerak(potret: Pemotret): void {
    if (!this.terbuka || !this.markas) return;
    const { jenis } = this;
    const tingkat = Math.max(1, golongan(jenis) === 'bangunan' ? this.markas.bangunan[jenis as IdBangunan] : 1);
    const kunci = `${jenis}:${tingkat}`;
    if (kunci === this.tergambar) return;
    this.tergambar = kunci;
    potret(this.gambar, { potongan: jenis, tingkat }, SUDUT_GAMBAR);
  }

  /** Dikecilkan kalau teksnya besar atau jendelanya kecil, supaya titik bidik tetap bebas. */
  private paskan(): void {
    const buku = this.unsur.querySelector<HTMLElement>('.buku-rancangan');
    if (buku) pasRancangan(buku, { lebar: innerWidth / 2 - 45, tinggi: innerHeight - 20 }, UKURAN_BUKU, 1);
  }

  private tampilkan(): void {
    const m = this.markas!;
    const { jenis, daftar } = this;
    const t = (n: NamaTombol) => el('kbd', {}, namaKode(this.tombol[n]));
    const sudahAda = golongan(jenis) === 'bangunan' && m.bangunan[jenis as IdBangunan] > 0;
    const kini = daftar.indexOf(jenis);
    const awal = Math.floor(kini / BARIS) * BARIS;
    const { nama, biaya: harga } = dataPotongan(jenis);
    this.unsur.replaceChildren(
      el('div', { class: 'buku-rancangan' },
        el('p', { class: 'para-kategori' }, t('jurus'), ...KATEGORI.map((k, i) => el('span', { class: i === this.kategori ? 'dipilih' : '' }, k.nama))),
        el('div', { class: 'lembar-daftar' },
          el('ul', { class: 'para-potongan' }, ...daftar.slice(awal, awal + BARIS).map((j, i) => el('li', { class: j === jenis ? 'dipilih' : '' }, awal + i < 10 ? el('kbd', {}, String((awal + i + 1) % 10)) : el('span', {}), dataPotongan(j).nama))),
          daftar.length > BARIS && el('p', { class: 'letak-daftar' }, `Gulir untuk memilih, ${kini + 1} dari ${daftar.length}`)),
        el('div', { class: 'lembar-gambar' }, this.gambar, el('h3', {}, nama),
          el('p', {}, sudahAda ? 'Sudah berdiri. Menaruhnya di tempat lain akan memindahkannya.' : FUNGSI[jenis] ?? ''),
          !sudahAda && el('ul', { class: 'biaya-potongan' }, ...BAHAN.filter((b) => harga[b]).map((b) => el('li', { class: m.bahan[b] < harga[b]! ? 'kurang' : '' }, el('b', {}, `${harga[b]} ${NAMA_BAHAN[b]}`), ` (punya ${bilangan(m.bahan[b])})`)))),
        el('i', { class: 'ibu-jari', 'aria-hidden': 'true' })),
      el('p', { class: 'bantuan-bangun' },
        ...([['serang', 'taruh'], ['tahan', 'bongkar'], ['putar', 'putar'], ['hindar', `lantai ${this.lantai + 1}`], ['interaksi', 'tahan untuk mengisi bahan'], ['bangun', 'selesai']] as const).map(([n, teks]) => el('span', {}, t(n), teks))),
    );
    this.paskan();
  }
}
