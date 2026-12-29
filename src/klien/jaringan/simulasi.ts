import { buatAcak } from '../../bersama/acak';
import { caraGerak, Fisika, keadaanAwal, langkahGerak, langkahHantu, MASUKAN_DIAM, tinggiMata, type KeadaanGerak, type Masukan } from '../../bersama/gerak';
import { Monster, type KeadaanMonster, type LingkunganMonster } from '../../bersama/monster';
import { Kisi } from '../../bersama/navigasi';
import { durabilityMaks } from '../../bersama/armor';
import { DITAWAR, tolakBekal } from '../../bersama/bekal';
import { selesai, type Bangunan } from '../../bersama/bangun';
import { adalahArmor, adalahHantu, bawaanKosong, timKosong, type Barang, type Bawaan, type KeadaanTim } from '../../bersama/perlengkapan';
import { diDalam, type Ruangan, type Titik } from '../../bersama/ruangan';
import { gabunganTersedia, maksGabungan, tandaTerbanyak, hitungTanda, kartuTimAktif } from '../../bersama/tanda';
import { sifatPemain, SIFAT_BAWAAN, type Sifat } from '../../bersama/sifat';
import { levelAnggota, slotBekal } from '../../bersama/simpanan';
import { jarakDariVolume, jarakLangkah, type SumberSuara } from '../../bersama/suara';
import { buatSenjata, senjataBerjenis } from '../../bersama/tawaran';
import { tambahTingkah, type HitunganTingkah } from '../../bersama/tingkah';
import type { Aksi } from '../../bersama/tubuh';
import { ANGKA_ANOMALI } from '../../data/anomali';
import { adalahBos, KALI_DAMAGE_BOS, KALI_NYAWA_BOS } from '../../data/bos';
import { ANGKA_BEKAL, ID_BEKAL, RAMUAN, type IdBekal, type Ramuan } from '../../data/bekal';
import { DATA_DEBUFF, DEBUFF, type Debuff } from '../../data/debuff';
import { ID_GABUNGAN, type IdGabungan } from '../../data/gabungan';
import { BADAN } from '../../data/gerak';
import { ATURAN_ISYARAT, ISYARAT, type Isyarat } from '../../data/isyarat';
import { JARINGAN } from '../../data/jaringan';
import { HANTU, JATUH, KARAKTER } from '../../data/karakter';
import { KUTUKAN } from '../../data/kutukan';
import { PENGALI_NYAWA_PEMAIN, type IdMonster } from '../../data/monster';
import { ID_KARTU, type IdKartu } from '../../data/kartu';
import { IRAMA, JENIS_SENJATA, type Irama } from '../../data/senjata';
import { JARAK_SUARA } from '../../data/suara';
import { TANDA, type Tanda } from '../../data/tanda';
import type { Tingkah } from '../../data/tingkah';
import { WILAYAH, type NomorWilayah } from '../../data/wilayah';
import { PengaturAdegan } from './adegan';
import { DaftarBahaya } from './bahaya';
import { PengaturBos } from './bos';
import { PengaturEkspedisi } from './ekspedisi';
import { PengaturKawanan } from './kawanan';
import type { Kejadian } from './kejadian';
import { PengaturMarkas, type AksiMarkas } from './markas';
import { Pengaruh } from './pengaruh';
import { Tempur } from './tempur';
import { PengaturTeror } from './teror';
import { PengaturWatak } from './watak';

export interface PotretPemain extends KeadaanGerak {
  id: number;
  /** Nomor masukan terakhir yang sudah dihitung host. */
  nomor: number;
  putar: number;
  angguk: number;
  volume: number;
  /** Jarak suara pemain terdengar monster, dalam meter. */
  jarakSuara: number;
  nyawa: number;
  nyawaMaks: number;
  perisai: number;
  /** Pengali kecepatan dari irama dan debuff. */
  cepat: number;
  /** Bit irama yang sedang berlaku, sesuai urutan `IRAMA`. */
  irama: number;
  jatuh: boolean;
  hantu: boolean;
  /** Kemajuan pekerjaan yang ditahan, misalnya memanen, 0 sampai 1. */
  kerja: number;
  /** Bit debuff, sesuai urutan `DEBUFF`. */
  debuff: number;
  /** Bit potion yang masih bekerja, sesuai urutan `RAMUAN`. */
  ramuan: number;
  /** Sisa durability armor. */
  armor: number;
  /** Radius cahaya yang dipancarkan, dalam meter. */
  terang: number;
  /** Sisa jeda suara palsu, dalam detik. */
  jedaPalsu: number;
  /** Monster tidak bisa melihatnya. */
  sembunyi: boolean;
}

export interface PotretMonster {
  id: number;
  jenis: IdMonster;
  keadaan: KeadaanMonster;
  x: number;
  z: number;
  arah: number;
  laju: number;
  ancang: number;
  /** Nomor gerakan yang sedang dijalankan ditambah satu, atau nol. */
  gerakan: number;
  nyawa: number;
  nyawaMaks: number;
  efek: number;
  /** Ruangan yang dijaganya. */
  bagian: number;
  /** Sisa lapisan pelindung, 0 sampai 1. */
  lapis: number;
  /** Pemain yang ditiru atau diburu, atau nol. */
  terkait: number;
}

export const EFEK = { bakar: 1, darah: 2, lambat: 4, beku: 8, oleng: 16, ditandai: 32, menerjang: 64, merapal: 128, faseDua: 256, tidur: 512, menempel: 1024, dikuatkan: 2048, terkubur: 4096, menyamar: 8192 };

export interface Potret {
  waktu: number;
  /** Nomor tempat, supaya potret dari tempat lama bisa dibuang. */
  tempat: number;
  monster: PotretMonster[];
  pemain: PotretPemain[];
}

export type AksiTim =
  | { a: 'ambil'; n: number }
  | { a: 'pakai'; id: number }
  | { a: 'bekal'; slot: number }
  | { a: 'tanda'; tanda: Tanda }
  | { a: 'gabungan'; id: IdGabungan }
  | { a: 'palsu' }
  | { a: 'kartu'; id: IdKartu }
  | { a: 'suara'; ke: number }
  | { a: 'lemparUlang' }
  | { a: 'beli'; id: IdBekal }
  | { a: 'lewati' }
  | { a: 'isyarat'; jenis: Isyarat }
  | AksiMarkas;

export interface PemainSimulasi {
  id: number;
  gerak: KeadaanGerak;
  terakhir: Masukan;
  antre: Masukan[];
  jatah: number;
  jarakSuara: number;
  /** Bunyi bertarung bertahan sebentar supaya monster sempat mendengarnya. */
  suaraTempur: number;
  sisaSuaraTempur: number;
  sifat: Sifat;
  nyawa: number;
  perisai: number;
  sisaPerisai: number;
  pantulPerisai: number;
  irama: Partial<Record<Irama, { sisa: number; kuat: number; pulih: number; langkah: number; oleh: number }>>;
  debuff: Partial<Record<Debuff, number>>;
  ramuan: Partial<Record<Ramuan, number>>;
  /** Cahaya dan peredam bunyi dari perisai sihir. */
  perisaiTerang: number;
  perisaiSenyap: number;
  sisaSembunyi: number;
  jedaBeku: number;
  jedaPalsu: number;
  jedaJerit: number;
  /** Waktu isyarat tangan terakhir, supaya tidak bisa dibanjirkan. */
  isyaratLalu: number;
  /** Sisa waktu sebelum bangkit, atau nol kalau hidup. */
  sisaJatuh: number;
  /** Pekerjaan yang ditahan dengan E: memanen, atau mengisi rancangan di markas. */
  kerja: { id: number; sisa: number; lama: number; potongan?: boolean } | null;
}

const DT_MASUKAN = 1 / JARINGAN.masukanPerDetik;
/** Pencarian jalur paling banyak dalam satu langkah. Sisanya menunggu langkah berikutnya, supaya gerombolan tidak membuat satu langkah menjadi berat. */
const JATAH_JALUR = 5;
const JARAK_MEJA = 3.8;
const JARAK_PAKAI = 3.2;
/** Tombol boleh terlambat sebentar sebelum pekerjaan dianggap dilepas. */
const JEDA_LEPAS = 0.35;

/** Simulasi yang dijalankan host: gerak, monster, dan semua hasil pertarungan. */
export class Simulasi {
  readonly dt = 1 / JARINGAN.simulasiPerDetik;
  waktu = 0;
  readonly pemain = new Map<number, PemainSimulasi>();
  readonly monster = new Map<number, Monster>();
  readonly tim: KeadaanTim;
  readonly acak: () => number;
  readonly tempur: Tempur;
  readonly pengaruh: Pengaruh;
  readonly ekspedisi: PengaturEkspedisi;
  readonly markas: PengaturMarkas;
  readonly bahaya: DaftarBahaya;
  readonly watak: PengaturWatak;
  readonly kawanan: PengaturKawanan;
  readonly bos: PengaturBos;
  readonly teror: PengaturTeror;
  readonly adegan: PengaturAdegan;
  idHost = 0;
  namaPemain: (id: number) => string = () => '';
  private monsterKe = 0;
  private kejadian: Kejadian[] = [];
  private tingkah: Record<string, HitunganTingkah> = {};
  private readonly kisi = new Map<string, Kisi>();
  private readonly lingkungan: LingkunganMonster;

  constructor(
    public ruangan: Ruangan,
    public fisika: Fisika,
    awal: { potret: Potret | null; tim: KeadaanTim; bangunan?: Bangunan | null } | null = null,
  ) {
    this.acak = buatAcak(awal ? ruangan.seed ^ Math.round(awal.potret?.waktu ?? 0) : ruangan.seed);
    this.lingkungan = {
      terhalang: (dari, ke) => this.fisika.terhalang(dari, ke),
      cariJalur: (m, ke) => (this.jatahJalur-- > 0 ? this.kisiUntuk(m).cari(m, ke) : null),
      bebas: (m, p) => this.kisiUntuk(m).bebas(p),
      acak: this.acak,
    };
    this.tempur = new Tempur(this);
    this.pengaruh = new Pengaruh(this);
    this.ekspedisi = new PengaturEkspedisi(this);
    this.markas = new PengaturMarkas(this);
    this.bahaya = new DaftarBahaya(this);
    this.watak = new PengaturWatak(this);
    this.kawanan = new PengaturKawanan(this);
    this.bos = new PengaturBos(this);
    this.teror = new PengaturTeror(this);
    this.adegan = new PengaturAdegan(this);
    if (awal) {
      this.tim = structuredClone(awal.tim);
      this.markas.lanjutkan(awal.bangunan ?? null);
      if (awal.potret) this.lanjutkan(awal.potret);
      else this.isiPenghuni();
      this.perbaruiPintu();
    } else {
      this.tim = timKosong();
      if (ruangan.objek.some((o) => o.jenis === 'meja')) {
        this.tim.meja = JENIS_SENJATA.map((j, i) => buatSenjata(this.acak, i + 1, senjataBerjenis(j)[Math.floor(this.acak() * senjataBerjenis(j).length)]!, 1, 0));
      }
      this.isiPenghuni();
    }
  }

  /** Memulai ekspedisi baru dari dungeon pertama. */
  mulaiEkspedisi(wilayah: NomorWilayah, seed: number, banyakPemain = this.pemain.size): void {
    this.ekspedisi.mulai(wilayah, seed, banyakPemain);
  }

  /** Memindahkan semua pemain ke tempat baru. */
  pindah(ruangan: Ruangan): void {
    this.ruangan = ruangan;
    this.fisika = new Fisika(ruangan);
    if (ruangan.markas) this.fisika.pasangSemua([...this.markas.bangunan.semua.values()].filter(selesai));
    this.markas.santai.kosongkan();
    this.kisi.clear();
    this.bersihkanMonster();
    this.isiPenghuni();
    // Kisinya mahal dibuat, jadi disiapkan sekarang selama layarnya gelap, bukan saat monster pertama bergerak.
    for (const m of this.monster.values()) this.kisiUntuk(m).siapkan();
    let i = 0;
    for (const p of this.pemain.values()) {
      const t = ruangan.munculPemain[i++ % ruangan.munculPemain.length]!;
      Object.assign(p, { gerak: keadaanAwal(t.x, 0, t.z), kerja: null, irama: {}, debuff: {}, ramuan: {}, sisaSembunyi: 0, perisai: 0, jarakSuara: 0, sisaSuaraTempur: 0 });
      p.sisaJatuh = 0;
    }
    this.perbaruiPintu();
    this.hitungSemua();
    for (const p of this.pemain.values()) {
      p.gerak.stamina = p.sifat.staminaMaks;
      if (ruangan.markas) p.nyawa = p.sifat.nyawaMaks;
    }
    this.sesuaikanNyawaMonster();
    this.tim.versi++;
  }

  nomorMonster(): number {
    return ++this.monsterKe;
  }

  get pengaliNyawa(): number {
    return this.kaliNyawa(PENGALI_NYAWA_PEMAIN);
  }

  private kaliNyawa(menurutPemain: readonly number[]): number {
    return menurutPemain[Math.min(4, Math.max(1, this.pemain.size)) - 1]! * (1 + KUTUKAN.nyawa * this.kutukan) * (1 + (this.bulanDarah ? ANGKA_ANOMALI.bulanDarah.nyawa : 0));
  }

  private get kutukan(): number {
    return this.tim.ekspedisi?.kutukan ?? 0;
  }

  private get bulanDarah(): boolean {
    return !!this.tim.ekspedisi?.anomali.includes('bulanDarah');
  }

  bersihkanMonster(): void {
    this.monster.clear();
    for (const d of [this.tempur, this.pengaruh, this.bahaya, this.watak, this.kawanan, this.bos, this.teror]) d.kosongkan();
  }

  /** Menyamakan tabrakan dan jalur monster dengan pintu yang tertutup. */
  perbaruiPintu(): void {
    const tertutup = (id: number) => !!this.tim.objek[id];
    this.fisika.aturPintu(tertutup);
    for (const k of this.kisi.values()) k.aturPintu(tertutup);
  }

  private isiPenghuni(): void {
    for (const p of this.ruangan.penghuni) {
      const m = new Monster(this.nomorMonster(), p.jenis, p.patroli);
      m.bagian = p.bagian;
      m.tidur = adalahBos(p.jenis);
      this.monster.set(m.id, m);
    }
  }

  get idPemain(): number[] {
    return [...this.pemain.keys()];
  }

  /** Pemain yang masih bisa bertindak dan diserang. */
  get berdiri(): PemainSimulasi[] {
    return [...this.pemain.values()].filter((p) => !this.tumbang(p));
  }

  /** Tergeletak, atau melayang sebagai hantu. */
  tumbang(p: PemainSimulasi): boolean {
    return p.sisaJatuh > 0 || adalahHantu(this.tim.pemain[p.id]);
  }

  /** Semua yang masih tercatat di tim, termasuk yang belum tersambung ke host baru. */
  get idTercatat(): number[] {
    return [...new Set([...this.pemain.keys(), ...Object.keys(this.tim.pemain).map(Number)])];
  }

  /** Pemberitahuan untuk satu pemain saja. */
  kabari(id: number, teks: string): void {
    this.catat({ j: 'kabar', teks, id });
  }

  catat(k: Kejadian): void {
    this.kejadian.push(k);
    if (k.j === 'luka' && k.hasil !== 'tangkis') this.hitung(k.id, 'luka', k.jumlah);
    else if (k.j === 'kena') this.hitung(k.oleh, 'tebas', k.jumlah);
    else if (k.j === 'jatuh') this.hitung(k.id, 'gugur', 1);
    else if (k.j === 'sembuh') this.hitung(k.id, 'sembuh', k.jumlah);
    else if (k.j === 'isyarat') this.hitung(k.id, 'isyarat', 1);
  }

  /** Dihitung di sini dulu, lalu dipindah ke keadaan tim saat berganti tempat. */
  private hitung(id: number, jenis: Tingkah, jumlah: number): void {
    const nama = this.tim.pemain[id]?.nama;
    if (nama && this.tim.tempat.jenis === 'dungeon') tambahTingkah(this.tingkah, nama, jenis, jumlah);
  }

  /** Mengambil hitungan sejak pengambilan terakhir. */
  ambilTingkah(): Record<string, HitunganTingkah> {
    const t = this.tingkah;
    this.tingkah = {};
    return t;
  }

  ambilKejadian(): Kejadian[] {
    const k = this.kejadian;
    this.kejadian = [];
    return k;
  }

  /** Posisi hanya dipakai kalau pemain itu memang sedang berada di tempat ini. */
  tambah(id: number, posisi?: { x: number; y: number; z: number }, tempat = this.tim.tempat.ke): void {
    if (this.pemain.has(id)) return;
    const titik = this.ruangan.munculPemain;
    const batas = this.ruangan.ukuran / 2;
    const wajar =
      posisi &&
      tempat === this.tim.tempat.ke &&
      [posisi.x, posisi.y, posisi.z].every(Number.isFinite) &&
      Math.max(Math.abs(posisi.x), Math.abs(posisi.z)) < batas &&
      posisi.y >= -0.1 &&
      posisi.y < batas;
    const p = titik[this.pemain.size % titik.length]!;
    this.pasang(id, wajar ? keadaanAwal(posisi.x, posisi.y, posisi.z) : keadaanAwal(p.x, 0, p.z), MASUKAN_DIAM);
    const baru = !this.tim.pemain[id];
    this.tim.pemain[id] ??= bawaanKosong(this.namaPemain(id), slotBekal(this.tim.markas));
    this.markas.pemainMasuk(this.tim.pemain[id]!.nama);
    if (baru) this.ekspedisi.sambut(this.pemain.get(id)!);
    this.hitungSemua();
    this.sesuaikanNyawaMonster();
    this.tim.versi++;
  }

  hapus(id: number): void {
    const p = this.pemain.get(id);
    const b = this.tim.pemain[id];
    if (!p && !b) return;
    this.pemain.delete(id);
    this.markas.pemainKeluar(id);
    // Di dungeon, bawaannya disimpan sampai ia kembali. Di ruangan uji, senjatanya kembali ke meja.
    if (b && !this.ekspedisi.simpanAbsen(id, b, p) && !this.markas.aktif) this.kembalikan(b.senjata, b.armor);
    delete this.tim.pemain[id];
    this.hitungSemua();
    this.tim.siap = this.tim.siap.filter((i) => i !== id);
    this.tim.versi++;
    this.ekspedisi.periksaSiap();
  }

  terima(id: number, masukan: readonly Masukan[]): void {
    const p = this.pemain.get(id);
    if (!p) return;
    for (const m of masukan) {
      const akhir = p.antre.at(-1)?.nomor ?? p.terakhir.nomor;
      if (m.nomor > akhir) p.antre.push(m);
    }
    const lebih = p.antre.length - JARINGAN.maksAntreanMasukan;
    if (lebih > 0) p.antre.splice(0, lebih);
  }

  aksi(id: number, a: AksiTim): void {
    const p = this.pemain.get(id);
    if (!p || !a) return;
    if (a.a === 'lewati') return this.adegan.lewati(id);
    if (this.adegan.berjalan) return;
    if (a.a === 'isyarat') return this.isyarat(p, a.jenis);
    if (a.a === 'kartu' && ID_KARTU.includes(a.id)) this.ekspedisi.pilihKartu(id, a.id);
    else if (a.a === 'suara' && Number.isInteger(a.ke)) this.ekspedisi.pilihCabang(id, a.ke);
    else if (a.a === 'tanda' && TANDA.includes(a.tanda)) this.pilihTanda(id, a.tanda);
    else if (a.a === 'gabungan' && ID_GABUNGAN.includes(a.id)) this.pilihGabungan(a.id);
    if (this.markas.aktif) return this.markas.aksi(p, a as AksiMarkas);
    if (this.tumbang(p)) return;
    if (a.a === 'lemparUlang') return this.ekspedisi.lemparUlang(p);
    if (a.a === 'beli' && ID_BEKAL.includes(a.id)) return this.ekspedisi.beli(p, a.id);
    if (a.a === 'ambil') this.ambil(p, a.n);
    else if (a.a === 'bekal') this.pakaiBekal(p, a.slot);
    else if (a.a === 'palsu') this.pengaruh.pasangSuaraPalsu(p, this.tempur.titikBidik(p, p.sifat.daya.suaraPalsu?.jarak ?? 0));
    else if (a.a === 'pakai') {
      const o = this.ruangan.objek.find((b) => b.id === a.id);
      if (o && this.dekat(p, o)) this.ekspedisi.pakai(p, o);
    }
  }

  private isyarat(p: PemainSimulasi, jenis: Isyarat): void {
    if (!ISYARAT.includes(jenis) || p.sisaJatuh > 0 || this.waktu - p.isyaratLalu < ATURAN_ISYARAT.jeda * 1000) return;
    p.isyaratLalu = this.waktu;
    this.catat({ j: 'isyarat', id: p.id, jenis });
    this.watak.dipanggil(p);
    if (jenis === 'tunjuk') this.catat({ j: 'area', jenis: 'tunjuk', ...this.tempur.titikBidik(p, ATURAN_ISYARAT.jauh), r: 0.6, lama: ATURAN_ISYARAT.lama });
  }

  aturBawaan(id: number, b: Bawaan): void {
    this.tim.pemain[id] = b;
    this.tim.versi++;
    this.hitungSemua();
  }

  langkah(): void {
    this.waktu += this.dt * 1000;
    this.jatahJalur = JATAH_JALUR;
    for (const p of this.pemain.values()) this.gerakkan(p);
    if (this.adegan.berjalan) return this.adegan.langkah();
    this.tempur.langkah(this.dt);
    this.ekspedisi.langkah(this.dt);
    this.markas.langkah(this.dt);
    // Racun dan kabut berhenti selama tim memilih kartu dan cabang.
    if (this.ekspedisi.tertidur || (this.tim.ekspedisi && this.tim.babak !== 'dungeon')) return;
    this.pengaruh.langkah(this.dt);
    if (this.markas.aktif) return;
    this.bos.langkah(this.dt);
    this.bahaya.langkah(this.dt);
    this.watak.langkah(this.dt);
    this.kawanan.langkah(this.dt);
    this.teror.langkah(this.dt);

    const semua = this.berdiri;
    const sasaran = semua.map((p) => ({
      id: p.id, x: p.gerak.x, y: p.gerak.y, z: p.gerak.z, jongkok: p.gerak.jongkok, tinggiMata: tinggiMata(p.gerak.jongkok), sembunyi: p.sisaSembunyi > 0,
    }));
    const suara = semua.map((p): SumberSuara => ({
      id: p.id, x: p.gerak.x, y: p.gerak.y + tinggiMata(p.gerak.jongkok), z: p.gerak.z, jangkauan: p.jarakSuara,
    })).concat(this.pengaruh.suara);
    for (const m of this.monster.values()) {
      if (m.menempel) continue;
      for (const s of m.langkah(this.dt, sasaran, suara, this.lingkungan)) {
        const korban = this.pemain.get(s.korban)!;
        const { x, y, z, jongkok } = korban.gerak;
        // Pukulan tidak menembus tembok dan pintu.
        if (this.fisika.terhalang({ x: m.x, y: m.data.tinggi * 0.7, z: m.z }, { x, y: y + tinggiMata(jongkok), z })) continue;
        const kena = this.tempur.lukai(korban, m, s.gerakan.damage * this.kaliDamage(korban.id, m), s.gerakan.berat, s.arahX, s.arahZ, s.gerakan.debuff);
        if (kena) this.watak.mengenai(m, korban, s.gerakan);
      }
    }
    this.pisahkanMonster();
  }

  /** Menjalani ekspedisi tanpa teman. */
  get sendirian(): boolean {
    return !!this.tim.ekspedisi && this.pemain.size === 1;
  }

  /** Pengali damage monster ke satu pemain. */
  kaliDamage(id: number, m: Monster): number {
    const bos = m.data.kelas === 'bos' ? KALI_DAMAGE_BOS[Math.min(4, this.pemain.size) - 1]! : 1;
    return bos * this.watak.kaliKawan(id, m) * (1 + (m.penguat?.damage ?? 0)) * (this.bulanDarah ? 1 + ANGKA_ANOMALI.bulanDarah.damage : 1) * (1 + KUTUKAN.damage * this.kutukan) * this.kurangLevel(id);
  }

  /** Level di bawah saran wilayah membuat damage monster naik. */
  private kurangLevel(id: number): number {
    const { ekspedisi, markas, pemain } = this.tim;
    if (!ekspedisi || !markas) return 1;
    const kurang = Math.max(0, WILAYAH[ekspedisi.wilayah].level[0] - levelAnggota(markas, pemain[id]?.nama));
    return 1 + Math.min(KARAKTER.kurangLevel.maks, kurang * KARAKTER.kurangLevel.perLevel);
  }

  potret(): Potret {
    return {
      waktu: this.waktu,
      tempat: this.tim.tempat.ke & 255,
      monster: [...this.monster.values()].filter((m) => !m.pemilik).map((m) => ({
        id: m.id,
        jenis: m.jenis,
        keadaan: m.keadaan,
        x: m.x,
        z: m.z,
        arah: m.arah,
        laju: m.laju,
        ancang: m.ancang,
        gerakan: m.gerakanKe + 1,
        nyawa: Math.ceil(m.nyawa),
        nyawaMaks: m.nyawaMaks,
        efek:
          (m.bakar.sisa > 0 ? EFEK.bakar : 0) |
          (m.darah.sisa > 0 ? EFEK.darah : 0) |
          (m.sisaLambat > 0 ? EFEK.lambat : 0) |
          (m.sisaBeku > 0 ? EFEK.beku : 0) |
          (m.sisaOleng > 0 ? EFEK.oleng : 0) |
          (m.sisaTanda > 0 ? EFEK.ditandai : 0) |
          (m.menerjang ? EFEK.menerjang : 0) |
          (m.sisaRapal > 0 ? EFEK.merapal : 0) |
          (m.fase > 1 ? EFEK.faseDua : 0) |
          (m.tidur ? EFEK.tidur : 0) |
          (m.menempel ? EFEK.menempel : 0) |
          (m.penguat ? EFEK.dikuatkan : 0) |
          (m.terkubur ? EFEK.terkubur : 0) |
          (m.menyamar ? EFEK.menyamar : 0),
        bagian: m.bagian,
        lapis: m.lapisMaks ? m.lapis / m.lapisMaks : 0,
        terkait: m.terkait || m.kunci,
      })),
      pemain: [...this.pemain.values()].map((p) => ({
        ...p.gerak,
        id: p.id,
        nomor: p.terakhir.nomor,
        putar: p.terakhir.putar,
        angguk: p.terakhir.angguk,
        volume: p.terakhir.volume,
        jarakSuara: p.jarakSuara,
        nyawa: Math.ceil(p.nyawa),
        nyawaMaks: p.sifat.nyawaMaks,
        perisai: Math.ceil(p.perisai),
        cepat: this.kecepatan(p),
        irama: IRAMA.reduce((b, j, i) => b | (p.irama[j] ? 1 << i : 0), 0),
        jatuh: p.sisaJatuh > 0,
        hantu: adalahHantu(this.tim.pemain[p.id]),
        kerja: p.kerja ? 1 - Math.max(0, p.kerja.sisa) / p.kerja.lama : 0,
        debuff: DEBUFF.reduce((b, d, i) => b | (p.debuff[d] ? 1 << i : 0), 0),
        ramuan: RAMUAN.reduce((b, r, i) => b | (p.ramuan[r] ? 1 << i : 0), 0),
        armor: this.tim.pemain[p.id]?.armor?.sisa ?? 0,
        terang: Math.max(p.sifat.daya.terang ?? 0, p.perisai > 0 ? p.perisaiTerang : 0),
        jedaPalsu: p.jedaPalsu,
        sembunyi: p.sisaSembunyi > 0,
      })),
    };
  }

  private lanjutkan(potret: Potret): void {
    this.waktu = potret.waktu;
    for (const p of potret.pemain) {
      this.pasang(p.id, { ...p }, { ...MASUKAN_DIAM, nomor: p.nomor, putar: p.putar, angguk: p.angguk });
      const baru = this.pemain.get(p.id)!;
      const armor = this.tim.pemain[p.id]?.armor;
      if (armor && armor.sisa > 0) armor.sisa = p.armor;
      this.hitungUlang(p.id);
      DEBUFF.forEach((d, i) => p.debuff & (1 << i) && (baru.debuff[d] = DATA_DEBUFF[d].lama));
      RAMUAN.forEach((r, i) => p.ramuan & (1 << i) && (baru.ramuan[r] = ANGKA_BEKAL[r].lama));
      baru.nyawa = p.nyawa;
      baru.sisaJatuh = p.jatuh ? JATUH.lama : 0;
    }
    this.hitungSemua();
    // Boneka latihan milik host lama, karena duelnya berakhir saat host berganti.
    for (const q of this.markas.aktif ? [] : potret.monster) {
      const m = new Monster(q.id, q.jenis, [{ x: q.x, z: q.z }, ...this.titikJaga(q)]);
      m.bagian = q.bagian;
      this.monsterKe = Math.max(this.monsterKe, q.id);
      const lapisMaks = Math.round((m.lapisMaks * q.nyawaMaks) / m.nyawaMaks);
      Object.assign(m, { x: q.x, z: q.z, nyawa: q.nyawa, nyawaMaks: q.nyawaMaks, tidur: !!(q.efek & EFEK.tidur), terkubur: !!(q.efek & EFEK.terkubur), menyamar: !!(q.efek & EFEK.menyamar), [m.data.buru ? 'kunci' : 'terkait']: q.terkait, lapisMaks, lapis: lapisMaks * q.lapis });
      if (q.efek & EFEK.menempel) m.mengikat = potret.pemain.filter((p) => p.debuff & (1 << DEBUFF.indexOf('dihisap'))).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]?.id ?? 0;
      m.lanjutkan(q.keadaan, q.arah);
      this.monster.set(q.id, m);
    }
    this.perbaruiPintu();
  }

  private titikJaga(p: Titik): Titik[] {
    return this.ruangan.bagian.find((b) => diDalam(b, p))?.jaga.slice(0, 3) ?? [];
  }

  private pasang(id: number, gerak: KeadaanGerak, terakhir: Masukan): void {
    this.pemain.set(id, {
      id, gerak, terakhir, antre: [], jatah: 0, jarakSuara: 0, suaraTempur: 0, sisaSuaraTempur: 0,
      sifat: SIFAT_BAWAAN, nyawa: SIFAT_BAWAAN.nyawaMaks, perisai: 0, sisaPerisai: 0, pantulPerisai: 0, irama: {}, sisaJatuh: 0, kerja: null,
      debuff: {}, ramuan: {}, perisaiTerang: 0, perisaiSenyap: 0, sisaSembunyi: 0, jedaBeku: 0, jedaPalsu: 0, jedaJerit: 0, isyaratLalu: -Infinity,
    });
  }

  private hitungUlang(id: number): void {
    const p = this.pemain.get(id);
    if (!p) return;
    const penuh = p.nyawa >= p.sifat.nyawaMaks;
    p.sifat = sifatPemain(this.tim, id);
    p.nyawa = penuh ? p.sifat.nyawaMaks : Math.min(p.nyawa, p.sifat.nyawaMaks);
  }

  /** Dipanggil saat perlengkapan, kartu, atau aturan tempat berubah. Gabungan bergantung pada seluruh tim. */
  hitungSemua(): void {
    this.pengaruh.segarkan();
    for (const id of this.pemain.keys()) this.hitungUlang(id);
  }

  /** Nyawa monster yang belum disentuh mengikuti jumlah pemain. */
  private sesuaikanNyawaMonster(): void {
    for (const m of this.monster.values()) {
      if (m.data.tetap) continue;
      const maks = Math.round(m.data.nyawa * this.kaliNyawa(m.data.kelas === 'bos' ? KALI_NYAWA_BOS : PENGALI_NYAWA_PEMAIN));
      if (maks <= m.nyawaMaks) continue;
      const kali = maks / m.nyawaMaks;
      Object.assign(m, { nyawaMaks: maks, nyawa: m.nyawa * kali, lapisMaks: m.lapisMaks * kali, lapis: m.lapis * kali });
    }
  }

  private kecepatan(p: PemainSimulasi): number {
    return (1 + (p.irama.lari?.kuat ?? 0)) * (1 + this.pengaruh.jumlahDebuff(p, 'kecepatan'));
  }

  private gerakkan(p: PemainSimulasi): void {
    // Jatah waktu mencegah masukan yang menumpuk dijalankan lebih cepat dari seharusnya.
    p.jatah = Math.min(p.jatah + this.dt * 1.05, 0.5);
    let suara = 0;
    let dihitung = 0;
    const hantu = adalahHantu(this.tim.pemain[p.id]);
    const cepat = this.kecepatan(p);
    const langkah = p.sifat.langkah * (1 - Math.max(0, ...IRAMA.map((j) => p.irama[j]?.langkah ?? 0)));
    const sifat = cepat === 1 ? p.sifat : { ...p.sifat, kecepatan: p.sifat.kecepatan * cepat };
    while (p.antre.length && p.jatah >= DT_MASUKAN - 1e-6) {
      const m = p.antre.shift()!;
      p.jatah -= DT_MASUKAN;
      dihitung++;
      p.terakhir = m;
      if (p.sisaJatuh > 0 || this.adegan.berjalan) continue;
      if (hantu) {
        p.gerak = langkahHantu(this.fisika, p.gerak, m, DT_MASUKAN);
        continue;
      }
      const aksi: Aksi[] = [];
      p.gerak = langkahGerak(this.fisika, p.gerak, m, DT_MASUKAN, sifat, aksi);
      const terdengar = jarakDariVolume(m.volume);
      if (terdengar) this.hitung(p.id, 'bising', (terdengar / JARAK_SUARA.bicaraNormal) * DT_MASUKAN);
      if (p.gerak.jongkok) this.hitung(p.id, 'jongkok', DT_MASUKAN);
      for (const a of aksi) this.tempur.laksanakan(p, a);
      suara = Math.max(suara, jarakLangkah(caraGerak(m, p.gerak)) * langkah * p.sifat.suara, terdengar * p.sifat.voice * p.sifat.suara);
    }
    p.sisaSuaraTempur = Math.max(0, p.sisaSuaraTempur - this.dt);
    if (dihitung) p.jarakSuara = suara;
    else if (p.jatah >= 0.3) p.jarakSuara = 0;
    if (p.sisaSuaraTempur > 0) p.jarakSuara = Math.max(p.jarakSuara, p.suaraTempur * p.sifat.suara);
    if (p.perisai > 0) p.jarakSuara *= 1 - p.perisaiSenyap;
    if (p.ramuan.potionSenyap) p.jarakSuara *= 1 + ANGKA_BEKAL.potionSenyap.suara;
    this.kerjakan(p);
    if (p.sisaJatuh > 0) {
      p.jarakSuara = 0;
      p.sisaJatuh -= this.dt;
      if (p.sisaJatuh <= 0) this.bangkitkan(p);
    }
  }

  dekat(p: PemainSimulasi, o: Titik, jarak = JARAK_PAKAI): boolean {
    return Math.hypot(o.x - p.gerak.x, o.z - p.gerak.z) <= jarak;
  }

  /** Melanjutkan pekerjaan yang ditahan dengan tombol E. */
  private kerjakan(p: PemainSimulasi): void {
    const k = p.kerja;
    if (!k) return;
    const o = k.potongan ? this.markas.bangunan.semua.get(k.id) : this.ruangan.objek.find((b) => b.id === k.id);
    const dilepas = !p.terakhir.interaksi && k.lama - k.sisa > JEDA_LEPAS;
    if (!o || dilepas || (!k.potongan && !this.dekat(p, o)) || p.sisaJatuh > 0 || p.gerak.sisaDorong > 0) {
      p.kerja = null;
      return;
    }
    k.sisa -= this.dt;
    if (k.sisa > 0) return;
    p.kerja = null;
    if (k.potongan) this.markas.selesaiIsi(p, k.id);
    else this.ekspedisi.selesaiKerja(k.id);
  }

  private bangkitkan(p: PemainSimulasi): void {
    this.hidupkan(p, this.ruangan.munculPemain[0]!, this.tim.ekspedisi ? HANTU.nyawaBangkit : 1);
  }

  /** Pemain hidup kembali di titik ini dengan sebagian nyawanya. */
  hidupkan(p: PemainSimulasi, di: Titik, bagian: number): void {
    p.sisaJatuh = 0;
    p.nyawa = p.sifat.nyawaMaks * bagian;
    p.gerak = { ...keadaanAwal(di.x, 0, di.z), stamina: p.sifat.staminaMaks };
    this.catat({ j: 'bangkit', id: p.id });
  }

  private ambil(p: PemainSimulasi, n: number): void {
    const i = this.tim.meja.findIndex((s) => s.n === n);
    const dekat = this.ruangan.objek.some((o) => o.jenis === 'meja' && this.dekat(p, o, JARAK_MEJA));
    if (i < 0 || !dekat) return;
    const b = this.tim.pemain[p.id]!;
    const baru = this.tim.meja[i]!;
    const lama: Barang | null = adalahArmor(baru) ? b.armor : b.senjata;
    // Barang lama menempati tempat yang sama di meja. Armor yang sudah hancur tidak dikembalikan.
    this.tim.meja.splice(i, 1, ...(lama && !(adalahArmor(lama) && lama.sisa <= 0) ? [lama] : []));
    if (adalahArmor(baru)) return this.aturBawaan(p.id, { ...b, armor: baru });
    Object.assign(p.gerak, { jedaJurus: 0, jedaSerang: 0, sisaAncang: 0, tarik: 0, kombo: 0 });
    this.aturBawaan(p.id, { ...b, senjata: baru });
  }

  private kembalikan(...barang: (Barang | null)[]): void {
    for (const b of barang) if (b && !(adalahArmor(b) && b.sisa <= 0)) this.tim.meja.push(b);
  }

  /** Hanya berarti kalau tanda terbanyaknya seri. */
  private pilihTanda(id: number, tanda: Tanda): void {
    const b = this.tim.pemain[id];
    if (!b || !tandaTerbanyak(hitungTanda(b, kartuTimAktif(this.tim, id))).includes(tanda)) return;
    this.aturBawaan(id, { ...b, pilihTanda: tanda });
  }

  /** Gabungan dipilih di Ruang Persenjataan. Pilihan baru menggeser yang paling lama. */
  private pilihGabungan(id: IdGabungan): void {
    const e = this.tim.ekspedisi;
    if (!e || !this.ekspedisi.tertidur || !gabunganTersedia(this.tim).includes(id)) return;
    e.gabungan = [id, ...e.gabungan.filter((g) => g !== id)].slice(0, maksGabungan(this.tim));
    this.tim.versi++;
    this.hitungSemua();
  }

  private pakaiBekal(p: PemainSimulasi, slot: number): void {
    const b = this.tim.pemain[p.id]!;
    const id = b.bekal[slot];
    if (!id) return;
    const { nyawaMaks, staminaMaks } = p.sifat;
    const debuff = DEBUFF.filter((d) => p.debuff[d]);
    if (tolakBekal(this.tim, p.id, id, { nyawa: p.nyawa, nyawaMaks, stamina: p.gerak.stamina, staminaMaks, debuff, armor: b.armor?.sisa ?? 0 })) return;
    const baru = { ...b, bekal: b.bekal.map((c, i) => (i === slot ? null : c)) };
    if (id === 'potionNyawa') this.catat({ j: 'sembuh', id: p.id, jumlah: Math.round(this.tempur.sembuhkan(p, nyawaMaks * ANGKA_BEKAL.potionNyawa)) });
    else if (id === 'potionAmarah' || id === 'potionSenyap') {
      p.ramuan[id] = ANGKA_BEKAL[id].lama;
      this.pengaruh.batasiSementara(p);
    } else if (id === 'penawar') for (const d of DITAWAR) delete p.debuff[d];
    else if (id === 'rotiAsap') p.gerak.stamina = Math.min(staminaMaks, p.gerak.stamina + ANGKA_BEKAL.rotiAsap);
    else if (id === 'supTulang') baru.lelah = 0;
    else if (id === 'kitReparasi') baru.armor = { ...b.armor!, sisa: Math.min(durabilityMaks(b.armor!), b.armor!.sisa + ANGKA_BEKAL.kitReparasi) };
    else baru.penangkal = [...b.penangkal, id];
    this.aturBawaan(p.id, baru);
  }

  /** Titik ini cukup lapang untuk monster kecil. */
  titikBebas(t: Titik): boolean {
    return this.kisiUkuran(0.4, 1).bebas(t);
  }

  /** Tidak terpisah dinding atau pintu tertutup. */
  terhubung(a: Titik, b: Titik): boolean {
    return this.kisiUkuran(0.4, 1).terhubung(a, b);
  }

  /** Jalan untuk pemain buatan. */
  cariJalan(dari: Titik, ke: Titik): Titik[] {
    return this.kisiUkuran(BADAN.jariJari + 0.05, BADAN.tinggiBerdiri).cari(dari, ke);
  }

  private jatahJalur = JATAH_JALUR;

  private kisiUntuk(m: Monster): Kisi {
    return this.kisiUkuran(m.data.jariJari, m.data.tinggi);
  }

  private kisiUkuran(jariJari: number, tinggi: number): Kisi {
    // Ukuran dikelompokkan supaya hanya ada beberapa kisi per ruangan.
    const r = Math.ceil(jariJari / 0.2) * 0.2;
    const kunci = `${r.toFixed(1)}:${tinggi > 1.2}`;
    let k = this.kisi.get(kunci);
    if (!k) {
      this.kisi.set(kunci, (k = new Kisi(this.ruangan, r, tinggi > 1.2 ? 2 : 1)));
      k.aturPintu((id) => !!this.tim.objek[id]);
    }
    return k;
  }

  /** Mendorong monster yang berhimpitan, supaya gerombolan terbaca dan tidak ada yang berdiri di dalam pemain. */
  private pisahkanMonster(): void {
    const daftar = [...this.monster.values()];
    const orang = this.berdiri;
    for (let i = 0; i < daftar.length; i++) {
      const m = daftar[i]!;
      for (const { gerak: p } of orang) {
        const d = Math.hypot(m.x - p.x, m.z - p.z);
        const kurang = m.data.jariJari + BADAN.jariJari - d;
        if (kurang <= 0 || p.y > m.data.tinggi || m.data.tetap || m.menempel || m.terkubur) continue;
        const k = { x: m.x + ((m.x - p.x) / (d || 1)) * kurang, z: m.z + ((m.z - p.z) / (d || 1)) * kurang };
        if (this.kisiUntuk(m).bebas(k)) Object.assign(m, k);
      }
      for (let j = i + 1; j < daftar.length; j++) {
        const a = daftar[i]!;
        const b = daftar[j]!;
        if (a.menempel || b.menempel || a.terkubur !== b.terkubur) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const min = a.data.jariJari + b.data.jariJari;
        const d = Math.hypot(dx, dz);
        if (d >= min) continue;
        const geser = (min - d) / 2;
        const ux = d > 0.001 ? dx / d : 1;
        const uz = d > 0.001 ? dz / d : 0;
        for (const [m, arah] of [[a, -1], [b, 1]] as const) {
          const p = { x: m.x + ux * geser * arah, z: m.z + uz * geser * arah };
          if (!m.data.tetap && this.kisiUntuk(m).bebas(p)) Object.assign(m, p);
        }
      }
    }
  }
}

