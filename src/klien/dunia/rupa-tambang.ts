import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, IcosahedronGeometry, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhongMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah, warnaiTitik } from './bentuk';
import { lengan } from './rupa-biara';
import { akarLancip, DAGING, RupaMonster, TULANG } from './rupa-dasar';

const KULIT_BEKU = 0x6c8290;
const KULIT_MEMAR = 0x47545f;
const TERPAL = 0x4a4336;
const TERPAL_GELAP = 0x2a2721;
const MANTEL = 0x241f1d;
const BESI = 0x4d5257;
const BESI_GELAP = 0x2a2e33;
const KARAT = 0x59412f;
const KAYU = 0x4a3a28;
const BATU = 0x4b5056;
const BATU_GELAP = 0x2c3036;
const TEMBAGA = 0x8a6238;
const ES_PUTIH = 0xbfe0ec;
const ES_BIRU = 0x6fa8c4;
const HITAM = 0x07090b;

const LAMPU = new MeshBasicMaterial({ color: 0xffc06a, fog: false });
const BARA = new MeshBasicMaterial({ color: 0xff6a2a, fog: false });
const MATA_ES = new MeshBasicMaterial({ color: 0xc4f0ff, fog: false });
/** Es tembus pandang yang menyelubungi pekerja. */
const ES = new MeshPhongMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.74, shininess: 90, specular: 0x9fd0e6, emissive: 0x0b1c26 });

/** Bongkah es meruncing yang tumbuh ke arah tertentu. */
const taji = (x: number, y: number, z: number, r: number, t: number, putar: [number, number, number], warna = ES_PUTIH): BufferGeometry =>
  olah(new ConeGeometry(r, t, 5).translate(0, t * 0.42, 0), { warna, goyang: r * 0.14, ragam: 0.22, posisi: [x, y, z], putar });

/** Mata beliung menyilang di ujung gagang. */
function beliung(panjang: number, lebar: number, y: number): BufferGeometry[] {
  return [
    olah(new CylinderGeometry(lebar * 0.05, lebar * 0.06, panjang, 6), { warna: KAYU, goyang: 0.012, posisi: [0, y + panjang / 2, 0] }),
    olah(akarLancip([[0, y + panjang * 0.96, 0], [0, y + panjang * 0.99, -lebar * 0.3], [0, y + panjang * 0.84, -lebar * 0.62]], lebar * 0.1, lebar * 0.012, 6, 4), { warna: BESI, ragam: 0.3 }),
    olah(akarLancip([[0, y + panjang * 0.96, 0], [0, y + panjang * 0.99, lebar * 0.26], [0, y + panjang * 0.86, lebar * 0.5]], lebar * 0.1, lebar * 0.02, 6, 4), { warna: KARAT, ragam: 0.3 }),
  ];
}

/** Helm tambang dengan lampu di dahi. Wajahnya menghadap ke -z. */
const helm = (r: number, y: number, warna = KARAT): BufferGeometry[] => [
  olah(new SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), { warna, goyang: r * 0.06, ragam: 0.3, skala: [1, 0.85, 1.08], posisi: [0, y, 0] }),
  olah(new CylinderGeometry(r * 1.24, r * 1.3, r * 0.1, 12), { warna: BESI_GELAP, goyang: r * 0.03, posisi: [0, y, -r * 0.08] }),
  olah(new CylinderGeometry(r * 0.26, r * 0.3, r * 0.26, 8).rotateX(Math.PI / 2), { warna: BESI, posisi: [0, y + r * 0.42, -r * 1.02] }),
];

/** Pekerja Beku: penambang yang membeku sambil bekerja. Esnya rontok setelah lapisannya pecah. */
export class RupaPekerja extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly es: Mesh[] = [];
  private readonly lampu: Mesh;
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];
  private readonly kaki: Group[] = [];

  constructor() {
    super();
    this.badan.add(gabungBersama('pekerja:badan', () => [
      olah(new LatheGeometry([[0.24, 0], [0.33, 0.12], [0.31, 0.4], [0.38, 0.66], [0.3, 0.84], [0.12, 0.93]].map(([r, y]) => new Vector2(r!, y!)), 10), { warna: TERPAL, goyang: 0.03, ragam: 0.35, skala: [1.08, 1, 0.82], posisi: [0, 0.72, 0] }),
      olah(new BoxGeometry(0.07, 0.62, 0.03, 1, 3), { warna: TERPAL_GELAP, goyang: 0.012, posisi: [-0.16, 1.24, -0.3], putar: [0.06, 0, 0.1] }),
      olah(new BoxGeometry(0.07, 0.62, 0.03, 1, 3), { warna: TERPAL_GELAP, goyang: 0.012, posisi: [0.16, 1.24, -0.3], putar: [0.06, 0, -0.1] }),
      olah(new TorusGeometry(0.31, 0.035, 4, 12).rotateX(Math.PI / 2), { warna: KAYU, skala: [1.08, 1, 0.84], posisi: [0, 0.86, 0] }),
      // Tulang punggung yang menembus baju karena membungkuk terlalu lama.
      ...Array.from({ length: 5 }, (_, i) => olah(new IcosahedronGeometry(0.05, 0), { warna: TULANG, goyang: 0.012, posisi: [0, 0.98 + i * 0.13, 0.29 - Math.abs(i - 2) * 0.012] })),
    ], this.bahan));
    this.kepala.add(gabungBersama('pekerja:kepala', () => [
      olah(new IcosahedronGeometry(0.17, 2), { warna: KULIT_BEKU, goyang: 0.014, ragam: 0.2, skala: [0.88, 1.14, 0.96], posisi: [0, 0.08, 0] }),
      olah(new BoxGeometry(0.15, 0.13, 0.07), { warna: HITAM, ragam: 0, goyang: 0.012, posisi: [0, -0.02, -0.14] }),
      ...[-0.045, 0, 0.045].map((x) => olah(new ConeGeometry(0.014, 0.05, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x, 0.025, -0.175] })),
      ...[-0.065, 0.065].map((x) => olah(new IcosahedronGeometry(0.036, 1), { warna: HITAM, ragam: 0, posisi: [x, 0.11, -0.145] })),
      // Janggut es.
      ...[-0.08, -0.03, 0.03, 0.08].map((x, i) => olah(new ConeGeometry(0.022, 0.15 + (i % 2) * 0.07, 4).rotateX(Math.PI), { warna: ES_PUTIH, posisi: [x, -0.14, -0.13] })),
      ...helm(0.19, 0.17),
    ], this.bahan));
    this.lampu = new Mesh(new IcosahedronGeometry(0.036, 1), LAMPU);
    this.lampu.position.set(0, 0.25, -0.235);
    this.kepala.add(this.lampu);
    this.kepala.position.set(0, 1.66, -0.14);
    this.badan.add(this.kepala);
    const lapisBadan = gabungBersama('pekerja:es', () => [
      olah(new DodecahedronGeometry(0.42, 1), { warna: ES_BIRU, goyang: 0.05, ragam: 0.25, skala: [1.1, 1.25, 0.95], posisi: [0, 1.18, 0.05] }),
      taji(-0.36, 1.45, 0.05, 0.13, 0.5, [0.1, 0, 0.75]), taji(0.38, 1.42, 0.08, 0.15, 0.62, [0.2, 0, -0.7]),
      taji(0.1, 1.55, 0.26, 0.12, 0.55, [0.9, 0, -0.15]), taji(-0.16, 1.3, 0.32, 0.14, 0.5, [1.2, 0, 0.2]), taji(0.22, 1.05, 0.32, 0.1, 0.36, [1.4, 0, -0.3]),
      olah(new IcosahedronGeometry(0.2, 0), { warna: ES_PUTIH, goyang: 0.03, posisi: [-0.24, 0.92, -0.2] }),
    ], ES);
    this.es.push(lapisBadan);
    this.badan.add(lapisBadan);
    for (const s of [-1, 1]) {
      const l = lengan('pekerja:lengan', this.bahan, 1, 0.078, TERPAL, KULIT_BEKU);
      l.pangkal.position.set(s * 0.37, 1.46, -0.02);
      const es = gabungBersama('pekerja:esTangan', () => [
        olah(new CylinderGeometry(0.13, 0.17, 0.34, 6).translate(0, -0.26, 0), { warna: ES_BIRU, goyang: 0.03 }),
        taji(0, -0.42, 0, 0.09, 0.3, [Math.PI * 0.95, 0, 0.2]),
      ], ES);
      l.tengah.add(es);
      this.es.push(es);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
      const kaki = new Group();
      kaki.add(gabungBersama('pekerja:kaki', () => [
        olah(new CylinderGeometry(0.13, 0.1, 0.72, 7, 2).translate(0, -0.36, 0), { warna: TERPAL_GELAP, goyang: 0.02, ragam: 0.3 }),
        olah(new BoxGeometry(0.17, 0.13, 0.32), { warna: MANTEL, goyang: 0.015, posisi: [0, -0.75, -0.06] }),
      ], this.bahan));
      kaki.position.set(s * 0.16, 0.8, 0);
      this.kaki.push(kaki);
      this.grup.add(kaki);
    }
    // Beliungnya menyatu dengan tangan kanan.
    const alat = gabungBersama('pekerja:beliung', () => beliung(1.05, 0.72, -0.35), this.bahan);
    alat.position.y = -0.52;
    alat.rotation.x = -1.35;
    this.tangan[1]!.tengah.add(alat);
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const beku = m.lapis > 0;
    for (const e of this.es) e.visible = beku;
    this.fase += dt * (0.6 + this.laju * 2.6);
    const ayun = Math.min(1, this.laju / 1.2);
    const { siap, hentak } = this.pukulan(m, dt);
    const cepat = Math.min(1, dt * (beku ? 8 : 12));
    const s = Math.sin(this.fase);
    this.badan.rotation.x += (-0.24 + siap * 0.42 - hentak * 0.5 - this.badan.rotation.x) * cepat;
    this.badan.rotation.z = s * 0.09 * ayun;
    this.badan.position.y = Math.abs(s) * 0.035 * ayun;
    // Menggigil begitu esnya rontok.
    this.kepala.rotation.z = beku ? 0.16 : Math.sin(waktu * 31) * 0.05;
    this.kepala.rotation.x = 0.2 + Math.sin(waktu * 0.7 + this.fase * 0.1) * 0.06;
    this.lampu.visible = Math.sin(waktu * 9 + this.fase) + Math.sin(waktu * 23) > -1.35;
    this.kaki.forEach((k, i) => (k.rotation.x = Math.sin(this.fase + i * Math.PI) * 0.4 * ayun));
    this.tangan.forEach((l, i) => {
      const naik = i ? 0.5 - s * 0.15 * ayun + siap * 2.5 + hentak * 0.5 : 0.25 + s * 0.3 * ayun + siap * 0.9;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat;
      l.pangkal.rotation.z = (i ? 1 : -1) * 0.16;
      l.tengah.rotation.x += ((i ? 0.7 - siap * 0.25 : 0.4) - l.tengah.rotation.x) * cepat;
    });
  }
}

const RUAS_KELABANG = 9;
/** Kelabang Bijih: zirahnya batu berurat tembaga, rahangnya dua mata beliung. */
export class RupaKelabang extends RupaMonster {
  private readonly tubuh = new Group();
  private readonly ruas: { badan: Group; kaki: Group[] }[] = [];
  private readonly rahang: Group[] = [];
  private readonly gundukan = new Group();
  private readonly bongkah: Mesh[] = [];
  private naik = 0;

  constructor() {
    super();
    for (let i = 0; i < RUAS_KELABANG; i++) {
      const badan = new Group();
      const r = 0.3 - Math.max(0, i - 2) * 0.022;
      badan.add(gabungBersama(`kelabang:ruas${i}`, () => {
        const zirah = olah(new SphereGeometry(r, 9, 6), { warna: BATU, goyang: r * 0.12, ragam: 0.35, skala: [1.15, 0.72, 0.78], posisi: [0, 0.3, 0] });
        const urat = new Color(TEMBAGA);
        return [
          warnaiTitik(zirah, (p, w) => Math.sin(p.x * 19 + i * 2) * Math.cos(p.z * 23 + p.y * 9) > 0.42 && w.lerp(urat, 0.8)),
          olah(new SphereGeometry(r * 0.72, 7, 5), { warna: DAGING, goyang: 0.01, skala: [1.1, 0.5, 0.9], posisi: [0, 0.19, 0] }),
          ...(i ? [taji(0, 0.3 + r * 0.55, 0.02, r * 0.24, r * (0.9 - (i % 2) * 0.35), [0.5, 0, i % 2 ? 0.25 : -0.2], i % 3 ? BATU_GELAP : TEMBAGA)] : []),
        ];
      }, this.bahan));
      const kaki: Group[] = [];
      for (const s of i < RUAS_KELABANG - 1 ? [-1, 1] : []) {
        const k = new Group();
        k.add(gabungBersama(`kelabang:kaki${s}`, () => [
          olah(akarLancip([[0, 0, 0], [s * 0.26, 0.14, -0.03], [s * 0.44, -0.24, -0.06]], 0.035, 0.008, 6, 4), { warna: KARAT, ragam: 0.35 }),
        ], this.bahan));
        k.position.set(s * r * 0.95, 0.25, 0);
        kaki.push(k);
        badan.add(k);
      }
      badan.position.z = i * 0.34;
      this.ruas.push({ badan, kaki });
      this.tubuh.add(badan);
    }
    const kepala = this.ruas[0]!.badan;
    for (const s of [-1, 1]) {
      const r = new Group();
      r.add(gabungBersama(`kelabang:rahang${s}`, () => [
        olah(akarLancip([[0, 0, 0], [s * 0.17, 0.02, -0.2], [s * 0.02, -0.03, -0.46]], 0.055, 0.008, 7, 5), { warna: BESI, ragam: 0.3 }),
      ], this.bahan));
      r.position.set(s * 0.13, 0.27, -0.16);
      this.rahang.push(r);
      kepala.add(r);
    }
    kepala.add(
      gabungBersama('kelabang:sungut', () => [-1, 1].map((s) => olah(akarLancip([[s * 0.1, 0.4, -0.14], [s * 0.3, 0.66, -0.4], [s * 0.55, 0.52, -0.75]], 0.018, 0.004, 7, 4), { warna: KARAT })), this.bahan),
      gabungBersama('kelabang:mata', () => [[-0.12, 0.36], [-0.05, 0.41], [0.05, 0.41], [0.12, 0.36]].map(([x, y]) => olah(new IcosahedronGeometry(0.022, 0), { warna: 0xffffff, ragam: 0, posisi: [x!, y!, -0.2] })), BARA),
    );
    // Tanah yang terangkat selama ia bergerak di bawah lantai.
    for (let i = 0; i < 9; i++) {
      const s = i * 2.4;
      const r = i ? 0.2 + (i % 3) * 0.17 : 0;
      const b = gabungBersama(`kelabang:tanah${i % 3}`, () => [olah(new DodecahedronGeometry(0.2 + (i % 3) * 0.05, 0), { warna: i % 3 ? BATU : BATU_GELAP, goyang: 0.05, ragam: 0.35, skala: [1.2, 0.7, 1] })], this.bahan);
      b.position.set(Math.cos(s) * r, 0, Math.sin(s) * r);
      b.rotation.y = i;
      this.bongkah.push(b);
      this.gundukan.add(b);
    }
    this.grup.add(this.tubuh, this.gundukan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const kubur = !!(m.efek & EFEK.terkubur);
    this.naik += ((kubur ? 0 : 1) - this.naik) * Math.min(1, dt * (kubur ? 4 : 14));
    this.fase += dt * (1 + this.laju * 3.4);
    const { siap, hentak } = this.pukulan(m, dt);
    const ayun = Math.min(1, this.laju / 2);
    this.tubuh.visible = this.naik > 0.06;
    this.tubuh.position.y = (this.naik - 1) * 1.1;
    this.gundukan.visible = this.naik < 0.9;
    const guncang = kubur ? 0.35 + ayun * 0.65 : 0.2;
    this.bongkah.forEach((b, i) => {
      b.position.y = -0.06 + Math.max(0, Math.sin(waktu * 13 + i * 2.1)) * 0.16 * guncang + (1 - i / 14) * 0.06;
      b.rotation.x = Math.sin(waktu * 9 + i) * 0.25 * guncang;
    });
    // Bagian depannya terangkat saat hendak menggigit.
    const tegak = Math.max(0.12, siap * 0.9 - hentak * 0.6);
    this.ruas.forEach(({ badan, kaki }, i) => {
      const depan = Math.max(0, 3 - i) / 3;
      badan.position.x = Math.sin(this.fase * 0.8 - i * 0.75) * (0.05 + 0.12 * ayun) * Math.min(1, i / 2);
      badan.position.y = tegak * depan ** 1.6 * 1.05;
      badan.position.z = i * 0.34 - hentak * 0.5 * depan + siap * 0.16 * depan;
      badan.rotation.x = -tegak * depan * 0.7 + hentak * 0.4 * depan;
      kaki.forEach((k, j) => {
        k.rotation.y = Math.sin(this.fase * 2.2 + i * 0.9 + j * Math.PI) * (0.12 + 0.4 * ayun);
        k.rotation.z = (j ? 1 : -1) * Math.max(0, Math.cos(this.fase * 2.2 + i * 0.9 + j * Math.PI)) * 0.25 * ayun;
      });
    });
    const buka = 0.1 + siap * 0.65 + Math.max(0, Math.sin(waktu * 17)) * 0.12 - hentak * 0.2;
    this.rahang.forEach((r, i) => (r.rotation.y = (i ? -1 : 1) * buka));
  }
}

/** Mandor: pengawas bermantel panjang dengan peluit yang tertanam di mulut dan cambuk rantai. */
export class RupaMandor extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];
  private readonly rantai: Group[] = [];
  private readonly palu: Mesh;
  private readonly lentera: Mesh;

  constructor(private readonly kembar = false) {
    super();
    const k = kembar ? 'kembar' : 'mandor';
    this.badan.add(gabungBersama(`${k}:badan`, () => [
      olah(new LatheGeometry([[0.5, 0.06], [0.42, 0.4], [0.34, 0.9], [0.33, 1.2], [0.42, 1.55], [0.44, 1.78], [0.28, 1.94], [0.11, 2]].map(([r, y]) => new Vector2(r!, y!)), 11), { warna: kembar ? 0x2f1d1a : MANTEL, goyang: 0.04, ragam: 0.35, skala: [1, 1, 0.8] }),
      // Kerah tinggi dan dua baris kancing.
      olah(new CylinderGeometry(0.3, 0.2, 0.3, 9, 1, true, 0.6, Math.PI * 2 - 1.2).rotateY(Math.PI), { warna: 0x352b27, goyang: 0.02, posisi: [0, 2.02, 0.02] }),
      ...[-0.09, 0.09].flatMap((x) => [1.02, 1.2, 1.38, 1.56].map((y) => olah(new IcosahedronGeometry(0.024, 0), { warna: TEMBAGA, posisi: [x, y, -0.29 - (y - 1) * 0.07] }))),
      olah(new TorusGeometry(0.35, 0.034, 4, 14).rotateX(Math.PI / 2), { warna: KAYU, skala: [1, 1, 0.82], posisi: [0, 1.08, 0] }),
      // Kunci semua pintu tambang di pinggangnya.
      ...Array.from({ length: 5 }, (_, i) => olah(new BoxGeometry(0.02, 0.17, 0.045), { warna: i % 2 ? BESI : TEMBAGA, posisi: [0.32 - i * 0.02, 0.93, -0.08 - i * 0.045], putar: [0, 0.6, 0.12 * (i - 2)] })),
      ...[-0.15, 0.15].map((x) => olah(new BoxGeometry(0.17, 0.14, 0.38), { warna: HITAM, goyang: 0.015, posisi: [x, 0.08, -0.14] })),
    ], this.bahan));
    this.kepala.add(gabungBersama(`${k}:kepala`, () => [
      olah(new IcosahedronGeometry(0.17, 2), { warna: KULIT_BEKU, goyang: 0.014, skala: [0.84, 1.22, 0.95], posisi: [0, 0.12, 0] }),
      ...[-0.066, 0.066].map((x) => olah(new IcosahedronGeometry(0.036, 1), { warna: HITAM, ragam: 0, skala: [1.15, 0.8, 0.8], posisi: [x, 0.16, -0.145] })),
      // Bibirnya dijahit mengelilingi peluit.
      ...[-0.06, -0.03, 0.03, 0.06].map((x) => olah(new BoxGeometry(0.008, 0.075, 0.014), { warna: DAGING, posisi: [x, 0.015, -0.158] })),
      olah(new CylinderGeometry(0.03, 0.036, 0.13, 8).rotateX(Math.PI / 2), { warna: TEMBAGA, posisi: [0, 0.015, -0.21] }),
      olah(new CylinderGeometry(0.052, 0.052, 0.06, 9).rotateZ(Math.PI / 2), { warna: TEMBAGA, posisi: [0, -0.005, -0.29] }),
      olah(new CylinderGeometry(0.4, 0.42, 0.028, 14), { warna: MANTEL, goyang: 0.015, posisi: [0, 0.27, 0] }),
      olah(new CylinderGeometry(0.19, 0.21, 0.24, 10), { warna: MANTEL, goyang: 0.015, posisi: [0, 0.39, 0], putar: [0, 0, 0.05] }),
      olah(new TorusGeometry(0.208, 0.018, 4, 12).rotateX(Math.PI / 2), { warna: kembar ? 0x8a2a1c : TEMBAGA, posisi: [0, 0.31, 0] }),
    ], this.bahan));
    this.kepala.add(gabungBersama('mandor:mata', () => [-0.066, 0.066].map((x) => olah(new IcosahedronGeometry(0.014, 0), { warna: 0xffffff, ragam: 0, posisi: [x, 0.16, -0.177] })), BARA));
    this.kepala.position.y = 2.02;
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan(`${k}:lengan`, this.bahan, 1.3, 0.08, MANTEL, KULIT_MEMAR);
      l.pangkal.position.set(s * 0.42, 1.76, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    const [kiri, kanan] = this.tangan;
    this.lentera = new Mesh(new IcosahedronGeometry(0.07, 1), LAMPU);
    this.lentera.position.y = -0.98;
    kiri!.tengah.add(this.lentera, gabungBersama('mandor:lentera', () => [
      olah(new TorusGeometry(0.07, 0.012, 4, 10), { warna: BESI, posisi: [0, -0.77, 0] }),
      olah(new ConeGeometry(0.12, 0.1, 6), { warna: BESI_GELAP, posisi: [0, -0.85, 0] }),
      olah(new CylinderGeometry(0.11, 0.12, 0.04, 6), { warna: BESI_GELAP, posisi: [0, -1.09, 0] }),
      ...Array.from({ length: 5 }, (_, i) => olah(new CylinderGeometry(0.008, 0.008, 0.2, 4), { warna: BESI, posisi: [Math.cos(i * 1.256) * 0.1, -0.98, Math.sin(i * 1.256) * 0.1] })),
    ], this.bahan));
    // Cambuk rantai: tiap ruas menempel di ujung ruas sebelumnya.
    let induk = kanan!.tengah;
    for (let i = 0; i < 9; i++) {
      const g = new Group();
      g.position.y = i ? -0.17 : -0.8;
      g.add(gabungBersama(`mandor:rantai${i % 2}${i === 8 ? 'ujung' : ''}`, () => [
        olah(new TorusGeometry(0.052, 0.016, 4, 8), { warna: i % 2 ? BESI : KARAT, skala: [0.7, 1.5, 1], posisi: [0, -0.085, 0], putar: [0, i % 2 ? Math.PI / 2 : 0, 0] }),
        ...(i === 8 ? [olah(akarLancip([[0, -0.16, 0], [0.02, -0.34, 0.03], [0.09, -0.42, -0.04]], 0.04, 0.006, 5, 4), { warna: BESI })] : []),
      ], this.bahan));
      induk.add(g);
      this.rantai.push(g);
      induk = g;
    }
    this.palu = gabungBersama('mandor:palu', () => [
      olah(new CylinderGeometry(0.035, 0.04, 1.3, 6), { warna: KAYU, goyang: 0.01, posisi: [0, 0.4, 0] }),
      olah(new CylinderGeometry(0.15, 0.17, 0.5, 8).rotateX(Math.PI / 2), { warna: BESI, goyang: 0.02, ragam: 0.3, posisi: [0, 1.05, 0] }),
      ...[-0.26, 0.26].map((z) => olah(new TorusGeometry(0.16, 0.024, 4, 10), { warna: KARAT, posisi: [0, 1.05, z] })),
    ], this.bahan);
    this.palu.position.y = -0.62;
    this.palu.rotation.x = -1.4;
    this.palu.visible = false;
    kanan!.tengah.add(this.palu);
    if (kembar) this.grup.scale.setScalar(1.12);
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    // Kembarannya membawa palu, supaya keduanya bisa dibedakan.
    const berpalu = this.kembar && m.id % 2 === 1;
    this.palu.visible = berpalu;
    this.rantai[0]!.visible = !berpalu;
    this.fase += dt * (0.7 + this.laju * 2);
    const ayun = Math.min(1, this.laju / 2.2);
    const rapal = m.efek & EFEK.merapal ? 1 : 0;
    const tidur = m.efek & EFEK.tidur ? 1 : 0;
    const { siap, hentak } = this.pukulan(m, dt);
    const cepat = Math.min(1, dt * 11);
    const s = Math.sin(this.fase);
    this.badan.position.y = Math.abs(s) * 0.045 * ayun;
    this.badan.rotation.x += (-0.05 - ayun * 0.08 + siap * 0.16 - hentak * 0.34 + tidur * 0.1 - this.badan.rotation.x) * cepat;
    this.badan.rotation.y += (siap * -0.5 + hentak * 0.5 - this.badan.rotation.y) * cepat;
    this.kepala.rotation.x = rapal ? 0.45 : Math.sin(waktu * 0.8) * 0.05;
    this.kepala.rotation.y = Math.sin(waktu * 0.6 + this.fase * 0.2) * 0.25 * (1 - siap);
    const [kiri, kanan] = this.tangan;
    const arah = (g: Group, sumbu: 'x' | 'z', ke: number) => (g.rotation[sumbu] += (ke - g.rotation[sumbu]) * cepat);
    arah(kiri!.pangkal, 'x', rapal ? 2.5 : 1.05 - s * 0.12 * ayun);
    arah(kiri!.pangkal, 'z', -0.2);
    arah(kiri!.tengah, 'x', 0.35);
    arah(kanan!.pangkal, 'x', 0.25 + s * 0.25 * ayun + siap * 2.6 + hentak * 0.9);
    arah(kanan!.pangkal, 'z', 0.24);
    arah(kanan!.tengah, 'x', 0.3 + siap * 0.8);
    this.rantai.forEach((r, i) => {
      const lecut = siap * 0.42 - hentak * (0.12 + i * 0.05);
      r.rotation.x += (Math.sin(this.fase * 1.2 - i * 0.5) * 0.09 * (0.4 + ayun) + lecut - r.rotation.x) * Math.min(1, dt * (18 - i));
      r.rotation.z = Math.sin(waktu * 2.1 - i * 0.6) * 0.05;
    });
    this.lentera.scale.setScalar(1 + Math.sin(waktu * 11) * 0.06 + rapal * 0.5);
  }
}

export class RupaMandorKembar extends RupaMandor {
  constructor() {
    super(true);
  }
}

/** Si Penggali: raksasa bungkuk yang memikul sebagian tambang. Lengannya sudah menjadi alat gali. */
export class RupaPenggali extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly gali: { pangkal: Group; tengah: Group }[] = [];
  private readonly kecil: { pangkal: Group; tengah: Group }[] = [];
  private readonly kaki: Group[] = [];
  private readonly jantung: Mesh;
  private readonly mata: Mesh;
  private readonly es: Mesh;
  private bangun = 0;

  constructor(kunci = 'penggali', sisa = false) {
    super();
    this.badan.add(gabungBersama(`${kunci}:badan`, () => [
      // Perut dan dada yang membungkuk ke depan.
      olah(new SphereGeometry(0.72, 11, 8), { warna: KULIT_MEMAR, goyang: 0.06, ragam: 0.3, skala: [1.05, 1, 0.85], posisi: [0, 1.55, 0.1] }),
      olah(new SphereGeometry(0.98, 12, 9), { warna: KULIT_BEKU, goyang: 0.09, ragam: 0.3, skala: [1.2, 0.86, 0.9], posisi: [0, 2.45, -0.05] }),
      olah(new CylinderGeometry(0.62, 0.78, 0.6, 11, 2), { warna: TERPAL, goyang: 0.06, ragam: 0.35, posisi: [0, 1.15, 0.1] }),
      olah(new TorusGeometry(0.74, 0.06, 5, 16).rotateX(Math.PI / 2), { warna: KAYU, goyang: 0.02, posisi: [0, 1.4, 0.1] }),
      // Rusuk yang terbuka di sekitar lampu di dadanya.
      ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => olah(akarLancip([[s * 0.6, 2.86 - i * 0.2, -0.62], [s * 0.42, 2.78 - i * 0.2, -0.92], [s * 0.12, 2.68 - i * 0.2, -0.94]], 0.05, 0.022, 6, 5), { warna: TULANG, goyang: 0.012 }))),
      olah(new IcosahedronGeometry(0.42, 1), { warna: 0x1c0d0b, goyang: 0.03, skala: [1, 1.05, 0.5], posisi: [0, 2.45, -0.72] }),
      // Batu dan tiang penyangga yang tumbuh di punggungnya.
      ...[[-0.6, 3.05, 0.45, 0.52], [0.55, 3.15, 0.4, 0.6], [0, 3.35, 0.62, 0.64], [-0.35, 2.5, 0.85, 0.5], [0.45, 2.45, 0.85, 0.46]].map(([x, y, z, r], i) => olah(new DodecahedronGeometry(r!, 0), { warna: i % 2 ? BATU : BATU_GELAP, goyang: 0.1, ragam: 0.4, posisi: [x!, y!, z!], putar: [i, i * 2, 0] })),
      ...(sisa ? [] : [[-0.85, 3.1, 0.7, 0.5], [0.3, 3.4, 0.85, -0.3], [0.95, 3.0, 0.65, -0.62]].map(([x, y, z, miring]) => olah(new BoxGeometry(0.2, 1.9, 0.2, 1, 3), { warna: KAYU, goyang: 0.035, ragam: 0.3, posisi: [x!, y! + 0.4, z!], putar: [0.55, 0, miring!] }))),
      ...[[-0.3, 3.3, 0.2], [0.7, 2.9, 0.75], [-0.8, 2.75, 0.55]].map(([x, y, z]) => taji(x!, y!, z!, 0.13, 0.42, [0.3, 0, x! * -0.5], TEMBAGA)),
    ], this.bahan));
    this.es = gabungBersama(`${kunci}:es`, () => [
      taji(-1.05, 2.9, 0.1, 0.24, 0.95, [0, 0, 0.7], ES_BIRU), taji(1.1, 2.85, 0.15, 0.26, 1.05, [0.2, 0, -0.75], ES_BIRU), taji(-0.5, 3.4, 0.5, 0.2, 0.9, [0.5, 0, 0.3]),
      taji(0.15, 3.7, 0.7, 0.24, 1.1, [0.7, 0, -0.1]), taji(0.85, 3.3, 0.6, 0.18, 0.8, [0.6, 0, -0.45]),
      ...[-0.8, -0.45, 0.5, 0.85].map((x, i) => taji(x, 2.2, -0.55, 0.09, 0.5 + (i % 2) * 0.25, [Math.PI, 0, 0])),
    ], ES);
    this.jantung = gabungBersama(`${kunci}:jantung`, () => [olah(new IcosahedronGeometry(0.17, 1), { warna: 0xffffff, ragam: 0 })], LAMPU);
    this.jantung.position.set(0, 2.45, -0.86);
    this.badan.add(this.es, this.jantung);
    this.kepala.add(gabungBersama(`${kunci}:kepala`, () => [
      olah(new IcosahedronGeometry(0.3, 2), { warna: KULIT_BEKU, goyang: 0.025, ragam: 0.25, skala: [0.85, 1.15, 0.95], posisi: [0, 0, 0] }),
      olah(new BoxGeometry(0.28, 0.27, 0.16), { warna: HITAM, ragam: 0, goyang: 0.02, posisi: [0, -0.2, -0.22] }),
      ...[-0.1, -0.05, 0, 0.05, 0.1].flatMap((x, i) => [
        olah(new ConeGeometry(0.022, 0.1, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x, -0.1, -0.3] }),
        olah(new ConeGeometry(0.022, 0.08 + (i % 2) * 0.03, 4), { warna: TULANG, posisi: [x, -0.3, -0.29] }),
      ]),
      ...[-0.11, 0.11].map((x) => olah(new IcosahedronGeometry(0.066, 1), { warna: HITAM, ragam: 0, posisi: [x, 0.05, -0.25] })),
      ...helm(0.32, 0.14, BESI),
      ...[-0.14, -0.05, 0.05, 0.14].map((x, i) => olah(new ConeGeometry(0.035, 0.3 + (i % 2) * 0.12, 4).rotateX(Math.PI), { warna: ES_PUTIH, posisi: [x, -0.42, -0.2] })),
    ], this.bahan));
    this.mata = gabungBersama(`${kunci}:mata`, () => [-0.11, 0.11].map((x) => olah(new IcosahedronGeometry(0.028, 0), { warna: 0xffffff, ragam: 0, posisi: [x, 0.05, -0.31] })), MATA_ES);
    this.kepala.add(this.mata);
    this.kepala.position.set(0, 2.98, -0.78);
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan(`${kunci}:lengan`, this.bahan, 2.3, 0.21, KULIT_BEKU, KULIT_MEMAR);
      l.pangkal.position.set(s * 1.12, 2.68, -0.1);
      l.tengah.add(gabungBersama(`${kunci}:alat${s}`, () => (s > 0
        ? [
            // Mata beliung raksasa yang tumbuh dari tulangnya.
            olah(akarLancip([[0, -0.9, 0.35], [0, -1.18, -0.15], [0, -1.34, -1], [0, -1.02, -1.85]], 0.27, 0.02, 10, 5), { warna: 0x6d757c, goyang: 0.02, ragam: 0.35 }),
            olah(akarLancip([[0, -1.02, 0.1], [0, -1.12, 0.6], [0, -0.86, 1.05]], 0.25, 0.07, 6, 5), { warna: KARAT, goyang: 0.02, ragam: 0.35 }),
            olah(new TorusGeometry(0.2, 0.05, 5, 10).rotateX(Math.PI / 2), { warna: KARAT, posisi: [0, -0.86, 0] }),
          ]
        : [
            // Sekop lebar.
            olah(new BoxGeometry(0.78, 0.92, 0.09, 3, 3, 1), { warna: BESI, goyang: 0.03, ragam: 0.35, posisi: [0, -1.4, -0.06], putar: [0.12, 0, 0] }),
            olah(new ConeGeometry(0.4, 0.4, 4).rotateX(Math.PI).rotateY(Math.PI / 4), { warna: BESI, goyang: 0.02, skala: [1.35, 1, 0.16], posisi: [0, -2.03, -0.12] }),
            olah(new TorusGeometry(0.2, 0.05, 5, 10).rotateX(Math.PI / 2), { warna: KARAT, posisi: [0, -0.88, 0] }),
          ]), this.bahan));
      this.gali.push(l);
      this.badan.add(l.pangkal);
      // Sepasang tangan manusia yang masih menutupi lampu di dadanya.
      const c = lengan(`${kunci}:kecil`, this.bahan, 0.95, 0.07, KULIT_MEMAR, KULIT_BEKU);
      c.pangkal.position.set(s * 0.52, 2.18, -0.6);
      this.kecil.push(c);
      this.badan.add(c.pangkal);
      const kaki = new Group();
      kaki.add(gabungBersama(`${kunci}:kaki`, () => [
        olah(new CylinderGeometry(0.33, 0.27, 1, 8, 2).translate(0, -0.5, 0), { warna: TERPAL_GELAP, goyang: 0.045, ragam: 0.3 }),
        olah(new BoxGeometry(0.5, 0.26, 0.78), { warna: MANTEL, goyang: 0.04, posisi: [0, -1.02, -0.12] }),
      ], this.bahan));
      kaki.position.set(s * 0.46, 1.14, 0.12);
      this.kaki.push(kaki);
      this.grup.add(kaki);
    }
    if (sisa) {
      // Yang tersisa hanya satu lengan gali dan separuh batunya.
      this.gali[0]!.tengah.visible = false;
      this.grup.scale.setScalar(0.74);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const tidur = !!(m.efek & EFEK.tidur);
    const dua = !!(m.efek & EFEK.faseDua);
    const terjang = !!(m.efek & EFEK.menerjang);
    const rapal = !!(m.efek & EFEK.merapal);
    this.bangun += ((tidur ? 0 : 1) - this.bangun) * Math.min(1, dt * 1.4);
    this.fase += dt * (0.6 + this.laju * 1.5);
    const ayun = Math.min(1, this.laju / 2);
    const { siap, hentak } = this.pukulan(m, dt);
    const s = Math.sin(this.fase);
    const cepat = (n: number) => Math.min(1, dt * n);
    this.es.visible = !dua;
    this.mata.visible = !tidur;
    this.badan.position.y = -0.42 * (1 - this.bangun) + Math.abs(s) * 0.07 * ayun - hentak * 0.12;
    const condong = tidur ? -0.42 : terjang ? -0.5 : rapal ? 0.24 : -0.1 - ayun * 0.06 + siap * 0.26 - hentak * 0.42;
    this.badan.rotation.x += (condong - this.badan.rotation.x) * cepat(8);
    this.badan.rotation.z = s * 0.06 * ayun;
    this.kepala.rotation.x += ((tidur ? -0.5 : rapal ? 0.55 : 0.12) - this.kepala.rotation.x) * cepat(6);
    this.kepala.rotation.z = Math.sin(waktu * 0.9) * 0.1 + (dua ? Math.sin(waktu * 27) * 0.025 : 0);
    const denyut = 1 + Math.max(0, Math.sin(waktu * (dua ? 6.4 : 3.6))) ** 4 * 0.3;
    this.jantung.scale.setScalar(denyut * (tidur ? 0.55 : dua ? 1.35 : 1));
    this.gali.forEach((l, i) => {
      const sisi = i ? 1 : -1;
      // Beliung memukul lebih dulu, sekop menyusul. Saat merapal keduanya menghantam langit-langit.
      const pukul = i ? siap * 2.35 + hentak * 0.6 : siap * 0.7;
      const naik = tidur ? 0.55 : terjang ? 1.5 : rapal ? 2.75 + Math.sin(waktu * 13 + i * 2) * 0.22 : 0.42 + Math.sin(this.fase + i * Math.PI) * 0.26 * ayun + pukul;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat(9);
      l.pangkal.rotation.z += (sisi * (rapal ? 0.12 : 0.27) - l.pangkal.rotation.z) * cepat(7);
      l.tengah.rotation.x += ((tidur ? 0.2 : rapal ? 0.15 : 0.35 + pukul * 0.18) - l.tengah.rotation.x) * cepat(9);
    });
    this.kecil.forEach((l, i) => {
      l.pangkal.rotation.set(0.95 + Math.sin(waktu * 2.3 + i) * 0.05, 0, (i ? -1 : 1) * 0.34);
      l.tengah.rotation.x = 0.95;
    });
    this.kaki.forEach((k, i) => (k.rotation.x = Math.sin(this.fase + i * Math.PI) * 0.34 * ayun));
  }
}

export class RupaSisaPenggali extends RupaPenggali {
  constructor() {
    super('sisaPenggali', true);
  }
}
