import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';
import { tinggiMata } from '../../bersama/gerak';
import type { Anggota } from '../../bersama/pesan';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Ruangan } from '../../bersama/ruangan';
import type { Aksi } from '../../bersama/tubuh';
import { TINGGI_UNDAKAN } from '../../data/ruangan-uji';
import type { Kejadian } from '../jaringan/kejadian';
import type { Potret } from '../jaringan/simulasi';
import { Efek } from './efek';
import { buatRupaMonster, type RupaMonster } from './rupa-monster';
import { RupaPemain, WARNA_PEMAIN } from './rupa-pemain';
import { RupaRuangan } from './rupa-ruangan';
import { RupaTangan, type KeadaanTangan } from './rupa-tangan';

const KABUT = 0x1b2218;
const PANDANG = 74;
const PANDANG_BIDIK = 48;

export interface PandanganSaya extends KeadaanTangan {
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
}

/** Seluruh gambar 3D: satu ruangan yang juga menjadi latar halaman judul dan lobi. */
export class Adegan {
  readonly kamera = new PerspectiveCamera(PANDANG, 1, 0.05, 70);
  private readonly penggambar: WebGLRenderer;
  private readonly adegan = new Scene();
  private readonly rupaRuangan: RupaRuangan;
  private readonly monster = new Map<number, RupaMonster>();
  private readonly rebah = new Set<RupaMonster>();
  private readonly efek = new Efek();
  private readonly pemain = new Map<number, RupaPemain>();
  private readonly cahayaPemain: PointLight[] = [];
  private readonly tangan = new RupaTangan();
  private readonly cahayaSaya = new PointLight(0xffb062, 0, 17, 1.3);
  private readonly debu: Points;
  private readonly bulan = new DirectionalLight(0xa4bb93, 1.25);
  private tim: KeadaanTim | null = null;
  private waktu = 0;
  private fase = 0;
  private mata = tinggiMata(false);
  private guncang = 0;
  private jatuh = 0;
  /** Sudut pandang vertikal dari pengaturan. */
  pandang = PANDANG;

  constructor(private readonly kanvas: HTMLCanvasElement, private readonly ruangan: Ruangan) {
    this.penggambar = new WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
    this.penggambar.toneMapping = ACESFilmicToneMapping;
    this.penggambar.toneMappingExposure = 1.15;
    this.penggambar.shadowMap.enabled = true;
    this.adegan.background = new Color(KABUT);
    this.adegan.fog = new FogExp2(KABUT, 0.082);
    this.rupaRuangan = new RupaRuangan(ruangan);

    this.bulan.position.set(9, 16, -6);
    this.bulan.castShadow = true;
    this.bulan.shadow.mapSize.set(1536, 1536);
    this.bulan.shadow.bias = -0.0015;
    this.bulan.shadow.normalBias = 0.04;
    const tepi = ruangan.ukuran * 0.72;
    Object.assign(this.bulan.shadow.camera, { left: -tepi, right: tepi, top: tepi, bottom: -tepi, near: 1, far: 45 });

    // Jumlah lampu tetap sejak awal, supaya shader tidak dikompilasi ulang saat teman masuk.
    for (let i = 0; i < WARNA_PEMAIN.length; i++) {
      const c = new PointLight(0xffab5c, 0, 11, 1.7);
      this.cahayaPemain.push(c);
      this.adegan.add(c);
    }
    this.debu = this.buatDebu();
    this.kamera.add(this.tangan.grup, this.cahayaSaya);
    this.cahayaSaya.position.set(-0.3, 0.05, -0.35);
    this.adegan.add(this.rupaRuangan.grup, this.efek.grup, this.kamera, this.debu, this.bulan, new HemisphereLight(0x74896a, 0x2a251a, 0.95));
    this.ukur();
    addEventListener('resize', () => this.ukur());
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
    this.efek.terima(k);
    if (k.j === 'kena') this.monster.get(k.m)?.kena();
    else if (k.j === 'serang' && k.id !== idSaya) this.pemain.get(k.id)?.serang(k.kombo);
  }

  aturTim(tim: KeadaanTim, idSaya: number): void {
    this.rupaRuangan.aturMeja(this.ruangan.objek.find((o) => o.jenis === 'meja'), tim.meja);
    this.tangan.aturSenjata(tim.pemain[idSaya]?.senjata?.id ?? null);
    this.tim = tim;
  }

  aturLilin(jumlah: number): void {
    this.rupaRuangan.lilinMakam = jumlah;
  }

  /** Latar judul dan lobi: kamera melayang di depan makam yang dikelilingi anggota tim. */
  gambarLatar(dt: number, anggota: readonly Anggota[], geser: number): void {
    this.waktu += dt;
    this.tangan.grup.visible = false;
    this.bersihkan();
    this.cahayaSaya.intensity = 0;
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
    this.gambar();
  }

  gambarMain(dt: number, saya: PandanganSaya, idSaya: number, dunia: Potret | null, anggota: readonly Anggota[]): void {
    this.waktu += dt;
    if (this.kamera.view) this.kamera.clearViewOffset();
    const teman = dunia?.pemain.filter((p) => p.id !== idSaya) ?? [];
    this.selaraskan(teman.map((p) => p.id), anggota);
    for (const p of teman) {
      const rupa = this.pemain.get(p.id);
      rupa?.aturSenjata(this.tim?.pemain[p.id]?.senjata?.id ?? null);
      rupa?.gerak(p, this.waktu, dt, this.kamera.position);
    }
    this.gerakMonster(dt, dunia);
    this.efek.gerak(dt, this.waktu);
    this.gerakKamera(dt, saya);
    this.gambar();
  }

  private gerakMonster(dt: number, dunia: Potret | null): void {
    if (!dunia) return;
    for (const m of dunia.monster) {
      let r = this.monster.get(m.id);
      if (!r) {
        this.monster.set(m.id, (r = buatRupaMonster(m.jenis)));
        this.adegan.add(r.grup);
      }
      r.gerak(m, this.lantai(m.x, m.z), this.waktu, dt);
    }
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

  private bersihkan(): void {
    for (const r of [...this.monster.values(), ...this.rebah]) r.lepas();
    this.monster.clear();
    this.rebah.clear();
    this.efek.kosongkan();
    this.tim = null;
  }

  private gerakKamera(dt: number, p: PandanganSaya): void {
    this.mata += (tinggiMata(p.jongkok) - this.mata) * Math.min(1, dt * 12);
    this.fase += dt * p.laju * 1.9;
    const ayun = p.menapak ? Math.min(1, p.laju / 5) : 0;
    this.guncang = Math.max(0, this.guncang - dt * 2.2);
    const g = this.guncang * this.guncang * 0.09;
    const acak = (n: number) => Math.sin(this.waktu * 47 * n + n) * g;
    this.jatuh += ((p.jatuh ? 1 : 0) - this.jatuh) * Math.min(1, dt * 6);
    this.kamera.position.set(p.x, p.y + this.mata * (1 - this.jatuh * 0.8) + Math.abs(Math.sin(this.fase)) * 0.045 * ayun, p.z);
    this.kamera.rotation.set(p.angguk + acak(1.1), p.putar + acak(0.9), Math.sin(this.fase) * 0.006 * ayun + acak(1.4) + this.jatuh * 1.1, 'YXZ');
    const pandang = p.membidik ? PANDANG_BIDIK : this.pandang;
    if (Math.abs(this.kamera.fov - pandang) > 0.05) {
      this.kamera.fov += (pandang - this.kamera.fov) * Math.min(1, dt * 11);
      this.kamera.updateProjectionMatrix();
    }

    this.tangan.grup.visible = !p.jatuh;
    this.tangan.gerak(dt, this.waktu, this.fase, ayun, p.angguk, p);
    this.cahayaSaya.intensity = 10 * (0.92 + 0.05 * Math.sin(this.waktu * 7.9) + 0.03 * Math.sin(this.waktu * 19));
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
    for (const c of this.cahayaPemain) if (!c.parent) this.adegan.add(c);
  }

  private lantai(x: number, z: number): number {
    const u = this.ruangan.benda.find((b) => b.jenis === 'undakan');
    const r = 0.25;
    return u && Math.abs(x - u.x) < u.lebar / 2 + r && Math.abs(z - u.z) < u.dalam / 2 + r ? u.tinggi : 0;
  }

  private gambar(): void {
    this.rupaRuangan.gerak(this.waktu);
    this.debu.position.copy(this.kamera.position);
    this.debu.rotation.y = this.waktu * 0.02;
    this.penggambar.render(this.adegan, this.kamera);
  }

  private ukur(): void {
    const { clientWidth: l, clientHeight: t } = this.kanvas;
    this.penggambar.setPixelRatio(Math.min(devicePixelRatio, 1.5));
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
