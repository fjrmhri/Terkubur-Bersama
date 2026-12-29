import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  FogExp2,
  GreaterDepth,
  HemisphereLight,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Group,
  type Light,
  type Mesh,
  type Object3D,
} from 'three';
import type { Potongan } from '../../bersama/bangun';
import type { Titik3 } from '../../bersama/suara';
import { tinggiMata } from '../../bersama/gerak';
import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Ruangan } from '../../bersama/ruangan';
import { anomaliTerasa, batasPandang, sifatPemain } from '../../bersama/sifat';
import { gabunganAktif } from '../../bersama/tanda';
import type { Aksi } from '../../bersama/tubuh';
import type { IdGabungan } from '../../data/gabungan';
import type { IdKostum } from '../../data/hadiah';
import { dataMonster } from '../../data/monster';
import { TINGGI_UNDAKAN } from '../../data/ruangan-uji';
import { VOLUME } from '../../data/suara';
import { RUPA_TEROR } from '../../data/teror';
import type { KeadaanGambar } from '../antarmuka/panel-fps';
import type { Kejadian } from '../jaringan/kejadian';
import { EFEK as EFEK_MONSTER, type Potret, type PotretMonster } from '../jaringan/simulasi';
import { Efek } from './efek';
import { buatRupaMonster, type RupaMonster } from './rupa-monster';
import { KameraAdegan } from './kamera-adegan';
import { majukanAngin } from './angin';
import { JuruPotret, type Potretan } from './juru-potret';
import { Langit } from './langit';
import { adalahTempatOlah, Olahan, type KejadianOlah } from './olahan';
import { Noda } from './noda';
import { rincikanPegangan, sinariPegangan } from './bahan-pegang';
import { aturPermukaan } from './permukaan';
import { ARAH_BULAN } from './sinar';
import { RupaCermin } from './rupa-cermin';
import { JANGKAU_LENTERA, RupaPemain, WARNA_PEMAIN } from './rupa-pemain';
import { HujanAbu } from './hujan-abu';
import { EFEK_LAYAR, GRAFIK, KETAJAMAN, MENDEKAT, UDARA_API, LAMPU_DUNIA, LAMPU_TETAP, PERSIAPAN, PILIH_OTOMATIS, type Mutu, type PilihanGrafik } from '../../data/tampilan';
import { BayanganKaki, type JejakKaki } from './bayangan-kaki';
import { bingkai, cicil, tuntaskan, type Cicilan } from '../cicil';
import { tunggu } from '../tunggu';
import { etalase } from './etalase';
import { JalurGambar, sebelumNada } from './jalur-gambar';
import { Ketajaman } from './ketajaman';
import { KumpulanLampu } from './lampu';
import { PengukurGpu } from './pengukur-gpu';
import { RupaMarkas } from './rupa-markas';
import { RupaMeja } from './rupa-meja';
import { aturDarah, majukanTanda } from './efek-tanda';
import { RupaSemuaObjek } from './rupa-objek';
import { BAHAN_API, RupaRuangan, type SumberCahaya } from './rupa-ruangan';
import { RupaSosok } from './rupa-sosok';
import { RupaTangan, type KeadaanTangan } from './rupa-tangan';
import { SUASANA, type Tema } from './tema';
import { PENGATURAN_AWAL, type Pengaturan } from '../../data/pengaturan';

const BERATAP: ReadonlySet<Tema['hiasan']> = new Set(['tambang', 'takhta']);
/** Jarak guncangan bahaya bos masih terasa, dalam meter. */
const JAUH_GUNCANG = 9;
/** Cahaya yang tersisa saat semua lilin padam. */
const REDUP_PADAM = 0.1;
/** Jarak pandang di dalam abu Ratu: hampir buta sampai salinannya terbentuk, lalu cukup untuk mencari. */
const PANDANG_ABU = { tebal: 3.5, tipis: 14, jeda: 1.5 };
/** Kepala yang menyamar patah ke samping saat dipanggil. */
const MIRING_DIPANGGIL = 0.62;
const PANDANG_BIDIK = 48;
const JARAK_LENTERA = 17;
const CAHAYA_LENTERA = 0xffb062;
const CAHAYA_HANTU = 0x9cc4e0;
const LAPIS_MONSTER = 1;
/** Benda yang sedang dikirim ke kartu grafis di balik layar gelap. */
const LAPIS_SIAP = 2;
/** Hanya tergambar di belakang benda lain. */
const SILUET = new MeshBasicMaterial({ color: 0xa9d2ea, transparent: true, opacity: 0.4, depthFunc: GreaterDepth, depthWrite: false, fog: false, toneMapped: false });
// Kedalamannya dimajukan satu meter, supaya anggota tubuh yang saling menutupi tidak ikut menyala.
SILUET.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 maju = projectionMatrix * vec4(0.0, 0.0, min(mvPosition.z + 1.0, -0.2), 1.0);
    gl_Position.z = maju.z / maju.w * gl_Position.w;`);
};
/** Kepekatan kabut dikali jarak saat benda sudah tidak terlihat. */
const PEKAT_HABIS = 1.8;
/** Setengah lebar daerah yang dibayangi bulan di sekitar pemain. */
const TEPI_BAYANG = 21;
/** Peta sebesar ini dihitung setiap bingkai. */
const BAYANG_HALUS = 2048;
const LEBAR_KAKI = 0.42;
const SAMPING_BULAN = new Vector3(0, 1, 0).cross(ARAH_BULAN).normalize();
const ATAS_BULAN = ARAH_BULAN.clone().cross(SAMPING_BULAN).normalize();

export interface PandanganSaya extends KeadaanTangan {
  /** Sedang duduk di kursi, menghadap ke `arahX` dan `arahZ`. */
  dikursi?: boolean;
  arahX?: number;
  arahZ?: number;
  x: number;
  y: number;
  z: number;
  putar: number;
  angguk: number;
  jongkok: boolean;
  laju: number;
  menapak: boolean;
  membidik: boolean;
  jatuh: boolean;
  hantu: boolean;
}

/** Seluruh gambar 3D: tempat yang sedang dimasuki, atau makam sebagai latar halaman judul dan lobi. */
export class Adegan {
  readonly kamera = new PerspectiveCamera(PENGATURAN_AWAL.pandang, 1, 0.05, 70);
  private readonly penggambar: WebGLRenderer;
  private readonly adegan = new Scene();
  private rupaRuangan!: RupaRuangan;
  private rupaObjek!: RupaSemuaObjek;
  private readonly meja = new RupaMeja();
  private noda!: Noda;
  private juruPotret: JuruPotret | null = null;
  /** Bangunan yang sedang didekati kamera, dan seberapa dekat, 0 sampai 1. */
  private dekati: { mata: Vector3; arah: Quaternion; redup: number } | null = null;
  private menujuBangunan = false;
  private dekat = 0;
  /** Yang bekerja di bangunan itu selama layarnya terbuka. */
  private olahan: Olahan | null = null;
  private readonly langitMalam = new Langit(ARAH_BULAN);
  /** Nomor barang di meja yang sedang dilihat pemain. */
  dilihat: number | null = null;
  /** Hanya ada selama tim berada di markas. */
  markas: RupaMarkas | null = null;
  private readonly lampu = new KumpulanLampu();
  private readonly langit = new HemisphereLight();
  private readonly kabut = new FogExp2(0);
  private readonly warnaKabut = new Color();
  private readonly latar = new Color();
  private readonly monster = new Map<number, RupaMonster>();
  private readonly rebah = new Set<RupaMonster>();
  /** Monster yang menyamar digambar sebagai pemain yang ditirunya. */
  private readonly tiruan = new Map<number, { rupa: RupaPemain; ditiru: number; perlengkapan: string; m: PotretMonster }>();
  private readonly efek = new Efek();
  private readonly pemain = new Map<number, RupaPemain>();
  private readonly cahayaPemain: PointLight[] = [];
  private readonly tangan = new RupaTangan();
  private readonly cahayaSaya = new PointLight(CAHAYA_LENTERA, 0, JARAK_LENTERA, 1.3);
  private readonly debu: Points;
  private readonly hujan = new HujanAbu();
  private readonly bulan = new DirectionalLight();
  private tim: KeadaanTim | null = null;
  private cermin: RupaCermin | null = null;
  private jenisCermin = '';
  private gabungan: ReadonlySet<IdGabungan> = new Set();
  /** Musuh terbakar yang menerangi ruangan dengan gabungan Obor. */
  private readonly obor = new Map<number, SumberCahaya>();
  private pekat = 0;
  private terangLangit = 1;
  private terangBulan = 1;
  private batas: number | null = null;
  /** Hantu melihat siluet monster di balik dinding. */
  private hantu = false;
  private waktu = 0;
  private fase = 0;
  private mata = tinggiMata(false);
  /** Jarak mata dari tempat kaki saat duduk di kursi. */
  private mundurKursi = 0;
  private guncang = 0;
  private jatuh = 0;
  /** Pilihan kenyamanan pemain. */
  private aturan: Pengaturan = PENGATURAN_AWAL;
  private grafik: PilihanGrafik = GRAFIK.sedang;
  private readonly jalur: JalurGambar;
  private readonly kaki = new BayanganKaki();
  /** Nomor tempat semua anggota tim, untuk membagi jatah lampu. */
  private tempatAnggota: readonly number[] = [0];
  /** Uji browser mematikannya supaya hasil fotonya selalu sama. */
  readonly ketajaman = new Ketajaman();
  private bingkaiKe = 0;
  private readonly gpu: PengukurGpu;
  private readonly kameraAdegan: KameraAdegan;
  /** Sisa waktu semua nyala api padam, dan seberapa redup dunia saat ini. */
  private sisaPadam = 0;
  private redup = 1;
  /** Semua api meredup sebentar saat dungeon terasa sepi. */
  private kedip: { umur: number; lama: number } | null = null;
  /** Seberapa gemetar lentera sendiri karena monster yang waspada di dekatnya, 0 sampai 1. */
  private gentar = 0;
  /** Hanya ada di dungeon. */
  private sosok: RupaSosok | null = null;
  /** Ratu sedang menjadi abu: pandangan menyempit dan semua lentera teman padam. */
  private abu: { umur: number; ancang: number; lama: number } | null = null;
  private lentera = 1;
  /** Nomor persiapan terakhir. Yang lebih lama dibatalkan. */
  private persiapan = 0;
  /** Dunia sedang disiapkan di balik layar gelap, jadi belum digambar. */
  private menyiapkan = false;
  /** Layar gelap tertutup dan tempat berikutnya belum terpasang. Dunia lama tidak perlu digambar atau digerakkan. */
  tertutup = false;
  /** Monster dan Peniru yang boleh dibentuk di bingkai ini. Gerombolan yang datang bersamaan dibentuk bergantian, supaya tidak ada bingkai yang tersendat. */
  private jatahRupa = 0;
  private idSaya = 0;

  constructor(private readonly kanvas: HTMLCanvasElement, private ruangan: Ruangan) {
    this.penggambar = new WebGLRenderer({ canvas: kanvas, powerPreference: 'high-performance' });
    this.jalur = new JalurGambar(this.penggambar);
    this.gpu = new PengukurGpu(this.penggambar.getContext() as WebGL2RenderingContext);
    this.penggambar.toneMapping = ACESFilmicToneMapping;
    this.penggambar.toneMappingExposure = 1.15;
    this.penggambar.shadowMap.enabled = true;
    this.penggambar.shadowMap.autoUpdate = false;
    this.adegan.fog = this.kabut;
    this.adegan.background = this.latar;

    this.bulan.castShadow = true;
    this.bulan.shadow.bias = -0.0015;
    this.bulan.shadow.normalBias = 0.04;
    Object.assign(this.bulan.shadow.camera, { left: -TEPI_BAYANG, right: TEPI_BAYANG, top: TEPI_BAYANG, bottom: -TEPI_BAYANG, near: 1, far: 60 });

    // Jumlah lampu tetap sejak awal, supaya shader tidak dikompilasi ulang saat teman masuk.
    for (let i = 0; i < WARNA_PEMAIN.length; i++) {
      const c = new PointLight(0xffab5c, 0, JANGKAU_LENTERA, 1.7);
      this.cahayaPemain.push(c);
      this.adegan.add(c);
    }
    this.debu = this.buatDebu();
    this.kamera.add(this.tangan.grup, this.cahayaSaya);
    this.adegan.add(etalase());
    this.cahayaSaya.position.set(-0.3, 0.05, -0.35);
    this.adegan.add(this.lampu.grup, this.efek.grup, this.meja.grup, this.langitMalam.mesh, this.kamera, this.debu, this.hujan.titik, this.kaki.mesh, this.bulan, this.bulan.target, this.langit);
    // Jumlah lampu harus sama saat siluet dan persiapan digambar, supaya shader tidak diperiksa ulang setiap bingkai.
    this.adegan.traverse((o) => {
      if (!(o as Light).isLight) return;
      o.layers.enable(LAPIS_MONSTER);
      o.layers.enable(LAPIS_SIAP);
    });
    this.kameraAdegan = new KameraAdegan(this.adegan, this.kamera, (k) => this.efek.terima(k, this.aturan));
    this.efek.tandaDari = (id) => this.tim?.pemain[id]?.senjata?.tanda ?? null;
    this.efek.onLetus = (x, z, r) => {
      const jarak = Math.hypot(x - this.kamera.position.x, z - this.kamera.position.z) - r;
      this.guncang = Math.max(this.guncang, 0.8 * Math.min(1, 1 - jarak / JAUH_GUNCANG));
    };
    this.pasang(ruangan);
    this.aturGrafik(this.grafik);
    addEventListener('resize', () => this.ukur());
  }

  /** Memasang semua pilihan pemain. Yang grafik hanya dipasang ulang kalau berubah. */
  terapkan(p: Pengaturan): void {
    this.aturan = p;
    aturDarah(p.gore);
    this.noda.aturDarah(p.gore);
    this.jalur.aturNada(this.rupaRuangan.tema.nada, p.butirFilm ? EFEK_LAYAR.butir : 0);
    if (JSON.stringify(p.grafik) !== JSON.stringify(this.grafik)) this.aturGrafik({ ...p.grafik });
  }

  private aturGrafik(g: PilihanGrafik): void {
    this.grafik = g;
    this.jalur.atur(g);
    this.bulan.castShadow = g.bayangan > 0;
    if (g.bayangan && this.bulan.shadow.mapSize.x !== g.bayangan) {
      this.bulan.shadow.mapSize.set(g.bayangan, g.bayangan);
      this.bulan.shadow.map?.dispose();
      this.bulan.shadow.map = null;
    }
    this.kaki.mesh.visible = !g.bayangan;
    this.warnaiLatar();
    this.rupaRuangan.aturKabut(g.kabut);
    this.rupaRuangan.aturRincian(this.grafik.permukaan > 1);
    this.efek.aturPercikan(g.percikan);
    aturPermukaan(g.permukaan);
    rincikanPegangan(g.permukaan);
    this.tangan.aturPercikan(g.percikan);
    this.bagiLampu();
    this.ketajaman.tunda();
    this.bingkaiKe = 0;
    this.ukur();
  }

  /** Jatah lampu dibagi antara lentera pemain dan api di dunia. Lentera anggota yang tidak ada tidak ikut dihitung. */
  private bagiLampu(): void {
    this.cahayaPemain.forEach((c, i) => (c.visible = this.tempatAnggota.includes(i)));
    const dunia = Math.max(LAMPU_DUNIA.min, Math.min(LAMPU_DUNIA.maks, this.grafik.lampu - LAMPU_TETAP - this.tempatAnggota.length));
    this.lampu.atur(dunia, this.grafik.bayanganApi);
  }

  private aturAnggota(anggota: readonly Anggota[]): void {
    const tempat = [...new Set(anggota.map((a) => a.tempat % WARNA_PEMAIN.length))].sort();
    if (!tempat.length || tempat.join() === this.tempatAnggota.join()) return;
    this.tempatAnggota = tempat;
    this.bagiLampu();
  }

  /** Milidetik untuk menggambar satu bingkai percobaan. Menunggu kartu grafis, jadi hanya dipanggil sekali di layar judul. */
  ukurBeban(): number {
    const { penggambar: p, adegan, kamera } = this;
    const gl = p.getContext();
    const target = new WebGLRenderTarget(PILIH_OTOMATIS.lebar, PILIH_OTOMATIS.tinggi, { samples: GRAFIK.sedang.tepi });
    const titik = new Uint8Array(4);
    const gambar = (n: number) => {
      const mulai = performance.now();
      p.setRenderTarget(target);
      for (let i = 0; i < n; i++) p.render(adegan, kamera);
      p.readRenderTargetPixels(target, 0, 0, 1, 1, titik);
      return performance.now() - mulai;
    };
    gambar(1);
    const kosong = gambar(1);
    const penuh = gambar(1 + PILIH_OTOMATIS.ulang);
    p.setRenderTarget(null);
    target.dispose();
    gl.flush();
    return Math.max(0.05, (penuh - kosong) / PILIH_OTOMATIS.ulang);
  }

  /** Mutu yang seharusnya lancar di komputer ini, dari hasil `ukurBeban`. */
  tebakMutu(ms: number): Mutu {
    const { clientWidth: l, clientHeight: t } = this.kanvas;
    const perkiraan = (m: 'sedang' | 'tinggi') => {
      const rasio = Math.min(devicePixelRatio, GRAFIK[m].rasioMaks);
      return ms * PILIH_OTOMATIS.dungeon * PILIH_OTOMATIS.biaya[m] * ((l * t * rasio * rasio) / (PILIH_OTOMATIS.lebar * PILIH_OTOMATIS.tinggi));
    };
    return perkiraan('tinggi') < PILIH_OTOMATIS.jatah ? 'tinggi' : perkiraan('sedang') < PILIH_OTOMATIS.jatah ? 'sedang' : 'rendah';
  }

  /** Layar gelap mulai tertutup. Persiapan tempat sebelumnya dibatalkan. */
  tutup(): void {
    this.persiapan++;
    this.tertutup = true;
  }

  /** Mengganti seluruh isi dunia dengan tempat baru sekarang juga. */
  pasang(ruangan: Ruangan): void {
    const { rupa, objek, kerja } = this.rancang(ruangan);
    tuntaskan(kerja);
    this.ganti(ruangan, rupa, objek);
  }

  /** Seperti `pasang`, tetapi dicicil supaya jaringan dan simulasi tetap berjalan. Mengembalikan false kalau dibatalkan. */
  async bangun(ruangan: Ruangan): Promise<boolean> {
    this.tutup();
    const ke = this.persiapan;
    const { rupa, objek, kerja } = this.rancang(ruangan);
    if (!(await cicil(kerja, () => ke === this.persiapan))) {
      rupa.lepas();
      objek.lepas();
      return false;
    }
    this.ganti(ruangan, rupa, objek);
    return true;
  }

  private rancang(ruangan: Ruangan): { rupa: RupaRuangan; objek: RupaSemuaObjek; kerja: Cicilan } {
    const rupa = new RupaRuangan(ruangan);
    const objek = new RupaSemuaObjek(ruangan, rupa.tema);
    return { rupa, objek, kerja: (function* () {
      yield* rupa.susun();
      yield* objek.susun();
    })() };
  }

  private ganti(ruangan: Ruangan, rupa: RupaRuangan, objek: RupaSemuaObjek): void {
    this.persiapan++;
    this.menyiapkan = this.tertutup = false;
    this.dekatiBangunan(null, true);
    this.rupaRuangan?.lepas();
    this.rupaObjek?.lepas();
    this.markas?.lepas();
    this.markas = null;
    this.bersihkan();
    this.lampu.kosongkan();
    this.sisaPadam = 0;
    this.kedip = null;
    this.sosok?.lepas();
    this.sosok = ruangan.bagian.length && !ruangan.markas ? new RupaSosok() : null;
    if (this.sosok) this.adegan.add(this.sosok.grup);
    this.ketajaman.tunda();
    this.bingkaiKe = 0;
    this.ruangan = ruangan;
    this.rupaRuangan = rupa;
    this.rupaRuangan.aturKabut(this.grafik.kabut);
    this.rupaRuangan.aturRincian(this.grafik.permukaan > 1);
    const { tema } = this.rupaRuangan;
    this.rupaObjek = objek;
    this.hujan.atur(tema.hujan);
    this.warnaKabut.set(tema.kabut);
    this.kabut.density = this.pekat = tema.pekat;
    this.batas = null;
    this.langit.color.set(tema.langit[0]);
    this.langit.groundColor.set(tema.langit[1]);
    this.terangLangit = tema.langit[2];
    this.bulan.color.set(tema.bulan[0]);
    this.terangBulan = tema.bulan[1];
    this.warnaiLatar();
    this.noda?.lepas();
    this.noda = new Noda(ruangan, tema);
    this.noda.aturDarah(this.aturan.gore);
    this.adegan.add(this.noda.grup, this.rupaRuangan.grup, this.rupaObjek.grup);
    if (ruangan.markas) this.adegan.add((this.markas = new RupaMarkas()).grup);
  }

  /** Guncangan singkat saat terpukul. */
  terpukul(): void {
    this.guncang = 1;
  }

  /** Membuka tampilan serangan sendiri tanpa menunggu host. */
  aksi(a: Aksi): void {
    this.tangan.aksi(a);
  }

  terima(k: Kejadian, idSaya: number): void {
    const hidup = k.j !== 'kena' || this.monster.get(k.m)?.berdarah !== false;
    this.efek.terima(k, hidup ? this.aturan : { ...this.aturan, gore: false });
    if (hidup) this.tinggalkanNoda(k);
    if (k.j === 'padam') this.sisaPadam = k.lama && k.ancang + k.lama;
    else if (k.j === 'salin') {
      if (!k.lama) this.abu = null;
      else if (k.ancang) this.abu = { umur: 0, ancang: k.ancang, lama: k.lama };
    }
    if (k.j === 'teror') {
      if (k.jenis === 'lentera') this.kedip = { umur: 0, lama: k.lama };
      else if (k.jenis === 'sosok') this.sosok?.muncul(k.x, k.z, k.lama, this.kabut.color);
    }
    if (k.j === 'kena') {
      this.monster.get(k.m)?.kena();
      if (k.oleh === idSaya) this.tangan.mengenai(k.keras, this.aturan.guncangan);
    }
    else if (k.j === 'isyarat') this.pemain.get(k.id)?.beriIsyarat(k.jenis);
    else if (k.j === 'serang' && k.id !== idSaya) this.pemain.get(k.id)?.serang(k.kombo);
  }

  /** Yang mati meninggalkan darah, dan yang terbakar meninggalkan hangus. */
  private tinggalkanNoda(k: Kejadian): void {
    const acak = () => (Math.random() - 0.5) * 0.7;
    if (k.j === 'mati') this.noda.tambah('darah', k.x, this.lantai(k.x, k.z), k.z, 0.7 + Math.random() * 0.4);
    else if (k.j === 'kena' && k.keras) this.noda.tambah('darah', k.x + acak(), this.lantai(k.x, k.z), k.z + acak(), 0.25 + Math.random() * 0.25);
    else if (k.j === 'area' && (k.jenis === 'ledakan' || k.jenis === 'api')) this.noda.tambah('hangus', k.x, this.lantai(k.x, k.z), k.z, k.r * 0.62);
  }

  /** Tulisan chat tampil juga di atas kepala pengirimnya. */
  ucapkan(id: number, teks: string): void {
    this.pemain.get(id)?.ucapkan(teks);
  }

  aturTim(tim: KeadaanTim, idSaya: number): void {
    this.idSaya = idSaya;
    this.meja.atur(this.ruangan.objek.find((o) => o.jenis === 'meja'), tim.meja);
    this.rupaObjek.atur(tim, !this.tim);
    if (tim.markas) this.markas?.aturTingkat(tim.markas.bangunan);
    this.markas?.aturSantai(tim.santai);
    const milik = tim.pemain[idSaya]?.senjata;
    this.tangan.aturSenjata(milik?.id ?? null, milik?.tanda, milik?.rarity);
    this.gabungan = new Set(gabunganAktif(tim));
    const { pandang } = sifatPemain(tim, idSaya);
    this.batas = batasPandang(tim, idSaya);
    this.cahayaSaya.distance = JARAK_LENTERA * pandang;
    this.tim = tim;
    this.aturSuasana(tim, pandang);
  }

  /** Kabut dan langit selalu sewarna, supaya yang jauh hilang dengan cara yang sama di semua mutu. */
  private warnaiLatar(): void {
    this.latar.copy(this.warnaKabut);
    if (this.grafik.efekLayar) sebelumNada(this.latar, this.penggambar.toneMappingExposure);
    this.kabut.color.copy(this.latar);
    const { tema } = this.rupaRuangan;
    this.rupaRuangan.warnaiAir(this.warnaKabut);
    // Wilayah yang beratap tidak punya langit.
    this.langitMalam.mesh.visible = !BERATAP.has(tema.hiasan);
    this.langitMalam.atur(tema, this.warnaKabut, this.bulan.color, this.terangBulan / tema.bulan[1], !!this.tim?.ekspedisi?.anomali.includes('bulanDarah'), this.grafik.efekLayar ? this.penggambar.toneMappingExposure : null);
    this.jalur.aturNada(tema.nada, this.aturan.butirFilm ? EFEK_LAYAR.butir : 0);
  }

  /** Kabut, langit, dan bulan berubah mengikuti anomali di tempat ini. */
  private aturSuasana(tim: KeadaanTim, pandang: number): void {
    const { tema } = this.rupaRuangan;
    const kabut = new Color(tema.kabut);
    const lapisan = new Color(tema.lapisanKabut);
    this.pekat = tema.pekat / pandang;
    this.terangLangit = tema.langit[2];
    this.terangBulan = tema.bulan[1];
    this.bulan.color.set(tema.bulan[0]);
    for (const a of tim.ekspedisi?.anomali ?? []) {
      const s = SUASANA[a];
      if (!s) continue;
      const warna = new Color(s.warna);
      kabut.lerp(warna, s.campur);
      lapisan.lerp(warna.multiplyScalar(s.campur === 1 ? 1 : 2.6), s.campur);
      this.pekat *= s.pekat ?? 1;
      this.terangLangit *= s.cahaya ?? 1;
      this.terangBulan *= s.cahaya ?? 1;
      if (s.bulan) this.bulan.color.set(s.bulan);
    }
    this.warnaKabut.copy(kabut);
    this.warnaiLatar();
    this.rupaRuangan.warnaiKabut(lapisan);
  }

  /** Siluet hanya dibangun ulang kalau anggota atau penangkalnya berubah. */
  private aturCermin(idSaya: number, anggota: readonly Anggota[]): void {
    const ada = this.tim?.ekspedisi?.anomali.includes('cerminTerkutuk');
    const tembus = !!ada && !anomaliTerasa(this.tim!, idSaya).includes('cerminTerkutuk');
    const lain = anggota.filter((a) => a.id !== idSaya);
    const jenis = ada ? `${this.tim!.tempat.ke}:${tembus}:${lain.map((a) => a.id).join()}` : '';
    if (jenis === this.jenisCermin) return;
    this.jenisCermin = jenis;
    this.cermin?.lepas();
    this.cermin = null;
    if (!ada) return;
    const wajah = (lain.length ? lain : anggota).map((a) => ({ warna: WARNA_PEMAIN[a.tempat % WARNA_PEMAIN.length]!, nama: lain.length ? a.nama : '' }));
    this.cermin = new RupaCermin(this.ruangan, wajah, tembus);
    this.adegan.add(this.cermin.grup);
  }

  /** Mengembalikan jarak pandang saat ini. Cahaya di sekitar pemain membuka Gelap Total. */
  private aturPandang(dt: number, saya: PandanganSaya, dunia: Potret | null): number {
    const terang = Math.max(0, ...(dunia?.pemain ?? []).filter((p) => p.terang > 0 && Math.hypot(p.x - saya.x, p.z - saya.z) <= p.terang).map((p) => p.terang));
    if (this.abu && (this.abu.umur += dt) > this.abu.ancang + this.abu.lama + 1) this.abu = null;
    this.lentera += ((this.abu ? 0 : 1) - this.lentera) * Math.min(1, dt * 5);
    const abu = !this.abu ? Infinity : this.abu.umur < this.abu.ancang + PANDANG_ABU.jeda ? PANDANG_ABU.tebal : PANDANG_ABU.tipis;
    const batas = Math.min(abu, this.batas === null ? Infinity : Math.max(this.batas, terang));
    const pekat = batas < Infinity ? Math.max(this.pekat, PEKAT_HABIS / batas) : this.pekat * (terang ? 0.8 : 1);
    this.kabut.density += (pekat - this.kabut.density) * Math.min(1, dt * 3);
    return batas;
  }

  aturLilin(jumlah: number): void {
    this.rupaRuangan.lilinMakam = jumlah;
  }

  /** Latar judul dan lobi: kamera melayang di depan makam yang dikelilingi anggota tim. */
  gambarLatar(dt: number, anggota: readonly Anggota[], geser: number): void {
    this.waktu += dt;
    this.kameraAdegan.selesai();
    this.tangan.grup.visible = false;
    this.hantu = false;
    this.bersihkan();
    this.cahayaSaya.intensity = 0;
    this.aturAnggota(anggota);
    this.selaraskan(anggota.map((a) => a.id), anggota);
    const berdiri = [[-2.1, -0.9], [-0.2, -2.3], [-1.75, 0.9], [1.9, -0.9]] as const;
    for (const a of anggota) {
      const [x, z] = berdiri[a.tempat] ?? berdiri[0];
      this.pemain.get(a.id)?.gerak({ x, y: TINGGI_UNDAKAN, z, putar: Math.atan2(x, z), angguk: -0.35, jongkok: false }, this.waktu, dt, this.kamera.position, 0.35);
    }
    const s = Math.sin(this.waktu * 0.09) * 0.32;
    this.kamera.position.set(Math.sin(s + 0.62) * 5.1, 1.75 + Math.sin(this.waktu * 0.21) * 0.07, Math.cos(s + 0.62) * 5.1);
    this.kamera.lookAt(0, 1.1, 0);
    const { clientWidth: l, clientHeight: t } = this.kanvas;
    if (geser) this.kamera.setViewOffset(l, t, -geser * l, 0, l, t);
    else if (this.kamera.view) this.kamera.clearViewOffset();
    this.gambar(dt);
  }

  /** Kamera bergerak ke bangunan yang dipakai, atau kembali ke mata pemain kalau kosong. `seketika` tanpa gerakan. */
  dekatiBangunan(p: { mata: Titik3; lihat: Titik3; redup: number; bangunan?: Potongan } | null, seketika = false): void {
    this.menujuBangunan = !!p;
    this.olahan?.lepas();
    this.olahan = null;
    if (p) {
      const jenis = p.bangunan?.jenis;
      if (p.bangunan && jenis && adalahTempatOlah(jenis)) {
        this.olahan = new Olahan(jenis, p.bangunan);
        this.adegan.add(this.olahan.grup);
      }
      const mata = new Vector3(p.mata.x, p.mata.y, p.mata.z);
      const arah = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(mata, new Vector3(p.lihat.x, p.lihat.y, p.lihat.z), new Vector3(0, 1, 0)));
      this.dekati = { mata, arah, redup: p.redup };
    }
    if (seketika) this.dekat = p ? 1 : 0;
  }

  /** Memasak, meracik, menempa, atau membakar jiwa di bangunan yang sedang dilihat. */
  olah(k: KejadianOlah): void {
    this.olahan?.terima(k);
    if (!this.olahan) this.rupaObjek?.angguk();
  }

  /** Mode bangun mengganti lentera di tangan dengan buku rancangan. */
  bacaBuku(baca: boolean): void {
    this.tangan.membaca = baca;
  }

  /** Gerakan kamera yang sedang berjalan langsung diselesaikan. */
  lompatkanKamera(): void {
    this.dekat = this.menujuBangunan ? 1 : 0;
  }

  /** Kamera masih bergerak ke atau dari bangunan. */
  get mendekat(): boolean {
    return this.dekat !== (this.menujuBangunan ? 1 : 0);
  }

  /** Menggambar perlengkapan atau kostum ke kanvas kecil di layar bangunan. Harus dipanggil sebelum dunianya digambar. */
  potret(tujuan: HTMLCanvasElement, apa: Potretan, sudut: number): void {
    this.juruPotret ??= new JuruPotret(this.penggambar);
    this.juruPotret.gambar(tujuan, apa, sudut, this.waktu);
  }

  private majukanKamera(dt: number): void {
    const arah = this.menujuBangunan ? dt / MENDEKAT.lama : -dt / MENDEKAT.kembali;
    this.dekat = Math.min(1, Math.max(0, this.dekat + arah));
    const { dekat, dekati } = this;
    const halus = dekat * dekat * (3 - 2 * dekat);
    // Lentera turun dari pandangan supaya tidak menutupi bangunannya.
    this.tangan.grup.position.y = -halus * 0.9;
    if (!halus || !dekati) return;
    this.cahayaSaya.intensity *= 1 - halus * dekati.redup;
    this.kamera.position.lerp(dekati.mata, halus);
    this.kamera.quaternion.slerp(dekati.arah, halus);
  }

  gambarMain(dt: number, saya: PandanganSaya, idSaya: number, dunia: Potret | null, anggota: readonly Anggota[]): void {
    this.waktu += dt;
    this.kameraAdegan.selesai();
    if (this.kamera.view) this.kamera.clearViewOffset();
    const teman = dunia?.pemain.filter((p) => p.id !== idSaya) ?? [];
    const milik = dunia?.pemain.find((p) => p.id === idSaya);
    const batas = this.aturPandang(dt, saya, dunia);
    this.aturAnggota(anggota);
    this.selaraskan(teman.map((p) => p.id), anggota);
    this.aturCermin(idSaya, anggota);
    this.cermin?.gerak(dunia?.waktu ?? 0, this.waktu, dt, this.kamera.position, batas);
    for (const p of teman) this.gerakTeman(p, dt, batas);
    this.markas?.gerak(this.waktu, dunia?.pemain ?? [], this.kamera.position);
    this.gerakMonster(dt, dunia, anggota, batas);
    this.aturGentar(dt, saya, dunia);
    this.gerakKamera(dt, saya, milik?.terang ?? 0);
    this.sosok?.gerak(dt, this.waktu, this.kamera.position, saya.putar);
    this.majukanKamera(dt);
    if (this.rupaRuangan.tema.hiasan === 'tambang') this.embunkanNapas(dt, saya, teman, dunia);
    this.meja.gerak(dt, this.waktu, this.dilihat, this.kamera.position, this.efek.pendar);
    this.olahan?.gerak(dt, this.efek.pendar);
    this.efek.gerak(dt, this.waktu);
    this.gambar(dt);
  }

  /** Cutscene tiga dimensi: semua pemain terlihat, dan kamera lepas dari mata pemain. */
  gambarAdegan(dt: number, a: NonNullable<KeadaanTim['adegan']>, tim: KeadaanTim, dunia: Potret | null, anggota: readonly Anggota[]): void {
    this.waktu += dt;
    if (this.kamera.view) this.kamera.clearViewOffset();
    this.tangan.grup.visible = this.hantu = false;
    if (this.dekat) this.dekatiBangunan(null, true);
    this.kabut.density += (this.pekat * (a.jenis === 'wilayah' ? 0.42 : 0.6) - this.kabut.density) * Math.min(1, dt * 3);
    const lihat = this.kameraAdegan.gerak(a, tim, this.ruangan, dunia, this.waktu, dt);
    this.aturFov(dt, this.kameraAdegan.pandangan);
    this.selaraskan(dunia?.pemain.map((p) => p.id) ?? [], anggota);
    for (const p of dunia?.pemain ?? []) this.gerakTeman(p, dt, Infinity);
    this.markas?.gerak(this.waktu, dunia?.pemain ?? [], this.kamera.position);
    this.gerakMonster(dt, lihat, anggota, Infinity);
    this.efek.gerak(dt, this.waktu);
    this.cahayaSaya.color.set(a.jenis === 'wilayah' ? 0xa9c0a0 : CAHAYA_LENTERA);
    this.cahayaSaya.intensity = 16;
    this.gambar(dt);
  }

  private gerakTeman(p: Potret['pemain'][number], dt: number, batas: number): void {
    const rupa = this.pemain.get(p.id);
    const senjata = p.hantu ? null : this.tim?.pemain[p.id]?.senjata;
    rupa?.aturSenjata(senjata?.id ?? null, senjata?.tanda, senjata?.rarity);
    rupa?.aturKostum(this.kostum(p.id));
    rupa?.aturArmor(p.armor > 0 && !p.hantu ? (this.tim?.pemain[p.id]?.armor?.id ?? null) : null);
    rupa?.gerak({ ...p, kursi: p.dikursi ? (this.markas?.tinggiKursi(p) ?? 0.45) : null, duduk: p.jongkok && !!this.markas?.dekatApi(p), bicara: p.volume >= VOLUME.ambang }, this.waktu, dt, this.kamera.position, this.kuatLentera, batas);
    if (rupa) this.pancarkanTanda(rupa, dt);
  }

  /** Pita jejaknya berada di ruang dunia, jadi tidak ikut bergerak bersama badannya. */
  private pancarkanTanda(rupa: RupaPemain, dt: number): void {
    if (rupa.pita && !rupa.pita.mesh.parent) this.adegan.add(rupa.pita.mesh);
    rupa.pancarkan(dt, this.efek.pendar);
  }

  private get kuatLentera(): number {
    return this.lentera < 0.04 ? 0 : this.redup * this.lentera;
  }

  /** Yang menyamar memakai nama, senjata, armor, dan kostum pemain yang ditirunya. Ia tidak pernah berbicara atau memberi isyarat. */
  private gerakTiruan(m: PotretMonster, dt: number, dunia: Potret, anggota: readonly Anggota[], batas: number): void {
    let t = this.tiruan.get(m.id);
    if (t && t.ditiru !== m.terkait) {
      t.rupa.lepas();
      t = undefined;
    }
    if (!t) {
      if (this.jatahRupa-- <= 0) return;
      const a = anggota.find((b) => b.id === m.terkait);
      const rupa = new RupaPemain(WARNA_PEMAIN[(a?.tempat ?? 0) % WARNA_PEMAIN.length]!, a?.nama ?? '', null);
      this.tiruan.set(m.id, (t = { rupa, ditiru: m.terkait, perlengkapan: '-', m }));
      this.adegan.add(rupa.grup);
    }
    t.m = m;
    const milik = this.tim?.pemain[m.terkait];
    const { id: senjata = null, tanda = null, rarity = 0 } = milik?.senjata ?? {};
    const armor = (dunia.pemain.find((p) => p.id === m.terkait)?.armor ?? 0) > 0 ? (milik?.armor?.id ?? null) : null;
    const kostum = this.kostum(m.terkait);
    const perlengkapan = [senjata, tanda, armor, kostum].join();
    if (perlengkapan !== t.perlengkapan) {
      t.perlengkapan = perlengkapan;
      t.rupa.aturSenjata(senjata, tanda, rarity);
      t.rupa.aturKostum(kostum);
      t.rupa.aturArmor(armor);
      // Hantu melihat siluetnya, jadi ia bisa memberi tahu teman yang masih hidup.
      t.rupa.grup.traverse((o) => (o as Mesh).isMesh && !o.userData.kulit && o.layers.enable(LAPIS_MONSTER));
    }
    const dipanggil = m.efek & EFEK_MONSTER.merapal ? MIRING_DIPANGGIL : 0;
    t.rupa.gerak({ x: m.x, y: this.lantai(m.x, m.z), z: m.z, putar: m.arah, angguk: 0, jongkok: false, miring: dipanggil }, this.waktu, dt, this.kamera.position, this.kuatLentera, batas);
  }

  /** Lampu lentera milik pemain sendiri tidak terpakai di layarnya, jadi dipinjamkan ke tiruan terdekat supaya cahayanya tidak membocorkan. */
  private pinjamkanLampu(anggota: readonly Anggota[]): void {
    const lampu = this.cahayaPemain[(anggota.find((a) => a.id === this.idSaya)?.tempat ?? 0) % WARNA_PEMAIN.length]!;
    const { x, z } = this.kamera.position;
    const jarak = (t: { m: PotretMonster }) => Math.hypot(t.m.x - x, t.m.z - z);
    const terpilih = this.pemain.has(this.idSaya) ? null : [...this.tiruan.values()].sort((a, b) => jarak(a) - jarak(b))[0];
    for (const t of this.tiruan.values()) if (t !== terpilih) t.rupa.pasangCahaya(null);
    terpilih?.rupa.pasangCahaya(lampu);
    this.kembalikanLampu();
  }

  /** Jumlah lampu tidak boleh berubah, supaya shader tidak dikompilasi ulang. */
  private kembalikanLampu(): void {
    for (const c of this.cahayaPemain) if (!c.parent) this.adegan.add(c);
  }

  private aturFov(dt: number, pandang: number): void {
    if (Math.abs(this.kamera.fov - pandang) <= 0.05) return;
    this.kamera.fov += (pandang - this.kamera.fov) * Math.min(1, dt * 11);
    this.kamera.updateProjectionMatrix();
  }

  private kostum(id: number): IdKostum | null {
    const nama = this.tim?.pemain[id]?.nama;
    return (nama && this.tim?.markas?.anggota[nama]?.kostum) || null;
  }

  private gerakMonster(dt: number, dunia: Potret | null, anggota: readonly Anggota[], batas: number): void {
    if (!dunia) return;
    this.jatahRupa = this.menyiapkan ? Infinity : 1;
    for (const m of dunia.monster) {
      if (m.efek & EFEK_MONSTER.menyamar) {
        this.gerakTiruan(m, dt, dunia, anggota, batas);
        continue;
      }
      this.buangTiruan(m.id);
      let r = this.monster.get(m.id);
      if (!r) {
        if (this.jatahRupa-- <= 0) continue;
        this.monster.set(m.id, (r = buatRupaMonster(m.jenis)));
        r.grup.traverse((o) => (o as Mesh).isMesh && o.layers.enable(LAPIS_MONSTER));
        this.adegan.add(r.grup);
      }
      r.gerak(m, this.lantai(m.x, m.z), this.waktu, dt);
      this.pancarkanStatus(m, dt);
      r.aturNadi(this.gabungan.has('denyutNadi') && !!(m.efek & EFEK_MONSTER.darah), dataMonster(m.jenis).tinggi, this.waktu);
      this.terangi(m);
    }
    for (const id of this.obor.keys()) if (!dunia.monster.some((m) => m.id === id)) this.obor.delete(id);
    for (const [id, t] of this.tiruan) {
      if (dunia.monster.some((m) => m.id === id)) continue;
      // Wujud aslinya terlihat saat ia roboh.
      const r = buatRupaMonster(t.m.jenis);
      r.gerak({ ...t.m, efek: 0 }, this.lantai(t.m.x, t.m.z), this.waktu, 0);
      this.adegan.add(r.grup);
      this.rebah.add(r);
      this.buangTiruan(id);
    }
    if (this.tiruan.size) this.pinjamkanLampu(anggota);
    for (const [id, r] of this.monster) {
      if (dunia.monster.some((m) => m.id === id)) continue;
      this.monster.delete(id);
      this.rebah.add(r);
    }
    for (const r of this.rebah) {
      if (r.rebah(dt)) continue;
      r.lepas();
      this.rebah.delete(r);
    }
  }

  /** Di Tambang Beku, napas semua yang hidup terlihat. */
  private embunkanNapas(dt: number, saya: PandanganSaya, teman: Potret['pemain'], dunia: Potret | null): void {
    const { pendar } = this.efek;
    const hembus = (x: number, y: number, z: number, putar: number, kuat: number, besar: number) => {
      const [dx, dz] = [-Math.sin(putar), -Math.cos(putar)];
      pendar.pancar({ x: x + dx * 0.3, y, z: z + dz * 0.3, vx: dx * 0.5, vy: 0.1, vz: dz * 0.5, seret: 1.3, lama: 1.5, besar: besar * 0.3, akhir: besar, warna: 0xa8c4d4, warnaAkhir: 0x506878, kuat });
    };
    // Mengembuskan napas sepertiga dari setiap daur empat detik.
    const mengembus = (fase: number) => (this.waktu + fase) % 4 < 1.1 && Math.random() < dt * 7;
    if (!saya.hantu && !saya.jatuh && mengembus(0)) hembus(saya.x, saya.y + this.mata - 0.16, saya.z, saya.putar, 0.07, 0.3);
    for (const p of teman) if (!p.hantu && !p.jatuh && mengembus(p.id * 1.7)) hembus(p.x, p.y + tinggiMata(p.jongkok) - 0.1, p.z, p.putar, 0.2, 0.34);
    for (const m of dunia?.monster ?? []) {
      const { tinggi } = dataMonster(m.jenis);
      if (tinggi > 1.2 && mengembus(m.id * 1.3)) hembus(m.x, tinggi * 0.86, m.z, m.arah, 0.2, tinggi * 0.24);
    }
  }

  /** Terbakar, beku, dan berdarah terlihat di badan monsternya. */
  private pancarkanStatus(m: PotretMonster, dt: number): void {
    const { tinggi } = dataMonster(m.jenis);
    const di = () => ({ x: m.x + (Math.random() - 0.5) * 0.5, y: tinggi * (0.15 + Math.random() * 0.7), z: m.z + (Math.random() - 0.5) * 0.5 });
    const { pendar } = this.efek;
    if (m.efek & EFEK_MONSTER.bakar && Math.random() < dt * 24) pendar.pancar({ ...di(), vy: 0.7 + Math.random() * 0.5, lama: 0.5, besar: 0.16, akhir: 0.04, warna: 0xff9a30, warnaAkhir: 0xa01800, kuat: 0.7, bentuk: 'lidah', putar: (Math.random() - 0.5) * 0.5 });
    if (m.efek & (EFEK_MONSTER.beku | EFEK_MONSTER.lambat) && Math.random() < dt * 9) pendar.pancar({ ...di(), vy: -0.15, lama: 0.9, besar: 0.08, akhir: 0.26, warna: 0x7cc4e8, warnaAkhir: 0x35708c, kuat: 0.22 });
    if (this.aturan.gore && m.efek & EFEK_MONSTER.darah && Math.random() < dt * 8) pendar.pancar({ ...di(), naik: -7, lama: 0.5, besar: 0.022, akhir: 0.012, warna: 0x7a0d06, warnaAkhir: 0x300301, kuat: 1, asap: true });
  }

  private buangTiruan(id: number): void {
    const t = this.tiruan.get(id);
    if (!t) return;
    this.tiruan.delete(id);
    t.rupa.lepas();
    this.kembalikanLampu();
  }

  /** Gabungan Obor: musuh yang terbakar menerangi ruangan. */
  private terangi(m: Potret['monster'][number]): void {
    if (!this.gabungan.has('obor') || !(m.efek & EFEK_MONSTER.bakar)) {
      this.obor.delete(m.id);
      return;
    }
    let s = this.obor.get(m.id);
    if (!s) this.obor.set(m.id, (s = { x: 0, y: 0, z: 0, terang: 13, warna: 0xff9a4a, fase: m.id }));
    Object.assign(s, { x: m.x, y: dataMonster(m.jenis).tinggi + 0.4, z: m.z });
  }

  private bersihkan(): void {
    this.meja.atur(undefined, []);
    for (const r of [...this.monster.values(), ...this.rebah]) r.lepas();
    this.monster.clear();
    this.rebah.clear();
    for (const id of [...this.tiruan.keys()]) this.buangTiruan(id);
    this.abu = null;
    this.efek.kosongkan();
    this.obor.clear();
    this.cermin?.lepas();
    this.cermin = null;
    this.jenisCermin = '';
    this.tim = null;
  }

  private gerakKamera(dt: number, p: PandanganSaya, terang: number): void {
    // Di kursi, mata lebih rendah dan mundur ke atas dudukannya.
    const kursi = p.dikursi ? (this.markas?.tinggiKursi(p) ?? 0.45) : null;
    this.mata += ((kursi === null ? tinggiMata(p.jongkok) : Math.max(1, kursi + 0.86)) - this.mata) * Math.min(1, dt * (kursi === null ? 12 : 6));
    this.mundurKursi += ((kursi === null ? 0 : kursi ? 0.38 : 0.08) - this.mundurKursi) * Math.min(1, dt * 7);
    this.fase += dt * p.laju * 1.9;
    const ayun = p.menapak ? Math.min(1, p.laju / 5) : 0;
    this.guncang = Math.max(0, this.guncang - dt * 2.2);
    const g = this.guncang * this.guncang * 0.09 * this.aturan.guncangan;
    const acak = (n: number) => Math.sin(this.waktu * 47 * n + n) * g;
    this.jatuh += ((p.jatuh ? 1 : 0) - this.jatuh) * Math.min(1, dt * 6);
    const { arahX = 0, arahZ = 0 } = p;
    this.kamera.position.set(p.x - arahX * this.mundurKursi, p.y + this.mata * (1 - this.jatuh * 0.8) + Math.abs(Math.sin(this.fase)) * 0.045 * ayun, p.z - arahZ * this.mundurKursi);
    this.kamera.rotation.set(p.angguk + acak(1.1), p.putar + acak(0.9), Math.sin(this.fase) * 0.006 * ayun + acak(1.4) + this.jatuh * 1.1, 'YXZ');
    this.aturFov(dt, p.membidik ? PANDANG_BIDIK : this.aturan.pandang);
    this.tangan.grup.visible = !p.jatuh && !p.hantu;
    this.hantu = p.hantu;
    this.cahayaSaya.color.set(p.hantu ? CAHAYA_HANTU : CAHAYA_LENTERA);
    this.tangan.gerak(dt, this.waktu, this.fase, ayun, p.angguk, p, p.putar);
    this.cahayaSaya.intensity = (terang ? 22 : 10) * (0.92 + 0.05 * Math.sin(this.waktu * 7.9) + 0.03 * Math.sin(this.waktu * 19)) * (1 - this.gentar * RUPA_TEROR.gentar.kuat * this.aturan.kilatan * (0.5 + 0.3 * Math.sin(this.waktu * 11) + 0.2 * Math.sin(this.waktu * 17)));
  }

  /** Penyamar tidak ikut dihitung, supaya lentera tidak membocorkannya. */
  private aturGentar(dt: number, saya: PandanganSaya, dunia: Potret | null): void {
    const { jarak } = RUPA_TEROR.gentar;
    let kuat = 0;
    for (const m of dunia?.monster ?? []) {
      if (m.keadaan === 'patroli' || m.keadaan === 'kembali' || m.efek & (EFEK_MONSTER.tidur | EFEK_MONSTER.menyamar)) continue;
      kuat = Math.max(kuat, 1 - Math.hypot(m.x - saya.x, m.z - saya.z) / jarak);
    }
    this.gentar += (kuat - this.gentar) * Math.min(1, dt * 3);
  }

  private selaraskan(id: number[], anggota: readonly Anggota[]): void {
    for (const [i, r] of this.pemain) {
      if (id.includes(i)) continue;
      r.lepas();
      this.pemain.delete(i);
    }
    for (const i of id) {
      if (this.pemain.has(i)) continue;
      const a = anggota.find((b) => b.id === i);
      const n = (a?.tempat ?? 0) % WARNA_PEMAIN.length;
      const r = new RupaPemain(WARNA_PEMAIN[n]!, a?.nama ?? '', this.cahayaPemain[n]!);
      this.pemain.set(i, r);
      this.adegan.add(r.grup);
    }
    this.kembalikanLampu();
  }

  private lantai(x: number, z: number): number {
    const u = this.ruangan.benda.find((b) => b.jenis === 'undakan');
    const r = 0.25;
    return u && Math.abs(x - u.x) < u.lebar / 2 + r && Math.abs(z - u.z) < u.dalam / 2 + r ? u.tinggi : 0;
  }

  /** Bayangan mengikuti kamera dan digeser per titik peta bayangan supaya tepinya tidak berkedip. */
  private geserBulan(): void {
    const p = this.kamera.position;
    const titik = (2 * TEPI_BAYANG) / this.bulan.shadow.mapSize.x;
    const bulat = (v: Vector3) => Math.round(v.dot(p) / titik) * titik;
    this.bulan.target.position.copy(SAMPING_BULAN).multiplyScalar(bulat(SAMPING_BULAN)).addScaledVector(ATAS_BULAN, bulat(ATAS_BULAN)).addScaledVector(ARAH_BULAN, bulat(ARAH_BULAN));
    this.bulan.position.copy(this.bulan.target.position).addScaledVector(ARAH_BULAN, 30);
  }

  /** Saat Kepala Biara memadamkan lilin, semua cahaya nyaris hilang sampai lilinnya menyala lagi. */
  private aturPadam(dt: number): void {
    const { redupLentera, kedip } = RUPA_TEROR;
    let api = 1;
    if (this.kedip) {
      this.kedip.umur += dt;
      const u = this.kedip.umur / this.kedip.lama;
      if (u >= 1) this.kedip = null;
      // Tanpa kilatan cahaya, apinya hanya meredup pelan.
      else api = 1 - (1 - redupLentera) * Math.sin(Math.PI * u) * (0.6 + 0.4 * this.aturan.kilatan * Math.sin(this.kedip.umur * Math.PI * 2 * kedip));
    }
    this.sisaPadam = Math.max(0, this.sisaPadam - dt);
    const padam = this.sisaPadam > 0;
    this.rupaRuangan.padam = padam;
    this.redup += ((padam ? REDUP_PADAM : api) - this.redup) * Math.min(1, dt * (padam || api < 1 ? 7 : 2.5));
    this.cahayaSaya.intensity *= this.redup;
    BAHAN_API.color.setScalar(this.redup);
    this.langit.intensity = this.terangLangit * (0.35 + 0.65 * this.redup);
    this.bulan.intensity = this.terangBulan * (0.3 + 0.7 * this.redup);
    this.rupaRuangan.sinari(this.bulan);
  }

  /** Bara terlontar dari api besar, dan debu melayang terlihat di sekitar setiap nyala. */
  private hidupkanUdara(dt: number): void {
    const { pendar } = this.efek;
    const { x, z } = this.kamera.position;
    const acak = (n: number) => (Math.random() - 0.5) * n;
    for (const s of [...this.rupaRuangan.sumber, ...(this.markas?.sumber ?? [])]) {
      if (s.terang <= 0 || Math.hypot(s.x - x, s.z - z) > UDARA_API.jauh) continue;
      if (s.terang >= UDARA_API.terangBara && Math.random() < dt * UDARA_API.baraPerDetik) pendar.pancar({ x: s.x + acak(0.2), y: s.y, z: s.z + acak(0.2), vx: acak(0.5), vy: 0.7 + Math.random() * 0.7, vz: acak(0.5), seret: 0.5, naik: 0.3, lama: 1.2 + Math.random(), besar: 0.022, akhir: 0.008, warna: 0xffb050, warnaAkhir: 0xc02808, kuat: 1.1 });
      if (Math.random() < dt * UDARA_API.debuPerDetik) pendar.pancar({ x: s.x + acak(2.6), y: s.y + acak(1.8), z: s.z + acak(2.6), vx: acak(0.12), vy: acak(0.08), vz: acak(0.12), lama: 3 + Math.random() * 2, besar: 0.012, akhir: 0.012, warna: s.warna, kuat: 0.35 });
    }
  }

  /**
   * Menyiapkan tempat yang baru dipasang selama layarnya masih gelap: semua shader disusun, lalu semua bentuk digambar sekali supaya sudah ada di kartu grafis.
   * Tanpa ini, permainan tersendat setiap kali benda baru pertama kali terlihat.
   */
  async siapkan(): Promise<void> {
    const ke = ++this.persiapan;
    this.menyiapkan = true;
    await tunggu(PERSIAPAN.tungguMonster);
    if (ke === this.persiapan) await Promise.race([this.jalur.susunShader(this.adegan, this.kamera), tunggu(PERSIAPAN.maks)]);
    const semua: Object3D[] = [];
    this.adegan.traverse((o) => (o as Mesh).geometry && semua.push(o));
    for (let i = 0; i < semua.length; i += PERSIAPAN.bendaPerBingkai) {
      if (ke !== this.persiapan) return;
      this.hangatkan(semua.slice(i, i + PERSIAPAN.bendaPerBingkai));
      await bingkai();
    }
    if (ke !== this.persiapan) return;
    this.menyiapkan = false;
    // Layar baru dibuka setelah dunianya tergambar utuh.
    await bingkai();
    await bingkai();
  }

  /** Menggambar sebagian benda satu kali, termasuk yang tersembunyi atau di luar pandangan. */
  private hangatkan(benda: readonly Object3D[]): void {
    const tersembunyi: Object3D[] = [];
    const terpotong: Object3D[] = [];
    this.adegan.traverse((o) => {
      // Jumlah lampu ikut menentukan shader, jadi lampu yang padam dibiarkan padam.
      if ((o as Light).isLight) return;
      if (!o.visible) tersembunyi.push(o);
      if (o.frustumCulled) terpotong.push(o);
    });
    for (const o of tersembunyi) o.visible = true;
    for (const o of terpotong) o.frustumCulled = false;
    for (const o of benda) o.layers.enable(LAPIS_SIAP);
    this.kamera.layers.set(LAPIS_SIAP);
    this.penggambar.shadowMap.needsUpdate = true;
    this.jalur.hangatkan(this.adegan, this.kamera);
    this.kamera.layers.set(0);
    for (const o of benda) o.layers.disable(LAPIS_SIAP);
    for (const o of tersembunyi) o.visible = false;
    for (const o of terpotong) o.frustumCulled = true;
  }

  private gambar(dt: number): void {
    const { x, z } = this.kamera.position;
    this.aturPadam(dt);
    this.rupaRuangan.gerak(this.waktu, x, z);
    this.rupaObjek.gerak(dt, this.waktu, x, z);
    this.lampu.gerak(this.waktu, dt, this.kamera.position, [...this.rupaRuangan.sumber, ...this.rupaObjek.sumber, ...this.meja.sumber, ...(this.tangan.grup.visible && this.tangan.cahaya.terang ? [this.tangan.cahaya] : []), ...(this.markas?.sumber ?? []), ...this.efek.sumber, ...this.obor.values()], this.redup);
    majukanTanda(this.waktu);
    majukanAngin(this.waktu);
    this.langitMalam.gerak(this.waktu);
    this.noda.gerak(dt);
    if (this.grafik.percikan >= UDARA_API.percikanMin && this.redup > 0.5) this.hidupkanUdara(dt);
    this.efek.pendar.pekat = this.kabut.density;
    this.geserBulan();
    if (this.tangan.grup.visible) {
      this.kamera.updateMatrixWorld();
      sinariPegangan(this.kamera, this.langit, this.lampu.cahaya, this.tangan.letakApi(new Vector3()), 0.8 + this.cahayaSaya.intensity * 0.05);
    }
    this.debu.position.copy(this.kamera.position);
    this.debu.rotation.y = this.waktu * 0.02;
    this.hujan.gerak(this.waktu, this.kamera.position);
    if (this.kaki.mesh.visible) this.kaki.atur(this.jejakKaki());
    // Bayangan bulan bergerak pelan, jadi petanya cukup dihitung setiap dua bingkai.
    this.penggambar.shadowMap.needsUpdate = this.bingkaiKe++ % (this.grafik.bayangan >= BAYANG_HALUS ? 1 : 2) === 0;
    if (this.menyiapkan) return;
    if (this.aturan.panelFps) this.gpu.mulai();
    this.jalur.gambar(this.adegan, this.kamera, this.lampu.cahaya, this.waktu, this.hantu && this.monster.size ? () => this.gambarSiluet() : null);
    this.gpu.selesai();
  }

  private jejakKaki(): JejakKaki[] {
    const di = (g: Group, r: number): JejakKaki => ({ x: g.position.x, y: this.lantai(g.position.x, g.position.z), z: g.position.z, r });
    return [
      ...[...this.monster.values()].map((m) => di(m.grup, m.lebarKaki)),
      ...[...this.pemain.values(), ...[...this.tiruan.values()].map((t) => t.rupa)].filter((p) => p.grup.visible).map((p) => di(p.grup, LEBAR_KAKI)),
    ];
  }

  /** Menggambar ulang hanya bagian monster yang tertutup benda lain. */
  private gambarSiluet(): void {
    const { adegan, kamera, penggambar } = this;
    const latar = adegan.background;
    penggambar.autoClear = false;
    adegan.background = null;
    adegan.overrideMaterial = SILUET;
    kamera.layers.set(LAPIS_MONSTER);
    penggambar.render(adegan, kamera);
    kamera.layers.set(0);
    adegan.overrideMaterial = null;
    adegan.background = latar;
    penggambar.autoClear = true;
  }

  /** Untuk panel FPS. */
  keadaanGambar(): KeadaanGambar {
    const { drawingBufferWidth: lebar, drawingBufferHeight: tinggi } = this.penggambar.getContext();
    return { lebar, tinggi, kartu: this.gpu.nama, gpu: this.gpu.ms };
  }

  /** Menerima lama bingkai yang sebenarnya, dalam detik. */
  catatBingkai(dt: number): void {
    if (this.aturan.ketajamanOtomatis ? this.ketajaman.catat(dt, this.aturan.kunciFps || KETAJAMAN.sasaran) : this.ketajaman.skala !== 1) {
      if (!this.aturan.ketajamanOtomatis) this.ketajaman.skala = 1;
      this.ukur();
    }
  }

  private ukur(): void {
    const { clientWidth: l, clientHeight: t } = this.kanvas;
    this.penggambar.setPixelRatio(Math.min(devicePixelRatio, this.grafik.rasioMaks) * this.grafik.resolusi * this.ketajaman.skala);
    this.penggambar.setSize(l, t, false);
    this.kamera.aspect = l / Math.max(1, t);
    this.kamera.updateProjectionMatrix();
  }

  private buatDebu(): Points {
    const titik: number[] = [];
    for (let i = 0; i < 160; i++) {
      const s = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 5;
      titik.push(Math.cos(s) * r, (Math.random() - 0.5) * 4, Math.sin(s) * r);
    }
    const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(titik, 3));
    const p = new Points(g, new PointsMaterial({ color: 0x8f9a78, size: 0.018, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false }));
    p.frustumCulled = false;
    return p;
  }
}
