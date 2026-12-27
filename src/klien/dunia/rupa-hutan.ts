import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah, warnaiTitik } from './bentuk';
import { beriPermukaan } from './permukaan';
import { akarLancip, anggotaBadan, cakar, DAGING, KULIT, KULIT_GELAP, RupaMonster, TULANG, type Anggota } from './rupa-dasar';

/** Daun telinga raksasa: mangkuk dengan tepi menggulung dan liang yang gelap. */
function daunTelinga(): BufferGeometry {
  const cincin = 7;
  const ruas = 18;
  const titik: number[] = [];
  const pada = (i: number, j: number): [number, number, number] => {
    const t = i / cincin;
    const s = (j / ruas) * Math.PI * 2;
    const tepi = 1 + 0.07 * Math.sin(s * 5 + 1) * t;
    const lebar = 0.3 * (1 + 0.32 * Math.sin(s)) * tepi;
    const x = Math.cos(s) * lebar * t + 0.05 * (1 - t);
    const y = Math.sin(s) * 0.56 * t * tepi - 0.06 * (1 - t);
    const gulung = t > 0.82 ? 0.1 * Math.sin(((t - 0.82) / 0.18) * Math.PI) : 0;
    const lekuk = 0.05 * Math.max(0, Math.sin(t * 9 - 1.2)) * (s < Math.PI ? 1 : 0.4);
    return [x, y, 0.26 * (1 - t * t) - gulung - lekuk];
  };
  for (let i = 0; i < cincin; i++) {
    for (let j = 0; j < ruas; j++) {
      const [a, b, c, d] = [pada(i, j), pada(i + 1, j), pada(i + 1, j + 1), pada(i, j + 1)];
      titik.push(...a, ...b, ...c);
      if (i > 0) titik.push(...a, ...c, ...d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(titik, 3));
  const dalam = new Color(0x1a0706);
  const daging = new Color(DAGING);
  return warnaiTitik(olah(g, { warna: KULIT, goyang: 0.012 }), (p, w) => {
    const r = Math.hypot(p.x / 0.36, p.y / 0.56);
    if (r < 0.7) w.lerp(daging, Math.min(1, (0.7 - r) * 2.4));
    if (r < 0.32) w.lerp(dalam, Math.min(1, (0.32 - r) * 4));
  });
}

/** Si Telinga: kurus, buta, dan berkepala dua daun telinga raksasa. Menghadap ke -z. */
export class RupaTelinga extends RupaMonster {
  private readonly tubuh = new Group();
  protected readonly dada = new Group();
  protected readonly kepala = new Group();
  private readonly telinga: Group[] = [];
  protected readonly lengan: Anggota[] = [];
  private readonly kaki: Anggota[] = [];
  protected readonly bahanDaun = beriPermukaan(new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }), 2.6);
  private buka = 0;
  private sentak = 0;

  constructor() {
    super();
    this.bahanDaun.emissive = this.bahan.emissive;
    const badan = () => this.potonganBadan();
    this.dada.add(gabungBersama('telinga:badan', badan, this.bahan));
    this.susun();
  }

  private potonganBadan(): BufferGeometry[] {
    const profil = [[0.13, 0], [0.17, 0.12], [0.12, 0.3], [0.19, 0.55], [0.27, 0.78], [0.2, 0.95], [0.08, 1.02]].map(([r, y]) => new Vector2(r, y));
    const badan: BufferGeometry[] = [olah(new LatheGeometry(profil, 8), { warna: KULIT, goyang: 0.035, ragam: 0.3, skala: [1.1, 1, 0.8] })];
    for (let i = 0; i < 5; i++) {
      for (const s of [-1, 1]) {
        badan.push(olah(new BoxGeometry(0.2, 0.025, 0.03), { warna: TULANG, goyang: 0.008, posisi: [s * 0.1, 0.48 + i * 0.085, -0.19 - i * 0.008], putar: [0, s * 0.5, s * -0.22] }));
      }
      badan.push(olah(new ConeGeometry(0.035, 0.12, 4), { warna: TULANG, posisi: [0, 0.3 + i * 0.15, 0.19 + i * 0.012], putar: [1.2, 0, 0] }));
    }
    badan.push(olah(new BoxGeometry(0.13, 0.16, 0.03), { warna: DAGING, goyang: 0.02, posisi: [0.09, 0.36, -0.12] }));
    return badan;
  }

  private susun(): void {
    this.dada.rotation.x = -0.42;

    this.kepala.add(
      gabungBersama('telinga:kepala', () => [
        olah(new CylinderGeometry(0.07, 0.1, 0.34, 6), { warna: KULIT_GELAP, goyang: 0.012, posisi: [0, -0.12, 0.05], putar: [-0.3, 0, 0] }),
        olah(new IcosahedronGeometry(0.17, 1), { warna: KULIT, goyang: 0.018, skala: [0.85, 1.25, 1], posisi: [0, 0.12, 0] }),
        olah(new BoxGeometry(0.15, 0.2, 0.06), { warna: 0x120505, goyang: 0.012, posisi: [0, 0, -0.15] }),
        ...[-0.05, -0.017, 0.017, 0.05].flatMap((x) => [
          olah(new ConeGeometry(0.014, 0.07, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x, 0.07, -0.185] }),
          olah(new ConeGeometry(0.014, 0.06, 4), { warna: TULANG, posisi: [x, -0.07, -0.18] }),
        ]),
      ], this.bahan),
    );
    this.kepala.position.set(0, 1.1, -0.04);
    for (const s of [-1, 1]) {
      const g = new Group();
      const daun = gabungBersama('telinga:daun', () => [daunTelinga()], this.bahanDaun);
      daun.position.set(0.3, 0.1, 0);
      const sisi = new Group();
      sisi.add(daun);
      sisi.scale.x = s;
      g.add(sisi);
      g.position.set(s * 0.07, 0.16, 0);
      this.telinga.push(g);
      this.kepala.add(g);
      const l = anggotaBadan('telinga:lengan', this.bahan, 0.66, 0.74, 0.062, () => cakar(-0.74));
      l.pangkal.position.set(s * 0.3, 0.86, 0);
      this.lengan.push(l);
      this.dada.add(l.pangkal);
      const k = anggotaBadan('telinga:kaki', this.bahan, 0.6, 0.62, 0.08, () => [
        olah(new BoxGeometry(0.12, 0.06, 0.32), { warna: KULIT_GELAP, goyang: 0.015, posisi: [0, -0.6, -0.1] }),
      ]);
      k.pangkal.position.set(s * 0.13, 0.04, 0);
      this.kaki.push(k);
      this.tubuh.add(k.pangkal);
    }
    this.dada.add(this.kepala);
    this.tubuh.add(this.dada);
    this.tubuh.position.y = 1.16;
    this.grup.add(this.tubuh);
  }

  override lepas(): void {
    super.lepas();
    this.bahanDaun.dispose();
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.fase += dt * (1 + this.laju * 1.75);
    const ayun = Math.min(1, this.laju / 2.5);
    const buru = m.keadaan === 'mengejar' ? 1 : 0;
    const waspada = m.keadaan === 'curiga' || m.keadaan === 'mencari' ? 1 : 0;
    // Saat mendengar sesuatu ia berhenti berkedut dan membuka telinganya.
    this.buka += (Math.max(buru * 0.75, waspada) - this.buka) * Math.min(1, dt * 7);
    this.sentak = waspada ? 0 : Math.max(0, this.sentak - dt * 5) || (Math.sin(waktu * 1.9) * Math.sin(waktu * 0.73) > 0.9 ? 1 : 0);

    const s = Math.sin(this.fase);
    this.tubuh.position.y = 1.16 - 0.05 * buru + Math.abs(s) * 0.05 * ayun;
    this.tubuh.rotation.z = s * 0.05 * ayun;
    const pukul = m.ancang > 0 ? 1 : 0;
    this.dada.rotation.x += (-0.42 - buru * 0.3 + pukul * 0.65 - this.dada.rotation.x) * Math.min(1, dt * 14);
    this.dada.rotation.y = s * 0.12 * ayun;
    this.kepala.rotation.set(0.38 + buru * 0.25, this.sentak * 0.5 + waspada * Math.sin(waktu * 1.1) * 0.55, waspada * 0.3 * Math.sin(waktu * 0.8) + this.sentak * 0.25);
    this.telinga.forEach((t, i) => {
      const sisi = i ? 1 : -1;
      t.rotation.y = sisi * (0.95 - this.buka * 0.85) * -1;
      t.rotation.z = sisi * (-0.16 + this.buka * 0.1 + 0.03 * Math.sin(waktu * 3 + i));
      t.scale.setScalar(0.9 + this.buka * 0.28);
    });
    this.lengan.forEach((l, i) => {
      const sisi = i ? 1 : -1;
      const f = Math.sin(this.fase + i * Math.PI);
      const angkat = pukul * 2.5;
      l.pangkal.rotation.x = 0.5 + f * 0.5 * ayun + buru * 0.75 + angkat;
      l.pangkal.rotation.z = sisi * (0.16 + 0.1 * buru);
      l.tengah.rotation.x = 0.35 + 0.25 * ayun + buru * 0.3 + pukul * 0.3;
    });
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase + (i ? 0 : Math.PI));
      k.pangkal.rotation.x = 0.28 + f * 0.62 * ayun;
      k.tengah.rotation.x = -0.45 - Math.max(0, Math.cos(this.fase + (i ? 0 : Math.PI))) * 0.7 * ayun;
    });
  }
}

/** Perayap Akar: simpul akar dengan wajah manusia yang tertelan, berjalan dengan enam kaki akar. */
export class RupaPerayap extends RupaMonster {
  private readonly badan = new Group();
  private readonly kaki: Anggota[] = [];

  constructor() {
    super();
    this.badan.add(
      gabungBersama('perayap:badan', () => {
        const g = [
          olah(new IcosahedronGeometry(0.21, 1), { warna: 0x4a3c2a, goyang: 0.045, ragam: 0.35, skala: [1, 0.7, 1.35] }),
          // Wajah pucat di depan dengan mulut terbuka.
          olah(new IcosahedronGeometry(0.125, 1), { warna: 0x9a8f78, goyang: 0.014, skala: [0.85, 1.05, 0.7], posisi: [0, 0.03, -0.25] }),
          olah(new BoxGeometry(0.06, 0.075, 0.04), { warna: 0x100705, goyang: 0.008, posisi: [0, -0.045, -0.33] }),
        ];
        for (const x of [-0.042, 0.042]) g.push(olah(new IcosahedronGeometry(0.024, 0), { warna: 0x120a06, posisi: [x, 0.06, -0.325] }));
        for (let i = 0; i < 7; i++) {
          const s = i * 0.9;
          const jalur = [0, 1, 2, 3].map((j) => new Vector3(Math.cos(s + j * 0.7) * (0.19 + j * 0.02), 0.06 + Math.sin(i * 2.1 + j) * 0.07, Math.sin(s + j * 0.7) * 0.26));
          g.push(olah(new TubeGeometry(new CatmullRomCurve3(jalur), 6, 0.026, 4), { warna: i % 2 ? 0x3b2e1f : 0x57472f, goyang: 0.008, ragam: 0.3 }));
        }
        for (let i = 0; i < 4; i++) g.push(olah(new ConeGeometry(0.022, 0.2 + i * 0.03, 4), { warna: 0x3b2e1f, putar: [0.5, 0, (i - 1.5) * 0.4], posisi: [(i - 1.5) * 0.08, 0.2, 0.08] }));
        return g;
      }, this.bahan),
    );
    this.badan.position.y = 0.36;
    for (let i = 0; i < 6; i++) {
      const sisi = i % 2 ? 1 : -1;
      const pangkal = new Group();
      const tengah = new Group();
      pangkal.add(gabungBersama('perayap:paha', () => [olah(new CylinderGeometry(0.022, 0.036, 0.34, 5).translate(0, 0.17, 0), { warna: 0x57472f, goyang: 0.01, ragam: 0.35 })], this.bahan));
      tengah.add(gabungBersama('perayap:betis', () => [olah(new ConeGeometry(0.026, 0.56, 5).rotateX(Math.PI).translate(0, -0.28, 0), { warna: 0x3b2e1f, goyang: 0.008, ragam: 0.35 })], this.bahan));
      tengah.position.y = 0.34;
      pangkal.add(tengah);
      pangkal.position.set(sisi * 0.12, 0, (Math.floor(i / 2) - 1) * 0.17);
      this.kaki.push({ pangkal, tengah });
      this.badan.add(pangkal);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.fase += dt * (1.5 + this.laju * 5);
    const ayun = Math.min(1, this.laju / 1.5);
    const pukul = m.ancang > 0 ? 1 : 0;
    this.badan.position.y = 0.36 + Math.sin(this.fase * 2) * 0.02 * ayun;
    this.badan.rotation.x += (pukul * 0.75 - this.badan.rotation.x) * Math.min(1, dt * 13);
    this.badan.rotation.z = Math.sin(waktu * 7) * 0.02;
    this.kaki.forEach((k, i) => {
      const sisi = i % 2 ? 1 : -1;
      const f = Math.sin(this.fase + (i % 3) * 2.1 + (i % 2) * Math.PI);
      const depan = i < 2 ? pukul : 0;
      k.pangkal.rotation.set((Math.floor(i / 2) - 1) * 0.5 + f * 0.35 * ayun - depan * 0.8, 0, -sisi * (1.05 - Math.max(0, f) * 0.25 * ayun));
      k.tengah.rotation.z = -sisi * (0.75 + Math.max(0, f) * 0.3 * ayun);
    });
  }
}

/** Rusa Tanpa Kulit: otot terbuka, tengkorak bertanduk, menyeruduk dengan kepala menunduk. */
/** Mata rusa hanya memantulkan cahaya, jadi pucat dan redup. */
const MATA_RUSA = new MeshBasicMaterial({ color: 0x8a7048, fog: false });

export class RupaRusa extends RupaMonster {
  private readonly badan = new Group();
  private readonly leher = new Group();
  private readonly kaki: Anggota[] = [];

  constructor() {
    super();
    const otot = 0x7a2a20;
    const otot2 = 0x5a1a14;
    const urat = 0xb59a86;
    this.badan.add(
      gabungBersama('rusa:badan', () => {
        const g = [
          olah(new CylinderGeometry(0.27, 0.22, 1.05, 9, 4).rotateX(Math.PI / 2), { warna: otot, goyang: 0.035, ragam: 0.35, skala: [0.85, 1.1, 1] }),
          olah(new IcosahedronGeometry(0.3, 1), { warna: otot2, goyang: 0.03, skala: [0.85, 1.05, 0.9], posisi: [0, 0.02, -0.45] }),
          olah(new IcosahedronGeometry(0.27, 1), { warna: otot, goyang: 0.03, skala: [0.85, 1, 0.9], posisi: [0, 0.03, 0.48] }),
        ];
        for (let i = 0; i < 6; i++) {
          for (const s of [-1, 1]) g.push(olah(new BoxGeometry(0.02, 0.36, 0.035), { warna: urat, goyang: 0.008, posisi: [s * 0.23, 0.02, -0.34 + i * 0.12], putar: [0.12, 0, s * 0.18] }));
          g.push(olah(new ConeGeometry(0.03, 0.12, 4), { warna: TULANG, posisi: [0, 0.31, -0.4 + i * 0.17] }));
        }
        return g;
      }, this.bahan),
    );
    this.leher.add(
      gabungBersama('rusa:kepala', () => {
        const g = [
          olah(new CylinderGeometry(0.1, 0.17, 0.62, 7, 2).translate(0, 0.31, 0), { warna: otot, goyang: 0.022, ragam: 0.35 }),
          olah(new BoxGeometry(0.17, 0.18, 0.24), { warna: TULANG, goyang: 0.018, posisi: [0, 0.68, -0.07] }),
          olah(new CylinderGeometry(0.055, 0.09, 0.3, 6).rotateX(-Math.PI / 2), { warna: TULANG, goyang: 0.012, posisi: [0, 0.64, -0.31] }),
          olah(new BoxGeometry(0.07, 0.03, 0.26), { warna: 0x8d8672, goyang: 0.006, posisi: [0, 0.55, -0.27], putar: [0.18, 0, 0] }),
        ];
        for (const s of [-1, 1]) {
          g.push(olah(new IcosahedronGeometry(0.032, 0), { warna: 0x120705, posisi: [s * 0.075, 0.7, -0.17] }));
          const pokok = [[0.06, 0.77, 0], [0.24, 0.95, 0.1], [0.34, 1.2, 0.04], [0.28, 1.42, -0.12]].map(([x, y, z]) => new Vector3(s * x!, y, z));
          g.push(olah(new TubeGeometry(new CatmullRomCurve3(pokok), 8, 0.022, 5), { warna: 0xb8ad94, goyang: 0.007 }));
          for (const [x, y, z, m] of [[0.27, 1, 0.08, 0.9], [0.34, 1.18, 0.05, 0.5], [0.32, 1.32, -0.03, 1.2]] as const) {
            g.push(olah(new ConeGeometry(0.016, 0.24, 4).translate(0, 0.11, 0), { warna: 0xb8ad94, putar: [-0.7, 0, -s * m], posisi: [s * x, y, z] }));
          }
        }
        return g;
      }, this.bahan),
    );
    this.leher.add(gabungBersama('rusa:mata', () => [-1, 1].map((s) => olah(new IcosahedronGeometry(0.02, 0), { warna: 0xffffff, ragam: 0, posisi: [s * 0.092, 0.71, -0.185] })), MATA_RUSA));
    this.leher.position.set(0, 0.14, -0.6);
    this.badan.add(this.leher);
    this.badan.position.y = 1.02;
    for (const [x, z] of [[-0.17, -0.45], [0.17, -0.45], [-0.16, 0.48], [0.16, 0.48]] as const) {
      const pangkal = new Group();
      const tengah = new Group();
      pangkal.add(gabungBersama('rusa:paha', () => [olah(new CylinderGeometry(0.095, 0.05, 0.52, 6, 2).translate(0, -0.24, 0), { warna: otot, goyang: 0.02, ragam: 0.35 })], this.bahan));
      tengah.add(gabungBersama('rusa:betis', () => [
        olah(new CylinderGeometry(0.045, 0.028, 0.5, 5).translate(0, -0.24, 0), { warna: urat, goyang: 0.01 }),
        olah(new CylinderGeometry(0.035, 0.055, 0.08, 5), { warna: 0x1a1411, posisi: [0, -0.49, -0.01] }),
      ], this.bahan));
      tengah.position.y = -0.48;
      pangkal.add(tengah);
      pangkal.position.set(x, 0, z);
      this.kaki.push({ pangkal, tengah });
      this.badan.add(pangkal);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.fase += dt * (1 + this.laju * 1.9);
    const ayun = Math.min(1, this.laju / 2.2);
    const lari = !!(m.efek & EFEK.menerjang);
    const seruduk = m.gerakan === 1 && (m.ancang > 0 || lari);
    const gigit = m.gerakan === 2 && m.ancang > 0;
    const s = Math.sin(this.fase);
    this.badan.position.y = 1.02 + Math.abs(s) * 0.05 * ayun;
    this.badan.rotation.x += ((seruduk && !lari ? 0.1 : lari ? -0.08 : 0) - this.badan.rotation.x) * Math.min(1, dt * 9);
    const sikap = seruduk ? -1.5 : gigit ? 0.15 : m.keadaan === 'patroli' ? -0.75 + Math.sin(waktu * 0.6) * 0.15 : -0.45;
    this.leher.rotation.x += (sikap - this.leher.rotation.x) * Math.min(1, dt * 10);
    this.leher.rotation.y = m.keadaan === 'curiga' || m.keadaan === 'mencari' ? Math.sin(waktu * 1.2) * 0.7 : 0;
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase + (i === 0 || i === 3 ? 0 : Math.PI) + (lari ? (i > 1 ? 0.6 : 0) : 0));
      // Kaki depan menggaruk tanah sebelum menyeruduk.
      const garuk = seruduk && !lari && i === 0 ? Math.sin(waktu * 14) * 0.5 - 0.3 : 0;
      k.pangkal.rotation.x = f * (lari ? 0.85 : 0.5) * ayun + garuk;
      k.tengah.rotation.x = Math.max(0, -f) * 0.8 * ayun + (i > 1 ? 0.12 : 0) + Math.abs(garuk) * 0.6;
    });
  }
}

/** Telinga Raksasa: bertubuh Si Telinga, tetapi telinga lain tumbuh di seluruh punggung dan bahunya. */
export class RupaTelingaRaksasa extends RupaTelinga {
  private readonly tumbuhan: Group[] = [];

  constructor() {
    super();
    for (const [x, y, z, putar, miring, besar] of [
      [-0.3, 0.74, 0.16, 2.5, 0.5, 0.75], [0.32, 0.8, 0.14, -2.4, -0.4, 0.8], [0, 0.62, 0.24, 3.1, 0.1, 0.9],
      [-0.2, 0.4, 0.17, 2.7, 1, 0.55], [0.22, 0.32, 0.16, -2.7, -0.9, 0.6], [0.34, 0.95, -0.02, -1.5, 0.3, 0.55], [-0.33, 0.98, -0.02, 1.5, -0.3, 0.5],
    ] as const) {
      const g = new Group();
      g.add(gabungBersama('telinga:daun', () => [daunTelinga()], this.bahanDaun));
      g.position.set(x, y, z);
      g.rotation.set(0, putar, miring);
      g.scale.setScalar(besar);
      this.tumbuhan.push(g);
      this.dada.add(g);
    }
    this.grup.scale.setScalar(1.5);
  }

  protected override animasi(m: PotretMonster, waktu: number, dt: number): void {
    super.animasi(m, waktu, dt);
    const teriak = m.efek & EFEK.merapal ? 1 : 0;
    this.tumbuhan.forEach((t, i) => (t.rotation.z += Math.sin(waktu * (teriak ? 34 : 2.4) + i * 1.7) * (teriak ? 0.05 : 0.004)));
    if (!teriak) return;
    this.dada.rotation.x += (0.5 - this.dada.rotation.x) * Math.min(1, dt * 9);
    this.kepala.rotation.x = 0.9 + Math.sin(waktu * 40) * 0.05;
    for (const l of this.lengan) l.pangkal.rotation.x = -0.6;
  }
}

const KAYU = 0x4a3b29;
const KAYU_GELAP = 0x2c2218;
const KAYU_MUDA = 0x6b573b;
const PUCAT = 0xa39880;
const BAHAN_MATA_AKAR = new MeshBasicMaterial({ color: 0xffa53a, fog: false });

const lingkaran = (s: number, r: number, y: number): [number, number, number] => [Math.cos(s) * r, y, Math.sin(s) * r];

/** Ibu Akar: perempuan dari akar dan wajah orang yang dikubur, setinggi empat meter. Di fase kedua matanya sudah dicabut. */
export class RupaIbuAkar extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly mata = new Group();
  private readonly darah: Mesh;
  private readonly lengan: Anggota[] = [];
  private readonly kaki: Group[] = [];
  private bangun = 0;

  constructor(kunci = 'ibu', patah = false) {
    super();
    for (let i = 0; i < 10; i++) {
      const g = new Group();
      const s = (i / 10) * Math.PI * 2;
      g.add(gabungBersama(`${kunci}:kaki${i % 3}`, () => {
        const m = 1 + (i % 3) * 0.16;
        return [
          olah(akarLancip([[0, 1.5, 0], [0.35 * m, 1.15, 0.08], [0.75, 0.45 * m, -0.1], [1.1 * m, 0.06, 0.1], [1.45 * m, 0.03, 0.42]], 0.19, 0.035, 10, 6), { warna: i % 2 ? KAYU : KAYU_GELAP, goyang: 0.045, ragam: 0.35 }),
          olah(akarLancip([[0.5, 0.8, 0], [0.8, 0.35, 0.3], [1.05, 0.04, 0.55]], 0.08, 0.02, 6, 5), { warna: KAYU_MUDA, goyang: 0.02, ragam: 0.35 }),
        ];
      }, this.bahan));
      g.rotation.y = s;
      this.kaki.push(g);
      this.grup.add(g);
    }

    this.badan.add(gabungBersama(`${kunci}:badan`, () => this.potonganBadan(), this.bahan));
    this.kepala.add(gabungBersama(`${kunci}:kepala`, () => this.potonganKepala(patah), this.bahan));
    this.mata.add(gabungBersama('ibu:mata', () => [-0.095, 0.095].map((x) => olah(new IcosahedronGeometry(0.038, 1), { warna: 0xffffff, posisi: [x, 0.33, -0.235] })), BAHAN_MATA_AKAR));
    this.darah = gabungBersama('ibu:darah', () => [-0.095, 0.095].flatMap((x) => [
      olah(new IcosahedronGeometry(0.06, 1), { warna: 0x160302, goyang: 0.01, posisi: [x, 0.33, -0.225] }),
      olah(new BoxGeometry(0.035, 0.3, 0.015), { warna: 0x6e0f0a, goyang: 0.008, posisi: [x * 1.05, 0.16, -0.25], putar: [0.12, 0, 0] }),
      olah(new BoxGeometry(0.018, 0.2, 0.015), { warna: 0x540a07, goyang: 0.006, posisi: [x * 1.4, 0.13, -0.235] }),
    ]), this.bahan);
    this.kepala.add(this.mata, this.darah);
    this.kepala.position.set(0, 1.72, -0.12);
    this.badan.add(this.kepala);

    for (const s of [-1, 1]) {
      const pangkal = new Group();
      const tengah = new Group();
      pangkal.add(gabungBersama(`${kunci}:lengan`, () => [
        olah(akarLancip([[0, 0, 0], [0.05, -0.45, 0.03], [-0.04, -0.9, 0], [0, -1.25, 0]], 0.17, 0.11, 7, 6), { warna: KAYU, goyang: 0.035, ragam: 0.35 }),
        olah(akarLancip([[0.12, 0.05, 0], [-0.1, -0.4, -0.12], [0.1, -0.8, 0.1], [0, -1.2, -0.08]], 0.05, 0.03, 8, 4), { warna: KAYU_GELAP, goyang: 0.012 }),
      ], this.bahan));
      tengah.add(gabungBersama(`${kunci}:tangan`, () => [
        olah(new IcosahedronGeometry(0.15, 1), { warna: KAYU_GELAP, goyang: 0.03 }),
        olah(akarLancip([[0, 0, 0], [0.04, -0.5, -0.05], [0, -1.15, 0]], 0.12, 0.08, 6, 6), { warna: KAYU, goyang: 0.03, ragam: 0.35 }),
        ...[-0.13, -0.045, 0.045, 0.13].map((x, i) => olah(akarLancip([[x * 0.5, -1.1, 0], [x * 1.6, -1.35, -0.1], [x * 2, -1.62 - (i % 2) * 0.1, 0.02]], 0.05, 0.008, 6, 4), { warna: KAYU_MUDA, goyang: 0.01 })),
      ], this.bahan));
      tengah.position.y = -1.22;
      pangkal.add(tengah);
      pangkal.position.set(s * 0.52, 1.35, 0);
      this.lengan.push({ pangkal, tengah });
      this.badan.add(pangkal);
    }
    this.badan.position.y = 1.35;
    this.grup.add(this.badan);
  }

  private potonganBadan(): BufferGeometry[] {
    const profil = [[0.55, -0.15], [0.5, 0.2], [0.36, 0.55], [0.42, 0.9], [0.56, 1.25], [0.42, 1.48], [0.16, 1.66]].map(([r, y]) => new Vector2(r, y));
    const g = [olah(new LatheGeometry(profil, 10), { warna: KAYU, goyang: 0.075, ragam: 0.35, skala: [1.08, 1, 0.8] })];
    // Jalinan akar di seluruh tubuh, dengan rongga gelap di perut.
    for (let i = 0; i < 9; i++) {
      const s = (i / 9) * Math.PI * 2;
      g.push(olah(akarLancip([lingkaran(s, 0.56, -0.2), lingkaran(s + 0.5, 0.45, 0.45), lingkaran(s + 0.9, 0.5, 0.95), lingkaran(s + 1.4, 0.4, 1.45)], 0.075, 0.03, 9, 5), { warna: i % 3 ? KAYU_GELAP : KAYU_MUDA, goyang: 0.02, ragam: 0.3, skala: [1.05, 1, 0.82] }));
    }
    g.push(olah(new IcosahedronGeometry(0.24, 1), { warna: 0x120805, goyang: 0.02, skala: [0.9, 1.25, 0.5], posisi: [0, 0.42, -0.27] }));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      g.push(olah(akarLancip([[s * 0.33, 1.18 - i * 0.1, -0.2], [s * 0.2, 1.1 - i * 0.1, -0.42], [s * 0.03, 1.02 - i * 0.1, -0.4]], 0.028, 0.012, 5, 4), { warna: TULANG, goyang: 0.008 }));
    }
    // Wajah orang yang dikubur di hutan ini.
    for (const [x, y, z, putar, besar] of [[0.02, 0.4, -0.36, 0, 0.9], [0.38, 0.72, -0.2, -0.9, 0.75], [-0.4, 0.3, -0.24, 0.9, 0.8], [0.44, 0.1, -0.12, -1.2, 0.8], [-0.36, 0.95, -0.2, 0.8, 0.7]] as const) {
      const letak = (px: number, py: number, pz: number): [number, number, number] => {
        const [c, d] = [Math.cos(putar), Math.sin(putar)];
        return [x + (px * c + pz * d) * besar, y + py * besar, z + (pz * c - px * d) * besar];
      };
      g.push(olah(new IcosahedronGeometry(0.14 * besar, 1), { warna: PUCAT, goyang: 0.015, skala: [0.8, 1.1, 0.6], putar: [0, putar, 0], posisi: [x, y, z] }));
      g.push(olah(new BoxGeometry(0.06 * besar, 0.09 * besar, 0.03), { warna: 0x0e0604, goyang: 0.008, putar: [0, putar, 0], posisi: letak(0, -0.06, -0.09) }));
      for (const e of [-0.045, 0.045]) g.push(olah(new IcosahedronGeometry(0.022 * besar, 0), { warna: 0x0e0604, posisi: letak(e, 0.04, -0.085) }));
    }
    return g;
  }

  private potonganKepala(patah: boolean): BufferGeometry[] {
    const g = [
      olah(new CylinderGeometry(0.13, 0.2, 0.3, 7), { warna: KAYU, goyang: 0.03, posisi: [0, 0, 0.02] }),
      olah(new IcosahedronGeometry(0.26, 2), { warna: PUCAT, goyang: 0.018, skala: [0.85, 1.2, 0.9], posisi: [0, 0.3, -0.02] }),
      olah(new IcosahedronGeometry(0.075, 1), { warna: 0x140604, goyang: 0.01, skala: [0.85, 1.7, 0.5], posisi: [0, 0.14, -0.215] }),
      olah(new ConeGeometry(0.03, 0.12, 4).rotateX(Math.PI), { warna: 0x8b8069, posisi: [0, 0.27, -0.25] }),
      ...[-0.095, 0.095].map((x) => olah(new IcosahedronGeometry(0.055, 1), { warna: 0x1a0b06, goyang: 0.008, skala: [1, 1.1, 0.5], posisi: [x, 0.33, -0.215] })),
    ];
    // Rambut dari akar halus.
    for (let i = 0; i < 13; i++) {
      const s = 0.25 + (i / 12) * (Math.PI - 0.5);
      const panjang = 0.9 + Math.sin(i * 2.7) * 0.3;
      g.push(olah(akarLancip([lingkaran(s, 0.14, 0.55), lingkaran(s, 0.32, 0.38), lingkaran(s + 0.1, 0.36, -0.05), lingkaran(s - 0.1, 0.44, 0.3 - panjang)], 0.045, 0.01, 8, 4), { warna: i % 2 ? KAYU_GELAP : 0x1f1812, goyang: 0.012 }));
    }
    // Mahkota dahan. Sisanya yang muncul saat wilayah diulang sudah patah.
    const dahan = patah ? [-0.9, 0.35, 0.8] : [-1.05, -0.68, -0.3, 0.08, 0.42, 0.78, 1.1];
    dahan.forEach((m, i) => {
      const t = patah ? 0.45 : 0.85 + Math.cos(m * 1.4) * 0.4;
      const [x, y] = [Math.sin(m), Math.cos(m)];
      g.push(olah(akarLancip([[x * 0.12, 0.5, 0.04], [x * 0.3, 0.5 + y * t * 0.45, 0.1], [x * (0.42 + (i % 2) * 0.12), 0.5 + y * t, 0.02]], 0.055, 0.012, 7, 5), { warna: KAYU, goyang: 0.015, ragam: 0.35 }));
      if (!patah) for (const c of [0.5, 0.75]) g.push(olah(new ConeGeometry(0.02, 0.3, 4).translate(0, 0.14, 0), { warna: KAYU_MUDA, putar: [0.3, 0, -m - (i % 2 ? 0.8 : -0.8)], posisi: [x * (0.18 + c * 0.26), 0.5 + y * t * c, 0.08] }));
    });
    return g;
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const tidur = !!(m.efek & EFEK.tidur);
    const buta = !!(m.efek & EFEK.faseDua);
    const rapal = !!(m.efek & EFEK.merapal);
    const terjang = !!(m.efek & EFEK.menerjang);
    const pukul = !terjang && !rapal && m.gerakan > 0 && m.ancang > 0;
    this.bangun += ((tidur ? 0 : 1) - this.bangun) * Math.min(1, dt * 1.6);
    this.fase += dt * (0.8 + this.laju * 2.2);
    const ayun = Math.min(1, this.laju / 2);
    const cepat = (n: number) => Math.min(1, dt * n);
    this.mata.visible = !tidur && !buta;
    this.darah.visible = buta;

    const s = Math.sin(this.fase);
    this.badan.position.y = 1.05 + this.bangun * 0.3 + s * 0.05 - (terjang ? 0.25 : 0);
    const condong = tidur ? -0.75 : terjang ? -0.7 : rapal ? 0.28 : pukul ? 0.3 : -0.12 - ayun * 0.1;
    this.badan.rotation.x += (condong - this.badan.rotation.x) * cepat(pukul ? 7 : 5);
    this.badan.rotation.z = s * 0.05 * ayun;
    const cari = buta && m.keadaan !== 'mengejar' ? Math.sin(waktu * 1.3) * 0.8 : 0;
    this.kepala.rotation.x += ((tidur ? -0.7 : rapal ? 0.7 : 0.1) - this.kepala.rotation.x) * cepat(5);
    this.kepala.rotation.y += (cari - this.kepala.rotation.y) * cepat(4);
    this.kepala.rotation.z = buta ? Math.sin(waktu * 9) * 0.05 : Math.sin(waktu * 0.7) * 0.08;
    this.lengan.forEach((l, i) => {
      const sisi = i ? 1 : -1;
      const depan = tidur ? 0.5 : terjang ? 1.7 : rapal ? 2.4 + Math.sin(waktu * 12 + i) * 0.1 : pukul ? 2.7 : 0.25 + Math.sin(this.fase + i * Math.PI) * 0.35 * ayun;
      l.pangkal.rotation.x += (depan - l.pangkal.rotation.x) * cepat(pukul ? 6 : 11);
      l.pangkal.rotation.z += (sisi * (tidur ? -0.35 : rapal ? 0.55 : 0.24) - l.pangkal.rotation.z) * cepat(6);
      l.tengah.rotation.x += ((tidur ? 1.3 : pukul ? 0.7 : terjang ? 0.25 : 0.45) - l.tengah.rotation.x) * cepat(9);
    });
    // Rok akarnya merambat bergantian seperti kaki.
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase * 1.6 + i * 2.2);
      k.rotation.z = Math.max(0, f) * 0.16 * (0.15 + ayun);
      k.rotation.y = (i / 10) * Math.PI * 2 + Math.cos(this.fase * 1.6 + i * 2.2) * 0.1 * (0.2 + ayun);
    });
  }
}

/** Sisa Ibu Akar: tunggul yang lebih kecil dengan mahkota patah. */
export class RupaSisaIbuAkar extends RupaIbuAkar {
  constructor() {
    super('sisa', true);
    this.grup.scale.setScalar(0.74);
  }
}

/** Akar yang mencengkeram pemain dari tanah. */
export class RupaAkarIkat extends RupaMonster {
  private readonly jari: Group[] = [];
  private tumbuh = 0;

  constructor() {
    super();
    for (let i = 0; i < 6; i++) {
      const g = new Group();
      g.add(gabungBersama(`ikat:${i % 2}`, () => [
        olah(akarLancip([[0.42, -0.15, 0], [0.5, 0.35, 0.1], [0.36, 0.85, -0.06], [0.12, 1.2, 0.05 + (i % 2) * 0.1], [-0.12, 1.32 + (i % 2) * 0.16, -0.08]], 0.095, 0.02, 10, 5), { warna: i % 2 ? KAYU : KAYU_GELAP, goyang: 0.025, ragam: 0.35 }),
        ...[0.3, 0.6, 0.9].map((y, j) => olah(new ConeGeometry(0.025, 0.16, 4), { warna: KAYU_MUDA, putar: [0.3 * j, 0, 1.1 - j * 0.9], posisi: [0.45 - j * 0.06, y, 0.06] })),
      ], this.bahan));
      g.rotation.y = (i / 6) * Math.PI * 2;
      this.jari.push(g);
      this.grup.add(g);
    }
  }

  protected animasi(_m: PotretMonster, waktu: number, dt: number): void {
    this.tumbuh = Math.min(1, this.tumbuh + dt * 5);
    this.jari.forEach((j, i) => {
      j.scale.y = this.tumbuh * (1 + Math.sin(waktu * 3 + i) * 0.04);
      j.rotation.z = Math.sin(waktu * 2.6 + i * 1.4) * 0.05;
    });
  }
}
