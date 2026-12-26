import type { Anggota } from '../../bersama/pesan';
import { PULANG, type KeadaanTim } from '../../bersama/perlengkapan';
import { cabangBerikut, simpulKini } from '../../bersama/tempat';
import { kartuTersedia } from '../../bersama/tawaran-kartu';
import { kartuTimAktif } from '../../bersama/tanda';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { dataKartu, NAMA_JENIS_KARTU, type IdKartu } from '../../data/kartu';
import { LOKASI } from '../../data/lokasi';
import { DATA_JENIS, dataSenjata, RARITY } from '../../data/senjata';
import { NAMA_TANDA, WARNA_TANDA } from '../../data/tanda';
import { WILAYAH } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { AksiTim } from '../jaringan/simulasi';
import { ikonTanda } from './ikon';
import { gambarPeta, isiCabang } from './peta';
import { el } from './unsur';

const JUDUL_AKHIR = { pulang: 'Tim pulang', tamat: 'Ekspedisi selesai' } as const;

function teksKartu(id: IdKartu): string {
  const k = dataKartu(id);
  const untuk = k.senjata ? `: ${k.senjata.map((j) => DATA_JENIS[j].nama.toLowerCase()).join(' atau ')}` : '';
  return `${NAMA_JENIS_KARTU[k.jenis]}${untuk}`;
}

/** Pilihan di antara dungeon: kartu, cabang peta, dan hasil. Juga panel tim dan peta yang bisa dibuka kapan saja. */
export class LayarEkspedisi {
  readonly unsur = el('div', { class: 'pilihan-tim', hidden: true });
  readonly panel = el('aside', { class: 'panel-tim lembar', hidden: true, 'aria-label': 'Tim, tanda, dan kartu' });
  readonly petaKini = el('aside', { class: 'peta-kini lembar', hidden: true, 'aria-label': 'Peta cabang' });
  onAksi: (a: AksiTim) => void = () => {};
  onUlang: () => void = () => {};
  onKeluar: () => void = () => {};
  onChat: () => void = () => {};
  private readonly sisa = el('span', { class: 'sisa-waktu' });
  private tim: KeadaanTim | null = null;
  private anggota: readonly Anggota[] = [];
  private id = 0;
  private pilihan: (() => void)[] = [];
  private babak = '';

  constructor() {
    addEventListener('keydown', (e) => {
      if (this.unsur.hidden || e.repeat || e.target instanceof HTMLInputElement) return;
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (n) this.pilihan[Number(n[1]) - 1]?.();
      else if (e.code === 'KeyT') {
        e.preventDefault();
        this.onChat();
      }
    });
  }

  get terbuka(): boolean {
    return !this.unsur.hidden;
  }

  atur(tim: KeadaanTim, id: number, anggota: readonly Anggota[], host: boolean): void {
    this.tim = tim;
    this.id = id;
    this.anggota = anggota;
    this.pilihan = [];
    const buka = tim.babak !== 'dungeon' && !!tim.ekspedisi;
    this.unsur.hidden = !buka;
    if (!this.panel.hidden) this.isiPanel();
    if (!this.petaKini.hidden) this.isiPeta();
    if (buka) {
      const isi = tim.babak === 'kartu' ? this.kartu() : tim.babak === 'peta' ? this.peta() : this.hasil(host);
      if (this.babak !== tim.babak) isi.classList.add('buka');
      this.unsur.replaceChildren(isi);
      this.tampilkanPanel(false);
      this.petaKini.hidden = true;
    }
    this.babak = tim.babak;
  }

  gerak(waktu: number): void {
    const e = this.tim?.ekspedisi;
    if (this.unsur.hidden || !e || this.babak === 'hasil') return;
    const teks = `${Math.max(0, Math.ceil((e.batas - waktu) / 1000))} detik`;
    if (this.sisa.textContent !== teks) this.sisa.textContent = teks;
  }

  tampilkanPanel(buka: boolean): void {
    if (this.panel.hidden === !buka) return;
    this.panel.hidden = !buka || !this.tim;
    if (!this.panel.hidden) this.isiPanel();
  }

  tukarPeta(): void {
    this.petaKini.hidden = !this.petaKini.hidden || !this.tim?.ekspedisi;
    if (!this.petaKini.hidden) this.isiPeta();
  }

  private nama(id: number): string {
    return this.anggota.find((a) => a.id === id)?.nama ?? '';
  }

  private tanda(id: number): HTMLElement {
    const a = this.anggota.find((b) => b.id === id);
    return el('span', { class: 'suara', style: `--warna:${WARNA_PEMAIN[a?.tempat ?? 0]}` }, el('span', { class: 'api' }), a?.nama ?? '');
  }

  private kartu(): HTMLElement {
    const e = this.tim!.ekspedisi!;
    const dipilih = e.pilihan[this.id];
    const tersedia = kartuTersedia(e, this.id);
    const tawaran = e.tawaran[this.id] ?? [];
    const belum = Object.keys(this.tim!.pemain).map(Number).filter((i) => !e.pilihan[i] && kartuTersedia(e, i).length);
    const kartu = tawaran.map((id, i) => {
      const k = dataKartu(id);
      const bisa = !dipilih && tersedia.includes(id);
      const teman = k.tim && !tersedia.includes(id) && dipilih !== id;
      const pilih = () => {
        if (bisa) this.onAksi({ a: 'kartu', id });
      };
      this.pilihan.push(pilih);
      return el('button', {
        type: 'button', class: `kartu ${k.tim ? 'rantai' : ''} jenis-${k.jenis} ${dipilih === id ? 'dipilih' : ''}`, style: `--tanda:${WARNA_TANDA[k.tanda]};--urut:${i}`, disabled: !bisa, 'data-kartu': id, click: pilih,
      },
        el('kbd', {}, String(i + 1)),
        el('span', { class: 'cap-tanda' }, ikonTanda(k.tanda)),
        el('strong', {}, k.nama),
        el('span', { class: 'redup' }, teksKartu(id)),
        el('span', { class: 'efek' }, k.efek),
        el('span', { class: 'kaki' }, `Tanda ${NAMA_TANDA[k.tanda]}`, el('b', {}, k.tim ? 'Tim' : 'Pribadi')),
        teman && el('span', { class: 'sudah' }, 'Sudah dipilih temanmu'),
      );
    });
    return el('section', { class: 'babak' },
      el('header', {}, el('h2', {}, 'Pilih satu kartu'), el('p', { class: 'redup' }, 'Berlaku sampai ekspedisi berakhir. ', this.sisa)),
      el('div', { class: 'jejer-kartu' }, ...kartu),
      el('p', { class: 'tunggu', role: 'status' }, dipilih ? (belum.length ? `Menunggu ${belum.map((i) => this.nama(i)).join(', ')}` : '') : 'Klik kartu atau tekan angkanya.'),
    );
  }

  private peta(): HTMLElement {
    const tim = this.tim!;
    const e = tim.ekspedisi!;
    const milik = e.suara[this.id];
    const suara = (ke: number) => Object.entries(e.suara).filter(([, s]) => s === ke).map(([i]) => this.tanda(Number(i)));
    const tombol = (ke: number, kelas: string, ...isi: Node[]) => {
      const pilih = () => this.onAksi({ a: 'suara', ke });
      this.pilihan.push(pilih);
      const nomor = this.pilihan.length;
      return el('button', { type: 'button', class: `cabang ${kelas} ${milik === ke ? 'dipilih' : ''}`, 'data-cabang': String(ke), 'aria-pressed': String(milik === ke), click: pilih },
        el('kbd', {}, String(nomor)), ...isi, el('span', { class: 'para-suara' }, ...suara(ke)));
    };
    const bahan = BAHAN.filter((b) => e.hasil[b]).map((b) => `${e.hasil[b]} ${NAMA_BAHAN[b]}`).join(', ') || 'belum ada bahan';
    return el('section', { class: 'babak' },
      el('header', {}, el('h2', {}, WILAYAH[e.wilayah].nama), el('p', { class: 'redup' }, 'Suara terbanyak menang. ', this.sisa)),
      gambarPeta(tim),
      el('div', { class: 'jejer-cabang' },
        ...cabangBerikut(tim).map((s) => tombol(s.nomor, s.jenis, isiCabang(s))),
        tombol(PULANG, 'pulang', el('div', { class: 'isi-cabang' }, el('h3', {}, 'Pulang'), el('p', { class: 'kecil' }, `Akhiri ekspedisi dan bawa pulang ${bahan}.`))),
      ),
    );
  }

  private hasil(host: boolean): HTMLElement {
    const e = this.tim!.ekspedisi!;
    const bahan = BAHAN.filter((b) => e.hasil[b]);
    return el('section', { class: 'babak hasil lembar' },
      el('h2', {}, JUDUL_AKHIR[e.akhir ?? 'pulang']),
      el('p', { class: 'redup' }, `${WILAYAH[e.wilayah].nama}, ${e.lapis} dungeon selesai`),
      el('dl', { class: 'angka' },
        ...bahan.flatMap((b) => [el('dt', {}, NAMA_BAHAN[b]), el('dd', {}, String(e.hasil[b]))]),
        el('dt', {}, 'XP'), el('dd', {}, String(e.xp)),
        el('dt', {}, 'Jiwa'), el('dd', {}, String(e.jiwa)),
      ),
      host
        ? el('button', { type: 'button', class: 'tombol utama', id: 'ulang', click: () => this.onUlang() }, 'Mulai ekspedisi baru')
        : el('p', { class: 'redup', role: 'status' }, 'Menunggu host memulai ekspedisi baru.'),
      el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
    );
  }

  private isiPeta(): void {
    const tim = this.tim!;
    const kini = simpulKini(tim)!;
    this.petaKini.replaceChildren(
      el('h2', {}, WILAYAH[tim.ekspedisi!.wilayah].nama),
      gambarPeta(tim),
      el('p', {}, `Sekarang di ${LOKASI[kini.jenis].nama}. Setelah ini:`),
      el('div', { class: 'jejer-cabang' }, ...cabangBerikut(tim).map((s) => el('div', { class: 'cabang' }, isiCabang(s)))),
    );
  }

  private isiPanel(): void {
    const tim = this.tim!;
    const e = tim.ekspedisi;
    const daftarKartu = (id: readonly IdKartu[]) => el('ul', { class: 'daftar-kartu' }, ...id.map((k) => el('li', {}, ikonTanda(dataKartu(k).tanda), el('b', {}, dataKartu(k).nama), el('span', { class: 'redup' }, dataKartu(k).efek))));
    this.panel.replaceChildren(
      ...Object.entries(tim.pemain).map(([i, b]) => {
        const s = b.senjata;
        return el('section', {},
          this.tanda(Number(i)),
          s ? el('p', { class: 'baris-tanda' }, ikonTanda(s.tanda), el('span', { style: `color:${RARITY[s.rarity].warna}` }, dataSenjata(s.id).nama), el('span', { class: 'redup' }, `level ${s.level}`)) : el('p', { class: 'redup' }, 'Belum memilih senjata'),
          b.kartu.length ? daftarKartu(b.kartu) : null,
        );
      }),
      ...(e ? [
        kartuTimAktif(tim).length ? el('section', {}, el('h3', {}, 'Kartu tim'), daftarKartu(kartuTimAktif(tim))) : null,
        el('section', {}, el('h3', {}, 'Terkumpul'), el('p', {}, BAHAN.filter((b) => e.hasil[b]).map((b) => `${e.hasil[b]} ${NAMA_BAHAN[b]}`).join(', ') || 'Belum ada'), el('p', { class: 'redup' }, `${e.xp} XP, ${e.jiwa} Jiwa`)),
      ].filter((n) => n !== null) : []),
    );
  }
}
