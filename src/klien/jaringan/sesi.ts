import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import { Bangunan, ringkaskan, selesai, uraikan, type PotonganRingkas } from '../../bersama/bangun';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { markasBaru } from '../../bersama/simpanan';
import { sifatPemain } from '../../bersama/sifat';
import { bangunTempat } from '../../bersama/tempat';
import type { Aksi } from '../../bersama/tubuh';
import { bolehMulai, pilihHost, TOLAK, type Anggota, type PesanDariServer, type Simpanan } from '../../bersama/pesan';
import { peredamHantu, peredamJarak, type Titik3 } from '../../bersama/suara';
import { DEBUFF, VOICE_TULI } from '../../data/debuff';
import { JARINGAN } from '../../data/jaringan';
import type { Ruangan } from '../../bersama/ruangan';
import type { Kejadian } from './kejadian';
import { Jala, type StatusTeman } from './jala';
import type { PerubahanBangunan } from './markas';
import { bacaMasukan, bacaPotret, tulisMasukan, tulisPotret } from './paket';
import { Penyangga } from './penyangga';
import { Penyimpan } from './penyimpan';
import { Prediksi } from './prediksi';
import { GagalMasuk, Sambungan } from './sambungan';
import { Simulasi, type AksiTim, type Potret } from './simulasi';

type PesanPenting = { j: 'turun'; posisi: Titik3; tempat: number } | { j: 'tim'; tim: KeadaanTim } | { j: 'kejadian'; k: Kejadian[] } | { j: 'aksi'; aksi: AksiTim } | PesanBangun;
type BernomorRingkas = readonly [number, ...PotonganRingkas];
/** Potongan markas yang berubah, atau semuanya untuk pemain yang baru tersambung. */
type PesanBangun = { j: 'bangun'; semua?: BernomorRingkas[]; pasang?: BernomorRingkas[]; lepas?: number[] };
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

const tulisBangun = (p: PerubahanBangunan): PesanBangun => {
  const ringkas = (q: { n: number } & Parameters<typeof ringkaskan>[0]): BernomorRingkas => [q.n, ...ringkaskan(q)];
  return p.semua ? { j: 'bangun', semua: p.semua.map(ringkas) } : { j: 'bangun', pasang: p.pasang.map(ringkas), lepas: p.lepas };
};

/** Satu keikutsertaan di room: anggota, koneksi langsung, prediksi, dan simulasi kalau menjadi host. */
export class Sesi {
  onAnggota: () => void = () => {};
  onChat: (nama: string, teks: string, dari: number) => void = () => {};
  onKejadian: (k: Kejadian) => void = () => {};
  /** Serangan dan jurus sendiri, tanpa menunggu host. */
  onAksi: (a: Aksi) => void = () => {};
  onTim: () => void = () => {};
  /** Tim berpindah tempat. Ruangan yang baru sudah siap. */
  onTempat: (ruangan: Ruangan) => void = () => {};
  /** Potongan markas berubah. */
  onBangunan: (p: PerubahanBangunan) => void = () => {};
  /** Dipanggil saat sambungan ke server putus (true) dan pulih (false). */
  onTerputus: (putus: boolean) => void = () => {};
  onBerakhir: (alasan: string) => void = () => {};
  /** Host memulai permainan. */
  onMulai: () => void = () => {};
  /** Tetap di ruangan uji, tanpa ekspedisi. Dipakai uji browser. */
  ruanganUji = false;
  ambilMasukan: () => PerintahGerak = () => MASUKAN_DIAM;
  ambilVolume: () => number = () => 0;

  anggota: Anggota[] = [];
  id = 0;
  /** Permainan di room ini sudah dimulai host. */
  bermain = false;
  prediksi: Prediksi | null = null;
  simulasi: Simulasi | null = null;
  tim: KeadaanTim | null = null;
  /** Potongan markas menurut host. Kalau perangkat ini host, yang dipakai milik simulasinya. */
  private salinanBangunan: Bangunan | null = null;
  private simpanan: Simpanan | null = null;
  private penyimpan: Penyimpan | null = null;
  /** Nomor tempat yang sedang dibangun di perangkat ini. */
  private tempatKe = 0;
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
    readonly nama: string,
    public ruangan: Ruangan,
    private fisika: Fisika,
    private readonly suara: PenerimaSuara,
    private sambungan: Sambungan,
  ) {}

  static async masuk(kode: string, nama: string, ruangan: Ruangan, suara: PenerimaSuara): Promise<Sesi> {
    const { sambungan, masuk } = await Sambungan.buka(kode, nama);
    const s = new Sesi(masuk.kode, nama, ruangan, new Fisika(ruangan), suara, sambungan);
    s.mulai(sambungan, masuk);
    return s;
  }

  get host(): number | null {
    return pilihHost(this.anggota);
  }

  get sayaHost(): boolean {
    return this.host === this.id;
  }

  get bangunan(): Bangunan | null {
    return this.simulasi?.markas.bangunan ?? this.salinanBangunan;
  }

  /** Bagian langkah masukan yang sudah berjalan saat bingkai ini, setelah `detak` dengan waktu yang sama. */
  alfaLangkah(kini: number): number {
    return (this.sisaMasukan + kini - this.detakLalu) / LANGKAH_MASUKAN;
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
    this.buatPrediksi();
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
    this.simpanSekarang();
    this.selesai = true;
    this.sambungan.tutup();
    this.jala.tutup();
    this.lepasHost();
  }

  /** Mengirim perubahan yang masih menunggu, misalnya saat halaman ditutup. */
  simpanSekarang(): void {
    this.penyimpan?.sekarang(performance.now());
  }

  private lepasHost(): void {
    this.salinanBangunan = this.bangunan;
    this.simulasi = null;
    this.penyimpan = null;
  }

  /** Dipanggil di setiap bingkai layar dengan waktu bingkainya, supaya langkah gerak seirama dengan gambarnya. */
  detak(kini: number): void {
    // Waktu bingkai layar bisa sedikit lebih tua daripada detak cadangan yang datang sebelumnya.
    if (this.selesai || kini <= this.detakLalu) return;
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
    this.simpanan = masuk.simpanan;
    this.jala = new Jala(masuk.id, masuk.relay, (ke, isi) => this.sambungan.kirim({ j: 'sinyal', ke, isi }));
    this.jala.pasangMikrofon(this.trek);
    this.jala.onGerak = (dari, paket) => this.terimaGerak(dari, paket);
    this.jala.onPenting = (dari, pesan) => this.terimaPenting(dari, pesan as PesanPenting | null);
    this.jala.onSiap = (id) => {
      if (id === this.host) this.mintaTurun();
      if (!this.simulasi) return;
      if (this.simulasi.tim.markas) this.jala.kirimPenting(id, tulisBangun({ semua: [...this.simulasi.markas.bangunan.semua.values()] }) satisfies PesanPenting);
      this.jala.kirimPenting(id, { j: 'tim', tim: this.simulasi.tim } satisfies PesanPenting);
    };
    this.jala.onStatus = () => this.onAnggota();
    this.jala.onAudio = (id, aliran) => this.suara.pasang(id, aliran);
    this.jala.onLepas = (id) => this.suara.lepas(id);
    sambungan.onPesan = (p) => this.terimaServer(p);
    sambungan.onTutup = (kode) => void this.sambungUlang(kode);
    this.gantiAnggota(masuk.anggota);
  }

  private async sambungUlang(kode: number): Promise<void> {
    this.jala.tutup();
    this.lepasHost();
    this.anggota = [];
    this.onTerputus(true);
    const batas = performance.now() + JARINGAN.batasPutusMs * 3;
    let gagal = new GagalMasuk(kode);
    while (!this.selesai && kode !== TOLAK.diganti && performance.now() < batas) {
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
    if (p.j === 'anggota') {
      if (p.simpanan !== undefined) this.simpanan = p.simpanan;
      this.gantiAnggota(p.anggota);
    }
    else if (p.j === 'mulai') {
      this.bermain = true;
      this.onMulai();
    } else if (p.j === 'sinyal') void this.jala.terimaSinyal(p.dari, p.isi);
    else if (p.j === 'chat') this.onChat(p.nama, p.teks, p.dari);
    else if (p.j === 'tersimpan') this.penyimpan?.tersimpan(p.nomor);
    else if (p.j === 'tolakSimpan') this.penyimpan?.ditolak(p.alasan);
  }

  private gantiAnggota(anggota: Anggota[]): void {
    const hostLama = this.host;
    this.anggota = anggota;
    const id = anggota.map((a) => a.id);
    this.jala.perbarui(id);
    for (const i of this.terakhirDengar.keys()) if (!id.includes(i)) this.terakhirDengar.delete(i);
    if (this.host !== hostLama) this.gantiHost();
    for (const i of this.simulasi?.idTercatat ?? []) if (!id.includes(i)) this.simulasi!.hapus(i);
    this.onAnggota();
  }

  /** Host baru melanjutkan dari potret terakhir yang diterimanya. */
  private gantiHost(): void {
    this.hostSejak = performance.now();
    if (this.sayaHost) {
      const { tim, simpanan } = this;
      const sim = new Simulasi(this.ruangan, this.fisika, tim && { potret: this.penyangga.terakhir, tim, bangunan: this.bangunan });
      sim.idHost = this.id;
      sim.namaPemain = (i) => this.anggota.find((a) => a.id === i)?.nama ?? '';
      this.simulasi = sim;
      this.penyimpan = new Penyimpan(sim.markas, (p) => this.sambungan.kirim(p));
      // Tim sempat bermain dengan host lain selama perangkat ini terputus.
      const tertinggal = tim?.markas && simpanan && simpanan.nomor > tim.simpanKe && simpanan.pemegang !== tim.pemegang;
      // Tanpa keadaan tim, yang bisa dilanjutkan hanya simpanan terakhir di server.
      if (tertinggal || (!tim && this.prediksi && !this.ruanganUji)) this.bukaMarkas(sim);
      sim.tim.pemegang = this.id;
      for (const i of sim.idTercatat) this.terakhirDengar.set(i, performance.now());
      this.sebarkanTim(this.simulasi, true);
    } else this.lepasHost();
    this.mintaTurun();
  }

  private mintaTurun(): void {
    if (!this.prediksi || this.host === null) return;
    const { x, y, z } = this.prediksi.kini;
    this.turunLalu = performance.now();
    if (this.simulasi) this.simulasi.tambah(this.id, { x, y, z }, this.tempatKe);
    else if (this.jala.siap(this.host)) this.jala.kirimPenting(this.host, { j: 'turun', posisi: { x, y, z }, tempat: this.tempatKe } satisfies PesanPenting);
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

  /** Host membawa tim kembali ke markas dari layar hasil. */
  kembaliKeMarkas(): void {
    if (this.simulasi?.tim.babak === 'hasil') this.simulasi.markas.masuk();
  }

  /** Membuka markas dari simpanan server, atau markas baru untuk tim yang baru dibuat. */
  private bukaMarkas(simulasi: Simulasi): void {
    const s = this.simpanan;
    simulasi.markas.buka(s ? structuredClone(s.markas) : markasBaru(), s && Bangunan.dari(s.potongan));
    simulasi.tim.simpanKe = s?.nomor ?? 0;
  }

  private langkahHost(simulasi: Simulasi, lewat: number, kini: number): void {
    if (this.prediksi && !this.ruanganUji && simulasi.tim.tempat.jenis === 'uji') this.bukaMarkas(simulasi);
    this.sisaSimulasi += lewat;
    const melangkah = this.sisaSimulasi >= LANGKAH_SIMULASI;
    while (this.sisaSimulasi >= LANGKAH_SIMULASI) {
      this.sisaSimulasi -= LANGKAH_SIMULASI;
      simulasi.langkah();
    }
    this.penyimpan?.detak(kini);
    this.sebarkanTim(simulasi);
    this.sisaPotret += lewat;
    // Potret diambil tepat setelah simulasi melangkah, supaya umurnya selalu sama saat dikirim.
    if (this.sisaPotret < LANGKAH_POTRET || !melangkah) return;
    this.sisaPotret %= LANGKAH_POTRET;
    const k = simulasi.ambilKejadian();
    if (k.length) {
      this.siarkan({ j: 'kejadian', k });
      this.terimaKejadian(k);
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
    if (potret.tempat !== (this.tempatKe & 255)) return;
    if (!this.penyangga.tambah(potret, kini) || !this.prediksi) return;
    const saya = potret.pemain.find((p) => p.id === this.id);
    if (saya) this.prediksi.cocokkan(saya);
    else if (kini - this.turunLalu > 1_500) this.mintaTurun();
  }

  private terimaPenting(dari: number, p: PesanPenting | null): void {
    if (p?.j === 'turun' && this.simulasi) {
      this.terakhirDengar.set(dari, performance.now());
      this.simulasi.tambah(dari, p.posisi, p.tempat);
    } else if (p?.j === 'aksi' && this.simulasi) this.simulasi.aksi(dari, p.aksi);
    else if (dari !== this.host || !p) return;
    else if (p.j === 'tim') this.terimaTim(p.tim);
    else if (p.j === 'kejadian') this.terimaKejadian(p.k);
    else if (p.j === 'bangun') this.terimaBangun(p);
  }

  private terimaKejadian(k: Kejadian[]): void {
    for (const n of k) if (n.j !== 'kabar' || n.id === undefined || n.id === this.id) this.onKejadian(n);
  }

  private terimaBangun(p: PesanBangun): void {
    const baca = ([n, ...r]: BernomorRingkas) => ({ n, ...uraikan(r) });
    const diMarkas = this.ruangan.markas;
    if (p.semua) {
      if (diMarkas) for (const n of this.salinanBangunan?.semua.keys() ?? []) this.fisika.aturPotongan(n, null);
      this.salinanBangunan = new Bangunan();
      for (const r of p.semua) this.salinanBangunan.pasang(baca(r));
      if (!diMarkas) return;
      this.fisika.pasangSemua([...this.salinanBangunan.semua.values()].filter(selesai));
      return this.onBangunan({ semua: [...this.salinanBangunan.semua.values()] });
    }
    const bangunan = (this.salinanBangunan ??= new Bangunan());
    const pasang = (p.pasang ?? []).map(baca);
    const lepas = p.lepas ?? [];
    for (const n of lepas) bangunan.lepas(n);
    for (const q of pasang) bangunan.pasang(q);
    if (!diMarkas) return;
    for (const n of lepas) this.fisika.aturPotongan(n, null);
    for (const q of pasang) this.fisika.aturPotongan(q.n, selesai(q) ? q : null);
    this.onBangunan({ pasang, lepas });
  }

  private sebarkanTim(simulasi: Simulasi, paksa = false): void {
    const perubahan = simulasi.markas.ambilPerubahan();
    if (perubahan) {
      this.siarkan(tulisBangun(perubahan));
      if (this.ruangan.markas && !perubahan.semua) this.onBangunan(perubahan);
    }
    if (!paksa && simulasi.tim.versi === this.tim?.versi) return;
    const tim = structuredClone(simulasi.tim);
    this.siarkan({ j: 'tim', tim });
    this.terimaTim(tim);
  }

  private terimaTim(tim: KeadaanTim): void {
    this.tim = tim;
    if (tim.tempat.ke !== this.tempatKe) this.pindah(tim);
    else if (!this.simulasi) this.fisika.aturPintu((id) => !!tim.objek[id]);
    if (this.prediksi) {
      this.prediksi.sifat = sifatPemain(tim, this.id);
      this.prediksi.beku = !!tim.adegan;
    }
    this.onTim();
  }

  /** Setiap pemain membangun tempat yang sama dari seed, jadi yang dikirim hanya keadaannya. */
  private pindah(tim: KeadaanTim): void {
    const lama = this.fisika;
    this.tempatKe = tim.tempat.ke;
    this.ruangan = this.simulasi?.ruangan ?? bangunTempat(tim);
    this.fisika = this.simulasi?.fisika ?? new Fisika(this.ruangan);
    if (!this.simulasi && this.ruangan.markas) this.fisika.pasangSemua([...(this.salinanBangunan?.semua.values() ?? [])].filter(selesai));
    this.fisika.aturPintu((id) => !!tim.objek[id]);
    this.penyangga.kosongkan();
    if (this.prediksi) this.buatPrediksi();
    if (lama !== this.fisika) lama.lepas();
    this.onTempat(this.ruangan);
    if (this.ruangan.markas) this.onBangunan({ semua: [...(this.bangunan?.semua.values() ?? [])] });
  }

  private buatPrediksi(): void {
    const p = this.ruangan.munculPemain[this.tempatSaya] ?? this.ruangan.munculPemain[0]!;
    this.prediksi = new Prediksi(this.fisika, { x: p.x, y: 0, z: p.z });
    this.prediksi.beku = !!this.tim?.adegan;
  }

  private siarkan(p: PesanPenting): void {
    for (const a of this.anggota) if (a.id !== this.id) this.jala.kirimPenting(a.id, p);
  }

  /** Karakter yang tidak terdengar lagi dilaporkan ke server, lalu dihapus setelah 10 detik. */
  private jaga(kini: number): void {
    const lapor = kini - this.laporLalu >= 1_000;
    if (lapor) this.laporLalu = kini;
    if (this.simulasi) {
      for (const id of this.simulasi.idTercatat) {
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
    const tuli = (dunia?.pemain.find((p) => p.id === this.id)?.debuff ?? 0) & (1 << DEBUFF.indexOf('tuli'));
    for (const a of this.anggota) {
      if (a.id === this.id) continue;
      const dia = dunia?.pemain.find((p) => p.id === a.id);
      let penguat = saya || dia ? 0 : 1;
      if (saya && dia) penguat = (dia.hantu ? peredamHantu : peredamJarak)(Math.hypot(saya.x - dia.x, saya.y - dia.y, saya.z - dia.z)) * (tuli ? VOICE_TULI : 1);
      this.suara.aturVolume(a.id, penguat);
    }
  }
}
