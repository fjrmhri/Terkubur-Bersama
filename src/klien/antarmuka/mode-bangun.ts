import { SEPEREMPAT, tempelKisi, totalIsi, type Bangunan, type Potongan } from '../../bersama/bangun';
import type { Markas } from '../../bersama/simpanan';
import type { Titik3 } from '../../bersama/suara';
import { namaKode, type NamaTombol } from '../../data/kontrol';
import { BANGUN, dataHiasan, dataPotongan, golongan, ID_BANGUNAN, ID_HIASAN, ID_SANTAI, ID_STRUKTUR, type IdHiasan, type IdPotongan } from '../../data/markas';
import type { AksiMarkas } from '../jaringan/markas';
import { biaya } from './biaya';
import { titikBidik } from './bidik-markas';
import { el } from './unsur';

const KATEGORI: readonly { nama: string; isi: readonly IdPotongan[] }[] = [
  { nama: 'Struktur', isi: ID_STRUKTUR },
  { nama: 'Bangunan', isi: ID_BANGUNAN },
  { nama: 'Tempat santai', isi: ID_SANTAI },
  { nama: 'Hiasan', isi: ID_HIASAN },
];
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

  constructor(private readonly tombol: Record<NamaTombol, string>) {}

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

  private tampilkan(): void {
    const m = this.markas!;
    const { jenis, daftar } = this;
    const t = (n: NamaTombol) => el('kbd', {}, namaKode(this.tombol[n]));
    const sudahAda = golongan(jenis) === 'bangunan' && m.bangunan[jenis as never] > 0;
    this.unsur.replaceChildren(
      el('p', { class: 'para-kategori' }, t('jurus'), ...KATEGORI.map((k, i) => el('span', { class: i === this.kategori ? 'dipilih' : '' }, k.nama))),
      el('ul', { class: 'para-potongan' }, ...daftar.map((j, i) => el('li', { class: j === jenis ? 'dipilih' : '' }, i < 10 ? el('kbd', {}, String((i + 1) % 10)) : null, dataPotongan(j).nama))),
      el('p', { class: 'biaya-potongan' }, sudahAda ? 'Sudah berdiri. Menaruhnya di tempat lain akan memindahkannya.' : el('span', {}, `${totalIsi(jenis)} bahan: `, biaya(m, dataPotongan(jenis).biaya))),
      el('p', { class: 'bantuan-bangun' },
        t('serang'), 'taruh rancangan', t('tahan'), 'bongkar', t('putar'), 'putar', t('hindar'), `lantai ${this.lantai + 1}`, t('interaksi'), 'tahan untuk mengisi bahan', t('bangun'), 'selesai'),
    );
  }
}
