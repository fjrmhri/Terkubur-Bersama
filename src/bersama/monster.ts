import { EFEK_MONSTER } from '../data/efek';
import { dataMonster, KAWANAN, PERILAKU, type DataKuat, type DataMonster, type GerakanMonster, type IdMonster } from '../data/monster';
import type { Titik } from './ruangan';
import { suaraTerkeras, type SumberSuara, type Titik3 } from './suara';

export const KEADAAN_MONSTER = ['patroli', 'curiga', 'mengejar', 'mencari', 'kembali'] as const;
export type KeadaanMonster = (typeof KEADAAN_MONSTER)[number];

export interface Sasaran extends Titik3 {
  id: number;
  jongkok: boolean;
  tinggiMata: number;
  /** Tidak bisa dilihat, tetapi masih bisa didengar. */
  sembunyi: boolean;
}

export interface LingkunganMonster {
  terhalang(dari: Titik3, ke: Titik3): boolean;
  /** Null berarti jatah langkah ini habis, jadi dicoba lagi di langkah berikutnya. */
  cariJalur(m: Monster, ke: Titik): Titik[] | null;
  bebas(m: Monster, p: Titik): boolean;
  acak(): number;
}

export interface SeranganMonster {
  korban: number;
  gerakan: GerakanMonster;
  /** Arah satuan dari monster ke korban. */
  arahX: number;
  arahZ: number;
}

const RADIAN = Math.PI / 180;
const LAJU_PUTAR = 5;
/** Sudut di depan monster yang terkena pukulannya. */
const SUDUT_PUKUL = 70 * RADIAN;

interface EfekBerdetak {
  sisa: number;
  perDetik: number;
  /** Pemain yang memicunya, supaya bunuhannya tetap dihitung. */
  oleh: number;
}

/** Satu monster: indra, keadaan, gerak, serangan, nyawa, dan efek yang menempel. */
export class Monster {
  readonly data: DataMonster;
  x: number;
  z: number;
  arah = 0;
  laju = 0;
  keadaan: KeadaanMonster = 'patroli';
  nyawa: number;
  readonly nyawaMaks: number;
  /** Sisa ancang-ancang serangan. */
  ancang = 0;
  /** Nomor gerakan yang sedang dijalankan, atau -1. */
  gerakanKe = -1;

  readonly bakar: EfekBerdetak = { sisa: 0, perDetik: 0, oleh: 0 };
  readonly darah: EfekBerdetak = { sisa: 0, perDetik: 0, oleh: 0 };
  lambat = 0;
  sisaLambat = 0;
  sisaBeku = 0;
  sisaOleng = 0;
  /** Tambahan damage yang diterima dari tanda Scholar atau Mata Pemburu. */
  ditandai = 0;
  sisaTanda = 0;
  /** Pemain terakhir yang diburu, untuk tanda dari belakang dan pancingan. */
  sasaranId: number | null = null;
  /** Ruangan yang dijaganya. */
  bagian = 0;
  /** Pemain yang diwakilinya di Arena Latihan, atau nol untuk monster biasa. */
  pemilik = 0;
  /** Pemain yang diikat akar ini, atau yang punggungnya ditempeli lintah ini. */
  mengikat = 0;
  /** Tinggi kaki dari lantai, untuk yang menempel di punggung. */
  dasar = 0;
  /** Sedang di bawah lantai: tidak bisa dilihat, dipukul, atau memukul. */
  terkubur: boolean;
  /** Sedang menyamar sebagai pemain `terkait`. Geraknya diatur `pura`. */
  menyamar: boolean;
  terkait = 0;
  pura: { ke: Titik; laju: number } | null = null;
  /** Pemain yang diburu sampai mati, atau nol. */
  kunci = 0;
  /** Penguatan dari mandor di dekatnya, dihitung ulang setiap langkah. */
  penguat: DataKuat | null = null;
  /** Sisa nyawa lapisan pelindung. */
  lapis: number;
  readonly lapisMaks: number;
  buta: boolean;
  /** Pengali kecepatan dan nomor fase, diatur mekanik bos. */
  cepat = 1;
  fase = 1;
  /** Belum bangun, jadi tidak bergerak dan tidak bisa dilukai. */
  tidur = false;
  /** Sisa waktu merapal mekanik. Selama itu ia diam. */
  sisaRapal = 0;
  /** Boleh mulai menyerang. Gerombolan bergiliran, diatur `PengaturKawanan`. */
  giliran = true;
  /** Tempat menunggu giliran di sekeliling pemain, atau null untuk langsung mendekat. */
  tempatKepung: Titik | null = null;

  /** Pemain yang jejaknya sedang hilang, beserta sisa waktunya. */
  private readonly lupa = new Map<number, number>();
  private kebalOleng = 0;
  private pemancing = 0;
  private sisaPancing = 0;
  private sisaTerjang = 0;
  private terjangX = 0;
  private terjangZ = 0;
  private readonly kena = new Set<number>();
  private sisaPulih = 0;
  private readonly jeda: number[];

  private tujuan: Titik;
  private jalur: Titik[] = [];
  private umurJalur = Infinity;
  private titikPatroli = 0;
  private sisa = 0;
  private hilang = 0;
  private jedaDengar = 0;
  private sejakDengar = Infinity;
  private dengarBeruntun = 0;
  private lamaLihat = 0;
  /** Sisa waktu berdiri diam menyimak suara pertama. */
  private sisaSimak = 0;
  /** Arah lari sasaran terakhir, dalam meter per detik. */
  private lariX = 0;
  private lariZ = 0;

  constructor(
    readonly id: number,
    readonly jenis: IdMonster,
    readonly patroli: readonly Titik[],
    pengaliNyawa = 1,
  ) {
    this.data = dataMonster(jenis);
    this.buta = this.data.buta;
    this.terkubur = !!(this.data.terkubur ?? this.data.asap);
    this.menyamar = !!this.data.samar;
    this.x = patroli[0]!.x;
    this.z = patroli[0]!.z;
    this.nyawa = this.nyawaMaks = Math.round(this.data.nyawa * pengaliNyawa);
    this.lapis = this.lapisMaks = Math.round((this.data.lapis?.nyawa ?? 0) * pengaliNyawa);
    this.jeda = this.data.gerakan.map(() => 0);
    this.tujuan = patroli[0]!;
  }

  get hidup(): boolean {
    return this.nyawa > 0;
  }

  get besar(): boolean {
    return this.data.kelas === 'elite' || this.data.kelas === 'bos';
  }

  /** Sedang menerjang dan bisa melukai siapa pun yang dilewati. */
  get menerjang(): boolean {
    return this.sisaTerjang > 0;
  }

  /** Sedang menghisap di punggung pemain. */
  get menempel(): boolean {
    return !!this.data.hisap && this.mengikat > 0;
  }

  /** Pemain yang sedang memancingnya, atau nol. */
  get dipancing(): number {
    return this.sisaPancing > 0 ? this.pemancing : 0;
  }

  get sadar(): boolean {
    return this.keadaan === 'mengejar';
  }

  /** Melanjutkan monster dari salinan keadaan terakhir saat host berganti. */
  lanjutkan(keadaan: KeadaanMonster, arah: number): void {
    this.arah = arah;
    if (keadaan === 'patroli' || keadaan === 'kembali') this.mulaiKembali();
    else this.mulaiMencari({ x: this.x, z: this.z });
  }

  /** Mendatangi sebuah titik, misalnya gelombang yang mencium keberadaan pemain. */
  datangi(t: Titik): void {
    this.mulaiMencari(t);
  }

  olengkan(paksa = false): boolean {
    if (this.kebalOleng > 0 || (this.besar && !paksa)) return false;
    this.sisaOleng = this.lamaEfek(EFEK_MONSTER.oleng.lama);
    this.kebalOleng = this.sisaOleng + (this.besar ? EFEK_MONSTER.oleng.kebalBesar : EFEK_MONSTER.oleng.kebal);
    this.batalkanSerangan();
    return true;
  }

  /** Terhuyung selama waktu tertentu, sebagai celah yang didapat tim. */
  goyahkan(lama: number): void {
    this.batalkanSerangan();
    this.sisaRapal = 0;
    this.sisaOleng = lama;
  }

  /** Berpindah tanpa berjalan. Jalur lamanya dibuang, karena bisa menembus dinding dari tempat yang baru. */
  letakkan({ x, z }: Titik): void {
    Object.assign(this, { x, z, jalur: [], umurJalur: Infinity });
  }

  tempel(t: Titik, arah: number, dasar: number): void {
    this.batalkanSerangan();
    Object.assign(this, { x: t.x, z: t.z, arah, dasar, laju: 0 });
  }

  lambatkan(kuat: number, lama: number): void {
    this.lambat = Math.min(EFEK_MONSTER.lambatMaks, Math.max(this.sisaLambat > 0 ? this.lambat : 0, kuat));
    this.sisaLambat = Math.max(this.sisaLambat, this.lamaEfek(lama));
  }

  bekukan(): void {
    this.sisaBeku = this.lamaEfek(EFEK_MONSTER.beku.lama);
    this.batalkanSerangan();
  }

  /** Kehilangan jejak satu pemain untuk sementara. */
  lupakan(id: number, lama: number): void {
    this.lupa.set(id, lama);
    if (this.keadaan === 'mengejar' && this.sasaranId === id) this.mulaiMencari(this.tujuan);
  }

  pancing(id: number, lama: number): void {
    this.pemancing = id;
    this.sisaPancing = lama;
  }

  /** Dipukul membuat monster menoleh ke penyerangnya. Monster buta hanya menebak dari bunyinya. */
  terluka(oleh: Titik & { id: number }): void {
    if (this.buta || this.keadaan === 'mengejar') return;
    this.kejar(oleh);
  }

  langkah(dt: number, semua: readonly Sasaran[], bunyi: readonly SumberSuara[], dunia: LingkunganMonster): SeranganMonster[] {
    this.redakan(dt);
    const diingat = (s: { id: number }) => !this.lupa.has(s.id);
    const sasaran = this.lupa.size ? semua.filter(diingat) : semua;
    const suara = this.lupa.size ? bunyi.filter(diingat) : bunyi;
    this.laju = 0;
    if (this.tidur || this.sisaBeku > 0 || this.sisaOleng > 0) return [];

    if (this.menyamar) {
      this.berpura(dt, dunia);
      return [];
    }
    const telinga = { x: this.x, y: this.data.tinggiTelinga, z: this.z };
    const pasti = this.dipancing || this.kunci;
    const dipancing = pasti ? sasaran.find((s) => s.id === pasti) : undefined;
    const terdengar = dipancing ?? suaraTerkeras(telinga, suara, dunia.terhalang);
    const terlihat = this.buta ? null : this.lihat(sasaran, telinga, dunia);
    this.rasakan(dt, terdengar, terlihat, !!dipancing, dunia);

    if (this.sisaTerjang > 0) return this.terjang(dt, sasaran, dunia);
    if (this.sisaRapal > 0) return [];
    if (this.terkubur) {
      this.jalan(dt, dunia);
      return [];
    }
    const hasil = this.serang(dt, sasaran);
    if (this.gerakanKe < 0 && this.sisaPulih <= 0) this.jalan(dt, dunia);
    return hasil;
  }

  /** Mengurangi sisa waktu semua efek yang menempel. */
  redakan(dt: number): void {
    for (const k of ['sisaLambat', 'sisaBeku', 'sisaOleng', 'sisaTanda', 'kebalOleng', 'sisaPancing', 'sisaPulih', 'jedaDengar', 'sisaRapal', 'sisaSimak'] as const) {
      this[k] = Math.max(0, this[k] - dt);
    }
    if (this.sisaLambat <= 0) this.lambat = 0;
    if (this.sisaTanda <= 0) this.ditandai = 0;
    for (const [id, sisa] of this.lupa) {
      if (sisa <= dt) this.lupa.delete(id);
      else this.lupa.set(id, sisa - dt);
    }
    this.sejakDengar += dt;
    for (let i = 0; i < this.jeda.length; i++) this.jeda[i] = Math.max(0, this.jeda[i]! - dt);
  }

  private lamaEfek(lama: number): number {
    return this.data.kelas === 'bos' ? lama * EFEK_MONSTER.pengaliBos : lama;
  }

  /** Berhenti untuk memakai mekanik. */
  rapal(lama: number): void {
    this.batalkanSerangan();
    this.sisaRapal = lama;
  }

  private batalkanSerangan(): void {
    this.ancang = 0;
    this.gerakanKe = -1;
    this.sisaTerjang = 0;
  }

  private rasakan(dt: number, terdengar: (Titik & { id: number }) | null, terlihat: Sasaran | null, pasti: boolean, dunia: LingkunganMonster): void {
    let suaraBaru = false;
    if (terdengar && this.jedaDengar <= 0) {
      const beruntun = this.sejakDengar <= PERILAKU.jedaDengar * 1.5;
      this.dengarBeruntun = beruntun ? this.dengarBeruntun + 1 : 1;
      this.sejakDengar = 0;
      this.jedaDengar = PERILAKU.jedaDengar;
      suaraBaru = true;
    }
    this.lamaLihat = terlihat ? this.lamaLihat + dt : 0;

    // Suara selalu lebih menarik daripada penglihatan.
    const petunjuk = terdengar ?? terlihat;
    if (this.keadaan === 'mengejar') {
      if (petunjuk) {
        this.ingatArah(dt, petunjuk);
        this.hilang = 0;
        this.sasaranId = petunjuk.id;
        this.tujuan = { x: petunjuk.x, z: petunjuk.z };
      } else {
        this.hilang += dt;
        if (this.hilang >= PERILAKU.lamaHilang) this.mulaiMencari(this.dugaan(dunia));
      }
    } else if (petunjuk && (pasti || this.lamaLihat >= PERILAKU.lamaSekilas || (suaraBaru && this.dengarBeruntun >= 2))) {
      this.kejar(petunjuk);
    } else if (petunjuk && (suaraBaru || terlihat)) {
      // Yang tenang membeku dulu dan menoleh ke arah suara, baru mendatanginya.
      if (!terlihat && (this.keadaan === 'patroli' || this.keadaan === 'kembali')) this.sisaSimak = PERILAKU.lamaSimak;
      this.keadaan = 'curiga';
      this.sisa = PERILAKU.lamaCuriga;
      this.arahkan(petunjuk);
    } else {
      this.lanjutTanpaPetunjuk(dt, dunia);
    }
  }

  private kejar(t: Titik & { id: number }): void {
    this.keadaan = 'mengejar';
    this.hilang = 0;
    this.sasaranId = t.id;
    this.lariX = this.lariZ = 0;
    this.arahkan(t);
  }

  private ingatArah(dt: number, t: Titik & { id: number }): void {
    if (t.id !== this.sasaranId || this.hilang > 0) {
      this.lariX = this.lariZ = 0;
      return;
    }
    const campur = Math.min(1, dt * 4);
    this.lariX += ((t.x - this.tujuan.x) / dt - this.lariX) * campur;
    this.lariZ += ((t.z - this.tujuan.z) / dt - this.lariZ) * campur;
  }

  /** Titik di depan arah lari pemain saat jejaknya hilang, sejauh masih lapang. */
  private dugaan(dunia: LingkunganMonster): Titik {
    const laju = Math.hypot(this.lariX, this.lariZ);
    let sampai = this.tujuan;
    if (laju < 1) return sampai;
    for (let d = 1; d <= PERILAKU.jarakCegat; d++) {
      const t = { x: this.tujuan.x + (this.lariX / laju) * d, z: this.tujuan.z + (this.lariZ / laju) * d };
      if (!dunia.bebas(this, t)) break;
      sampai = t;
    }
    return sampai;
  }

  private lanjutTanpaPetunjuk(dt: number, dunia: LingkunganMonster): void {
    const sampai = Math.hypot(this.tujuan.x - this.x, this.tujuan.z - this.z) < 0.4 || this.buntu;
    this.sisa -= dt;
    switch (this.keadaan) {
      case 'curiga':
        if (this.sisa <= 0) this.mulaiKembali();
        break;
      case 'mencari':
        if (this.sisa <= 0) this.mulaiKembali();
        else if (sampai) {
          this.hilang += dt;
          if (this.hilang >= PERILAKU.jedaPeriksa) {
            this.hilang = 0;
            const sudut = dunia.acak() * Math.PI * 2;
            const r = PERILAKU.radiusPeriksa * (0.4 + 0.6 * dunia.acak());
            this.arahkan({ x: this.x + Math.cos(sudut) * r, z: this.z + Math.sin(sudut) * r });
          }
        }
        break;
      case 'kembali':
        if (sampai) {
          this.keadaan = 'patroli';
          this.sisa = PERILAKU.jedaPatroli;
        }
        break;
      case 'patroli':
        if (sampai && this.sisa <= 0) {
          this.titikPatroli = (this.titikPatroli + 1) % this.patroli.length;
          this.arahkan(this.patroli[this.titikPatroli]!);
        } else if (!sampai) this.sisa = PERILAKU.jedaPatroli;
        break;
    }
  }

  private lihat(sasaran: readonly Sasaran[], mata: Titik3, dunia: LingkunganMonster): Sasaran | null {
    let terbaik: Sasaran | null = null;
    let dekat = Infinity;
    for (const s of sasaran) {
      if (s.sembunyi) continue;
      const dx = s.x - this.x;
      const dz = s.z - this.z;
      const jarak = Math.hypot(dx, dz);
      const batas = this.data.jarakPandang * (s.jongkok ? this.data.pandangJongkok : 1);
      if (jarak > batas || jarak >= dekat) continue;
      if (selisihSudut(Math.atan2(-dx, -dz), this.arah) > (this.data.sudutPandang / 2) * RADIAN) continue;
      if (dunia.terhalang(mata, { x: s.x, y: s.y + s.tinggiMata, z: s.z })) continue;
      dekat = jarak;
      terbaik = s;
    }
    return terbaik;
  }

  private serang(dt: number, sasaran: readonly Sasaran[]): SeranganMonster[] {
    const korban = sasaran.find((s) => s.id === this.sasaranId);
    const jarak = korban ? Math.max(0, Math.hypot(korban.x - this.x, korban.z - this.z) - BADAN_KORBAN) : Infinity;
    if (this.gerakanKe >= 0) {
      const g = this.data.gerakan[this.gerakanKe]!;
      // Seruduk mengunci arahnya di akhir ancang-ancang, jadi pemain sempat menyingkir.
      if (korban && (g.jenis === 'pukul' || this.ancang > 0.3)) this.hadap(Math.atan2(this.x - korban.x, this.z - korban.z), dt);
      this.ancang = Math.max(0, this.ancang - dt);
      if (this.ancang > 0) return [];
      this.gerakanKe = -1;
      if (g.jenis === 'seruduk') {
        this.gerakanKe = this.data.gerakan.indexOf(g);
        this.sisaTerjang = g.lama;
        this.terjangX = -Math.sin(this.arah);
        this.terjangZ = -Math.cos(this.arah);
        this.kena.clear();
        return [];
      }
      this.sisaPulih = g.pulih;
      return this.kenai(sasaran, g, g.sampai * 1.25);
    }
    if (this.keadaan !== 'mengejar' || this.hilang > 0 || this.sisaPulih > 0 || !korban || !this.giliran) return [];
    const pilih = this.data.gerakan.findIndex((g, i) => this.jeda[i]! <= 0 && (g.fase ?? 1) <= this.fase && jarak >= g.dari && jarak <= g.sampai);
    if (pilih >= 0) {
      const g = this.data.gerakan[pilih]!;
      this.gerakanKe = pilih;
      this.ancang = g.ancang;
      this.jeda[pilih] = g.jeda;
    }
    return [];
  }

  /** Pemain terdekat di depan monster yang terkena satu pukulan. */
  private kenai(sasaran: readonly Sasaran[], g: GerakanMonster, jangkauan: number): SeranganMonster[] {
    const kena = sasaran
      .map((s) => ({ s, dx: s.x - this.x, dz: s.z - this.z }))
      .map((k) => ({ ...k, d: Math.max(0.01, Math.hypot(k.dx, k.dz)) }))
      .filter((k) => k.d - BADAN_KORBAN <= jangkauan && Math.abs(k.s.y) < this.data.tinggi && (k.d < 0.8 || selisihSudut(Math.atan2(-k.dx, -k.dz), this.arah) < SUDUT_PUKUL))
      .sort((a, b) => Number(b.s.id === this.sasaranId) - Number(a.s.id === this.sasaranId) || a.d - b.d)[0];
    return kena ? [{ korban: kena.s.id, gerakan: g, arahX: kena.dx / kena.d, arahZ: kena.dz / kena.d }] : [];
  }

  private terjang(dt: number, sasaran: readonly Sasaran[], dunia: LingkunganMonster): SeranganMonster[] {
    const g = this.data.gerakan[this.gerakanKe]!;
    this.sisaTerjang = Math.max(0, this.sisaTerjang - dt);
    this.laju = g.laju;
    const maju = { x: this.x + this.terjangX * g.laju * dt, z: this.z + this.terjangZ * g.laju * dt };
    const menabrak = !dunia.bebas(this, maju);
    if (menabrak) {
      this.batalkanSerangan();
      // Menabrak dinding membuatnya terhuyung lebih lama, celah untuk menyerang.
      this.sisaPulih = g.pulih * 1.5;
    } else {
      this.x = maju.x;
      this.z = maju.z;
    }
    const hasil: SeranganMonster[] = [];
    for (const s of sasaran) {
      const d = Math.hypot(s.x - this.x, s.z - this.z);
      if (this.kena.has(s.id) || d > this.data.jariJari + BADAN_KORBAN + 0.25) continue;
      this.kena.add(s.id);
      hasil.push({ korban: s.id, gerakan: g, arahX: this.terjangX, arahZ: this.terjangZ });
    }
    if (this.sisaTerjang <= 0 && !menabrak) {
      this.batalkanSerangan();
      this.sisaPulih = g.pulih;
    }
    return hasil;
  }

  /** Berjalan seperti pemain ke tujuan yang ditentukan pengatur watak. */
  private berpura(dt: number, dunia: LingkunganMonster): void {
    this.umurJalur += dt;
    if (!this.pura || this.sisaRapal > 0) return;
    const { ke, laju } = this.pura;
    if (Math.hypot(ke.x - this.x, ke.z - this.z) < 0.3) return;
    this.perbaruiJalur(ke, dunia);
    this.telusuri(dt, laju * (1 - this.lambat));
  }

  /** Menoleh ke satu titik. */
  toleh(ke: Titik, dt: number): void {
    this.hadap(Math.atan2(this.x - ke.x, this.z - ke.z), dt);
  }

  private jalan(dt: number, dunia: LingkunganMonster): void {
    this.umurJalur += dt;
    if (this.keadaan === 'curiga' && this.sisaSimak > 0) return this.toleh(this.tujuan, dt);
    if (this.keadaan === 'mengejar' && this.hilang <= 0 && this.tempatKepung) return this.mengepung(dt, this.tempatKepung, dunia);
    const jarakTujuan = Math.hypot(this.tujuan.x - this.x, this.tujuan.z - this.z);
    const jangkauan = Math.min(...this.data.gerakan.filter((g) => g.jenis === 'pukul').map((g) => g.sampai));
    if (jarakTujuan < (this.keadaan === 'mengejar' ? jangkauan * 0.6 : 0.3)) {
      if (this.keadaan === 'mengejar') this.hadap(Math.atan2(this.x - this.tujuan.x, this.z - this.tujuan.z), dt);
      return;
    }
    this.perbaruiJalur(this.tujuan, dunia);
    const kecepatan =
      (this.keadaan === 'mengejar'
        ? this.data.kecepatanKejar
        : this.keadaan === 'curiga' || this.keadaan === 'mencari'
          ? this.data.kecepatanCuriga
          : this.data.kecepatanPatroli) *
      this.cepat * (1 - this.lambat) * (1 + (this.penguat?.cepat ?? 0));
    this.telusuri(dt, kecepatan);
  }

  /** Mengitari pemain sambil terus menatapnya, sampai gilirannya menyerang. */
  private mengepung(dt: number, ke: Titik, dunia: LingkunganMonster): void {
    const jarak = Math.hypot(ke.x - this.x, ke.z - this.z);
    if (jarak < 0.3) return this.toleh(this.tujuan, dt);
    this.perbaruiJalur(ke, dunia);
    const dekat = jarak < KAWANAN.jarakPelan;
    const kecepatan = (dekat ? this.data.kecepatanCuriga : this.data.kecepatanKejar) * this.cepat * (1 - this.lambat) * (1 + (this.penguat?.cepat ?? 0));
    this.telusuri(dt, kecepatan, dekat ? this.tujuan : undefined);
  }

  private perbaruiJalur(ke: Titik, dunia: LingkunganMonster): void {
    if (this.umurJalur <= 0.4) return;
    const jalur = dunia.cariJalur(this, ke);
    if (!jalur) return;
    this.jalur = jalur;
    this.umurJalur = 0;
  }

  /** `tatap` adalah titik yang dipandang selama berjalan. Tanpa itu ia menghadap ke arah jalannya. */
  private telusuri(dt: number, kecepatan: number, tatap?: Titik): void {
    if (tatap) this.toleh(tatap, dt);
    let sisa = kecepatan * dt;
    while (sisa > 0 && this.jalur.length) {
      const t = this.jalur[0]!;
      const dx = t.x - this.x;
      const dz = t.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01 && !tatap) this.hadap(Math.atan2(-dx, -dz), dt);
      const maju = Math.min(d, sisa);
      if (d > 0.01) {
        this.x += (dx / d) * maju;
        this.z += (dz / d) * maju;
      }
      sisa -= Math.max(maju, 0.001);
      if (maju >= d) this.jalur.shift();
      this.laju = kecepatan;
    }
  }

  private get buntu(): boolean {
    return this.umurJalur <= 0.4 && this.jalur.length === 0;
  }

  private arahkan(t: Titik): void {
    this.tujuan = { x: t.x, z: t.z };
    this.umurJalur = Infinity;
  }

  private mulaiMencari(t: Titik): void {
    this.keadaan = 'mencari';
    this.sisa = PERILAKU.lamaMencari;
    this.hilang = 0;
    this.sasaranId = null;
    this.arahkan(t);
  }

  private mulaiKembali(): void {
    this.keadaan = 'kembali';
    this.sasaranId = null;
    let dekat = Infinity;
    this.patroli.forEach((p, i) => {
      const d = Math.hypot(p.x - this.x, p.z - this.z);
      if (d < dekat) {
        dekat = d;
        this.titikPatroli = i;
      }
    });
    this.arahkan(this.patroli[this.titikPatroli]!);
  }

  private hadap(sudut: number, dt: number): void {
    const beda = Math.atan2(Math.sin(sudut - this.arah), Math.cos(sudut - this.arah));
    const maks = LAJU_PUTAR * dt;
    this.arah += Math.min(maks, Math.max(-maks, beda));
  }
}

/** Setengah lebar badan pemain. Jangkauan serangan dihitung sampai ke permukaannya. */
const BADAN_KORBAN = 0.3;

export function selisihSudut(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}
