import type { Anggota } from '../../bersama/pesan';
import { hitungKalibrasi, jarakDariVolume, type HasilKalibrasi } from '../../bersama/suara';
import { pilihHost } from '../../bersama/pesan';
import { JARINGAN } from '../../data/jaringan';
import { namaKode, TOMBOL } from '../../data/kontrol';
import { KALIBRASI } from '../../data/suara';
import { WARNA_PEMAIN } from '../dunia/rupa-pemain';
import type { StatusTeman } from '../jaringan/jala';
import type { Mikrofon, ModeBicara } from '../suara/mikrofon';
import { Telinga } from './telinga';
import { el } from './unsur';

export function pilihanMode(nama: string, mode: ModeBicara, saatGanti: (m: ModeBicara) => void, tombolBicara: string = TOMBOL.bicara): HTMLElement {
  const satu = (nilai: ModeBicara, teks: string) =>
    el('label', { class: 'pilihan' }, el('input', { type: 'radio', name: nama, value: nilai, checked: nilai === mode, change: () => saatGanti(nilai) }), teks);
  return el('div', { class: 'bidang', role: 'radiogroup', 'aria-label': 'Mode bicara' }, satu('terus', 'Bicara terus'), satu('tekan', `Tahan ${namaKode(tombolBicara)} untuk bicara`));
}

export interface KeadaanLobi {
  anggota: readonly Anggota[];
  id: number;
  /** Permainan sudah dimulai, jadi pemain yang terlambat bisa langsung menyusul. */
  bermain: boolean;
  bolehMulai: boolean;
  status: (id: number) => StatusTeman;
}

/** Lobi: kode tim, daftar anggota, chat, kalibrasi mikrofon, dan mode bicara. */
export class LayarLobi {
  readonly unsur: HTMLElement;
  /** Halaman permainan di luar bingkai itch.io, kalau ada. */
  tautanTab: () => string | null = () => null;
  onNyalakan: () => Promise<Mikrofon> = () => Promise.reject(new Error('Mikrofon belum siap'));
  onKalibrasi: (h: HasilKalibrasi) => void = () => {};
  onMode: (m: ModeBicara) => void = () => {};
  /** Host memulai permainan, atau pemain terlambat menyusul. */
  onTurun: () => void = () => {};
  onSiap: (siap: boolean) => void = () => {};
  onKeluar: () => void = () => {};
  /** Tombol bicara yang sedang dipakai. */
  tombolBicara: () => string = () => TOMBOL.bicara;
  /** Pembuat tim meminta kode baru. */
  onGanti: () => Promise<void> = async () => {};
  readonly tempatObrolan = el('div');
  private readonly kode = el('span', { class: 'kode-tim', id: 'kode-tim' });
  private readonly tombolGanti = el('button', { type: 'button', class: 'tombol kecil', id: 'ganti-kode', click: () => void this.ganti() });
  private readonly pesanGanti = el('p', { class: 'salah', role: 'alert', hidden: true });
  private yakin = false;
  private pembuat = false;
  private readonly daftar = el('ul', { class: 'anggota' });
  private readonly telinga = new Telinga();
  private readonly petunjuk = el('p', { role: 'status' });
  /** Lebarnya tetap, supaya angkanya tidak menggeser isi lembar. */
  private readonly angkaDengar = el('strong', {}, '0 m');
  private readonly jarakDengar = el('p', { class: 'jarak-dengar' }, this.angkaDengar, el('small', { class: 'redup' }, 'terdengar monster'));
  private readonly keterangan = el('p', { class: 'redup' });
  private readonly tombolMik = el('button', { type: 'button', class: 'tombol', id: 'mikrofon', click: () => void this.tekanMikrofon() }, 'Nyalakan mikrofon');
  private readonly tempatMode = el('div');
  private readonly tombolTurun = el('button', { type: 'button', class: 'tombol utama', id: 'turun', click: () => this.onTurun() });
  private readonly tombolSiap = el('button', { type: 'button', class: 'tombol utama', id: 'siap', click: () => this.onSiap(!this.siap) });
  private readonly alasan = el('p', { class: 'redup', role: 'status' });
  private siap = false;
  private mik: Mikrofon | null = null;

  constructor() {
    const salin = el('button', { type: 'button', class: 'tombol kecil', click: () => void this.salin(salin) }, 'Salin');
    this.unsur = el('main', { class: 'layar lobi' },
      el('section', { class: 'lembar buka' },
        el('h2', {}, 'Tim'),
        el('div', { class: 'sebaris' }, this.kode, el('div', { class: 'sama' }, salin, this.tombolGanti)),
        this.pesanGanti,
        el('p', { class: 'redup' }, 'Bagikan kode ini hanya ke teman, karena alamat IP kalian saling terlihat.'),
        this.daftar,
        this.tempatObrolan,
      ),
      el('section', { class: 'lembar buka' },
        el('h2', {}, 'Suaramu'),
        el('div', { class: 'telinga-lobi' }, this.telinga.svg, this.jarakDengar),
        el('div', { class: 'bidang' }, this.petunjuk, this.keterangan),
        this.tombolMik,
        this.tempatMode,
        el('p', { class: 'redup' }, 'Pakai headset supaya suara permainan tidak masuk ke mikrofon.'),
        this.alasan,
        this.tombolTurun,
        this.tombolSiap,
        el('button', { type: 'button', class: 'tombol', click: () => this.onKeluar() }, 'Keluar dari tim'),
      ),
    );
  }

  siapkan(kode: string, mode: ModeBicara, mik: Mikrofon | null, terkalibrasi: boolean, pembuat: boolean): void {
    this.kode.textContent = kode;
    this.pembuat = pembuat;
    this.batalGanti();
    this.mik = mik;
    this.keterangan.textContent = '';
    this.tempatMode.replaceChildren(pilihanMode('mode-lobi', mode, (m) => this.onMode(m), this.tombolBicara()));
    if (!mik) {
      this.tombolMik.textContent = 'Nyalakan mikrofon';
      this.petunjuk.textContent = 'Monster mendengar suaramu.';
      this.keterangan.textContent = 'Nyalakan mikrofon, lalu kalibrasi supaya bisikan dan teriakanmu terbaca benar.';
    } else this.siapKalibrasi(terkalibrasi);
  }

  perbarui({ anggota, id: idSaya, bermain, bolehMulai, status }: KeadaanLobi): void {
    const host = pilihHost(anggota);
    const sayaHost = host === idSaya;
    const belum = anggota.filter((a) => !a.siap && a.id !== host);
    this.siap = anggota.find((a) => a.id === idSaya)?.siap ?? false;
    this.tombolTurun.hidden = !bermain && !sayaHost;
    this.tombolTurun.disabled = !bermain && !bolehMulai;
    this.tombolTurun.textContent = bermain ? 'Susul teman ke dalam' : 'Mulai permainan';
    this.tombolGanti.hidden = !this.pembuat || bermain;
    this.tombolSiap.hidden = bermain || sayaHost;
    this.tombolSiap.classList.toggle('utama', !this.siap);
    this.tombolSiap.textContent = this.siap ? 'Batal siap' : 'Siap';
    this.alasan.textContent = bermain
      ? 'Permainan sudah dimulai.'
      : sayaHost
        ? belum.length ? `Menunggu ${belum.map((a) => a.nama).join(', ')} siap.` : ''
        : this.siap ? 'Menunggu host memulai permainan.' : 'Tekan Siap supaya host bisa memulai.';
    const kosong = JARINGAN.maksPemain - anggota.length;
    this.daftar.replaceChildren(
      ...anggota.map((a) =>
        el('li', { style: `--warna:${WARNA_PEMAIN[a.tempat]}` },
          el('span', { class: 'api' }),
          el('span', { class: 'nama' }, a.nama),
          el('span', { class: 'redup' }, [a.id === idSaya && 'kamu', a.id === host && 'host', a.id !== idSaya && status(a.id) === 'menyambung' && 'menyambung…'].filter(Boolean).join(', ')),
          !bermain && a.id !== host && el('span', { class: a.siap ? 'tanda-siap' : 'redup' }, a.siap ? 'siap' : 'belum siap'),
          a.id !== idSaya && status(a.id) === 'gagal' && el('span', { class: 'salah' }, 'tidak tersambung'),
        ),
      ),
      ...Array.from({ length: kosong }, () => el('li', { class: 'redup' }, el('span', { class: 'api' }), 'Belum ada')),
    );
  }

  gerak(dt: number): void {
    const jarak = this.mik ? jarakDariVolume(this.mik.volumeMentah()) : 0;
    this.telinga.atur(jarak, dt);
    const teks = `${Math.round(jarak)} m`;
    if (this.angkaDengar.textContent !== teks) this.angkaDengar.textContent = teks;
  }

  private batalGanti(pesan = ''): void {
    this.yakin = false;
    this.tombolGanti.disabled = false;
    this.tombolGanti.textContent = 'Ganti';
    this.pesanGanti.textContent = pesan;
    this.pesanGanti.hidden = !pesan;
  }

  /** Klik pertama meminta kepastian, karena kode lama langsung mati. */
  private async ganti(): Promise<void> {
    if (!this.yakin) {
      this.yakin = true;
      this.tombolGanti.textContent = 'Ya, ganti';
      this.pesanGanti.textContent = 'Kode lama langsung tidak berlaku, dan anggota lain harus masuk lagi dengan kode baru.';
      this.pesanGanti.hidden = false;
      return;
    }
    this.tombolGanti.disabled = true;
    try {
      await this.onGanti();
    } catch (e) {
      this.batalGanti(e instanceof Error ? e.message : String(e));
    }
  }

  private siapKalibrasi(terkalibrasi: boolean): void {
    this.tombolMik.textContent = terkalibrasi ? 'Kalibrasi ulang' : 'Mulai kalibrasi';
    this.keterangan.textContent = '';
    this.petunjuk.textContent = terkalibrasi ? 'Mikrofon siap. Coba berbisik, lalu bicara biasa.' : 'Mikrofon menyala, tetapi belum dikalibrasi.';
  }

  private async tekanMikrofon(): Promise<void> {
    this.tombolMik.disabled = true;
    try {
      if (this.mik) await this.kalibrasi(this.mik);
      else {
        this.mik = await this.onNyalakan();
        this.siapKalibrasi(false);
      }
    } catch (e) {
      const ditolak = e instanceof DOMException && e.name === 'NotAllowedError';
      this.petunjuk.textContent = ditolak ? 'Izin mikrofon ditolak.' : 'Mikrofon tidak ditemukan.';
      this.keterangan.textContent = `${ditolak ? 'Izinkan mikrofon lewat ikon di bilah alamat, lalu coba lagi.' : 'Sambungkan mikrofon, lalu coba lagi.'} Kamu tetap bisa bermain dan memakai chat.`;
      const tautan = ditolak && this.tautanTab();
      if (tautan) this.keterangan.append(' ', el('a', { href: tautan, target: '_blank', rel: 'noopener' }, 'Buka di tab baru'));
    } finally {
      this.tombolMik.disabled = false;
    }
  }

  private async kalibrasi(mik: Mikrofon): Promise<void> {
    this.petunjuk.textContent = 'Diam dulu.';
    this.keterangan.textContent = 'Mengukur suara ruanganmu.';
    const diam = await rekamRms(mik, KALIBRASI.lamaDiamMs);
    this.petunjuk.textContent = 'Sekarang bicara seperti biasa.';
    this.keterangan.textContent = '“Kami dulu ikut mengubur raja itu hidup-hidup.”';
    const bicara = await rekamRms(mik, KALIBRASI.lamaBicaraMs);
    const hasil = hitungKalibrasi(diam, bicara);
    if (hasil) this.onKalibrasi(hasil);
    this.siapKalibrasi(!!hasil);
    if (!hasil) this.petunjuk.textContent = 'Suaramu belum terdengar jelas. Dekatkan mikrofon, lalu ulangi.';
  }

  private async salin(tombol: HTMLElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.kode.textContent ?? '');
      tombol.textContent = 'Tersalin';
    } catch {
      getSelection()?.selectAllChildren(this.kode);
      tombol.textContent = 'Tekan Ctrl+C';
    }
    setTimeout(() => (tombol.textContent = 'Salin'), 1_800);
  }
}

function rekamRms(mik: Mikrofon, lama: number): Promise<number[]> {
  return new Promise((selesai) => {
    const hasil: number[] = [];
    const jeda = setInterval(() => hasil.push(mik.rmsMentah()), 50);
    setTimeout(() => {
      clearInterval(jeda);
      selesai(hasil);
    }, lama);
  });
}
