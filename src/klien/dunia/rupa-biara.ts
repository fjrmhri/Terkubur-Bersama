import { type BufferGeometry, BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, LatheGeometry, type Mesh, MeshBasicMaterial, type MeshLambertMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah, warnaiTitik } from './bentuk';
import { akarLancip, RupaMonster, TULANG } from './rupa-dasar';

const KAIN = 0x3a332b;
const KAIN_GELAP = 0x1d1a17;
const KAIN_BASAH = 0x141716;
const LEBAM = 0x7f8a7c;
const LEBAM_GELAP = 0x4c5a52;
const PERUNGGU = 0x7a5f30;
const PERUNGGU_GELAP = 0x3f3420;
const KARAT_HIJAU = 0x3d6a58;
const LILIN = 0xd8c9a0;
const HITAM = 0x070808;

const NYALA = new MeshBasicMaterial({ color: 0xffb45e, fog: false });
const MATA_AIR = new MeshBasicMaterial({ color: 0xa8e6e0, fog: false });

/** Kain yang bagian bawahnya basah dan menghitam. */
export function kain(profil: readonly (readonly [number, number])[], warna: number, sisi = 11, goyang = 0.035, basah = 0.7): BufferGeometry {
  const g = olah(new LatheGeometry(profil.map(([r, y]) => new Vector2(r, y)), sisi), { warna, goyang, ragam: 0.3 });
  const air = new Color(KAIN_BASAH);
  return warnaiTitik(g, (p, w) => p.y < basah && w.lerp(air, Math.min(0.85, (basah - p.y) / basah)));
}

/** Tudung dengan rongga gelap di depan. Wajahnya menghadap ke -z. */
function tudung(r: number, y: number, z: number, warna: number): BufferGeometry[] {
  return [
    olah(new SphereGeometry(r, 9, 7), { warna, goyang: r * 0.09, ragam: 0.3, skala: [0.92, 1.12, 1.05], posisi: [0, y, z] }),
    olah(new ConeGeometry(r * 0.55, r * 1.1, 6), { warna, goyang: r * 0.08, putar: [0.9, 0, 0], posisi: [0, y + r * 0.7, z + r * 0.75] }),
    olah(new IcosahedronGeometry(r * 0.74, 1), { warna: HITAM, ragam: 0, skala: [0.82, 1.05, 0.55], posisi: [0, y - r * 0.08, z - r * 0.66] }),
  ];
}

export function lengan(kunci: string, bahan: MeshLambertMaterial, panjang: number, tebal: number, warnaKain: number, warnaKulit: number): { pangkal: Group; tengah: Group } {
  const pangkal = new Group();
  const tengah = new Group();
  pangkal.add(gabungBersama(`${kunci}:atas`, () => [
    olah(new CylinderGeometry(tebal * 1.1, tebal * 1.5, panjang * 0.5, 7, 2).translate(0, -panjang * 0.25, 0), { warna: warnaKain, goyang: tebal * 0.2, ragam: 0.3 }),
  ], bahan));
  tengah.add(gabungBersama(`${kunci}:bawah`, () => [
    olah(new CylinderGeometry(tebal * 1.5, tebal * 2.1, panjang * 0.34, 7, 1, true).translate(0, -panjang * 0.15, 0), { warna: warnaKain, goyang: tebal * 0.2, ragam: 0.3 }),
    olah(new CylinderGeometry(tebal * 0.55, tebal * 0.7, panjang * 0.5, 6).translate(0, -panjang * 0.25, 0), { warna: warnaKulit, goyang: tebal * 0.12, ragam: 0.25 }),
    ...[-1, -0.35, 0.35, 1].map((x, i) => olah(akarLancip([[x * tebal * 0.4, -panjang * 0.48, 0], [x * tebal * 0.85, -panjang * 0.58, -tebal * 0.4], [x * tebal, -panjang * 0.68 - (i % 2) * tebal * 0.4, tebal * 0.1]], tebal * 0.24, tebal * 0.07, 5, 4), { warna: warnaKulit, goyang: 0.004 })),
  ], bahan));
  tengah.position.y = -panjang * 0.48;
  pangkal.add(tengah);
  return { pangkal, tengah };
}

/** Biarawan Kembung: tubuh tenggelam yang menggembung oleh gas, jubahnya robek di perut. */
export class RupaBiarawan extends RupaMonster {
  private readonly perut: Mesh;
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];

  constructor() {
    super();
    this.badan.add(gabungBersama('biarawan:badan', () => [
      kain([[0.52, 0], [0.5, 0.25], [0.55, 0.55], [0.62, 0.85], [0.5, 1.2], [0.27, 1.42], [0.12, 1.5]], KAIN),
      olah(new TorusGeometry(0.5, 0.028, 4, 14, Math.PI * 1.25).rotateX(Math.PI / 2).rotateY(-0.38), { warna: 0x8a7a58, goyang: 0.01, posisi: [0, 0.62, 0.02] }),
      ...Array.from({ length: 7 }, (_, i) => olah(new IcosahedronGeometry(0.035, 0), { warna: 0x6b5a3c, posisi: [0.3 - i * 0.02, 1.18 - i * 0.09, -0.36 - Math.sin(i / 6 * Math.PI) * 0.16] })),
    ], this.bahan));
    this.perut = gabungBersama('biarawan:perut', () => {
      const g = olah(new IcosahedronGeometry(0.44, 2), { warna: LEBAM, goyang: 0.02, ragam: 0.16, skala: [1, 0.98, 0.9] });
      const [urat, busuk] = [new Color(0x3b5a4c), new Color(0x8f9a4e)];
      return [
        warnaiTitik(g, (p, w) => {
          const u = Math.sin(p.x * 17 + Math.sin(p.y * 13) * 1.7) * Math.cos(p.y * 15 + p.x * 5);
          if (u > 0.72) w.lerp(urat, 0.75);
          if (p.z < -0.24 && p.y < 0.1) w.lerp(busuk, 0.45);
        }),
        olah(new IcosahedronGeometry(0.035, 0), { warna: 0x2a201c, posisi: [0, -0.03, -0.4] }),
        olah(new BoxGeometry(0.02, 0.34, 0.03), { warna: 0x37120f, goyang: 0.008, posisi: [0.13, 0.12, -0.37], putar: [0.2, 0.3, 0.15] }),
      ];
    }, this.bahan);
    this.perut.position.set(0, 0.86, -0.24);
    this.badan.add(this.perut);
    this.kepala.add(gabungBersama('biarawan:kepala', () => [
      ...tudung(0.23, 0.08, 0, KAIN_GELAP),
      olah(new IcosahedronGeometry(0.13, 1), { warna: LEBAM, goyang: 0.012, skala: [0.95, 1.1, 0.8], posisi: [0, 0.02, -0.12] }),
      olah(new IcosahedronGeometry(0.055, 1), { warna: HITAM, skala: [1, 1.5, 0.5], posisi: [0, -0.05, -0.215] }),
      ...[-0.05, 0.05].map((x) => olah(new IcosahedronGeometry(0.026, 1), { warna: 0xc9d2c4, ragam: 0, posisi: [x, 0.05, -0.215] })),
    ], this.bahan));
    this.kepala.position.set(0, 1.52, -0.06);
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan('biarawan:lengan', this.bahan, 0.95, 0.075, KAIN, LEBAM);
      l.pangkal.position.set(s * 0.42, 1.24, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.fase += dt * (0.8 + this.laju * 2.4);
    const ayun = Math.min(1, this.laju / 1.5);
    const { siap, hentak } = this.pukulan(m, dt);
    this.badan.rotation.z = Math.sin(this.fase) * 0.11 * ayun;
    this.badan.position.y = Math.abs(Math.sin(this.fase)) * 0.05 * ayun;
    this.badan.rotation.x += (-0.1 - siap * 0.12 + hentak * -0.3 - this.badan.rotation.x) * Math.min(1, dt * 12);
    const kembung = 1 + Math.sin(waktu * 2.1 + this.fase * 0.2) * 0.035 + Math.max(0, Math.sin(waktu * 5.3)) ** 6 * 0.05;
    this.perut.scale.set(kembung, 2 - kembung, kembung);
    this.kepala.rotation.x = 0.28 + Math.sin(waktu * 1.3) * 0.06 - siap * 0.5;
    this.kepala.rotation.z = Math.sin(waktu * 0.9) * 0.14;
    this.tangan.forEach((l, i) => {
      const s = i ? 1 : -1;
      const naik = 0.35 + Math.sin(this.fase + i * Math.PI) * 0.25 * ayun + siap * 2.1 + hentak * 0.7;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * Math.min(1, dt * 13);
      l.pangkal.rotation.z = s * 0.3;
      l.tengah.rotation.x = 0.55 + siap * 0.4;
    });
  }
}

/** Lintah Doa: lintah pucat dengan sepasang tangan manusia yang terus terkatup di punggungnya. */
export class RupaLintah extends RupaMonster {
  private readonly ruas: Group[] = [];
  private readonly doa = new Group();
  private readonly mulut: Mesh;
  private tempel = 0;

  constructor() {
    super();
    const besar = [0.17, 0.235, 0.27, 0.25, 0.19, 0.11];
    besar.forEach((r, i) => {
      const g = new Group();
      g.add(gabungBersama(`lintah:ruas${i}`, () => {
        const b = olah(new IcosahedronGeometry(r, 2), { warna: LEBAM_GELAP, goyang: 0.014, ragam: 0.2, skala: [1.12, 0.78, 0.95] });
        const [perut, garis] = [new Color(0x8d6a62), new Color(0x1f2a26)];
        return [
          warnaiTitik(b, (p, w) => {
            if (p.y < -r * 0.2) w.lerp(perut, 0.7);
            if (Math.abs(Math.sin(p.x * 26)) > 0.86 && p.y > 0) w.lerp(garis, 0.7);
          }),
        ];
      }, this.bahan));
      g.position.set(0, 0.24, -0.36 + i * 0.19);
      this.ruas.push(g);
      this.grup.add(g);
    });
    this.mulut = gabungBersama('lintah:mulut', () => [
      olah(new TorusGeometry(0.12, 0.05, 6, 12), { warna: 0x8d4a44, goyang: 0.008 }),
      olah(new SphereGeometry(0.115, 8, 6), { warna: 0x1c0504, skala: [1, 1, 0.5], posisi: [0, 0, 0.03] }),
      ...Array.from({ length: 10 }, (_, i) => {
        const s = (i / 10) * Math.PI * 2;
        return olah(new ConeGeometry(0.016, 0.085, 4).translate(0, 0.03, 0), { warna: TULANG, putar: [0, 0, s + Math.PI / 2], posisi: [Math.cos(s) * 0.105, Math.sin(s) * 0.105, -0.03] });
      }),
    ], this.bahan);
    this.mulut.position.set(0, 0, -0.14);
    this.ruas[0]!.add(this.mulut);
    this.doa.add(gabungBersama('lintah:doa', () => [-1, 1].flatMap((s) => [
      olah(akarLancip([[s * 0.13, 0, 0.05], [s * 0.15, 0.13, 0], [s * 0.035, 0.24, -0.03]], 0.03, 0.022, 6, 5), { warna: 0xa39a86, goyang: 0.004 }),
      ...[0, 1, 2, 3].map((j) => olah(akarLancip([[s * 0.03, 0.23, -0.055 + j * 0.022], [s * 0.022, 0.31, -0.06 + j * 0.022], [s * 0.012, 0.385 - Math.abs(j - 1.5) * 0.014, -0.055 + j * 0.02]], 0.013, 0.008, 4, 4), { warna: 0xb0a690, goyang: 0.002 })),
    ]), this.bahan));
    this.doa.position.y = 0.17;
    this.ruas[2]!.add(this.doa);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    this.fase += dt * (1.5 + this.laju * 5);
    const menempel = !!(m.efek & EFEK.menempel);
    const { siap, hentak } = this.pukulan(m, dt);
    this.tempel += ((menempel ? 1 : 0) - this.tempel) * Math.min(1, dt * 10);
    const t = this.tempel;
    this.ruas.forEach((g, i) => {
      const f = Math.sin(this.fase - i * 0.95);
      const jarak = -0.36 + i * 0.19 * (1 - siap * 0.35 + hentak * 0.25);
      // Merayap di lantai, atau tegak merekat di punggung.
      const y = 0.22 + Math.max(0, f) * 0.1 * Math.min(1, this.laju) + siap * 0.12 * (5 - i) / 5 + hentak * 0.5 * (5 - i) / 5;
      const denyut = menempel ? 1 + Math.sin(waktu * 7 - i * 0.9) * 0.13 : 1 + f * 0.05;
      g.position.set(Math.sin(this.fase * 0.5 - i * 0.8) * 0.04 * (1 - t), y * (1 - t) + (0.62 - i * 0.19) * t, jarak * (1 - t) - hentak * 0.45 * (1 - t));
      g.rotation.x = -t * 1.35 - siap * 0.5 * (i < 2 ? 1 : 0);
      g.scale.setScalar(denyut);
    });
    this.mulut.scale.setScalar(1 + siap * 0.7 + hentak * 0.4);
    this.doa.rotation.x = Math.sin(waktu * 1.7) * 0.12;
    this.doa.rotation.z = Math.sin(waktu * 2.3) * 0.05;
  }
}

/** Lonceng perunggu berlubang. Bibirnya di y = 0 dan puncaknya di y = tinggi. */
function lonceng(r: number, tinggi: number): BufferGeometry[] {
  const profil = [[1, 0], [0.97, 0.05], [0.84, 0.16], [0.7, 0.38], [0.62, 0.62], [0.54, 0.84], [0.32, 0.97], [0, 1]].map(([x, y]) => new Vector2(x! * r, y! * tinggi));
  const badan = olah(new LatheGeometry(profil, 16), { warna: PERUNGGU, goyang: r * 0.012, ragam: 0.22 });
  const hijau = new Color(KARAT_HIJAU);
  warnaiTitik(badan, (p, w) => {
    const n = Math.sin(p.x * 9 / r + p.y * 5) * Math.cos(p.z * 8 / r - p.y * 7);
    if (n > 0.35) w.lerp(hijau, Math.min(0.75, (n - 0.35) * 1.6));
  });
  return [
    badan,
    olah(new CylinderGeometry(r * 0.9, r * 0.98, 0.02, 16), { warna: HITAM, ragam: 0, posisi: [0, 0.015, 0] }),
    ...[0.1, 0.42, 0.72].map((y) => olah(new TorusGeometry(r * [0.93, 0.7, 0.6][[0.1, 0.42, 0.72].indexOf(y)]!, r * 0.035, 4, 18).rotateX(Math.PI / 2), { warna: PERUNGGU_GELAP, posisi: [0, y * tinggi, 0] })),
    olah(new TorusGeometry(r * 0.2, r * 0.06, 5, 9), { warna: PERUNGGU_GELAP, posisi: [0, tinggi + r * 0.12, 0] }),
  ];
}

const pecahan = (r: number, tinggi: number): BufferGeometry[] => Array.from({ length: 7 }, (_, i) => {
  const s = (i / 7) * Math.PI * 2;
  return olah(new BoxGeometry(r * 0.52, tinggi * (0.22 + (i % 3) * 0.13), r * 0.08), { warna: i % 3 ? PERUNGGU : KARAT_HIJAU, goyang: r * 0.08, posisi: [Math.sin(s) * r * 0.86, tinggi * 0.1, Math.cos(s) * r * 0.86], putar: [0.12, s, (i % 2 ? 0.25 : -0.2)] });
});

/** Penjaga Lonceng: jubah tinggi dengan lonceng sebagai kepala. Bagian dalamnya kosong setelah loncengnya pecah. */
export class RupaPenjagaLonceng extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly utuh: Mesh;
  private readonly pecah: Mesh;
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];
  private goyang = 0;

  constructor() {
    super();
    this.badan.add(gabungBersama('penjaga:badan', () => [
      kain([[0.55, 0], [0.42, 0.4], [0.34, 0.9], [0.36, 1.3], [0.42, 1.55], [0.3, 1.74], [0.12, 1.82]], KAIN_GELAP, 10, 0.05, 0.9),
      kain([[0.47, 1.12], [0.5, 1.4], [0.36, 1.72], [0.14, 1.84]], KAIN, 10, 0.04, 0),
      ...Array.from({ length: 9 }, (_, i) => olah(new TorusGeometry(0.05, 0.014, 4, 7), { warna: 0x4c4a46, putar: [i % 2 ? 1.4 : 0, 0.3, 0], posisi: [0.24 - i * 0.055, 1.5 - Math.sin((i / 8) * Math.PI) * 0.42, -0.42] })),
    ], this.bahan));
    this.utuh = gabungBersama('penjaga:lonceng', () => [
      ...lonceng(0.42, 0.74),
      olah(new CylinderGeometry(0.02, 0.025, 0.42, 5), { warna: 0x2c2622, posisi: [0, 0.05, 0] }),
      olah(new IcosahedronGeometry(0.075, 1), { warna: 0x2c2622, posisi: [0, -0.17, 0] }),
    ], this.bahan);
    this.pecah = gabungBersama('penjaga:pecah', () => [
      ...pecahan(0.4, 0.7),
      olah(new CylinderGeometry(0.05, 0.08, 0.34, 6), { warna: LEBAM, goyang: 0.012, posisi: [0, 0.12, 0] }),
      olah(new IcosahedronGeometry(0.13, 1), { warna: 0x3a1512, goyang: 0.03, posisi: [0, 0.3, 0] }),
      olah(new IcosahedronGeometry(0.05, 0), { warna: TULANG, goyang: 0.01, posisi: [0.03, 0.4, -0.05] }),
    ], this.bahan);
    this.kepala.add(this.utuh, this.pecah);
    this.kepala.position.y = 1.84;
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan('penjaga:lengan', this.bahan, 1.35, 0.075, KAIN_GELAP, LEBAM);
      l.pangkal.position.set(s * 0.4, 1.62, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    this.grup.add(this.badan);
  }

  override kena(): void {
    super.kena();
    this.goyang = 1;
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const utuh = m.lapis > 0;
    this.utuh.visible = utuh;
    this.pecah.visible = !utuh;
    this.fase += dt * (0.7 + this.laju * 1.9);
    this.goyang = Math.max(0, this.goyang - dt * 1.3);
    const ayun = Math.min(1, this.laju / 2);
    const rapal = m.efek & EFEK.merapal ? 1 : 0;
    const { siap, hentak } = this.pukulan(m, dt);
    const cepat = Math.min(1, dt * 10);
    this.badan.position.y = Math.abs(Math.sin(this.fase)) * 0.05 * ayun;
    this.badan.rotation.x += (-0.08 - ayun * 0.08 + siap * 0.2 - hentak * 0.4 - this.badan.rotation.x) * cepat;
    this.kepala.rotation.z = Math.sin(this.fase) * 0.13 * ayun + Math.sin(waktu * 15) * 0.16 * this.goyang ** 2 + (rapal ? Math.sin(waktu * 8.5) * 0.42 : 0);
    this.kepala.rotation.x = rapal ? 0 : -0.14 + Math.sin(waktu * 0.8) * 0.05;
    this.tangan.forEach((l, i) => {
      const s = i ? 1 : -1;
      const naik = rapal ? 2.75 : 0.2 + Math.sin(this.fase + i * Math.PI) * 0.35 * ayun + (i ? siap * 2.7 + hentak * 1.1 : siap * 0.5);
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat;
      l.pangkal.rotation.z += (s * (rapal ? 0.32 : 0.16) - l.pangkal.rotation.z) * cepat;
      l.tengah.rotation.x += ((rapal ? 0.5 : 0.35 + siap * 0.5) - l.tengah.rotation.x) * cepat;
    });
  }
}

/** Kepala Biara: abas setinggi empat meter dengan mitra patah dan lilin yang menetes di bahunya. */
export class RupaKepalaBiara extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly tudung: Mesh;
  private readonly wajah = new Group();
  private readonly nyala: Mesh;
  private readonly mata: Mesh;
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];
  private bangun = 0;
  private lutut = 0;

  constructor(kunci = 'abas', sisa = false) {
    super();
    this.badan.add(gabungBersama(`${kunci}:badan`, () => {
      const emas = 0x6b5428;
      const g = [
        kain([[0.98, 0], [0.8, 0.45], [0.62, 1.1], [0.56, 1.7], [0.66, 2.2], [0.72, 2.5], [0.5, 2.8], [0.2, 2.95]], 0x37292a, 14, 0.06, 1.3),
        // Jubah luar yang terbuka di depan.
        olah(new LatheGeometry([[1.02, 0.05], [0.86, 0.5], [0.7, 1.15], [0.66, 1.75], [0.76, 2.25], [0.8, 2.52], [0.55, 2.86]].map(([r, y]) => new Vector2(r!, y!)), 13, 0.55, Math.PI * 2 - 1.1).rotateY(Math.PI), { warna: KAIN_GELAP, goyang: 0.05, ragam: 0.35 }),
        // Stola bersulam yang menggantung di dada.
        ...[-1, 1].flatMap((s) => [
          olah(new BoxGeometry(0.2, 1.7, 0.05, 1, 5), { warna: 0x5d2420, goyang: 0.02, posisi: [s * 0.24, 1.75, -0.66], putar: [-0.05, 0, s * -0.03] }),
          ...[1.1, 1.6, 2.1].map((y) => olah(new BoxGeometry(0.11, 0.11, 0.03), { warna: emas, putar: [0, 0, 0.78], posisi: [s * 0.24, y, -0.7] })),
        ]),
        olah(new BoxGeometry(0.06, 0.4, 0.04), { warna: emas, posisi: [0, 2.05, -0.74] }),
        olah(new BoxGeometry(0.24, 0.06, 0.04), { warna: emas, posisi: [0, 2.13, -0.74] }),
      ];
      // Lilin menetes di kedua bahu.
      for (const [x, z, t] of LILIN_BAHU) {
        const y = 2.78 - Math.abs(x) * 0.42;
        g.push(olah(new CylinderGeometry(0.045, 0.065, t, 6).translate(0, t / 2, 0), { warna: LILIN, goyang: 0.012, posisi: [x, y, z] }));
        g.push(olah(akarLancip([[x, y + 0.02, z], [x * 1.12, y - 0.2, z * 1.3], [x * 1.16, y - 0.45, z * 1.5]], 0.035, 0.012, 5, 4), { warna: LILIN, goyang: 0.006 }));
      }
      return g;
    }, this.bahan));
    this.nyala = gabungBersama('abas:nyala', () => LILIN_BAHU.map(([x, z, t]) => olah(new ConeGeometry(0.03, 0.13, 5).translate(0, 0.07, 0), { warna: 0xffffff, ragam: 0, posisi: [x, 2.78 - Math.abs(x) * 0.42 + t, z] })), NYALA);
    this.nyala.castShadow = false;
    this.badan.add(this.nyala);

    this.tudung = gabungBersama(`${kunci}:tudung`, () => tudung(0.4, 0.2, 0.02, KAIN_GELAP), this.bahan);
    this.wajah.add(gabungBersama(`${kunci}:wajah`, () => [
      // Kulitnya kendur seperti kertas basah, mulutnya terbuka sampai ke dada.
      olah(new IcosahedronGeometry(0.3, 2), { warna: LEBAM, goyang: 0.018, ragam: 0.2, skala: [0.82, 1.2, 0.85], posisi: [0, 0.2, 0] }),
      olah(new IcosahedronGeometry(0.13, 2), { warna: HITAM, ragam: 0, skala: [0.8, 2.1, 0.5], posisi: [0, -0.04, -0.2] }),
      ...[-0.1, 0.1].map((x) => olah(new IcosahedronGeometry(0.07, 1), { warna: HITAM, ragam: 0, skala: [1, 1.2, 0.6], posisi: [x, 0.3, -0.2] })),
      ...[-0.07, -0.023, 0.023, 0.07].flatMap((x) => [
        olah(new ConeGeometry(0.016, 0.09, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x, 0.17, -0.25] }),
        olah(new ConeGeometry(0.016, 0.08, 4), { warna: TULANG, posisi: [x, -0.24, -0.21] }),
      ]),
      olah(new CylinderGeometry(0.12, 0.17, 0.4, 7), { warna: LEBAM_GELAP, goyang: 0.02, posisi: [0, -0.2, 0.06] }),
    ], this.bahan));
    this.mata = gabungBersama('abas:mata', () => [-0.1, 0.1].map((x) => olah(new IcosahedronGeometry(0.03, 1), { warna: 0xffffff, ragam: 0, posisi: [x, 0.3, -0.245] })), MATA_AIR);
    const mitra = gabungBersama(`${kunci}:mitra`, () => [
      ...[-1, 1].map((s) => olah(new ConeGeometry(0.34, sisa ? 0.45 : 0.95, 4, 2), { warna: s < 0 ? 0x6e5f49 : 0x57492f, goyang: 0.03, ragam: 0.3, skala: [1, 1, 0.28], putar: [0, 0, sisa ? 0.3 : 0], posisi: [0, (sisa ? 0.24 : 0.48) + 0.42, s * 0.14] })),
      olah(new CylinderGeometry(0.33, 0.33, 0.13, 10, 1, true), { warna: 0x6b5428, goyang: 0.012, posisi: [0, 0.44, 0] }),
      ...(sisa ? [] : [olah(new BoxGeometry(0.05, 0.5, 0.03), { warna: 0x6b5428, posisi: [0, 0.85, -0.24], putar: [0.12, 0, 0] })]),
    ], this.bahan);
    this.kepala.add(this.wajah, this.mata, this.tudung, mitra);
    this.kepala.position.set(0, 2.98, -0.12);
    this.badan.add(this.kepala);
    for (const s of [-1, 1]) {
      const l = lengan(`${kunci}:lengan`, this.bahan, 2, 0.12, KAIN_GELAP, LEBAM);
      l.pangkal.position.set(s * 0.72, 2.48, 0);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    this.grup.add(this.badan);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const tidur = !!(m.efek & EFEK.tidur);
    const terbuka = !!(m.efek & EFEK.faseDua);
    const doa = m.efek & EFEK.merapal ? 1 : 0;
    const terjang = !!(m.efek & EFEK.menerjang);
    this.bangun += ((tidur ? 0 : 1) - this.bangun) * Math.min(1, dt * 1.3);
    this.lutut += (doa - this.lutut) * Math.min(1, dt * 4);
    this.fase += dt * (0.6 + this.laju * 1.5);
    const ayun = Math.min(1, this.laju / 2);
    const { siap, hentak } = this.pukulan(m, dt);
    const cepat = Math.min(1, dt * 9);
    // Tudungnya tersingkap di fase kedua dan memperlihatkan wajahnya.
    this.tudung.rotation.x += ((terbuka ? 1.15 : 0) - this.tudung.rotation.x) * Math.min(1, dt * 3);
    this.tudung.position.set(0, terbuka ? -0.12 : 0, terbuka ? 0.24 : 0);
    this.mata.visible = !tidur;
    this.nyala.visible = !tidur && !doa;
    this.nyala.scale.y = 1 + Math.sin(waktu * 11) * 0.02;

    this.badan.position.y = Math.sin(this.fase) * 0.05 - (1 - this.bangun) * 0.9 - this.lutut * 0.85;
    this.badan.scale.y = 1 - this.lutut * 0.1;
    const condong = terjang ? -0.65 : -0.07 - ayun * 0.05 + siap * 0.18 - hentak * 0.42 - (1 - this.bangun) * 0.2 - this.lutut * 0.12;
    this.badan.rotation.x += (condong - this.badan.rotation.x) * cepat;
    this.badan.rotation.z = Math.sin(this.fase * 0.5) * 0.03;
    this.kepala.rotation.x += (((1 - this.bangun) * -0.6 - this.lutut * 0.55 + siap * 0.2) - this.kepala.rotation.x) * cepat;
    this.kepala.rotation.z = terbuka ? Math.sin(waktu * 7) * 0.07 : Math.sin(waktu * 0.6) * 0.06;
    this.tangan.forEach((l, i) => {
      const s = i ? 1 : -1;
      const dada = Math.max(this.lutut, 1 - this.bangun);
      const depan = dada > 0.3 ? 1.05 : terjang ? 1.75 : 0.15 + Math.sin(this.fase + i * Math.PI) * 0.22 * ayun + siap * (i ? 2.75 : 1.4) + hentak * 1.2;
      l.pangkal.rotation.x += (depan - l.pangkal.rotation.x) * cepat;
      l.pangkal.rotation.z += (s * (dada > 0.3 ? -0.3 : 0.17) - l.pangkal.rotation.z) * cepat;
      l.tengah.rotation.x += ((dada > 0.3 ? 1.35 : 0.4 + siap * 0.45) - l.tengah.rotation.x) * cepat;
    });
  }
}
const LILIN_BAHU = [[-0.62, 0.05, 0.22], [-0.46, -0.24, 0.3], [-0.5, 0.26, 0.16], [0.6, 0, 0.27], [0.45, -0.25, 0.18], [0.52, 0.24, 0.32]] as const;

/** Sisa Kepala Biara: bayangannya yang lebih kecil, mitranya sudah remuk. */
export class RupaSisaKepalaBiara extends RupaKepalaBiara {
  constructor() {
    super('sisaAbas', true);
    this.grup.scale.setScalar(0.76);
  }
}

/** Lonceng Berjalan: lonceng menara yang ditopang puluhan kaki biarawan di dalamnya. */
export class RupaLoncengBerjalan extends RupaMonster {
  private readonly badan = new Group();
  private readonly utuh: Mesh;
  private readonly pecah: Mesh;
  private readonly kaki: Group[] = [];
  private readonly lidah: Mesh;
  private readonly lengan: { pangkal: Group; tengah: Group }[] = [];
  private goyang = 0;

  constructor() {
    super();
    this.utuh = gabungBersama('loncengJalan:utuh', () => [
      ...lonceng(1.12, 2.2),
      // Wajah orang yang berteriak tercetak di perunggunya.
      ...[-0.5, 0.05, 0.62].flatMap((s, i) => {
        const r = 0.84;
        const y = 0.95 + (i % 2) * 0.38;
        const [x, z] = [Math.sin(s) * r, -Math.cos(s) * r];
        return [
          olah(new IcosahedronGeometry(0.2, 1), { warna: 0x8d713c, goyang: 0.015, skala: [0.85, 1.25, 0.6], putar: [0, -s, 0], posisi: [x, y, z] }),
          olah(new IcosahedronGeometry(0.07, 1), { warna: HITAM, ragam: 0, skala: [0.9, 1.7, 0.5], putar: [0, -s, 0], posisi: [x * 1.13, y - 0.09, z * 1.13] }),
          ...[-0.07, 0.07].map((e) => olah(new IcosahedronGeometry(0.03, 0), { warna: HITAM, ragam: 0, posisi: [x * 1.12 + Math.cos(s) * e, y + 0.07, z * 1.12 + Math.sin(s) * e] })),
        ];
      }),
    ], this.bahan);
    this.pecah = gabungBersama('loncengJalan:pecah', () => [
      ...pecahan(1.05, 1.5),
      ...Array.from({ length: 6 }, (_, i) => {
        const s = (i / 6) * Math.PI * 2;
        return olah(akarLancip([[Math.cos(s) * 0.45, 0, Math.sin(s) * 0.45], [Math.cos(s + 0.6) * 0.5, 0.6, Math.sin(s + 0.6) * 0.45], [Math.cos(s + 1.4) * 0.2, 1.15 + (i % 2) * 0.3, Math.sin(s + 1.4) * 0.2]], 0.24, 0.1, 7, 6), { warna: i % 2 ? LEBAM : LEBAM_GELAP, goyang: 0.03, ragam: 0.25 });
      }),
      ...[[0.05, 1.5, -0.12], [-0.3, 1.15, -0.3], [0.34, 1.0, -0.26]].flatMap(([x, y, z]) => [
        olah(new IcosahedronGeometry(0.17, 1), { warna: LEBAM, goyang: 0.02, skala: [0.85, 1.15, 0.9], posisi: [x!, y!, z!] }),
        olah(new IcosahedronGeometry(0.06, 1), { warna: HITAM, ragam: 0, skala: [1, 1.6, 0.5], posisi: [x!, y! - 0.06, z! - 0.15] }),
      ]),
    ], this.bahan);
    this.lidah = gabungBersama('loncengJalan:lidah', () => [
      olah(new CylinderGeometry(0.05, 0.07, 1, 6).translate(0, -0.5, 0), { warna: 0x5d2a26, goyang: 0.02 }),
      olah(new IcosahedronGeometry(0.24, 1), { warna: 0x6e302b, goyang: 0.03, skala: [1, 1.2, 1], posisi: [0, -1.05, 0] }),
    ], this.bahan);
    this.lidah.position.y = 0.9;
    this.badan.add(this.utuh, this.pecah, this.lidah);
    this.badan.position.y = 1.15;
    for (let i = 0; i < 10; i++) {
      const g = new Group();
      const s = (i / 10) * Math.PI * 2;
      const r = i % 2 ? 0.72 : 0.5;
      g.add(gabungBersama(`loncengJalan:kaki${i % 2}`, () => [
        olah(akarLancip([[0, 0, 0], [0.03, -0.5, -0.1], [0, -1.05, 0.02]], 0.1, 0.055, 6, 6), { warna: i % 2 ? LEBAM : LEBAM_GELAP, goyang: 0.015, ragam: 0.25 }),
        olah(new BoxGeometry(0.11, 0.07, 0.27), { warna: LEBAM_GELAP, goyang: 0.012, posisi: [0, -1.08, -0.07] }),
      ], this.bahan));
      g.position.set(Math.cos(s) * r, 1.15, Math.sin(s) * r);
      this.kaki.push(g);
      this.grup.add(g);
    }
    for (const s of [-1, 1]) {
      const l = lengan('loncengJalan:lengan', this.bahan, 1.9, 0.12, LEBAM_GELAP, LEBAM);
      l.pangkal.position.set(s * 0.85, 0.55, -0.35);
      this.lengan.push(l);
      this.badan.add(l.pangkal);
    }
    this.grup.add(this.badan);
  }

  override kena(): void {
    super.kena();
    this.goyang = 1;
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const utuh = m.lapis > 0;
    this.utuh.visible = this.lidah.visible = utuh;
    this.pecah.visible = !utuh;
    this.goyang = Math.max(0, this.goyang - dt * 1.2);
    this.fase += dt * (0.8 + this.laju * 2.6);
    const ayun = Math.min(1, this.laju / 1.5);
    const rapal = m.efek & EFEK.merapal ? 1 : 0;
    const tidur = m.efek & EFEK.tidur ? 1 : 0;
    const { siap, hentak } = this.pukulan(m, dt);
    const dentang = rapal ? Math.sin(waktu * 7) * 0.3 : Math.sin(this.fase) * 0.08 * ayun + Math.sin(waktu * 14) * 0.08 * this.goyang ** 2;
    this.badan.rotation.z = dentang;
    this.badan.rotation.x += (siap * 0.2 - hentak * 0.5 - this.badan.rotation.x) * Math.min(1, dt * 11);
    this.badan.position.y = 1.15 + Math.abs(Math.sin(this.fase)) * 0.07 * ayun - tidur * 0.5 - hentak * 0.2;
    this.lidah.rotation.z = -dentang * 2.4;
    this.kaki.forEach((k, i) => {
      const f = Math.sin(this.fase * 1.3 + i * 1.9);
      k.rotation.x = f * 0.45 * ayun;
      k.position.y = 1.15 + Math.max(0, f) * 0.1 * ayun - tidur * 0.5;
    });
    this.lengan.forEach((l, i) => {
      const s = i ? 1 : -1;
      l.pangkal.visible = !tidur;
      const naik = 0.5 + Math.sin(this.fase + i * 3) * 0.3 * ayun + siap * 2.1 + hentak * 0.6;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * Math.min(1, dt * 11);
      l.pangkal.rotation.z = s * 0.35;
      l.tengah.rotation.x = 0.5 + siap * 0.4;
    });
  }
}
