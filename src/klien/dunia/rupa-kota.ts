import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry } from 'three';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah, teksturPendar, warnaiTitik } from './bentuk';
import { kain, lengan } from './rupa-biara';
import { akarLancip, DAGING, RupaMonster, TULANG } from './rupa-dasar';

const JELAGA = 0x17161a;
const JELAGA_TERANG = 0x35323a;
const ABU = 0x6d6a6c;
const ABU_GELAP = 0x47454a;
const ABU_PUCAT = 0x9b9693;
const KULIT_ABU = 0x837c78;
const KAIN_HANGUS = 0x231d1c;
const BELUDRU = 0x3a1b1f;
const EMAS = 0x8a6d33;
const BESI = 0x4a4c50;
const BESI_GELAP = 0x292a2d;
const KAYU = 0x33261c;
const HITAM = 0x050506;

const BARA = new MeshBasicMaterial({ color: 0xff7430, fog: false });
const BARA_REDUP = new MeshBasicMaterial({ color: 0xd8481c });
const NYALA = new MeshBasicMaterial({ color: 0xffb35a, fog: false });

type Lengan = { pangkal: Group; tengah: Group };

/** Retakan yang masih membara di permukaan hangus. */
const membara = (g: BufferGeometry, rapat = 13, batas = 0.8): BufferGeometry => {
  const bara = new Color(0xb8431a);
  return warnaiTitik(g, (p, w) => Math.sin(p.x * rapat + Math.sin(p.y * rapat * 0.7) * 1.8) * Math.cos(p.y * rapat * 0.8 + p.z * rapat * 0.5) > batas && w.lerp(bara, 0.85));
};

/** Asap dan abu yang berputar di tempat. Bahannya milik satu monster supaya pekatnya bisa diatur sendiri. */
export class Pusaran {
  readonly grup = new Group();
  private readonly gumpal: { s: Sprite; sudut: number; jauh: number; tinggi: number; besar: number; cepat: number }[] = [];
  private readonly bahan: SpriteMaterial[];

  constructor(banyak: number, private readonly radius: number, private readonly tinggi: number, warna: readonly number[]) {
    this.bahan = warna.map((color) => new SpriteMaterial({ map: teksturPendar(), color, transparent: true, opacity: 0, depthWrite: false }));
    for (let i = 0; i < banyak; i++) {
      const s = new Sprite(this.bahan[i % this.bahan.length]);
      this.gumpal.push({ s, sudut: i * 2.4, jauh: 0.35 + ((i * 7) % 10) / 15, tinggi: (i + 0.5) / banyak, besar: 0.75 + ((i * 3) % 5) * 0.13, cepat: 0.7 + ((i * 5) % 7) * 0.16 });
      this.grup.add(s);
    }
  }

  /** `kuat` 0 sampai 1. Makin kuat, makin pekat dan melebar. */
  gerak(waktu: number, kuat: number): void {
    this.grup.visible = kuat > 0.02;
    if (!this.grup.visible) return;
    for (const b of this.bahan) b.opacity = 0.62 * kuat;
    for (const g of this.gumpal) {
      const naik = (g.tinggi + waktu * 0.13 * g.cepat) % 1;
      const s = g.sudut + waktu * 1.5 * g.cepat;
      const r = this.radius * g.jauh * (0.55 + 0.6 * naik) * (0.5 + 0.5 * kuat);
      g.s.position.set(Math.cos(s) * r, naik * this.tinggi, Math.sin(s) * r);
      g.s.scale.setScalar(this.radius * g.besar * (1.1 + naik * 0.6) * Math.sin(Math.PI * Math.min(1, naik * 1.1 + 0.08)));
    }
  }

  lepas(): void {
    for (const b of this.bahan) b.dispose();
  }
}

/** Anak Jelaga: bocah hangus yang terbatuk di dalam asapnya sendiri. */
export class RupaAnakJelaga extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tangan: Lengan[] = [];
  private readonly kaki: Group[] = [];
  private readonly asap = new Pusaran(13, 0.78, 1.7, [0x1b191d, 0x39353c, 0x26232a]);
  private readonly mata: Mesh;
  private padat = 0;

  constructor() {
    super();
    this.badan.add(gabungBersama('anakJelaga:badan', () => [
      membara(kain([[0.25, 0.3], [0.22, 0.42], [0.16, 0.66], [0.17, 0.78], [0.07, 0.86]], JELAGA, 9, 0.022, 0), 19, 0.74),
      // Ujung baju yang terbakar dan tidak rata.
      ...Array.from({ length: 8 }, (_, i) => olah(new ConeGeometry(0.05, 0.16 + (i % 3) * 0.06, 4).rotateX(Math.PI), { warna: i % 3 ? KAIN_HANGUS : JELAGA_TERANG, posisi: [Math.cos(i * 0.785) * 0.23, 0.26, Math.sin(i * 0.785) * 0.2] })),
    ], this.bahan));
    this.kepala.add(gabungBersama('anakJelaga:kepala', () => [
      membara(olah(new IcosahedronGeometry(0.16, 2), { warna: JELAGA, goyang: 0.012, ragam: 0.25, skala: [0.95, 1.08, 1], posisi: [0, 0.12, 0] }), 23, 0.86),
      ...[-0.058, 0.058].map((x) => olah(new IcosahedronGeometry(0.042, 1), { warna: HITAM, ragam: 0, posisi: [x, 0.135, -0.13] })),
      // Mulut kecil yang selalu terbuka karena batuk.
      olah(new IcosahedronGeometry(0.036, 1), { warna: HITAM, ragam: 0, skala: [0.8, 1.25, 0.7], posisi: [0, 0.035, -0.145] }),
      ...Array.from({ length: 9 }, (_, i) => olah(new ConeGeometry(0.022, 0.13 + (i % 3) * 0.05, 4), { warna: JELAGA_TERANG, posisi: [Math.sin(i * 2.4) * 0.09, 0.27, 0.03 + Math.cos(i * 2.4) * 0.07], putar: [Math.cos(i * 2.4) * 0.7, 0, -Math.sin(i * 2.4) * 0.7] })),
    ], this.bahan));
    this.mata = gabungBersama('anakJelaga:mata', () => [-0.058, 0.058].map((x) => olah(new IcosahedronGeometry(0.017, 0), { warna: 0xffffff, ragam: 0, posisi: [x, 0.135, -0.166] })), BARA);
    this.kepala.add(this.mata);
    this.kepala.position.y = 0.86;
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan('anakJelaga:lengan', this.bahan, 0.62, 0.036, KAIN_HANGUS, JELAGA_TERANG);
      l.pangkal.position.set(s * 0.17, 0.77, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
      const k = new Group();
      k.add(gabungBersama('anakJelaga:kaki', () => [
        olah(new CylinderGeometry(0.045, 0.035, 0.36, 6).translate(0, -0.18, 0), { warna: JELAGA, goyang: 0.008, ragam: 0.3 }),
        olah(new BoxGeometry(0.07, 0.05, 0.14), { warna: JELAGA_TERANG, posisi: [0, -0.36, -0.03] }),
      ], this.bahan));
      k.position.set(s * 0.085, 0.39, 0);
      this.kaki.push(k);
      this.badan.add(k);
    }
    this.grup.add(this.badan, this.asap.grup);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const asap = !!(m.efek & EFEK.terkubur);
    this.padat += ((asap ? 0 : 1) - this.padat) * Math.min(1, dt * (asap ? 7 : 5));
    const { siap, hentak } = this.pukulan(m, dt);
    this.fase += dt * (1 + this.laju * 2.6);
    const ayun = Math.min(1, this.laju / 2.5);
    this.asap.gerak(waktu, 0.22 + 0.78 * (1 - this.padat));
    this.badan.visible = this.padat > 0.12;
    this.badan.scale.setScalar(0.35 + 0.65 * this.padat);
    // Terbatuk: badannya tersentak ke depan beberapa kali.
    const batuk = Math.max(0, Math.sin(waktu * 0.9 + this.fase * 0.02) - 0.86) * 7 * Math.abs(Math.sin(waktu * 11));
    this.badan.position.y = Math.abs(Math.sin(this.fase)) * 0.05 * ayun;
    this.badan.rotation.x += (-0.12 - ayun * 0.3 + siap * 0.35 - hentak * 0.6 - batuk * 0.4 - this.badan.rotation.x) * Math.min(1, dt * 14);
    this.kepala.rotation.set(-batuk * 0.5, Math.sin(waktu * 1.3) * 0.2 * (1 - ayun), 0.22 * Math.sin(waktu * 0.8));
    this.tangan.forEach((l, i) => {
      const naik = 0.35 + Math.sin(this.fase + i * Math.PI) * 0.6 * ayun + siap * 2.1 + hentak * 0.7 + batuk;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * Math.min(1, dt * 15);
      l.pangkal.rotation.z = (i ? 1 : -1) * (0.14 + siap * 0.25);
      l.tengah.rotation.x = 0.35 + batuk;
    });
    this.kaki.forEach((k, i) => (k.rotation.x = Math.sin(this.fase + i * Math.PI) * 0.75 * ayun));
  }

  override rebah(dt: number): boolean {
    this.asap.grup.visible = false;
    return super.rebah(dt);
  }

  override lepas(): void {
    this.asap.lepas();
    super.lepas();
  }
}

/** Peniru yang terbongkar: wajah pinjaman terlepas dari kepalanya, dan di baliknya hanya ada mulut. Versi abunya dipakai salinan Ratu. */
export class RupaPeniru extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly rahang: Group[] = [];
  private readonly topeng = new Group();
  private readonly tangan: Lengan[] = [];
  private readonly kaki: Group[] = [];
  private buka = 0;

  constructor(abu = false) {
    super();
    const k = abu ? 'salinan' : 'peniru';
    const [kulit, gelap, jubah] = abu ? [ABU_PUCAT, ABU_GELAP, ABU] : [KULIT_ABU, 0x4a4240, 0x2b2723];
    this.badan.add(gabungBersama(`${k}:badan`, () => [
      membara(kain([[0.4, 0.12], [0.36, 0.35], [0.27, 0.75], [0.2, 1.02], [0.25, 1.28], [0.2, 1.42], [0.09, 1.5]], jubah, 10, 0.045, abu ? 0 : 0.5), 11, abu ? 0.62 : 1.1),
      // Dadanya robek dan rusuknya mencuat ke luar.
      olah(new IcosahedronGeometry(0.17, 1), { warna: HITAM, ragam: 0, skala: [0.95, 1.4, 0.5], posisi: [0, 1.14, -0.2] }),
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => olah(akarLancip([[s * 0.2, 1.32 - i * 0.13, -0.1], [s * 0.19, 1.29 - i * 0.13, -0.3], [s * 0.06, 1.24 - i * 0.13, -0.37]], 0.022, 0.008, 6, 4), { warna: abu ? ABU_PUCAT : TULANG }))),
    ], this.bahan));
    this.kepala.add(gabungBersama(`${k}:kepala`, () => [
      olah(new CylinderGeometry(0.055, 0.075, 0.3, 7), { warna: kulit, goyang: 0.01, posisi: [0, -0.06, 0] }),
      olah(new IcosahedronGeometry(0.17, 2), { warna: kulit, goyang: 0.016, ragam: 0.22, skala: [0.86, 1.05, 1], posisi: [0, 0.17, 0.03] }),
      olah(new SphereGeometry(0.14, 9, 7), { warna: abu ? HITAM : DAGING, ragam: 0.12, skala: [0.86, 1.2, 0.72], posisi: [0, 0.11, -0.07] }),
      olah(new IcosahedronGeometry(0.075, 1), { warna: HITAM, ragam: 0, skala: [0.9, 1.4, 0.6], posisi: [0, 0.1, -0.155] }),
    ], this.bahan));
    // Mulutnya membuka ke samping, bukan ke bawah.
    for (const s of [-1, 1]) {
      const r = new Group();
      r.add(gabungBersama(`${k}:rahang${s}`, () => [
        olah(akarLancip([[0, 0.15, 0.02], [s * 0.05, 0.06, -0.08], [s * 0.02, -0.12, -0.12]], 0.05, 0.02, 7, 5), { warna: kulit, goyang: 0.006 }),
        ...Array.from({ length: 6 }, (_, i) => olah(new ConeGeometry(0.012, 0.075, 4).rotateZ(s * 1.7), { warna: TULANG, posisi: [s * 0.002, 0.11 - i * 0.042, -0.07 - i * 0.009] })),
      ], this.bahan));
      r.position.set(s * 0.085, 0.12, -0.1);
      this.rahang.push(r);
      this.kepala.add(r);
    }
    // Wajah pinjaman yang menggantung di samping kepala.
    this.topeng.add(gabungBersama(`${k}:topeng`, () => [
      olah(new SphereGeometry(0.155, 9, 7, Math.PI, Math.PI, 0.5, 1.95), { warna: abu ? ABU_PUCAT : 0xa68f78, goyang: 0.012, ragam: 0.12, posisi: [0, 0, 0.06] }),
      ...[-0.052, 0.052].map((x) => olah(new IcosahedronGeometry(0.024, 1), { warna: HITAM, ragam: 0, skala: [1.4, 0.75, 0.5], posisi: [x, 0.03, -0.085] })),
      olah(new BoxGeometry(0.075, 0.012, 0.012), { warna: HITAM, ragam: 0, posisi: [0, -0.062, -0.083] }),
    ], this.bahan));
    this.topeng.position.set(0.2, 0.08, -0.03);
    this.topeng.rotation.set(0.25, -1, -0.5);
    this.kepala.add(this.topeng);
    this.kepala.position.y = 1.52;
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan(`${k}:lengan`, this.bahan, 1.45, 0.055, jubah, kulit);
      l.pangkal.position.set(s * 0.25, 1.36, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
      const kaki = new Group();
      kaki.add(gabungBersama(`${k}:kaki`, () => [
        olah(new CylinderGeometry(0.075, 0.05, 0.62, 6, 2).translate(0, -0.31, 0), { warna: gelap, goyang: 0.014, ragam: 0.3 }),
        olah(new BoxGeometry(0.11, 0.08, 0.26), { warna: gelap, goyang: 0.012, posisi: [0, -0.62, -0.05] }),
      ], this.bahan));
      kaki.position.set(s * 0.12, 0.66, 0);
      this.kaki.push(kaki);
      this.grup.add(kaki);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.buka = Math.min(1, this.buka + dt * 3.4);
    const { siap, hentak } = this.pukulan(m, dt);
    this.fase += dt * (1 + this.laju * 2.1);
    const ayun = Math.min(1, this.laju / 2.6);
    const cepat = Math.min(1, dt * 12);
    const s = Math.sin(this.fase);
    this.badan.position.y = Math.abs(s) * 0.05 * ayun;
    this.badan.rotation.x += (-0.2 - ayun * 0.18 + siap * 0.4 - hentak * 0.65 - this.badan.rotation.x) * cepat;
    this.badan.rotation.z = s * 0.1 * ayun;
    // Kepalanya patah ke samping dan tersentak-sentak.
    this.kepala.rotation.z = -0.32 + Math.sin(waktu * 23) * 0.05 + Math.max(0, Math.sin(waktu * 1.7) - 0.92) * 5;
    this.kepala.rotation.x = -0.15 - siap * 0.35;
    this.topeng.rotation.z = -0.5 + Math.sin(waktu * 4 + this.fase) * 0.14;
    const buka = this.buka * (0.45 + siap * 0.75 + Math.sin(waktu * 15) * 0.07);
    this.rahang.forEach((r, i) => (r.rotation.y = (i ? -1 : 1) * buka));
    this.tangan.forEach((l, i) => {
      const naik = 0.7 + Math.sin(this.fase + i * Math.PI) * 0.45 * ayun + siap * 1.9 + hentak * 0.6;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat;
      l.pangkal.rotation.z = (i ? 1 : -1) * (0.2 + siap * 0.4);
      l.tengah.rotation.x += (0.6 - siap * 0.5 - l.tengah.rotation.x) * cepat;
    });
    this.kaki.forEach((k, i) => (k.rotation.x = Math.sin(this.fase + i * Math.PI) * 0.6 * ayun));
  }
}

export class RupaSalinanAbu extends RupaPeniru {
  constructor() {
    super(true);
  }
}

/** Kapak algojo sepanjang badan. Gagangnya di titik nol, matanya di bawah supaya bisa diseret. */
const kapakAlgojo = (p: number): BufferGeometry[] => [
  olah(new CylinderGeometry(0.035, 0.045, p, 7), { warna: KAYU, goyang: 0.01, ragam: 0.3, posisi: [0, -p / 2 + 0.25, 0] }),
  ...[0.15, 0.5].map((y) => olah(new CylinderGeometry(0.052, 0.052, 0.1, 7), { warna: BESI_GELAP, posisi: [0, -p * y, 0] })),
  // Mata lebar melengkung, gelap di pangkal dan mengilap di tepi.
  olah(new CylinderGeometry(p * 0.3, p * 0.3, 0.05, 12, 1, false, 0.55, 2.05).rotateX(Math.PI / 2), { warna: BESI, goyang: 0.012, ragam: 0.35, posisi: [0, -p + 0.42, 0.12], putar: [0, Math.PI / 2, 0] }),
  olah(new TorusGeometry(p * 0.3, 0.018, 4, 14, 2.05).rotateZ(-0.48), { warna: 0x9ba0a4, posisi: [0, -p + 0.42, 0.12], putar: [0, Math.PI / 2, 0] }),
  olah(new ConeGeometry(0.06, 0.24, 5), { warna: BESI_GELAP, posisi: [0, -p + 0.12, 0], putar: [Math.PI, 0, 0] }),
];

/** Algojo Abu: bertudung karung, menyeret kapak di belakangnya. Versi tanpa kepala memutar kapaknya. */
export class RupaAlgojo extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tangan: Lengan[] = [];
  private readonly kaki: Group[] = [];
  private readonly kapak = new Group();
  private readonly percik: Mesh;
  private readonly asap: Pusaran | null = null;
  private putar = 0;

  constructor(private readonly buntung = false) {
    super();
    const k = buntung ? 'algojoBuntung' : 'algojo';
    this.badan.add(gabungBersama(`${k}:badan`, () => [
      membara(kain([[0.52, 0.5], [0.48, 0.75], [0.4, 1.15], [0.5, 1.55], [0.6, 1.85], [0.42, 2.05], [0.16, 2.12]], buntung ? 0x2a2224 : ABU_GELAP, 11, 0.045, 0), 9, 0.8),
      // Celemek kulit yang kaku oleh darah kering.
      olah(new BoxGeometry(0.62, 1.05, 0.05, 4, 6, 1), { warna: 0x3a211a, goyang: 0.03, ragam: 0.35, posisi: [0, 1.02, -0.45], putar: [-0.1, 0, 0] }),
      olah(new IcosahedronGeometry(0.2, 1), { warna: DAGING, goyang: 0.04, skala: [1, 1.5, 0.15], posisi: [0.08, 0.98, -0.5] }),
      ...[-1, 1].map((s) => olah(new BoxGeometry(0.075, 0.95, 0.045, 1, 4, 1), { warna: KAYU, goyang: 0.012, posisi: [s * 0.2, 1.68, -0.47], putar: [0.12, 0, s * -0.16] })),
      olah(new TorusGeometry(0.47, 0.045, 5, 16).rotateX(Math.PI / 2), { warna: KAYU, skala: [1, 1, 0.92], posisi: [0, 1.22, 0] }),
      // Pundak yang menggunung dari abu yang mengeras.
      ...[-1, 1].flatMap((s) => [
        olah(new IcosahedronGeometry(0.27, 1), { warna: ABU, goyang: 0.05, ragam: 0.35, posisi: [s * 0.52, 1.92, 0.02] }),
        olah(new ConeGeometry(0.07, 0.34, 5), { warna: BESI_GELAP, posisi: [s * 0.62, 2.18, 0.04], putar: [0, 0, s * -0.45] }),
      ]),
      // Kepala-kepala yang diikat di pinggangnya.
      ...(buntung ? [] : [-0.36, 0.38].flatMap((x, i) => [
        olah(new IcosahedronGeometry(0.115, 1), { warna: ABU_PUCAT, goyang: 0.012, skala: [0.9, 1.1, 1], posisi: [x, 0.96, 0.32 - i * 0.1] }),
        olah(new CylinderGeometry(0.012, 0.012, 0.2, 4), { warna: KAYU, posisi: [x, 1.14, 0.32 - i * 0.1] }),
      ])),
      ...(buntung ? [
        olah(new CylinderGeometry(0.15, 0.2, 0.2, 9), { warna: DAGING, goyang: 0.02, posisi: [0, 2.16, 0] }),
        olah(new CylinderGeometry(0.045, 0.05, 0.14, 6), { warna: TULANG, goyang: 0.006, posisi: [0, 2.28, 0.03] }),
        ...Array.from({ length: 7 }, (_, i) => olah(akarLancip([[Math.cos(i * 0.9) * 0.14, 2.22, Math.sin(i * 0.9) * 0.14], [Math.cos(i * 0.9) * 0.2, 2.3, Math.sin(i * 0.9) * 0.2], [Math.cos(i * 0.9) * 0.25, 2.2, Math.sin(i * 0.9) * 0.25]], 0.024, 0.006, 5, 4), { warna: DAGING })),
      ] : []),
    ], this.bahan));
    if (buntung) {
      // Asap keluar dari lehernya yang terpotong.
      this.asap = new Pusaran(9, 0.42, 1.2, [0x1d1a1e, 0x4a2418]);
      this.asap.grup.position.y = 2.2;
      this.badan.add(this.asap.grup, gabungBersama('algojoBuntung:bara', () => [olah(new CylinderGeometry(0.1, 0.1, 0.03, 9), { warna: 0xffffff, ragam: 0, posisi: [0, 2.265, 0] })], BARA));
    } else {
      this.kepala.add(gabungBersama('algojo:kepala', () => [
        // Karung goni yang meruncing, diikat di leher.
        olah(new SphereGeometry(0.21, 9, 7), { warna: 0x55483a, goyang: 0.022, ragam: 0.3, skala: [0.92, 1.2, 1], posisi: [0, 0.18, 0] }),
        olah(new ConeGeometry(0.15, 0.36, 7), { warna: 0x4a3f33, goyang: 0.025, posisi: [0.03, 0.5, 0.06], putar: [0.3, 0, -0.14] }),
        olah(new TorusGeometry(0.16, 0.026, 4, 11).rotateX(Math.PI / 2), { warna: KAYU, posisi: [0, 0.02, 0] }),
        ...[-0.078, 0.078].map((x) => olah(new BoxGeometry(0.075, 0.03, 0.04), { warna: HITAM, ragam: 0, goyang: 0.006, posisi: [x, 0.23, -0.2], putar: [0, 0, x * 2] })),
        ...Array.from({ length: 5 }, (_, i) => olah(new BoxGeometry(0.009, 0.06, 0.012), { warna: 0x1c1712, posisi: [-0.07 + i * 0.035, 0.08, -0.2], putar: [0, 0, 0.3 - i * 0.15] })),
      ], this.bahan), gabungBersama('algojo:mata', () => [-0.078, 0.078].map((x) => olah(new IcosahedronGeometry(0.014, 0), { warna: 0xffffff, ragam: 0, posisi: [x, 0.23, -0.217] })), BARA));
      this.kepala.position.y = 2.1;
      this.badan.add(this.kepala);
    }
    for (const s of [-1, 1]) {
      const l = lengan(`${k}:lengan`, this.bahan, 1.4, 0.125, buntung ? 0x2a2224 : ABU_GELAP, KULIT_ABU);
      l.pangkal.position.set(s * 0.6, 1.86, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
      const kaki = new Group();
      kaki.add(gabungBersama(`${k}:kaki`, () => [
        olah(new CylinderGeometry(0.2, 0.15, 0.66, 8, 2).translate(0, -0.33, 0), { warna: KAIN_HANGUS, goyang: 0.025, ragam: 0.3 }),
        olah(new BoxGeometry(0.26, 0.18, 0.46), { warna: BESI_GELAP, goyang: 0.02, posisi: [0, -0.68, -0.08] }),
      ], this.bahan));
      kaki.position.set(s * 0.26, 0.77, 0);
      this.kaki.push(kaki);
      this.grup.add(kaki);
    }
    this.kapak.add(gabungBersama('algojo:kapak', () => kapakAlgojo(2.1), this.bahan));
    this.kapak.position.y = -0.62;
    this.tangan[1]!.tengah.add(this.kapak);
    // Percikan kecil di ujung kapak yang bergesekan dengan batu.
    this.percik = gabungBersama('algojo:percik', () => Array.from({ length: 5 }, (_, i) => olah(new IcosahedronGeometry(0.018, 0), { warna: 0xffffff, ragam: 0, posisi: [Math.sin(i * 2.4) * 0.1, -1.95, 0.25 + i * 0.06] })), NYALA);
    this.percik.castShadow = false;
    this.kapak.add(this.percik);
    if (buntung) this.grup.scale.setScalar(1.14);
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const rapal = !!(m.efek & EFEK.merapal);
    const terjang = !!(m.efek & EFEK.menerjang);
    const tidur = !!(m.efek & EFEK.tidur);
    this.fase += dt * (0.7 + this.laju * 1.7);
    const ayun = Math.min(1, this.laju / 2.2);
    const { siap, hentak } = this.pukulan(m, dt);
    const s = Math.sin(this.fase);
    const cepat = (n: number) => Math.min(1, dt * n);
    // Tanpa kepala: ancang-ancang teriakannya adalah putaran kapak di atas pundak.
    this.putar = rapal && this.buntung ? this.putar + dt * (6 + 9 * Math.min(1, this.putar / 6)) : this.putar > 0.05 ? this.putar - this.putar * cepat(9) : 0;
    this.badan.rotation.y = rapal && this.buntung ? this.putar % (Math.PI * 2) : (this.badan.rotation.y + (siap * -0.55 + hentak * 0.7 - this.badan.rotation.y) * cepat(11));
    this.badan.position.y = Math.abs(s) * 0.055 * ayun - (tidur ? 0.12 : 0);
    this.badan.rotation.x += ((tidur ? -0.35 : terjang ? -0.42 : -0.06) - ayun * 0.05 + siap * 0.24 - hentak * 0.45 - this.badan.rotation.x) * cepat(9);
    this.badan.rotation.z = s * 0.075 * ayun;
    this.kepala.rotation.set(tidur ? -0.4 : 0.05, Math.sin(waktu * 0.5 + this.fase * 0.1) * 0.22 * (1 - siap), Math.sin(waktu * 0.7) * 0.07);
    const [kiri, kanan] = this.tangan;
    const arah = (g: Group, sumbu: 'x' | 'z', ke: number) => (g.rotation[sumbu] += (ke - g.rotation[sumbu]) * cepat(10));
    const angkat = rapal && this.buntung ? 1.5 : terjang ? 2.2 : siap * 2.9 + hentak * 1.1;
    const seret = 1 - Math.min(1, angkat);
    arah(kanan!.pangkal, 'x', -0.28 * seret + angkat + s * 0.08 * ayun);
    arah(kanan!.pangkal, 'z', rapal && this.buntung ? 1.2 : 0.2);
    arah(kanan!.tengah, 'x', 0.12);
    // Kapak terseret di belakang saat tidak dipakai, dan searah lengan saat diayunkan.
    this.kapak.rotation.x += (-1.02 * seret - this.kapak.rotation.x) * cepat(12);
    arah(kiri!.pangkal, 'x', rapal && this.buntung ? 1.2 : -s * 0.42 * ayun + siap * 2.5 + hentak * 0.9);
    arah(kiri!.pangkal, 'z', -0.2 - siap * 0.2);
    arah(kiri!.tengah, 'x', 0.35 + siap * 0.5);
    this.percik.visible = seret > 0.6 && this.laju > 0.4 && Math.sin(waktu * 37 + this.fase) > 0.35;
    this.asap?.gerak(waktu, 0.75);
    this.kaki.forEach((k, i) => (k.rotation.x = Math.sin(this.fase + i * Math.PI) * 0.45 * ayun));
  }

  override rebah(dt: number): boolean {
    if (this.asap) this.asap.grup.visible = false;
    return super.rebah(dt);
  }

  override lepas(): void {
    this.asap?.lepas();
    super.lepas();
  }
}

export class RupaAlgojoTanpaKepala extends RupaAlgojo {
  constructor() {
    super(true);
  }
}

const LIDAH = 11;
/** Ratu Jelaga: gaun yang ujungnya masih terbakar, kerudung hangus, dan mahkota arang. */
export class RupaRatuJelaga extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tangan: Lengan[] = [];
  private readonly kerudung = new Group();
  private readonly wajah: Mesh;
  private readonly lidah: Mesh[] = [];
  private readonly topeng: Group[] = [];
  private readonly abu: Pusaran;
  private lebur = 0;
  private terbuka = 0;

  constructor(kunci = 'ratuJelaga', sisa = false) {
    super();
    this.abu = new Pusaran(26, 1.9, 4.4, [0x57535a, 0x2a272c, 0x8a4422]);
    this.badan.add(gabungBersama(`${kunci}:badan`, () => [
      membara(kain([[1.25, 0.05], [1.08, 0.35], [0.78, 0.95], [0.46, 1.55], [0.3, 1.95], [0.36, 2.25], [0.44, 2.5], [0.3, 2.68], [0.1, 2.78]], BELUDRU, 15, 0.07, 0), 6, 0.55),
      // Lapisan gaun luar yang tersibak dan menjadi abu di ujungnya.
      ...Array.from({ length: 9 }, (_, i) => {
        const a = ((i + 0.5) / 9) * Math.PI * 2;
        const [x, z] = [Math.sin(a), Math.cos(a)];
        return olah(akarLancip([[x * 0.34, 1.9, z * 0.3], [x * 0.86, 1.05, z * 0.8], [x * (1.42 + (i % 3) * 0.12), 0.06, z * (1.36 + (i % 2) * 0.14)]], 0.17, 0.09, 8, 4), { warna: i % 3 === 0 ? ABU_GELAP : i % 3 === 1 ? JELAGA : KAIN_HANGUS, goyang: 0.03, ragam: 0.35 });
      }),
      // Korset dari tulang dan benang emas.
      ...Array.from({ length: 6 }, (_, i) => olah(akarLancip([[(i - 2.5) * 0.09, 1.72, -0.34], [(i - 2.5) * 0.115, 2.05, -0.38], [(i - 2.5) * 0.14, 2.34, -0.42]], 0.018, 0.012, 6, 4), { warna: i % 2 ? EMAS : TULANG })),
      olah(new TorusGeometry(0.4, 0.028, 5, 18).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.008, posisi: [0, 1.72, 0] }),
      // Kerah tinggi yang terbakar tidak rata.
      ...Array.from({ length: 9 }, (_, i) => olah(new BoxGeometry(0.15, 0.42 + (i % 3) * 0.14, 0.025, 1, 3, 1), { warna: i % 2 ? JELAGA_TERANG : KAIN_HANGUS, goyang: 0.02, posisi: [Math.sin((i - 4) * 0.42) * 0.36, 2.78, 0.06 + Math.cos((i - 4) * 0.42) * 0.3], putar: [0.28, (i - 4) * 0.42, 0] })),
    ], this.bahan));
    // Nyala di sekeliling ujung gaun.
    for (let i = 0; i < LIDAH; i++) {
      const a = (i / LIDAH) * Math.PI * 2;
      const l = gabungBersama(`ratuJelaga:lidah${i % 3}`, () => [olah(new ConeGeometry(0.055 + (i % 3) * 0.015, 0.34 + (i % 3) * 0.1, 4).translate(0, 0.14, 0), { warna: 0xffffff, ragam: 0 })], i % 2 ? BARA : BARA_REDUP);
      l.castShadow = false;
      l.position.set(Math.sin(a) * 1.22, 0.05, Math.cos(a) * 1.2);
      this.lidah.push(l);
      this.badan.add(l);
    }
    this.kepala.add(gabungBersama(`${kunci}:kepala`, () => [
      olah(new CylinderGeometry(0.08, 0.1, 0.24, 8), { warna: KULIT_ABU, goyang: 0.01, posisi: [0, -0.04, 0] }),
      olah(new IcosahedronGeometry(0.21, 2), { warna: ABU_PUCAT, goyang: 0.016, ragam: 0.16, skala: [0.84, 1.18, 0.95], posisi: [0, 0.2, 0] }),
      // Rambut yang hangus menjadi arang.
      ...Array.from({ length: 9 }, (_, i) => olah(akarLancip([[Math.sin((i - 4) * 0.4) * 0.17, 0.32, 0.06 + Math.cos((i - 4) * 0.4) * 0.12], [Math.sin((i - 4) * 0.4) * 0.27, 0, 0.12 + Math.cos((i - 4) * 0.4) * 0.16], [Math.sin((i - 4) * 0.4) * 0.3, -0.42 - (i % 2) * 0.16, 0.12 + Math.cos((i - 4) * 0.4) * 0.2]], 0.045, 0.008, 7, 4), { warna: JELAGA })),
      // Mahkota arang dengan ujung yang masih merah.
      olah(new TorusGeometry(0.2, 0.032, 5, 14).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.01, posisi: [0, 0.4, 0] }),
      ...Array.from({ length: sisa ? 5 : 9 }, (_, i) => membara(olah(new ConeGeometry(0.036, 0.36 + (i % 2) * 0.2, 5), { warna: JELAGA, goyang: 0.01, posisi: [Math.sin(i * 0.698) * 0.2, 0.58, Math.cos(i * 0.698) * 0.2], putar: [Math.cos(i * 0.698) * 0.2, 0, -Math.sin(i * 0.698) * 0.2] }), 26, 0.55)),
    ], this.bahan));
    this.wajah = gabungBersama(`${kunci}:wajah`, () => [
      ...[-0.075, 0.075].map((x) => olah(new IcosahedronGeometry(0.036, 1), { warna: 0xffffff, ragam: 0, skala: [1.3, 0.7, 0.6], posisi: [x, 0.23, -0.18] })),
      olah(new BoxGeometry(0.1, 0.02, 0.03), { warna: 0xffffff, ragam: 0, posisi: [0, 0.07, -0.175] }),
    ], BARA);
    this.kepala.add(this.wajah);
    // Kerudung yang menutupi wajahnya sampai fase kedua.
    this.kerudung.add(gabungBersama(`${kunci}:kerudung`, () => [
      olah(new CylinderGeometry(0.235, 0.33, 0.62, 11, 3, true, Math.PI * 0.62, Math.PI * 0.76), { warna: JELAGA_TERANG, goyang: 0.022, ragam: 0.3, posisi: [0, -0.24, 0] }),
      olah(new CylinderGeometry(0.228, 0.32, 0.6, 11, 3, true, Math.PI * 0.62, Math.PI * 0.76), { warna: JELAGA, goyang: 0.022, skala: [-1, 1, 1], posisi: [0, -0.24, 0] }),
    ], this.bahan));
    this.kerudung.position.y = 0.42;
    this.kepala.add(this.kerudung);
    this.kepala.position.y = 2.82;
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan(`${kunci}:lengan`, this.bahan, 1.85, 0.075, BELUDRU, ABU_PUCAT);
      l.pangkal.position.set(s * 0.44, 2.5, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    // Wajah abu warganya yang mengitari gaunnya.
    if (!sisa) for (let i = 0; i < 5; i++) {
      const g = new Group();
      g.add(gabungBersama('ratuJelaga:topeng', () => [
        olah(new SphereGeometry(0.16, 9, 7, Math.PI, Math.PI, 0.5, 2), { warna: ABU_PUCAT, goyang: 0.012, ragam: 0.15 }),
        ...[-0.055, 0.055].map((x) => olah(new IcosahedronGeometry(0.03, 1), { warna: HITAM, ragam: 0, skala: [1, 1.3, 0.5], posisi: [x, 0.03, -0.14] })),
        olah(new IcosahedronGeometry(0.036, 1), { warna: HITAM, ragam: 0, skala: [0.9, 1.5, 0.5], posisi: [0, -0.075, -0.135] }),
      ], this.bahan));
      this.topeng.push(g);
      this.badan.add(g);
    }
    if (sisa) this.grup.scale.setScalar(0.8);
    this.grup.add(this.badan, this.abu.grup);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const abu = !!(m.efek & EFEK.terkubur);
    const tidur = !!(m.efek & EFEK.tidur);
    const dua = !!(m.efek & EFEK.faseDua);
    const terjang = !!(m.efek & EFEK.menerjang);
    const rapal = !!(m.efek & EFEK.merapal) && !abu;
    const cepat = (n: number) => Math.min(1, dt * n);
    this.lebur += ((abu ? 1 : 0) - this.lebur) * cepat(abu ? 3 : 5);
    this.terbuka += ((dua ? 1 : 0) - this.terbuka) * cepat(2.2);
    this.fase += dt * (0.8 + this.laju * 1.1);
    const { siap, hentak } = this.pukulan(m, dt);
    const s = Math.sin(this.fase);
    this.abu.gerak(waktu, Math.max(this.lebur, rapal ? 0.35 : terjang ? 0.6 : 0.12));
    this.badan.visible = this.lebur < 0.82;
    this.badan.scale.set(1 - this.lebur * 0.3, 1 - this.lebur * 0.85, 1 - this.lebur * 0.3);
    // Gaunnya menyapu lantai, jadi ia meluncur dan tidak melangkah.
    this.badan.position.y = tidur ? -0.35 : Math.sin(waktu * 1.1) * 0.05 + 0.05;
    this.badan.rotation.x += ((tidur ? -0.3 : terjang ? -0.5 : 0) - Math.min(0.14, this.laju * 0.05) + siap * 0.2 - hentak * 0.4 - this.badan.rotation.x) * cepat(8);
    this.badan.rotation.z = s * 0.03;
    this.kepala.rotation.x = tidur ? -0.45 : rapal ? 0.4 : Math.sin(waktu * 0.7) * 0.06;
    this.kepala.rotation.z = Math.sin(waktu * 0.43) * 0.12 + (dua ? Math.sin(waktu * 29) * 0.02 : 0);
    this.kerudung.rotation.x = this.terbuka * -1.9 + Math.sin(waktu * 2.1) * 0.04;
    this.kerudung.position.z = this.terbuka * 0.12;
    this.wajah.visible = !tidur && this.terbuka > 0.3;
    this.tangan.forEach((l, i) => {
      const sisi = i ? 1 : -1;
      const naik = tidur ? 0.35 : rapal ? 2.35 + Math.sin(waktu * 6 + i * 2) * 0.12 : 0.55 + Math.sin(waktu * 0.9 + i * 2.4) * 0.14 + (i ? siap * 2.2 + hentak * 0.7 : siap * 0.9);
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat(9);
      l.pangkal.rotation.z += (sisi * (rapal ? 0.65 : 0.24) - l.pangkal.rotation.z) * cepat(6);
      l.tengah.rotation.x += ((rapal ? 0.25 : 0.6 - siap * 0.35) - l.tengah.rotation.x) * cepat(9);
    });
    this.lidah.forEach((l, i) => {
      const n = 0.75 + 0.35 * Math.sin(waktu * 11 + i * 2.1) + 0.2 * Math.sin(waktu * 23 + i);
      l.scale.set(1, Math.max(0.2, n * (tidur ? 0.35 : dua ? 1.6 : 1)), 1);
      l.rotation.y = i;
    });
    this.topeng.forEach((g, i) => {
      const a = waktu * 0.35 + (i / this.topeng.length) * Math.PI * 2;
      g.position.set(Math.sin(a) * 1.35, 1.1 + Math.sin(waktu * 0.8 + i * 1.7) * 0.28, Math.cos(a) * 1.35);
      g.rotation.set(0, a + Math.PI, Math.sin(waktu * 0.6 + i) * 0.25);
      g.visible = !tidur;
    });
  }

  override gelapkan(): void {
    super.gelapkan();
    this.abu.grup.visible = false;
  }

  override rebah(dt: number): boolean {
    this.abu.grup.visible = false;
    return super.rebah(dt);
  }

  override lepas(): void {
    this.abu.lepas();
    super.lepas();
  }
}

export class RupaSisaRatuJelaga extends RupaRatuJelaga {
  constructor() {
    super('sisaRatuJelaga', true);
  }
}
