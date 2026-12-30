import { CanvasTexture, Color, Group, Matrix4, MeshLambertMaterial, PointLight, Sprite, SpriteMaterial, Vector3, type BufferGeometry, type Material, type Mesh } from 'three';
import { BADAN } from '../../data/gerak';
import type { IdKostum } from '../../data/hadiah';
import type { IdArmor } from '../../data/armor';
import { ATURAN_ISYARAT, type Isyarat } from '../../data/isyarat';
import { DATA_JENIS, SENJATA, type IdSenjata, type JenisSenjata } from '../../data/senjata';
import { JALUR_ISYARAT } from '../antarmuka/ikon';
import { BAHAN_DASAR, gabung, gabungBersama, warnaiTitik } from './bentuk';
import { buatArmor3d } from './rupa-armor';
import { GANTUNG, lentera, lenteraJauh } from './lentera';
import { BAHU, buatPakaian, LEHER, type Pakaian } from './pakaian';
import type { Api } from './rupa-ruangan';
import { BAHAN_TUBUH, betis, GENGGAMAN, KAKI, lenganBawah, halus, paha, pindah, selongsong, tangan, telapakKaki, TITIK_SENJATA, wajah, WARNA_TUBUH, type Rinci, type SikapTangan } from './tubuh-manusia';
import { lapisi, PancaranTanda, PitaJejak } from './efek-tanda';
import type { KumpulanPendar } from './pendar';
import { buatSenjata3d, type Senjata3d } from './rupa-senjata';
import type { Tanda } from '../../data/tanda';

/** Warna kain dan nama menurut tempat 0 sampai 3. */
export const WARNA_PEMAIN = ['#D9A441', '#6AA5CC', '#D0654C', '#93B058'] as const;

const BAHAN_HANTU = new MeshLambertMaterial({ color: 0x9fc3d6, emissive: 0x2c4a5c, transparent: true, opacity: 0.42, depthWrite: false });
const BAHAN_BADAN: ReadonlySet<Material> = new Set([BAHAN_DASAR, BAHAN_TUBUH, BAHAN_HANTU]);

/** Batas memakai bentuk ringkas, dalam meter. Selisihnya mencegah bentuknya berganti-ganti di tepi batas. */
const JARAK_RINGKAS = { mulai: 9, selesai: 8 };
/** Bagian badan yang sama untuk semua orang, dalam dua kerincian. */
const bagian = (nama: string, buat: (tingkat: Rinci) => BufferGeometry[]): [Mesh, BufferGeometry] => [
  gabungBersama(`orang:${nama}`, () => buat(1), BAHAN_TUBUH),
  gabungBersama(`orang:${nama}:jauh`, () => buat(0), BAHAN_TUBUH).geometry,
];

/** Sedekat ini dengan api lentera, kulitnya akan memutih kalau tidak digelapkan. */
const redupkan = (g: BufferGeometry[], kali: number): BufferGeometry[] => g.map((b) => warnaiTitik(b, (_, w) => w.multiplyScalar(kali)));

const NOL = new Vector3();
const SAMPAI = new Vector3();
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

const LENGAN = { atas: 0.29, bawah: 0.26, bahu: 0.18 };
/** Tekukan siku saat diam menurut senjatanya, dalam radian. */
const TEKUK_SIKU: Record<JenisSenjata, number> = { pedang: 0.7, perisai: 0.7, busur: 0.7, mage: 1.35, scholar: 1.35, lonceng: 1.2, buku: 2.2 };
/** Letak pergelangan dari titik pegang senjata. */
const PERGELANGAN = { kepal: GENGGAMAN.clone().negate(), sangga: new Vector3(0.012, -0.235, 0) };
/** Lengan kiri terulur ke depan memegang lentera: letak siku, pergelangan, dan gagangnya dari bahu. */
const KIRI = { siku: new Vector3(-0.07, -0.235, -0.1), gagang: new Vector3(0, -0.17, -0.42), tunduk: 0.35 };
/** Letak lentera di ikat pinggang saat tangan kirinya memegang perisai. */
const LENTERA_PINGGANG = new Vector3(-0.05, -0.34, 0.03);
/** Badan tidak sebundar jubah lama, jadi perisainya ikut merapat. */
const PERISAI_KIRI = { tahan: -0.55, biasa: -0.45 };

/** Lengan baju dari bahu ke siku. */
const lenganAtas = (bahu: Vector3, siku: Vector3, tingkat: Rinci) => {
  const di = (t: number, r: number) => [bahu.x + (siku.x - bahu.x) * t, bahu.y + (siku.y - bahu.y) * t, bahu.z + (siku.z - bahu.z) * t, r, r] as const;
  if (!tingkat) return [halus(selongsong([di(0.05, 0.055), di(0.5, 0.06), di(1.06, 0.056)], { sisi: 5 }), { warna: WARNA_TUBUH.baju })];
  return [halus(selongsong([di(-0.02, 0.04), di(0.14, 0.062), di(0.5, 0.06), di(0.9, 0.058), di(1.06, 0.052), di(1.16, 0.03)], { sisi: 8, tutup: 'ujung', lipat: (i, s) => 1 + Math.sin(s * 3 + i * 1.7) * 0.045 }), { warna: WARNA_TUBUH.baju, ragam: 0.12 }, 0.8)];
};

/** Yang dibutuhkan untuk menggerakkan satu orang. Bagian tempur boleh kosong, misalnya di lobi. */
export interface SikapPemain {
  x: number;
  y: number;
  z: number;
  putar: number;
  angguk: number;
  jongkok: boolean;
  /** Tinggi kursi yang sedang diduduki, atau kosong kalau tidak duduk di kursi. */
  kursi?: number | null;
  /** Arah hadap badan selama duduk di kursi. */
  arahX?: number;
  arahZ?: number;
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
  private mantel: Mesh | null = null;
  private idKostum: IdKostum | null = null;
  private readonly kepala = new Group();
  private readonly tangan = new Group();
  private readonly lenganKanan = new Group();
  private readonly siku = new Group();
  /** Telapak kanan bersama senjatanya. Titik nolnya di gagang. */
  private readonly telapak = new Group();
  private jari: Mesh | null = null;
  private sikapTangan: SikapTangan | null = null;
  /** Putaran lengan kanan yang sudah dihaluskan. */
  private readonly sendi = { x: 0, y: 0, z: 0, siku: 0.3, pegang: -Math.PI / 2, puntir: 0 };
  /** Lentera beserta gagangnya, tergantung lurus ke bawah. */
  private readonly lampu = new Group();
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
  /** Bagian yang diganti bentuk ringkasnya saat jauh dari kamera. */
  private readonly berlapis = new Map<Mesh, readonly [dekat: BufferGeometry, jauh: BufferGeometry]>();
  private jauh = false;
  private readonly tungkai = new Group();
  private readonly kaki: { paha: Mesh; betis: Mesh; telapak: Mesh }[] = [];
  private arahLangkah = 0;
  private arahFase = 1;
  private readonly lenganKiri: Mesh;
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
  /** 0 berdiri dan 1 duduk di kursi, beserta tinggi kursinya. */
  private naikKursi = 0;
  private tinggiKursi = 0.45;
  private laju = 0;
  private lalu: { x: number; z: number } | null = null;

  constructor(warnaNama: string, nama: string, cahaya: PointLight | null) {
    // Cahaya lentera jingga memakan hijau dan biru. Diimbangi supaya warna pemain tetap bisa dibedakan.
    this.warna = new Color(warnaNama).multiply(new Color(0.3, 0.6, 1.7));
    this.kenakan(null);
    this.kepala.position.y = LEHER;
    this.kepala.add(this.lapisi(...bagian('wajah', (t) => redupkan(wajah(t), 0.55))));

    // Punggung tangan kiri menghadap ke atas, dan ibu jarinya ke kanan.
    const letak = new Matrix4().makeRotationX(KIRI.tunduk).setPosition(KIRI.gagang)
      .multiply(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1)))
      .multiply(new Matrix4().makeTranslation(-GENGGAMAN.x, -GENGGAMAN.y, -GENGGAMAN.z));
    this.lenganKiri = this.lapisi(...bagian('lengan-kiri', (tingkat) => [
      ...lenganAtas(NOL, KIRI.siku, tingkat),
      ...redupkan(lenganBawah(new Vector3().applyMatrix4(letak), KIRI.siku, [1, 0, 0], tingkat), 0.7),
      ...redupkan(tangan('kepal', tingkat).map((g) => pindah(g, letak)), 0.36),
    ]));
    const { grup: lampu, rangka, api } = lentera();
    this.lapisi(rangka, gabungBersama('lentera:jauh', lenteraJauh).geometry);
    this.api = api;
    lampu.position.y = -GANTUNG;
    this.lampu.add(lampu);
    this.lampu.position.copy(KIRI.gagang);
    this.tangan.add(this.lenganKiri, this.lampu);
    this.tangan.position.set(-LENGAN.bahu, BAHU - 0.015, 0);

    // Bahunya di titik nol, lengannya menggantung ke bawah.
    this.lenganKanan.add(this.lapisi(...bagian('lengan', (t) => lenganAtas(NOL, new Vector3(0, -LENGAN.atas, 0), t))), this.siku);
    this.siku.position.y = -LENGAN.atas;
    this.siku.add(this.lapisi(...bagian('siku', (t) => lenganBawah(new Vector3(0, -LENGAN.bawah, 0), NOL, [1, 0, 0], t))), this.telapak);
    this.lenganKanan.position.set(LENGAN.bahu, BAHU - 0.015, 0);
    this.aturTelapak('lemas');
    for (const x of [-KAKI.jarak, KAKI.jarak]) {
      const p = this.lapisi(...bagian('paha', paha));
      const b = this.lapisi(...bagian('betis', betis));
      p.position.x = x;
      b.position.y = -KAKI.paha;
      const t = this.lapisi(...bagian('telapak-kaki', telapakKaki));
      t.position.y = -KAKI.betis;
      b.add(t);
      p.add(b);
      this.tungkai.add(p);
      this.kaki.push({ paha: p, betis: b, telapak: t });
    }
    // Bayangan bagian kecil tidak terbaca di tanah.
    const berbayang = new Set([...this.pakaian, ...this.kaki.flatMap((k) => [k.paha, k.betis])]);
    for (const m of this.berlapis.keys()) m.castShadow = berbayang.has(m);
    this.badan.add(this.kepala, this.tangan, this.lenganKanan);
    this.papan = papanNama(nama, warnaNama);
    this.tandaIsyarat.visible = false;
    this.tandaIsyarat.scale.setScalar(0.34);
    this.tandaBicara.visible = this.ucapan.visible = false;
    this.tandaBicara.scale.setScalar(0.24);
    this.grup.add(this.badan, this.tungkai, this.papan, this.tandaIsyarat, this.tandaBicara, this.ucapan);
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
      this.telapak.add(this.senjata.utama);
      this.senjata.utama.position.copy(TITIK_SENJATA[SENJATA[id!].jenis] ?? NOL);
      if (this.senjata.kiri) {
        this.senjata.kiri.position.set(0, -0.26, PERISAI_KIRI.biasa);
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
    this.aturTelapak(!id ? 'lemas' : SENJATA[id].jenis === 'buku' ? 'sangga' : 'kepal');
    this.lampu.position.copy(this.senjata?.kiri ? LENTERA_PINGGANG : KIRI.gagang);
  }

  aturKostum(id: IdKostum | null): void {
    if (id !== this.idKostum) this.kenakan(id);
  }

  private kenakan(id: IdKostum | null): void {
    this.idKostum = id;
    this.lepasPakaian();
    const [dekat, jauh] = ([1, 0] as const).map((t) => buatPakaian(id, this.warna, t)) as [Pakaian, Pakaian];
    const [b, m, t] = (['badan', 'mantel', 'tudung'] as const).map((n) => this.lapisi(gabung(dekat[n], BAHAN_TUBUH), gabung(jauh[n], BAHAN_TUBUH).geometry)) as [Mesh, Mesh, Mesh];
    m.position.y = BAHU;
    this.pakaian = [b, m, t];
    this.mantel = m;
    this.badan.add(b, m);
    this.kepala.add(t);
  }

  private lepasPakaian(): void {
    for (const p of this.pakaian) {
      p.removeFromParent();
      for (const g of this.berlapis.get(p)!) g.dispose();
      this.berlapis.delete(p);
    }
  }

  private lapisi(m: Mesh, jauh: BufferGeometry): Mesh {
    this.berlapis.set(m, [m.geometry, jauh]);
    if (this.jauh) m.geometry = jauh;
    return m;
  }

  private aturJauh(jauh: boolean): void {
    if (jauh === this.jauh) return;
    this.jauh = jauh;
    for (const [m, [a, b]] of this.berlapis) m.geometry = jauh ? b : a;
  }

  private aturTelapak(sikap: SikapTangan): void {
    if (sikap === this.sikapTangan) return;
    this.sikapTangan = sikap;
    if (this.jari) {
      this.jari.removeFromParent();
      this.berlapis.delete(this.jari);
    }
    // Buku ditahan dengan jari tegak di belakang sampulnya.
    const letak = sikap === 'sangga'
      ? new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(1, 0, 0), new Vector3(0, -1, 0)).setPosition(PERGELANGAN.sangga)
      : new Matrix4().makeTranslation(-GENGGAMAN.x, -GENGGAMAN.y, -GENGGAMAN.z);
    this.jari = this.lapisi(...bagian(`telapak:${sikap}`, (t) => redupkan(tangan(sikap, t).map((g) => pindah(g, letak)), 0.6)));
    this.jari.castShadow = false;
    this.telapak.add(this.jari);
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
      const [dx, dz] = [p.x - this.lalu.x, p.z - this.lalu.z];
      const v = Math.hypot(dx, dz) / dt;
      this.laju += (Math.min(v, 8) - this.laju) * Math.min(1, dt * 10);
      // Kakinya mengikuti arah jalan. Saat mundur, langkahnya yang dibalik.
      const sudut = v > 0.4 ? Math.atan2(-dx, -dz) - p.putar : 0;
      const maju = Math.cos(sudut) >= -0.2;
      this.arahFase = maju ? 1 : -1;
      const samping = Math.atan2(Math.sin(sudut) * this.arahFase, Math.abs(Math.cos(sudut)));
      this.arahLangkah += (Math.max(-0.8, Math.min(0.8, samping)) - this.arahLangkah) * Math.min(1, dt * 9);
    }
    this.lalu = { x: p.x, z: p.z };
    if (!!p.hantu !== this.hantu) this.aturHantu(!!p.hantu);
    this.grup.position.set(p.x, p.y, p.z);
    // Di kursi, badannya menghadap ke depan kursi dan hanya kepalanya yang menoleh.
    const dikursi = p.kursi !== undefined && p.kursi !== null;
    if (dikursi) this.tinggiKursi = p.kursi!;
    this.naikKursi += ((dikursi ? 1 : 0) - this.naikKursi) * Math.min(1, dt * 7);
    const hadap = dikursi ? Math.atan2(-(p.arahX ?? 0), -(p.arahZ ?? 1)) : p.putar;
    this.grup.rotation.y = hadap;
    this.kepala.rotation.y = dikursi ? Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(p.putar - hadap), Math.cos(p.putar - hadap)))) : 0;
    this.fase += dt * (2.5 + this.laju * 1.9) * this.arahFase;
    const ayun = Math.min(1, this.laju / 3.5);
    const s = Math.sin(this.fase);
    this.rendah += ((p.jongkok ? 1 : 0) - this.rendah) * Math.min(1, dt * 12);
    this.rendahDuduk += ((p.duduk ? 1 : 0) - this.rendahDuduk) * Math.min(1, dt * 6);
    const tinggi = 1 - this.rendah * (1 - BADAN.tinggiJongkok / BADAN.tinggiBerdiri) - this.rendahDuduk * 0.12 - this.naikKursi * (0.35 - Math.max(0, this.tinggiKursi - 0.45) * 0.5) * (this.tinggiKursi ? 1 : 1.3);
    const jongkok = this.rendah * (1 - this.rendahDuduk);
    const condong = 0.03 + 0.1 * ayun + jongkok * 0.62 + this.rendahDuduk * 0.1;
    const pinggul = this.hantu
      ? KAKI.pinggul + 0.14 + Math.sin(waktu * 1.4) * 0.08
      : KAKI.pinggul - 0.015 - ayun * 0.035 - jongkok * 0.46 - this.rendahDuduk * 0.6 - this.naikKursi * (KAKI.pinggul - 0.015 - Math.max(0.19, this.tinggiKursi + 0.1)) + Math.abs(Math.cos(this.fase)) * 0.035 * ayun;
    // Badan berputar di pinggul, dan saat jongkok pinggulnya mundur supaya tetap seimbang.
    this.badan.rotation.set(-condong, s * 0.07 * ayun, s * 0.025 * ayun);
    this.badan.position.set(0, pinggul - KAKI.pinggul * Math.cos(condong), KAKI.pinggul * Math.sin(condong) + this.mundur(jongkok));
    this.kepala.rotation.x = Math.max(-0.7, Math.min(0.7, p.angguk * 0.7)) + condong * 0.9;
    this.kepala.rotation.z += ((p.miring ?? 0) - this.kepala.rotation.z) * Math.min(1, dt * 7);
    this.tangan.rotation.x = Math.max(-0.5, Math.min(0.6, p.angguk * 0.6)) + s * 0.05 * ayun + condong - this.rebah * 1.15;
    this.lampu.rotation.x = condong - this.tangan.rotation.x + s * 0.07 * ayun;
    // Mantel tergantung lurus ke bawah, lalu tertiup ke belakang saat berlari.
    this.mantel!.rotation.x = condong * 0.75 - this.laju * 0.045 + Math.sin(waktu * 1.7) * 0.012;
    this.mantel!.scale.y = 1 - jongkok * 0.36 - this.rendahDuduk * 0.4 - this.naikKursi * (this.tinggiKursi ? 0.42 : 0.6);
    if (this.isyarat && (this.isyarat.umur += dt) > ATURAN_ISYARAT.lama) this.isyarat = null;
    this.gerakSenjata(p, dt, s, ayun, condong);
    this.rebah += ((p.jatuh ? 1 : 0) - this.rebah) * Math.min(1, dt * 7);
    this.grup.rotation.x = this.rebah * 1.45;
    this.tungkai.rotation.y = this.arahLangkah;
    this.kaki.forEach((_, i) => this.langkahkan(i, pinggul, jongkok, ayun));
    this.papan.position.y = 1.86 * tinggi + 0.2;
    const jarak = mata.distanceTo(this.grup.position);
    this.aturJauh(jarak > (this.jauh ? JARAK_RINGKAS.selesai : JARAK_RINGKAS.mulai));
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
      // Cahayanya sedikit di depan apinya, supaya tangan dan lenteranya tidak silau.
      for (const g of [this.badan, this.tangan]) g.updateMatrix();
      this.cahaya.position.copy(this.lampu.position).applyMatrix4(this.tangan.matrix).applyMatrix4(this.badan.matrix);
      this.cahaya.position.y -= 0.22;
      this.cahaya.position.z -= 0.28;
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
    this.tungkai.visible = !hantu;
    this.badan.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !BAHAN_BADAN.has(m.material as Material)) return;
      if (hantu) m.userData.hidup = [m.material, m.castShadow];
      [m.material, m.castShadow] = hantu ? [BAHAN_HANTU, false] : (m.userData.hidup ?? [m.material, m.castShadow]);
    });
  }

  /** Pinggul mundur saat jongkok, dan sampai di atas dudukan saat duduk di kursi. */
  private mundur(jongkok: number): number {
    return jongkok * 0.2 + this.naikKursi * (this.tinggiKursi ? 0.44 : 0.1);
  }

  /** Melipat paha dan betis supaya telapaknya sampai di tempat pijaknya. */
  private langkahkan(i: number, pinggul: number, jongkok: number, ayun: number): void {
    const { paha, betis, telapak } = this.kaki[i]!;
    const fase = this.fase + i * Math.PI;
    const jangkau = Math.min(0.4, this.laju * 0.12);
    // Telapak terangkat selama bergerak ke depan, yaitu ke -z.
    const angkat = Math.max(0, -Math.cos(fase)) * 0.15 * ayun;
    const z = Math.sin(fase) * jangkau + (jongkok * (i ? 0.1 : -0.16) - this.rendahDuduk * 0.44 - this.naikKursi * (this.tinggiKursi ? 0.04 - i * 0.05 : 0.38)) * (1 - ayun * 0.6);
    // Kaki yang tertinggal dan kaki yang jongkok bertumpu di ujungnya, jadi tumitnya naik.
    const jinjit = Math.max(0, Math.sin(fase)) * 0.75 * ayun + jongkok * (i ? 0.75 : 0.2) * (1 - ayun);
    const y = KAKI.tumit + angkat + Math.sin(jinjit) * 0.15;
    const mundur = this.mundur(jongkok);
    const [turun, maju] = [pinggul - y, mundur - z];
    const [a, b] = [KAKI.paha, KAKI.betis];
    const jarak = Math.min(a + b - 0.002, Math.max(0.16, Math.hypot(turun, maju)));
    const naik = Math.atan2(maju, turun) + Math.acos((a * a + jarak * jarak - b * b) / (2 * a * jarak));
    const lutut = Math.PI - Math.acos((a * a + b * b - jarak * jarak) / (2 * a * b));
    paha.position.set(paha.position.x, pinggul, mundur);
    paha.rotation.x = naik;
    betis.rotation.x = -lutut;
    telapak.rotation.x = lutut - naik - jinjit;
  }

  private gerakSenjata(p: SikapPemain, dt: number, s: number, ayun: number, condong: number): void {
    const jenis = this.idSenjata ? SENJATA[this.idSenjata].jenis : null;
    this.ayunan = Math.min(1, this.ayunan + dt / (jenis ? Math.min(0.5, DATA_JENIS[jenis].jeda * 0.8) : 1));
    const t = this.ayunan;
    const pukul = t < 0.35 ? t / 0.35 : 1 - (t - 0.35) / 0.65;
    const ancang = (p.sisaAncang ?? 0) > 0 ? 1 : 0;
    const tarik = p.tarik ?? 0;
    let x = jenis === 'buku' ? 0.95 : jenis ? 0.55 : -s * 0.35 * ayun + 0.12;
    let y = 0;
    let siku = jenis ? TEKUK_SIKU[jenis] : 0.3 + 0.35 * ayun;
    if (jenis === 'pedang' || jenis === 'perisai' || jenis === 'lonceng') {
      x += t < 0.35 ? 2.1 * pukul : 0.9 * pukul;
      y = this.arahAyun * (0.5 - t) * 1.6 * (t < 1 ? 1 : 0);
      siku *= 1 - 0.6 * pukul;
    } else if (jenis) x += (jenis === 'buku' ? 0.3 : 0.75) * pukul;
    if (tarik > 0) [x, siku] = [1.5 + p.angguk, 0.12];
    if (ancang) x = 2.3;
    const menahan = p.menahan || (p.sisaTangkis ?? 0) > 0;
    if (menahan && jenis !== 'perisai') x = 1.5;
    let z = 0;
    if (this.isyarat) {
      [x, z] = LENGAN_ISYARAT[this.isyarat.jenis](this.isyarat.umur);
      siku = this.isyarat.jenis === 'diam' ? 1.2 : 0.15;
      if (this.isyarat.jenis === 'tunjuk') x += p.angguk;
    }
    const halus = Math.min(1, dt * (this.isyarat ? 12 : 22));
    const r = this.sendi;
    r.z += (z - r.z) * halus;
    r.x += (x - r.x) * halus;
    r.y += (y - r.y) * halus;
    r.siku += (siku - r.siku) * halus;
    // Senjata tegak lurus lengan bawah, jadi mata pedang mengarah ke depan saat lengan turun.
    const tegak = jenis === 'pedang' || jenis === 'perisai' ? -1.35 : -0.5;
    const pegang = !jenis ? -Math.PI / 2 + r.siku / 2 : tarik > 0 || jenis === 'buku' ? -r.x : menahan ? -1.5 : tegak;
    r.pegang += (pegang - r.pegang) * halus;
    r.puntir += ((menahan && jenis === 'pedang' ? 1.2 : 0) - r.puntir) * halus;
    // Tekukan sikunya dibagi dua, supaya letak tangannya tetap di garis bahu yang sama.
    this.lenganKanan.rotation.set(r.x - r.siku / 2 + condong, r.y, r.z);
    this.siku.rotation.x = r.siku;
    this.telapak.rotation.set(r.pegang - r.siku / 2, 0, r.puntir);
    const pergelangan = SAMPAI.copy(this.sikapTangan === 'sangga' ? PERGELANGAN.sangga : PERGELANGAN.kepal).applyEuler(this.telapak.rotation);
    this.telapak.position.set(-pergelangan.x, -LENGAN.bawah - pergelangan.y, -pergelangan.z);
    if (this.senjata) {
      this.senjata.tarik(tarik);
      if (this.senjata.kiri) {
        const z = p.menahan ? PERISAI_KIRI.tahan : PERISAI_KIRI.biasa;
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
    this.lepasPakaian();
  }
}
