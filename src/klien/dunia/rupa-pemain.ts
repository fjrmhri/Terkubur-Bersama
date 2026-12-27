import { BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, LatheGeometry, MeshLambertMaterial, PointLight, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector2, type BufferGeometry, type Mesh, type Vector3 } from 'three';
import { BADAN } from '../../data/gerak';
import { dataKostum, type DataKostum, type IdKostum } from '../../data/hadiah';
import type { IdArmor } from '../../data/armor';
import { ATURAN_ISYARAT, type Isyarat } from '../../data/isyarat';
import { DATA_JENIS, SENJATA, type IdSenjata } from '../../data/senjata';
import { JALUR_ISYARAT } from '../antarmuka/ikon';
import { BAHAN_DASAR, gabung, olah } from './bentuk';
import { buatArmor3d } from './rupa-armor';
import { lentera, type Api } from './rupa-ruangan';
import { lapisi, PancaranTanda, PitaJejak } from './efek-tanda';
import type { KumpulanPendar } from './pendar';
import { buatSenjata3d, type Senjata3d } from './rupa-senjata';
import type { Tanda } from '../../data/tanda';

/** Warna kain dan nama menurut tempat 0 sampai 3. */
export const WARNA_PEMAIN = ['#D9A441', '#6AA5CC', '#D0654C', '#93B058'] as const;

const BAHAN_HANTU = new MeshLambertMaterial({ color: 0x9fc3d6, emissive: 0x2c4a5c, flatShading: true, transparent: true, opacity: 0.42, depthWrite: false });
const KAIN = 0x2b2723;
const KAIN_GELAP = 0x191613;
const KULIT = 0x8f8069;

const TINGGI_NAMA = 0.17;
const JARAK_NAMA = { hilang: 18 };
export const JANGKAU_LENTERA = 11;

/** Nama melayang di atas kepala. Tertutup dinding, supaya tidak membocorkan posisi teman. */
function papanNama(nama: string, warna: string): Sprite {
  const kanvas = document.createElement('canvas');
  const c = kanvas.getContext('2d')!;
  const huruf = '700 44px "Alegreya Sans", sans-serif';
  c.font = huruf;
  kanvas.width = Math.ceil(c.measureText(nama).width) + 24;
  kanvas.height = 60;
  c.font = huruf;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 9;
  c.strokeStyle = 'rgba(10,8,7,0.85)';
  c.strokeText(nama, kanvas.width / 2, 31);
  c.fillStyle = warna;
  c.fillText(nama, kanvas.width / 2, 31);
  const papan = new Sprite(new SpriteMaterial({ map: new CanvasTexture(kanvas), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  papan.scale.set((TINGGI_NAMA * kanvas.width) / kanvas.height, TINGGI_NAMA, 1);
  return papan;
}

const teksturIsyarat = new Map<Isyarat, CanvasTexture>();
function gambarIsyarat(jenis: Isyarat): CanvasTexture {
  let t = teksturIsyarat.get(jenis);
  if (t) return t;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 96;
  const c = kanvas.getContext('2d')!;
  const jalur = new Path2D(JALUR_ISYARAT[jenis]);
  c.scale(3.2, 3.2);
  c.translate(3, 3);
  c.lineJoin = 'round';
  c.lineWidth = 3;
  c.strokeStyle = 'rgba(10,8,7,0.85)';
  c.stroke(jalur);
  c.fillStyle = '#f0ce6a';
  c.fill(jalur, 'evenodd');
  teksturIsyarat.set(jenis, (t = new CanvasTexture(kanvas)));
  return t;
}

let teksturBicara: CanvasTexture | null = null;
/** Tiga lengkung suara, tampil selama orangnya berbicara. */
function gambarBicara(): CanvasTexture {
  if (teksturBicara) return teksturBicara;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = 96;
  const c = kanvas.getContext('2d')!;
  c.lineCap = 'round';
  for (const [tebal, warna] of [[13, 'rgba(10,8,7,0.85)'], [7, '#f3e6c4']] as const) {
    c.lineWidth = tebal;
    c.strokeStyle = warna;
    for (const r of [12, 28, 44]) {
      c.beginPath();
      c.arc(48, 82, r, Math.PI * 1.22, Math.PI * 1.78);
      c.stroke();
    }
  }
  return (teksturBicara = new CanvasTexture(kanvas));
}

const LAMA_UCAPAN = 6;
const HURUF_UCAPAN = 34;
/** Tulisan chat di atas kepala, paling banyak dua baris. */
function gambarUcapan(teks: string): { map: CanvasTexture; lebar: number; tinggi: number } {
  const baris: string[] = [''];
  for (const kata of teks.split(/\s+/)) {
    const kini = baris[baris.length - 1]!;
    if (!kini) baris[baris.length - 1] = kata.slice(0, 26);
    else if (`${kini} ${kata}`.length <= 26) baris[baris.length - 1] = `${kini} ${kata}`;
    else if (baris.length < 2) baris.push(kata.slice(0, 26));
    else {
      baris[1] = `${kini.slice(0, 25)}…`;
      break;
    }
  }
  const kanvas = document.createElement('canvas');
  const c = kanvas.getContext('2d')!;
  const huruf = `500 ${HURUF_UCAPAN}px "Alegreya Sans", sans-serif`;
  c.font = huruf;
  kanvas.width = Math.ceil(Math.max(...baris.map((b) => c.measureText(b).width))) + 36;
  kanvas.height = baris.length * 42 + 20;
  c.font = huruf;
  c.fillStyle = 'rgba(16,13,11,0.82)';
  c.beginPath();
  c.roundRect(0, 0, kanvas.width, kanvas.height, 12);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#f0e4c8';
  baris.forEach((b, i) => c.fillText(b, kanvas.width / 2, 32 + i * 42));
  return { map: new CanvasTexture(kanvas), lebar: kanvas.width, tinggi: kanvas.height };
}

/** Lengan kanan selama isyarat: angkat dan ayun, dalam radian. `t` dalam detik. */
const LENGAN_ISYARAT: Record<Isyarat, (t: number) => [angkat: number, samping: number]> = {
  tunjuk: () => [1.55, 0],
  serang: (t) => [2.1 - Math.abs(Math.sin(t * 5)) * 0.8, 0],
  tolong: (t) => [2.9, Math.sin(t * 9) * 0.45],
  diam: () => [2.25, 0.55],
  mundur: (t) => [1.3 + Math.max(0, Math.sin(t * 6)) * 0.9, 0.15],
  kumpul: (t) => [2.95 + Math.cos(t * 6) * 0.2, Math.sin(t * 6) * 0.35],
};

/** Hiasan kostum di atas tudung. Titik nolnya di leher. */
const HIASAN_KEPALA: Record<NonNullable<DataKostum['hiasan']>, (warna: number) => BufferGeometry[]> = {
  mahkota: (warna) => [
    olah(new CylinderGeometry(0.17, 0.155, 0.08, 9, 1, true), { warna, goyang: 0.008, posisi: [0, 0.33, 0.02] }),
    ...Array.from({ length: 6 }, (_, i) => olah(new ConeGeometry(0.035, 0.13, 4), { warna, posisi: [Math.cos((i / 6) * Math.PI * 2) * 0.165, 0.42, 0.02 + Math.sin((i / 6) * Math.PI * 2) * 0.165] })),
  ],
  tanduk: () => [-1, 1].flatMap((s) => [[0.16, 0.42, 0.4, 0.45], [0.3, 0.6, 0.26, 0.9], [0.27, 0.62, 0.3, -0.05]].map(([x, y, l, m]) => olah(new CylinderGeometry(0.012, 0.024, l!, 5), { warna: 0x8a7a58, putar: [0, 0, -s * m!], posisi: [s * x!, y!, 0.04] }))),
  topi: (warna) => [olah(new CylinderGeometry(0.36, 0.38, 0.03, 12), { warna, goyang: 0.02, posisi: [0, 0.29, 0.02] }), olah(new ConeGeometry(0.2, 0.22, 9), { warna, goyang: 0.015, posisi: [0, 0.4, 0.02] })],
  bulu: (warna) => Array.from({ length: 11 }, (_, i) => olah(new ConeGeometry(0.045, 0.3, 4), { warna: i % 2 ? warna : 0x1b1e26, goyang: 0.01, putar: [0.9, ((i - 5) / 5) * 1.9, 0], posisi: [Math.sin(((i - 5) / 5) * 1.9) * 0.2, -0.02, Math.cos(((i - 5) / 5) * 1.9) * 0.2] })),
  rantai: (warna) => Array.from({ length: 10 }, (_, i) => olah(new TorusGeometry(0.035, 0.012, 4, 7), { warna, putar: [i % 2 ? 1.2 : 0, 0, 0], posisi: [Math.sin((i / 10) * Math.PI * 2) * 0.24, -0.12 - Math.max(0, Math.cos((i / 10) * Math.PI * 2)) * 0.12, -Math.cos((i / 10) * Math.PI * 2) * 0.24] })),
};

/** Yang dibutuhkan untuk menggerakkan satu orang. Bagian tempur boleh kosong, misalnya di lobi. */
export interface SikapPemain {
  x: number;
  y: number;
  z: number;
  putar: number;
  angguk: number;
  jongkok: boolean;
  /** Duduk di dekat api unggun. */
  duduk?: boolean;
  tarik?: number;
  menahan?: boolean;
  sisaAncang?: number;
  sisaTangkis?: number;
  jatuh?: boolean;
  hantu?: boolean;
  /** Radius cahaya tambahan, dalam meter. */
  terang?: number;
  /** Sedang berbicara. */
  bicara?: boolean;
  /** Kepala patah ke samping, dalam radian. Hanya yang menyamar. */
  miring?: number;
}

/** Bagian ayunan teman yang meninggalkan pita. */
const LAMA_PITA_TEMAN = 0.7;

/** Orang terkutuk berjubah dengan lentera di tangan kiri dan senjata di tangan kanan. Menghadap ke -z. */
export class RupaPemain {
  readonly grup = new Group();
  private readonly badan = new Group();
  private readonly warna: Color;
  /** Jubah dan tudung, dibuat ulang saat kostumnya diganti. */
  private pakaian: Mesh[] = [];
  private idKostum: IdKostum | null = null;
  private readonly kepala = new Group();
  private readonly tangan = new Group();
  private readonly lenganKanan = new Group();
  private readonly lampu: Group;
  private senjata: Senjata3d | null = null;
  private tanda: Tanda | null = null;
  private pancaran: PancaranTanda | null = null;
  /** Pita jejak tebasannya, dalam ruang dunia. */
  pita: PitaJejak | null = null;
  private idSenjata: IdSenjata | null = null;
  private armor: Mesh | null = null;
  private idArmor: IdArmor | null = null;
  private ayunan = 1;
  private arahAyun = 1;
  private rebah = 0;
  private hantu = false;
  private readonly kaki: Mesh[] = [];
  private readonly api: Api;
  private readonly papan: Sprite;
  private readonly tandaIsyarat = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  private isyarat: { jenis: Isyarat; umur: number } | null = null;
  private readonly tandaBicara = new Sprite(new SpriteMaterial({ map: gambarBicara(), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  private readonly ucapan = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  private sisaUcapan = 0;
  private sisaBicara = 0;
  private cahaya: PointLight | null = null;
  private fase = 0;
  private rendah = 0;
  private rendahDuduk = 0;
  private laju = 0;
  private lalu: { x: number; z: number } | null = null;

  constructor(warnaNama: string, nama: string, cahaya: PointLight | null) {
    // Cahaya lentera jingga memakan hijau dan biru. Diimbangi supaya warna pemain tetap bisa dibedakan.
    this.warna = new Color(warnaNama).multiply(new Color(0.3, 0.6, 1.7));
    this.kenakan(null);
    this.kepala.position.y = 1.46;

    const lengan = gabung([
      olah(new CylinderGeometry(0.1, 0.06, 0.5, 6), { warna: KAIN, goyang: 0.015, putar: [1.25, 0, 0], posisi: [0, 0, -0.22] }),
      olah(new BoxGeometry(0.07, 0.08, 0.1), { warna: KULIT, goyang: 0.01, posisi: [0, -0.08, -0.48] }),
    ]);
    // Bahunya di titik nol, lengannya menggantung ke bawah.
    const kanan = gabung([
      olah(new CylinderGeometry(0.1, 0.07, 0.55, 6), { warna: KAIN, goyang: 0.015, posisi: [0, -0.24, 0] }),
      olah(new BoxGeometry(0.07, 0.1, 0.08), { warna: KULIT, goyang: 0.012, posisi: [0, -0.54, 0] }),
    ]);
    this.lenganKanan.add(kanan);
    this.lenganKanan.position.set(0.26, 1.3, 0);
    const { grup: lampu, api } = lentera();
    this.api = api;
    this.lampu = lampu;
    lampu.position.set(0, -0.42, -0.5);
    this.tangan.add(lengan, lampu);
    this.tangan.position.set(-0.25, 1.22, 0);
    for (const x of [-0.12, 0.12]) {
      const k = gabung([olah(new BoxGeometry(0.12, 0.14, 0.28), { warna: KAIN_GELAP, goyang: 0.015, posisi: [0, 0.07, -0.05] })]);
      k.position.x = x;
      this.kaki.push(k);
    }
    this.badan.add(this.kepala, this.tangan, this.lenganKanan);
    this.papan = papanNama(nama, warnaNama);
    this.tandaIsyarat.visible = false;
    this.tandaIsyarat.scale.setScalar(0.34);
    this.tandaBicara.visible = this.ucapan.visible = false;
    this.tandaBicara.scale.setScalar(0.24);
    this.grup.add(this.badan, ...this.kaki, this.papan, this.tandaIsyarat, this.tandaBicara, this.ucapan);
    this.pasangCahaya(cahaya);
  }

  /** Lampu yang dipinjam lentera ini. Tanpa lampu, apinya tetap terlihat tetapi tidak menerangi. */
  pasangCahaya(cahaya: PointLight | null): void {
    if (cahaya === this.cahaya) return;
    if (this.cahaya?.parent === this.grup) {
      this.cahaya.intensity = 0;
      this.cahaya.removeFromParent();
    }
    this.cahaya = cahaya;
    if (!cahaya) return;
    cahaya.position.set(-0.25, 1.05, -0.62);
    this.grup.add(cahaya);
  }

  aturSenjata(id: IdSenjata | null, tanda: Tanda | null = null, langka = 0): void {
    if (id === this.idSenjata && tanda === this.tanda) return;
    this.idSenjata = id;
    this.tanda = tanda;
    this.pita?.lepas();
    this.pita = this.pancaran = null;
    this.senjata?.utama.removeFromParent();
    this.senjata?.kiri?.removeFromParent();
    this.senjata = id ? buatSenjata3d(id) : null;
    if (this.senjata) {
      this.senjata.utama.position.set(0, -0.56, 0);
      this.lenganKanan.add(this.senjata.utama);
      if (this.senjata.kiri) {
        this.senjata.kiri.position.set(0, -0.12, -0.42);
        this.tangan.add(this.senjata.kiri);
      }
      if (tanda) {
        const { jenis } = SENJATA[id!];
        lapisi(this.senjata.utama, tanda, jenis);
        if (this.senjata.kiri) lapisi(this.senjata.kiri, tanda, jenis);
        this.pancaran = new PancaranTanda(tanda, jenis, langka);
        this.pita = new PitaJejak(tanda, jenis);
      }
    }
    this.lampu.position.set(this.senjata?.kiri ? -0.12 : 0, this.senjata?.kiri ? -0.5 : -0.42, this.senjata?.kiri ? 0.05 : -0.5);
  }

  aturKostum(id: IdKostum | null): void {
    if (id !== this.idKostum) this.kenakan(id);
  }

  private kenakan(id: IdKostum | null): void {
    this.idKostum = id;
    for (const p of this.pakaian) {
      p.removeFromParent();
      p.geometry.dispose();
    }
    const { warna } = this;
    const k = id && dataKostum(id);
    const kain = k ? k.kain : KAIN;
    const profil = [[0.4, 0.12], [0.37, 0.35], [0.29, 0.75], [0.25, 1.05], [0.27, 1.25], [0.21, 1.4], [0.1, 1.48]].map(([r, y]) => new Vector2(r, y));
    const jubah = gabung([
      olah(new LatheGeometry(profil, 9), { warna: kain, goyang: 0.035, ragam: 0.25 }),
      olah(new LatheGeometry([[0.275, 0.92], [0.285, 0.99]].map(([r, y]) => new Vector2(r, y)), 9), { warna, goyang: 0.008 }),
      olah(new BoxGeometry(0.09, 0.5, 0.03), { warna, goyang: 0.012, posisi: [0.1, 0.68, -0.3], putar: [-0.12, 0, 0.06] }),
      // Kain kafan yang terseret di belakang.
      olah(new BoxGeometry(0.5, 0.9, 0.05, 3, 4, 1), { warna: k ? k.kain : KAIN_GELAP, goyang: 0.05, posisi: [0, 0.72, 0.3], putar: [0.22, 0, 0] }),
      ...(k ? [
        olah(new LatheGeometry([[0.41, 0.13], [0.395, 0.22]].map(([r, y]) => new Vector2(r, y)), 9), { warna: k.pinggir, goyang: 0.02 }),
        olah(new LatheGeometry([[0.285, 1.24], [0.215, 1.42]].map(([r, y]) => new Vector2(r, y)), 9), { warna: k.pinggir, goyang: 0.015 }),
      ] : []),
    ]);
    const tudung = gabung([
      olah(new IcosahedronGeometry(0.21, 1), { warna: kain, goyang: 0.02, skala: [0.95, 1.12, 1.1], posisi: [0, 0.12, 0.03] }),
      olah(new TorusGeometry(0.135, 0.035, 5, 9), { warna, goyang: 0.008, skala: [1, 1.2, 1], posisi: [0, 0.1, -0.16], putar: [-0.12, 0, 0] }),
      olah(new SphereGeometry(0.13, 7, 6), { warna: 0x050404, skala: [0.95, 1.15, 0.6], posisi: [0, 0.1, -0.15] }),
      olah(new BoxGeometry(0.08, 0.05, 0.04), { warna: KULIT, goyang: 0.01, posisi: [0, 0.015, -0.2] }),
      ...(k?.hiasan ? HIASAN_KEPALA[k.hiasan](k.pinggir) : []),
    ]);
    this.pakaian = [jubah, tudung];
    this.badan.add(jubah);
    this.kepala.add(tudung);
  }

  /** Armor yang hancur tidak terpasang lagi. */
  aturArmor(id: IdArmor | null): void {
    if (id === this.idArmor) return;
    this.idArmor = id;
    this.armor?.removeFromParent();
    this.armor = id ? buatArmor3d(id) : null;
    if (this.armor) this.badan.add(this.armor);
  }

  /** Mengangkat tangan dan menampilkan lambangnya di atas nama. */
  beriIsyarat(jenis: Isyarat): void {
    this.isyarat = { jenis, umur: 0 };
    this.tandaIsyarat.material.map = gambarIsyarat(jenis);
    this.tandaIsyarat.material.needsUpdate = true;
  }

  /** Menampilkan tulisan chat di atas kepala. */
  ucapkan(teks: string): void {
    const { map, lebar, tinggi } = gambarUcapan(teks);
    this.ucapan.material.map?.dispose();
    this.ucapan.material.map = map;
    this.ucapan.material.needsUpdate = true;
    this.ucapan.scale.set((0.13 * lebar) / 42, (0.13 * tinggi) / 42, 1);
    this.sisaUcapan = LAMA_UCAPAN;
  }

  /** Tanda di senjata teman. Dipanggil setelah letaknya diperbarui. */
  pancarkan(dt: number, pendar: KumpulanPendar): void {
    if (!this.senjata || !this.pancaran || !this.grup.visible) return;
    const { utama } = this.senjata;
    utama.updateWorldMatrix(true, false);
    const ruang = (p: Vector3) => p.applyMatrix4(utama.matrixWorld);
    this.pancaran.gerak(dt, pendar, ruang, 0.6, 0.9);
    if (this.ayunan < LAMA_PITA_TEMAN) this.pita!.catat(ruang);
    this.pita!.gerak(dt);
  }

  /** Memulai ayunan serangan. */
  serang(kombo: number): void {
    this.ayunan = 0;
    this.arahAyun = kombo === 2 ? -1 : 1;
  }

  /** `kuat` adalah terang lentera, 0 sampai 1, dan `pandang` batas jarak pandang dalam meter. */
  gerak(p: SikapPemain, waktu: number, dt: number, mata: Vector3, kuat = 1, pandang = Infinity): void {
    if (this.lalu && dt > 0) {
      const v = Math.hypot(p.x - this.lalu.x, p.z - this.lalu.z) / dt;
      this.laju += (Math.min(v, 8) - this.laju) * Math.min(1, dt * 10);
    }
    this.lalu = { x: p.x, z: p.z };
    if (!!p.hantu !== this.hantu) this.aturHantu(!!p.hantu);
    this.grup.position.set(p.x, p.y, p.z);
    this.grup.rotation.y = p.putar;
    this.fase += dt * (2.5 + this.laju * 1.9);
    const ayun = Math.min(1, this.laju / 3.5);
    const s = Math.sin(this.fase);
    this.rendah += ((p.jongkok ? 1 : 0) - this.rendah) * Math.min(1, dt * 12);
    this.rendahDuduk += ((p.duduk ? 1 : 0) - this.rendahDuduk) * Math.min(1, dt * 6);
    const tinggi = 1 - this.rendah * (1 - BADAN.tinggiJongkok / BADAN.tinggiBerdiri) - this.rendahDuduk * 0.12;
    this.badan.scale.y = tinggi;
    this.badan.position.y = this.hantu ? 0.2 + Math.sin(waktu * 1.4) * 0.08 : Math.abs(s) * 0.035 * ayun + Math.sin(waktu * 1.4) * 0.006;
    this.badan.rotation.set(-0.06 * ayun - this.rendah * 0.25 * (1 - this.rendahDuduk), 0, s * 0.03 * ayun);
    this.kepala.rotation.x = Math.max(-0.7, Math.min(0.7, p.angguk * 0.7));
    this.kepala.rotation.z += ((p.miring ?? 0) - this.kepala.rotation.z) * Math.min(1, dt * 7);
    this.tangan.rotation.x = Math.max(-0.5, Math.min(0.6, p.angguk * 0.6)) + s * 0.05 * ayun;
    if (this.isyarat && (this.isyarat.umur += dt) > ATURAN_ISYARAT.lama) this.isyarat = null;
    this.gerakSenjata(p, dt, s, ayun);
    this.rebah += ((p.jatuh ? 1 : 0) - this.rebah) * Math.min(1, dt * 7);
    this.grup.rotation.x = this.rebah * 1.45;
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase + i * Math.PI);
      k.position.z = f * 0.28 * ayun;
      k.position.y = Math.max(0, Math.cos(this.fase + i * Math.PI)) * 0.12 * ayun;
    });
    this.papan.position.y = 1.86 * tinggi + 0.2;
    const jarak = mata.distanceTo(this.grup.position);
    const hilang = Math.min(JARAK_NAMA.hilang, pandang * 1.2);
    this.papan.material.opacity = Math.min(1, Math.max(0, (hilang - jarak) / (hilang * 0.5)));
    this.tandaIsyarat.visible = !!this.isyarat;
    this.tandaIsyarat.position.y = this.papan.position.y + 0.3;
    this.tandaIsyarat.material.opacity = Math.max(0.35, this.papan.material.opacity) * Math.min(1, (this.isyarat?.umur ?? 0) * 6);
    this.sisaBicara = p.bicara && !this.hantu ? 0.35 : this.sisaBicara - dt;
    this.sisaUcapan -= dt;
    this.ucapan.visible = this.sisaUcapan > 0;
    this.ucapan.position.y = this.papan.position.y + (this.isyarat ? 0.52 : 0.14) + this.ucapan.scale.y / 2;
    this.ucapan.material.opacity = Math.min(1, this.sisaUcapan * 2) * Math.max(0.35, this.papan.material.opacity);
    this.tandaBicara.visible = this.sisaBicara > 0 && !this.isyarat && !this.ucapan.visible;
    this.tandaBicara.position.y = this.papan.position.y + 0.2;
    this.tandaBicara.material.opacity = Math.max(0.35, this.papan.material.opacity) * (0.75 + 0.25 * Math.sin(waktu * 13));
    this.api.gerak(waktu, kuat);
    if (this.cahaya) {
      this.cahaya.position.y = 1.05 * tinggi;
      const terang = p.terang ?? 0;
      this.cahaya.distance = Math.max(JANGKAU_LENTERA, terang * 1.8);
      this.cahaya.color.set(this.hantu ? 0x8fb8d8 : 0xffab5c);
      this.cahaya.intensity = (this.hantu ? 2.5 : terang ? 14 : 7) * kuat * (0.9 + 0.1 * Math.sin(waktu * 8.3));
    }
  }

  /** Hantu tembus pandang, tanpa kaki dan lentera. */
  private aturHantu(hantu: boolean): void {
    this.hantu = hantu;
    this.lampu.visible = !hantu;
    for (const k of this.kaki) k.visible = !hantu;
    this.badan.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || (m.material !== BAHAN_DASAR && m.material !== BAHAN_HANTU)) return;
      m.material = hantu ? BAHAN_HANTU : BAHAN_DASAR;
      m.castShadow = !hantu;
    });
  }

  private gerakSenjata(p: SikapPemain, dt: number, s: number, ayun: number): void {
    const jenis = this.idSenjata ? SENJATA[this.idSenjata].jenis : null;
    this.ayunan = Math.min(1, this.ayunan + dt / (jenis ? Math.min(0.5, DATA_JENIS[jenis].jeda * 0.8) : 1));
    const t = this.ayunan;
    const pukul = t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65;
    const ancang = (p.sisaAncang ?? 0) > 0 ? 1 : 0;
    const tarik = p.tarik ?? 0;
    let x = jenis ? 0.55 : -s * 0.35 * ayun;
    let y = 0;
    if (jenis === 'pedang' || jenis === 'perisai' || jenis === 'lonceng') {
      x += t < 0.35 ? 2.1 * pukul : 0.9 * pukul;
      y = this.arahAyun * (0.5 - t) * 1.6 * (t < 1 ? 1 : 0);
    } else if (jenis) x += 0.75 * pukul;
    if (tarik > 0) x = 1.5 + p.angguk;
    if (ancang) x = 2.3;
    const menahan = p.menahan || (p.sisaTangkis ?? 0) > 0;
    if (menahan && jenis !== 'perisai') x = 1.5;
    let z = 0;
    if (this.isyarat) {
      [x, z] = LENGAN_ISYARAT[this.isyarat.jenis](this.isyarat.umur);
      if (this.isyarat.jenis === 'tunjuk') x += p.angguk;
    }
    const halus = Math.min(1, dt * (this.isyarat ? 12 : 22));
    const r = this.lenganKanan.rotation;
    r.z += (z - r.z) * halus;
    r.x += (x - r.x) * halus;
    r.y += (y - r.y) * halus;
    if (this.senjata) {
      // Senjata tegak lurus lengan bawah, jadi mata pedang mengarah ke depan saat lengan turun.
      const u = this.senjata.utama.rotation;
      const tegak = jenis === 'pedang' || jenis === 'perisai' ? -1.35 : -0.5;
      const sikap = tarik > 0 || jenis === 'buku' ? -r.x : menahan ? -1.5 : tegak;
      u.x += (sikap - u.x) * halus;
      u.z += ((menahan && jenis === 'pedang' ? 1.2 : 0) - u.z) * halus;
      this.senjata.tarik(tarik);
      if (this.senjata.kiri) {
        const z = p.menahan ? -0.55 : -0.42;
        this.senjata.kiri.position.z += (z - this.senjata.kiri.position.z) * halus;
        this.senjata.kiri.rotation.y = p.menahan ? -0.35 : 0.5;
      }
    }
  }

  lepas(): void {
    this.pita?.lepas();
    this.senjata?.utama.removeFromParent();
    this.senjata?.kiri?.removeFromParent();
    this.armor?.removeFromParent();
    this.pasangCahaya(null);
    this.ucapan.material.map?.dispose();
    this.ucapan.material.dispose();
    this.tandaBicara.material.dispose();
    this.papan.material.map?.dispose();
    this.papan.material.dispose();
    this.tandaIsyarat.material.dispose();
    this.grup.removeFromParent();
    this.grup.traverse((o) => (o as Mesh).geometry?.dispose());
  }
}
