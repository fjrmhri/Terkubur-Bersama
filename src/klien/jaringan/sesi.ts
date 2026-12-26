import { MASUKAN_DIAM, type Fisika, type Masukan } from '../../bersama/gerak';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { hitungSifat, SIFAT_BAWAAN } from '../../bersama/sifat';
import type { Aksi } from '../../bersama/tubuh';
import { bolehMulai, pilihHost, type Anggota, type PesanDariServer } from '../../bersama/pesan';
import { peredamJarak, type Titik3 } from '../../bersama/suara';
import { JARINGAN } from '../../data/jaringan';
import type { Ruangan } from '../../bersama/ruangan';
import type { Kejadian } from './kejadian';
import { Jala, type StatusTeman } from './jala';
import { bacaMasukan, bacaPotret, tulisMasukan, tulisPotret } from './paket';
import { Penyangga } from './penyangga';
import { Prediksi } from './prediksi';
import { GagalMasuk, Sambungan } from './sambungan';
import { Simulasi, type AksiTim, type Potret } from './simulasi';

type PesanPenting = { j: 'turun'; posisi: Titik3 | null } | { j: 'tim'; tim: KeadaanTim } | { j: 'kejadian'; k: Kejadian[] } | { j: 'aksi'; aksi: AksiTim };
type PerintahGerak = Omit<Masukan, 'nomor' | 'volume'>;

export interface PenerimaSuara {
  pasang(id: number, aliran: MediaStream): void;
  lepas(id: number): void;
  aturVolume(id: number, penguat: number): void;
}

export type StatusHost = 'tersambung' | 'menyambung' | 'gagal';

const LANGKAH_MASUKAN = 1000 / JARINGAN.masukanPerDetik;
const LANGKAH_SIMULASI = 1000 / JARINGAN.simulasiPerDetik;
const LANGKAH_POTRET = 1000 / JARINGAN.keadaanPerDetik;
const MAKS_KEJAR = 250;

/** Satu keikutsertaan di room: anggota, koneksi langsung, prediksi, dan simulasi kalau menjadi host. */
export class Sesi {
  onAnggota: () => void = () => {};
  onChat: (nama: string, teks: string, dari: number) => void = () => {};
  onKejadian: (k: Kejadian) => void = () => {};
  /** Serangan dan jurus sendiri, tanpa menunggu host. */
  onAksi: (a: Aksi) => void = () => {};
  onTim: () => void = () => {};
  /** Dipanggil saat sambungan ke server putus (true) dan pulih (false). */
  onTerputus: (putus: boolean) => void = () => {};
  onBerakhir: (alasan: string) => void = () => {};
  /** Host memulai permainan. */
  onMulai: () => void = () => {};
  ambilMasukan: () => PerintahGerak = () => MASUKAN_DIAM;
  ambilVolume: () => number = () => 0;

  anggota: Anggota[] = [];
  id = 0;
  /** Permainan di room ini sudah dimulai host. */
  bermain = false;
  prediksi: Prediksi | null = null;
  simulasi: Simulasi | null = null;
  tim: KeadaanTim | null = null;
  private jala!: Jala;
  private readonly penyangga = new Penyangga();
  private trek: MediaStreamTrack | null = null;
  private nomor = 0;
  private sisaMasukan = 0;
  private sisaSimulasi = 0;
  private sisaPotret = 0;
  private detakLalu = performance.now();
  private potretLalu = performance.now();
  private hostSejak = performance.now();
  private laporLalu = 0;
  private turunLalu = 0;
  private terakhirDengar = new Map<number, number>();
  private selesai = false;

  private constructor(
    readonly kode: string,
    private readonly nama: string,
    private readonly ruangan: Ruangan,
    private readonly fisika: Fisika,
    private readonly suara: PenerimaSuara,
    private sambungan: Sambungan,
  ) {}

  static async masuk(kode: string, nama: string, ruangan: Ruangan, fisika: Fisika, suara: PenerimaSuara): Promise<Sesi> {
    const { sambungan, masuk } = await Sambungan.buka(kode, nama);
    const s = new Sesi(masuk.kode, nama, ruangan, fisika, suara, sambungan);
    s.mulai(sambungan, masuk);
    return s;
  }

  get host(): number | null {
    return pilihHost(this.anggota);
  }

  get sayaHost(): boolean {
    return this.host === this.id;
  }

  get alfaLangkah(): number {
    return (this.sisaMasukan + performance.now() - this.detakLalu) / LANGKAH_MASUKAN;
  }

  statusHost(kini = performance.now()): StatusHost {
    if (this.sayaHost || kini - this.potretLalu < 2_000) return 'tersambung';
    return kini - Math.max(this.hostSejak, this.potretLalu) > JARINGAN.batasSambungMs ? 'gagal' : 'menyambung';
  }

  statusTeman(id: number): StatusTeman {
    return this.jala.status(id);
  }

  /** Keadaan dunia yang sudah dihaluskan untuk ditampilkan. */
  dunia(kini = performance.now()): Potret | null {
    return this.penyangga.ambil(kini);
  }

  pasangMikrofon(trek: MediaStreamTrack | null): void {
    this.trek = trek;
    this.jala.pasangMikrofon(trek);
  }

  /** Masuk ke ruangan sebagai karakter. */
  turun(): void {
    if (this.prediksi) return;
    const p = this.ruangan.munculPemain[this.tempatSaya] ?? this.ruangan.munculPemain[0]!;
    this.prediksi = new Prediksi(this.fisika, { x: p.x, y: 0, z: p.z });
    this.mintaTurun();
  }

  aturSiap(siap: boolean): void {
    this.sambungan.kirim({ j: 'siap', siap });
  }

  get bolehMulai(): boolean {
    return !this.bermain && bolehMulai(this.anggota, this.id);
  }

  mulaiPermainan(): void {
    this.sambungan.kirim({ j: 'mulai' });
  }

  /** Meminta host menjalankan tindakan, misalnya mengambil senjata. */
  lakukan(aksi: AksiTim): void {
    if (this.simulasi) this.simulasi.aksi(this.id, aksi);
    else if (this.host !== null) this.jala.kirimPenting(this.host, { j: 'aksi', aksi } satisfies PesanPenting);
  }

  kirimChat(teks: string): void {
    this.sambungan.kirim({ j: 'chat', teks });
  }

  keluar(): void {
    this.selesai = true;
    this.sambungan.tutup();
    this.jala.tutup();
    this.simulasi = null;
  }

  detak(kini: number): void {
    if (this.selesai) return;
    const lewat = Math.min(MAKS_KEJAR, kini - this.detakLalu);
    this.detakLalu = kini;
    this.sambungan.detak(kini);

    if (this.prediksi) {
      this.sisaMasukan += lewat;
      while (this.sisaMasukan >= LANGKAH_MASUKAN) {
        this.sisaMasukan -= LANGKAH_MASUKAN;
        this.langkahMasukan(this.prediksi);
      }
    }
    if (this.simulasi) this.langkahHost(this.simulasi, lewat, kini);
    this.jaga(kini);
    this.aturVoice(kini);
  }

  private get tempatSaya(): number {
    return this.anggota.find((a) => a.id === this.id)?.tempat ?? 0;
  }

  private mulai(sambungan: Sambungan, masuk: Extract<PesanDariServer, { j: 'masuk' }>): void {
    this.sambungan = sambungan;
    this.id = masuk.id;
    this.bermain = masuk.bermain;
    this.jala = new Jala(masuk.id, masuk.relay, (ke, isi) => this.sambungan.kirim({ j: 'sinyal', ke, isi }));
    this.jala.pasangMikrofon(this.trek);
    this.jala.onGerak = (dari, paket) => this.terimaGerak(dari, paket);
    this.jala.onPenting = (dari, pesan) => this.terimaPenting(dari, pesan as PesanPenting | null);
    this.jala.onSiap = (id) => {
      if (id === this.host) this.mintaTurun();
      if (this.simulasi) this.jala.kirimPenting(id, { j: 'tim', tim: this.simulasi.tim } satisfies PesanPenting);
    };
    this.jala.onStatus = () => this.onAnggota();
    this.jala.onAudio = (id, aliran) => this.suara.pasang(id, aliran);
    this.jala.onLepas = (id) => this.suara.lepas(id);
    sambungan.onPesan = (p) => this.terimaServer(p);
    sambungan.onTutup = () => void this.sambungUlang();
    this.gantiAnggota(masuk.anggota);
  }

  private async sambungUlang(): Promise<void> {
    this.jala.tutup();
    this.simulasi = null;
    this.anggota = [];
    this.onTerputus(true);
    const batas = performance.now() + JARINGAN.batasPutusMs * 3;
    let gagal = new GagalMasuk(0);
    while (!this.selesai && performance.now() < batas) {
      try {
        const { sambungan, masuk } = await Sambungan.buka(this.kode, this.nama, !!this.prediksi);
        if (this.selesai) sambungan.tutup();
        else {
          this.mulai(sambungan, masuk);
          this.onTerputus(false);
        }
        return;
      } catch (e) {
        if (e instanceof GagalMasuk) gagal = e;
        if (gagal.kode >= 4400) break;
        await new Promise((r) => setTimeout(r, JARINGAN.jedaSambungUlangMs));
      }
    }
    if (this.selesai) return;
    this.keluar();
    this.onBerakhir(gagal.message);
  }

  private terimaServer(p: PesanDariServer): void {
    if (p.j === 'anggota') this.gantiAnggota(p.anggota);
    else if (p.j === 'mulai') {
      this.bermain = true;
      this.onMulai();
    } else if (p.j === 'sinyal') void this.jala.terimaSinyal(p.dari, p.isi);
    else if (p.j === 'chat') this.onChat(p.nama, p.teks, p.dari);
  }

  private gantiAnggota(anggota: Anggota[]): void {
    const hostLama = this.host;
    this.anggota = anggota;
    const id = anggota.map((a) => a.id);
    this.jala.perbarui(id);
    for (const i of this.terakhirDengar.keys()) if (!id.includes(i)) this.terakhirDengar.delete(i);
    if (this.host !== hostLama) this.gantiHost(id);
    for (const i of this.simulasi?.idPemain ?? []) if (!id.includes(i)) this.simulasi!.hapus(i);
    this.onAnggota();
  }

  /** Host baru melanjutkan dari potret terakhir yang diterimanya. */
  private gantiHost(id: number[]): void {
    this.hostSejak = performance.now();
    if (this.sayaHost) {
      const akhir = this.penyangga.terakhir;
      const potret = akhir && { ...akhir, pemain: akhir.pemain.filter((p) => id.includes(p.id)) };
      this.simulasi = new Simulasi(this.ruangan, this.fisika, potret && this.tim && { potret, tim: this.tim });
      for (const p of potret?.pemain ?? []) this.terakhirDengar.set(p.id, performance.now());
      this.sebarkanTim(this.simulasi, true);
    } else {
      this.simulasi = null;
    }
    this.mintaTurun();
  }

  private mintaTurun(): void {
    if (!this.prediksi || this.host === null) return;
    const { x, y, z } = this.prediksi.kini;
    this.turunLalu = performance.now();
    if (this.simulasi) this.simulasi.tambah(this.id, { x, y, z });
    else if (this.jala.siap(this.host)) this.jala.kirimPenting(this.host, { j: 'turun', posisi: { x, y, z } } satisfies PesanPenting);
  }

  private langkahMasukan(prediksi: Prediksi): void {
    const p = this.ambilMasukan();
    const m: Masukan = {
      ...p,
      nomor: ++this.nomor,
      // Dibulatkan seperti di paket, supaya hitungan host dan pemain sama persis.
      putar: Math.fround(p.putar),
      angguk: Math.fround(p.angguk),
      volume: this.ambilVolume(),
    };
    const aksi: Aksi[] = [];
    const kirim = prediksi.langkah(m, aksi);
    for (const a of aksi) this.onAksi(a);
    if (this.simulasi) this.simulasi.terima(this.id, [m]);
    else if (this.host !== null) this.jala.kirimGerak(this.host, tulisMasukan(kirim));
  }

  private langkahHost(simulasi: Simulasi, lewat: number, kini: number): void {
    this.sisaSimulasi += lewat;
    while (this.sisaSimulasi >= LANGKAH_SIMULASI) {
      this.sisaSimulasi -= LANGKAH_SIMULASI;
      simulasi.langkah();
    }
    this.sebarkanTim(simulasi);
    this.sisaPotret += lewat;
    if (this.sisaPotret < LANGKAH_POTRET) return;
    this.sisaPotret %= LANGKAH_POTRET;
    const k = simulasi.ambilKejadian();
    if (k.length) {
      this.siarkan({ j: 'kejadian', k });
      k.forEach((n) => this.onKejadian(n));
    }
    const potret = simulasi.potret();
    const paket = tulisPotret(potret);
    for (const a of this.anggota) if (a.id !== this.id) this.jala.kirimGerak(a.id, paket);
    this.terimaPotret(potret, kini);
  }

  private terimaGerak(dari: number, paket: ArrayBuffer): void {
    const kini = performance.now();
    if (this.simulasi) {
      const masukan = bacaMasukan(paket);
      if (!masukan) return;
      this.terakhirDengar.set(dari, kini);
      this.simulasi.terima(dari, masukan);
    } else if (dari === this.host) {
      const potret = bacaPotret(paket);
      if (potret) this.terimaPotret(potret, kini);
    }
  }

  private terimaPotret(potret: Potret, kini: number): void {
    this.potretLalu = kini;
    if (!this.penyangga.tambah(potret, kini) || !this.prediksi) return;
    const saya = potret.pemain.find((p) => p.id === this.id);
    if (saya) this.prediksi.cocokkan(saya);
    else if (kini - this.turunLalu > 1_500) this.mintaTurun();
  }

  private terimaPenting(dari: number, p: PesanPenting | null): void {
    if (p?.j === 'turun' && this.simulasi) {
      this.terakhirDengar.set(dari, performance.now());
      this.simulasi.tambah(dari, p.posisi ?? undefined);
    } else if (p?.j === 'aksi' && this.simulasi) this.simulasi.aksi(dari, p.aksi);
    else if (dari !== this.host || !p) return;
    else if (p.j === 'tim') this.terimaTim(p.tim);
    else if (p.j === 'kejadian') p.k.forEach((n) => this.onKejadian(n));
  }

  private sebarkanTim(simulasi: Simulasi, paksa = false): void {
    if (!paksa && simulasi.tim.versi === this.tim?.versi) return;
    const tim = structuredClone(simulasi.tim);
    this.siarkan({ j: 'tim', tim });
    this.terimaTim(tim);
  }

  private terimaTim(tim: KeadaanTim): void {
    this.tim = tim;
    const saya = tim.pemain[this.id];
    if (this.prediksi) this.prediksi.sifat = saya ? hitungSifat(saya) : SIFAT_BAWAAN;
    this.onTim();
  }

  private siarkan(p: PesanPenting): void {
    for (const a of this.anggota) if (a.id !== this.id) this.jala.kirimPenting(a.id, p);
  }

  /** Karakter yang tidak terdengar lagi dilaporkan ke server, lalu dihapus setelah 10 detik. */
  private jaga(kini: number): void {
    const lapor = kini - this.laporLalu >= 1_000;
    if (lapor) this.laporLalu = kini;
    if (this.simulasi) {
      for (const id of this.simulasi.idPemain) {
        if (id === this.id) continue;
        const diam = kini - (this.terakhirDengar.get(id) ?? kini);
        if (diam > JARINGAN.laporHilangMs && lapor) this.sambungan.kirim({ j: 'hilang', id });
        if (diam > JARINGAN.batasPutusMs) this.simulasi.hapus(id);
      }
    } else if (lapor && this.host !== null && kini - Math.max(this.hostSejak, this.potretLalu) > JARINGAN.laporHilangMs) {
      this.sambungan.kirim({ j: 'hilang', id: this.host });
    }
  }

  /** Di lobi semua orang terdengar penuh. Di ruangan, voice mengikuti jarak. */
  private aturVoice(kini: number): void {
    const dunia = this.dunia(kini);
    const saya = this.prediksi?.kini;
    for (const a of this.anggota) {
      if (a.id === this.id) continue;
      const dia = dunia?.pemain.find((p) => p.id === a.id);
      let penguat = saya || dia ? 0 : 1;
      if (saya && dia) penguat = peredamJarak(Math.hypot(saya.x - dia.x, saya.y - dia.y, saya.z - dia.z));
      this.suara.aturVolume(a.id, penguat);
    }
  }
}
