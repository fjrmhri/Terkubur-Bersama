import type { Anggota } from '../../bersama/pesan';
import { bisaDiteruskan, type Lanjutan } from '../../bersama/lanjutan';
import { PULANG, type AkhirEkspedisi, type Bawaan, type KeadaanTim } from '../../bersama/perlengkapan';
import { levelDariXp } from '../../bersama/simpanan';
import { cabangBerikut, simpulKini } from '../../bersama/tempat';
import { catatanLucu } from '../../bersama/tingkah';
import { kartuTersedia } from '../../bersama/tawaran-kartu';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { dataArmor } from '../../data/armor';
import { dataBos } from '../../data/bos';
import { dataBekal } from '../../data/bekal';
import { dataKartu, NAMA_JENIS_KARTU, type IdKartu } from '../../data/kartu';
import { LOKASI } from '../../data/lokasi';
import { DATA_JENIS, dataSenjata } from '../../data/senjata';
import { NAMA_TANDA, WARNA_TANDA } from '../../data/tanda';
import { WILAYAH } from '../../data/wilayah';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { AksiTim } from '../jaringan/simulasi';
import { teksBahan } from './biaya';
import { ikonTanda } from './ikon';
import { PanelTim } from './panel-tim';
import { gambarPeta, isiCabang, jejakPeta } from './peta';
import { pasTinggi } from './pas-layar';
import { kalimat } from './uraian';
import { el } from './unsur';

/** Tepi atas dan bawah layar pilihan, dalam piksel. */
const TEPI_PILIHAN = 40;
const JUDUL_AKHIR: Record<AkhirEkspedisi, string> = { pulang: 'Tim pulang', tamat: 'Ekspedisi selesai', gugur: 'Semua gugur', putus: 'Tim terputus' };

function teksKartu(id: IdKartu): string {
  const k = dataKartu(id);
  const untuk = k.senjata ? `: ${k.senjata.map((j) => DATA_JENIS[j].nama.toLowerCase()).join(' atau ')}` : '';
  return `${NAMA_JENIS_KARTU[k.jenis]}${untuk}`;
}

/** Semua yang dibawa seorang pemain, dalam satu baris. */
function teksBawaan(b: Bawaan): string {
  const bekal = new Map<string, number>();
  for (const id of b.bekal) if (id) bekal.set(dataBekal(id).nama, (bekal.get(dataBekal(id).nama) ?? 0) + 1);
  return [
    b.senjata && dataSenjata(b.senjata.id).nama,
    b.armor && dataArmor(b.armor.id).nama,
    b.kartu.length > 0 && `${b.kartu.length} kartu`,
    ...[...bekal].map(([nama, n]) => (n > 1 ? `${n} ${nama}` : nama)),
  ].filter(Boolean).join(', ');
}

/** Pilihan di antara dungeon: kartu, cabang peta, dan hasil. Juga panel tim dan peta yang bisa dibuka kapan saja. */
export class LayarEkspedisi {
  readonly unsur = el('div', { class: 'pilihan-tim', hidden: true });
  private readonly panelTim = new PanelTim();
  readonly panel = this.panelTim.unsur;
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
  /** Tombol akhiri sudah ditekan sekali. */
  private yakin = false;
  /** Host memilih: meneruskan ekspedisi lama, atau mengakhirinya. */
  onLanjutan: (terus: boolean) => void = () => {};
  private bersiap = false;

  constructor() {
    this.panelTim.onAksi = (a) => this.onAksi(a);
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

  /** `bersiap` berarti pintu Ruang Persenjataan masih tertutup. */
  atur(tim: KeadaanTim, id: number, anggota: readonly Anggota[], host: boolean, bersiap: boolean): void {
    this.tim = tim;
    this.bersiap = bersiap;
    this.id = id;
    this.anggota = anggota;
    this.pilihan = [];
    const lanjutan = tim.tempat.jenis === 'markas' ? tim.markas?.lanjutan : null;
    const babak = lanjutan ? 'lanjut' : tim.babak;
    const buka = !!lanjutan || (tim.babak !== 'dungeon' && !!tim.ekspedisi);
    if (!lanjutan) this.yakin = false;
    this.unsur.hidden = !buka;
    if (!this.panel.hidden) this.isiPanel();
    if (!this.petaKini.hidden) this.isiPeta();
    if (buka) {
      const isi = lanjutan ? this.lanjut(lanjutan, host) : tim.babak === 'kartu' ? this.kartu() : tim.babak === 'peta' ? this.peta() : this.hasil(host);
      if (this.babak !== babak) isi.classList.add('buka');
      this.unsur.replaceChildren(isi);
      pasTinggi(isi, innerHeight - TEPI_PILIHAN);
      this.tampilkanPanel(false);
      this.petaKini.hidden = true;
    }
    this.babak = babak;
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

  /** Mengembalikan false kalau panel tim sedang tertutup. */
  pilihDiPanel(n: number): boolean {
    return this.panelTim.pilih(n);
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
        el('span', { class: 'efek' }, kalimat(k.efek)),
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
    const bahan = BAHAN.filter((b) => e.hasil[b]).map((b) => `${e.hasil[b]} ${NAMA_BAHAN[b]}`).join(', ');
    return el('section', { class: 'babak' },
      el('header', {}, el('h2', {}, WILAYAH[e.wilayah].nama, e.kutukan > 0 && el('small', {}, `Kutukan ${e.kutukan}`)), el('p', { class: 'redup' }, 'Suara terbanyak menang. ', this.sisa)),
      gambarPeta(tim),
      el('div', { class: 'jejer-cabang' },
        ...cabangBerikut(tim).map((s) => tombol(s.nomor, s.jenis, isiCabang(s))),
        tombol(PULANG, 'pulang', el('div', { class: 'isi-cabang' }, el('h3', {}, 'Pulang'), el('p', { class: 'kecil' }, bahan ? `Akhiri ekspedisi dan bawa pulang ${bahan}.` : 'Akhiri ekspedisi. Belum ada bahan yang terkumpul.'))),
      ),
    );
  }

  /** Ekspedisi yang ditinggalkan. Selama belum dipilih, markasnya belum bisa dipakai. */
  private lanjut(lanjutan: Lanjutan, host: boolean): HTMLElement {
    const { ekspedisi: e, selesai, pemain } = lanjutan;
    const simpul = simpulKini({ ...this.tim!, ekspedisi: e })!;
    const tempat = simpul.bos ? `Arena ${dataBos(simpul.bos).nama}` : LOKASI[simpul.jenis].nama;
    const hadir = this.anggota.map((a) => a.nama);
    const bisa = bisaDiteruskan(lanjutan, hadir);
    const belum = pemain.filter((p) => !hadir.includes(p.bawaan.nama)).map((p) => p.bawaan.nama);
    const akhiri = () => {
      if (this.yakin) return this.onLanjutan(false);
      this.yakin = true;
      this.atur(this.tim!, this.id, this.anggota, host, this.bersiap);
      this.unsur.querySelector<HTMLElement>('#akhiri')?.focus();
    };
    return el('section', { class: 'babak hasil lembar lanjut' },
      el('h2', {}, 'Ekspedisi belum selesai'),
      el('p', { class: 'redup' }, `${WILAYAH[e.wilayah].nama}${e.kutukan ? `, Kutukan ${e.kutukan}` : ''}, dungeon ${e.lapis}: ${tempat}`),
      el('p', {}, selesai ? 'Dungeon itu sudah selesai, jadi diteruskan dari pemilihan kartu.' : 'Diteruskan dari awal dungeon itu.'),
      el('ul', { class: 'hilang' }, ...pemain.map(({ bawaan: b }) => el('li', {}, el('b', {}, b.nama), ` ${b.hantu ? 'gugur' : teksBawaan(b) || 'belum membawa apa-apa'}`))),
      el('p', { class: 'redup' }, `Terkumpul: ${[teksBahan(e.hasil), e.xp && `${e.xp} XP`, e.jiwa && `${e.jiwa} Jiwa`].filter(Boolean).join(', ') || 'belum ada'}.`),
      belum.length > 0 && el('p', { role: 'status' }, `${belum.join(', ')} belum masuk. ${bisa ? 'Bawaannya menunggu sampai ia datang' : 'Kamu sudah gugur, jadi tunggu teman yang masih hidup untuk melanjutkan'}.`),
      host
        ? el('div', { class: 'tumpuk' },
          el('button', { type: 'button', class: 'tombol utama', id: 'teruskan', disabled: !bisa, click: () => this.onLanjutan(true) }, 'Lanjutkan ekspedisi'),
          el('button', { type: 'button', class: 'tombol', id: 'akhiri', click: akhiri }, this.yakin ? 'Yakin? Senjata, armor, dan kartu hilang' : 'Akhiri dan ambil hasilnya'))
        : el('p', { class: 'redup', role: 'status' }, 'Menunggu host memilih.'),
      el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
    );
  }

  private hasil(host: boolean): HTMLElement {
    const e = this.tim!.ekspedisi!;
    const bahan = BAHAN.filter((b) => e.hasil[b]);
    const akhir = e.akhir ?? 'pulang';
    const catatan = catatanLucu(e.tingkah);
    const selesai = akhir === 'pulang' || akhir === 'tamat' ? e.lapis : e.lapis - 1;
    const hilang = this.kehilangan();
    const capaian = [
      el('dl', { class: 'angka' },
        ...bahan.flatMap((b) => [el('dt', {}, NAMA_BAHAN[b]), el('dd', {}, String(e.hasil[b]), (e.masuk[b] ?? 0) < e.hasil[b]! && el('small', { class: 'redup' }, ` masuk ${e.masuk[b] ?? 0}, gudang penuh`))]),
        el('dt', {}, 'XP'), el('dd', {}, String(e.xp)),
        ...(akhir === 'gugur' ? [] : [el('dt', {}, 'Jiwa'), el('dd', {}, String(e.jiwa))]),
      ),
      this.kemajuan(e.xp),
      catatan.length > 0 && el('ul', { class: 'catatan-lucu' }, ...catatan.map((c) => el('li', {}, c))),
    ];
    return el('section', { class: `babak hasil lembar ${akhir === 'gugur' ? 'kalah' : ''}` },
      el('h2', {}, JUDUL_AKHIR[akhir]),
      el('p', { class: 'redup' }, `${WILAYAH[e.wilayah].nama}, ${selesai} dungeon selesai`),
      jejakPeta(this.tim!, akhir === 'gugur'),
      akhir === 'putus' && el('p', {}, 'Teman yang masih hidup tidak tersambung lagi. Tim membawa pulang hasil dungeon terakhir yang selesai.'),
      ...(hilang.length ? [el('div', { class: 'dua-kolom' }, el('div', {}, ...hilang), el('div', {}, ...capaian))] : capaian),
      BAHAN.some((b) => e.panen[b]) && el('p', {}, `Kebun dan kandang menghasilkan ${teksBahan(e.panen)}.`),
      host
        ? el('button', { type: 'button', class: 'tombol utama', id: 'ulang', click: () => this.onUlang() }, 'Kembali ke markas')
        : el('p', { class: 'redup', role: 'status' }, 'Menunggu host kembali ke markas.'),
      el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
    );
  }

  /** Level pemain ini sesudah XP ekspedisinya masuk. */
  private kemajuan(xp: number): HTMLElement | false {
    const jumlah = this.tim!.markas?.anggota[this.nama(this.id)]?.xp;
    if (jumlah === undefined) return false;
    const kini = levelDariXp(jumlah);
    const naik = kini.level > levelDariXp(Math.max(0, jumlah - xp)).level;
    return el('div', { class: 'kemajuan' },
      el('span', {}, el('b', {}, naik ? `Naik ke level ${kini.level}` : `Level ${kini.level}`), el('small', {}, kini.butuh ? `${kini.sisa}/${kini.butuh} XP` : 'Level tertinggi')),
      el('span', { class: 'bar' }, el('i', { style: `width:${kini.butuh ? (kini.sisa / kini.butuh) * 100 : 100}%` })),
    );
  }

  /** Daftar yang hilang dan yang aman setelah seluruh tim gugur. */
  private kehilangan(): HTMLElement[] {
    const { hilang, kartuTim } = this.tim!.ekspedisi!;
    if (!hilang) return [];
    const kartu = hilang.bawaan.length > 1 && kartuTim.length ? [el('li', {}, `${kartuTim.length} kartu tim`)] : [];
    return [
      el('h3', {}, 'Hilang'),
      el('ul', { class: 'hilang' },
        el('li', {}, teksBahan(hilang.hasil) || 'Belum ada bahan yang terkumpul'),
        ...(hilang.jiwa ? [el('li', {}, `${hilang.jiwa} Jiwa`)] : []),
        ...hilang.bawaan.map((b) => [b.nama, teksBawaan(b)] as const).filter(([, isi]) => isi).map(([nama, isi]) => el('li', {}, el('b', {}, nama), ` ${isi}`)),
        ...kartu,
      ),
      el('h3', {}, 'Aman'),
      el('p', {}, 'Level dan XP, Arsip Perlengkapan, isi gudang, bangunan, dan upgrade permanen.'),
    ];
  }

  private isiPanel(): void {
    this.panelTim.isi(this.tim!, this.id, this.anggota, this.bersiap);
    pasTinggi(this.panel);
  }

  private isiPeta(): void {
    const tim = this.tim!;
    const kini = simpulKini(tim)!;
    this.petaKini.replaceChildren(
      el('h2', {}, WILAYAH[tim.ekspedisi!.wilayah].nama),
      gambarPeta(tim),
      ...(kini.bos
        ? [el('p', {}, `Sekarang di arena ${dataBos(kini.bos).nama}. ${dataBos(kini.bos).petunjuk}`)]
        : [
          el('p', {}, `Sekarang di ${LOKASI[kini.jenis].nama}. Setelah ini:`),
          el('div', { class: 'jejer-cabang' }, ...cabangBerikut(tim).map((s) => el('div', { class: 'cabang' }, isiCabang(s)))),
        ]),
    );
    pasTinggi(this.petaKini);
  }
}
