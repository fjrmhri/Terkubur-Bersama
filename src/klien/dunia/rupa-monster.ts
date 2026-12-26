import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  MeshLambertMaterial,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { IdMonster } from '../../data/monster';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { BAHAN_DASAR, gabungBersama, olah, teksturPendar, warnaiTitik } from './bentuk';

const KULIT = 0x777a70;
const KULIT_GELAP = 0x454039;
const DAGING = 0x4d1712;
const TULANG = 0xa8a390;

const LAMA_KILAT = 0.16;
const LAMA_MATI = 1.6;

let bahanNadi: SpriteMaterial | null = null;
/** Denyut merah yang tetap terlihat di balik dinding. */
function nadi(): Sprite {
  bahanNadi ??= new SpriteMaterial({ map: teksturPendar(), color: 0xe04836, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const s = new Sprite(bahanNadi);
  s.renderOrder = 8;
  return s;
}

/** Yang sama di semua monster: letak, kilat saat terkena, warna efek, dan rebah saat mati. */
export abstract class RupaMonster {
  readonly grup = new Group();
  protected readonly bahan = BAHAN_DASAR.clone();
  protected laju = 0;
  protected fase = Math.random() * 6;
  private kilat = 0;
  private mati = 0;
  private nadi: Sprite | null = null;

  /** Menggerakkan bagian tubuh. `pukul` 0 sampai 1 selama ancang-ancang serangan. */
  protected abstract animasi(m: PotretMonster, waktu: number, dt: number): void;

  gerak(m: PotretMonster, lantai: number, waktu: number, dt: number): void {
    const beku = !!(m.efek & (EFEK.beku | EFEK.oleng));
    this.grup.position.set(m.x, lantai, m.z);
    this.grup.rotation.y = m.arah;
    this.laju += (m.laju - this.laju) * Math.min(1, dt * 8);
    this.grup.rotation.z += ((m.efek & EFEK.oleng ? 0.22 : 0) - this.grup.rotation.z) * Math.min(1, dt * 9);
    if (!beku) this.animasi(m, waktu, dt);
    this.kilat = Math.max(0, this.kilat - dt);
    const e = this.bahan.emissive;
    if (this.kilat > 0) e.setRGB(0.55, 0.42, 0.3).multiplyScalar(this.kilat / LAMA_KILAT);
    else if (m.efek & EFEK.beku) e.setHex(0x1d3f5c);
    else if (m.efek & EFEK.bakar) e.setHex(0x6a2a08).multiplyScalar(0.7 + 0.3 * Math.sin(waktu * 21));
    else if (m.efek & EFEK.lambat) e.setHex(0x0c1f2e);
    else if (m.efek & EFEK.darah) e.setHex(0x2c0503);
    else e.setHex(0);
  }

  /** Denyut Nadi: menandai musuh yang berdarah, juga di balik dinding. */
  aturNadi(tampil: boolean, tinggi: number, waktu: number): void {
    if (tampil && !this.nadi) this.grup.add((this.nadi = nadi()));
    if (!this.nadi) return;
    this.nadi.visible = tampil;
    this.nadi.position.y = tinggi * 0.6;
    this.nadi.scale.setScalar(0.9 + 0.35 * Math.max(0, Math.sin(waktu * 6.5)) ** 3);
  }

  kena(): void {
    this.kilat = LAMA_KILAT;
  }

  /** Mengembalikan false kalau tubuhnya sudah habis tenggelam. */
  rebah(dt: number): boolean {
    this.mati += dt;
    const t = Math.min(1, this.mati / 0.45);
    this.bahan.emissive.setHex(0);
    if (this.nadi) this.nadi.visible = false;
    this.grup.rotation.z = t * t * 1.45;
    this.grup.position.y -= this.mati > 0.7 ? dt * 0.9 : 0;
    return this.mati < LAMA_MATI;
  }

  lepas(): void {
    this.grup.removeFromParent();
    this.bahan.dispose();
  }
}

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

interface Anggota {
  pangkal: Group;
  tengah: Group;
}

function anggotaBadan(kunci: string, bahan: MeshLambertMaterial, atas: number, bawah: number, tebal: number, ujung: () => BufferGeometry[]): Anggota {
  const pangkal = new Group();
  const tengah = new Group();
  pangkal.add(
    gabungBersama(`${kunci}:atas`, () => [
      olah(new CylinderGeometry(tebal * 0.7, tebal, atas, 6, 2).translate(0, -atas / 2, 0), { warna: KULIT, goyang: tebal * 0.22, ragam: 0.28 }),
      olah(new IcosahedronGeometry(tebal * 1.05, 0), { warna: KULIT_GELAP, goyang: 0.01 }),
    ], bahan),
  );
  tengah.add(
    gabungBersama(`${kunci}:bawah`, () => [
      olah(new IcosahedronGeometry(tebal * 0.95, 0), { warna: TULANG, goyang: 0.008 }),
      olah(new CylinderGeometry(tebal * 0.45, tebal * 0.72, bawah, 6, 2).translate(0, -bawah / 2, 0), { warna: KULIT_GELAP, goyang: tebal * 0.2, ragam: 0.28 }),
      ...ujung(),
    ], bahan),
  );
  tengah.position.y = -atas;
  pangkal.add(tengah);
  return { pangkal, tengah };
}

function cakar(y: number): BufferGeometry[] {
  return [-0.07, -0.02, 0.03, 0.08].flatMap((x, i) => [
    olah(new CylinderGeometry(0.014, 0.02, 0.2, 4), { warna: KULIT_GELAP, posisi: [x, y - 0.1, 0], putar: [0.1, 0, x * 2] }),
    olah(new ConeGeometry(0.018, 0.17 + (i % 2) * 0.04, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x * 1.5, y - 0.27, -0.02], putar: [0.25, 0, x * 2] }),
  ]);
}

/** Si Telinga: kurus, buta, dan berkepala dua daun telinga raksasa. Menghadap ke -z. */
class RupaTelinga extends RupaMonster {
  private readonly tubuh = new Group();
  private readonly dada = new Group();
  private readonly kepala = new Group();
  private readonly telinga: Group[] = [];
  private readonly lengan: Anggota[] = [];
  private readonly kaki: Anggota[] = [];
  private readonly bahanDaun = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide });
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
class RupaPerayap extends RupaMonster {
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
class RupaRusa extends RupaMonster {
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

const JERAMI = 0x9a8246;
/** Sasaran latihan dari jerami. Badannya bergoyang setiap kali terkena. */
class RupaBoneka extends RupaMonster {
  private readonly badan: Group;
  private goyang = 0;

  constructor() {
    super();
    const tiang = gabungBersama('boneka:tiang', () => [
      olah(new CylinderGeometry(0.05, 0.07, 1.1, 6), { warna: 0x4a3a28, goyang: 0.01, posisi: [0, 0.55, 0] }),
      olah(new BoxGeometry(0.8, 0.08, 0.12), { warna: 0x3f3122, goyang: 0.01, posisi: [0, 0.04, 0] }),
      olah(new BoxGeometry(0.12, 0.08, 0.8), { warna: 0x3f3122, goyang: 0.01, posisi: [0, 0.05, 0] }),
    ]);
    const jerami = gabungBersama('boneka:badan', () => [
      olah(new CylinderGeometry(0.2, 0.27, 0.62, 8, 3), { warna: JERAMI, goyang: 0.035, ragam: 0.4, posisi: [0, 0.32, 0] }),
      olah(new CylinderGeometry(0.075, 0.09, 1.15, 6, 4), { warna: JERAMI, goyang: 0.025, ragam: 0.4, putar: [0, 0, Math.PI / 2], posisi: [0, 0.52, 0] }),
      olah(new IcosahedronGeometry(0.17, 1), { warna: 0x8a7a58, goyang: 0.02, posisi: [0, 0.8, 0] }),
      ...[0.12, 0.5].map((y) => olah(new CylinderGeometry(0.24 - y * 0.05, 0.25 - y * 0.05, 0.05, 8), { warna: 0x5a4630, posisi: [0, y, 0] })),
      olah(new CylinderGeometry(0.12, 0.12, 0.03, 10), { warna: 0x8c2f22, putar: [Math.PI / 2, 0, 0], posisi: [0, 0.34, -0.24] }),
    ], this.bahan);
    this.badan = new Group();
    this.badan.position.y = 0.95;
    this.badan.add(jerami);
    this.grup.add(tiang, this.badan);
  }

  override kena(): void {
    super.kena();
    this.goyang = 1;
  }

  protected animasi(_m: PotretMonster, waktu: number, dt: number): void {
    this.goyang = Math.max(0, this.goyang - dt * 1.4);
    this.badan.rotation.x = Math.sin(waktu * 17) * 0.24 * this.goyang ** 2;
    this.badan.rotation.z = Math.sin(waktu * 13) * 0.1 * this.goyang ** 2;
  }
}

/** Wakil pemain di arena tidak pernah dikirim ke layar, jadi rupanya memakai boneka. */
const RUPA: Record<IdMonster, new () => RupaMonster> = { perayapAkar: RupaPerayap, rusaTanpaKulit: RupaRusa, siTelinga: RupaTelinga, boneka: RupaBoneka, lawan: RupaBoneka };

export const buatRupaMonster = (jenis: IdMonster): RupaMonster => new RUPA[jenis]();
