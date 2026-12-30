import { AdditiveBlending, type BufferAttribute, type BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, type Mesh, type MeshBasicMaterial, type MeshLambertMaterial, Sprite, SpriteMaterial, TubeGeometry, Vector3 } from 'three';
import { dataMonster } from '../../data/monster';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { BAHAN_DASAR, gabungBersama, olah, teksturPendar } from './bentuk';
import { beriPermukaan } from './permukaan';

export const KULIT = 0x777a70;
export const KULIT_GELAP = 0x454039;
export const DAGING = 0x4d1712;
export const TULANG = 0xa8a390;

/** Letak lintah di punggung pemain, dari lantai. */
const TINGGI_PUNGGUNG = 0.85;
const LAMA_KILAT = 0.16;
const LAMA_MATI = 1.6;

/** Tekstur di badan monster lebih rapat daripada di tembok. */
const RAPAT_KULIT = 2.6;
const bahanPendarMata = new Map<number, SpriteMaterial>();
/** Pendaran redup di sekitar mata. Warnanya mengikuti bahan matanya. */
function pendarMata(mata: Mesh): Sprite {
  const warna = (mata.material as MeshBasicMaterial).color.getHex();
  let b = bahanPendarMata.get(warna);
  if (!b) bahanPendarMata.set(warna, (b = new SpriteMaterial({ map: teksturPendar(), color: warna, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false })));
  const s = new Sprite(b);
  mata.geometry.computeBoundingBox();
  const kotak = mata.geometry.boundingBox!;
  kotak.getCenter(s.position);
  // Sedikit di depan muka, supaya tidak tertanam di tengkoraknya.
  s.position.z -= 0.06;
  s.scale.setScalar(Math.max(0.16, (kotak.max.x - kotak.min.x) * 1.7));
  return s;
}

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
  /** Jari-jari bulatan gelap di bawahnya. */
  lebarKaki = 0.5;
  /** Benda mati tidak mengeluarkan darah. */
  readonly berdarah: boolean = true;
  protected readonly bahan = beriPermukaan(BAHAN_DASAR.clone(), RAPAT_KULIT, true, 0.12, 1.15, true);
  protected laju = 0;
  protected fase = Math.random() * 6;
  private kilat = 0;
  private hentak = 0;
  private gerakanLalu = 0;
  private mati = 0;
  private nadi: Sprite | null = null;
  private bermata = false;

  /** Menggerakkan bagian tubuh. `pukul` 0 sampai 1 selama ancang-ancang serangan. */
  protected abstract animasi(m: PotretMonster, waktu: number, dt: number): void;

  /** Kemajuan ancang-ancang, dan hentakan singkat tepat saat pukulannya mendarat. Keduanya 0 sampai 1. */
  protected pukulan(m: PotretMonster, dt: number): { siap: number; hentak: number } {
    const g = m.gerakan ? dataMonster(m.jenis).gerakan[m.gerakan - 1] : undefined;
    this.hentak = this.gerakanLalu && !m.gerakan && !(m.efek & EFEK.merapal) ? 1 : Math.max(0, this.hentak - dt * 3.2);
    this.gerakanLalu = g?.jenis === 'pukul' ? m.gerakan : 0;
    return { siap: g && g.jenis === 'pukul' ? 1 - Math.min(1, m.ancang / g.ancang) ** 2 : 0, hentak: this.hentak };
  }

  gerak(m: PotretMonster, lantai: number, waktu: number, dt: number): void {
    if (!this.bermata) this.pasangMata();
    const beku = !!(m.efek & (EFEK.beku | EFEK.oleng));
    this.lebarKaki = 0.3 + dataMonster(m.jenis).tinggi * 0.26;
    this.grup.position.set(m.x, lantai + (m.efek & EFEK.menempel ? TINGGI_PUNGGUNG : 0), m.z);
    this.grup.rotation.y = m.arah;
    this.laju += (m.laju - this.laju) * Math.min(1, dt * 8);
    this.grup.rotation.z += ((m.efek & EFEK.oleng ? 0.22 : 0) - this.grup.rotation.z) * Math.min(1, dt * 9);
    if (!beku) this.animasi(m, waktu, dt);
    this.kilat = Math.max(0, this.kilat - dt);
    const e = this.bahan.emissive;
    if (this.kilat > 0) e.setRGB(0.55, 0.42, 0.3).multiplyScalar(this.kilat / LAMA_KILAT);
    else if (m.efek & EFEK.beku) e.setHex(0x1d3f5c);
    else if (m.efek & EFEK.bakar) e.setHex(0x6a2a08).multiplyScalar(0.7 + 0.3 * Math.sin(waktu * 21));
    else if (m.efek & EFEK.dikuatkan) e.setHex(0x3a1804).multiplyScalar(0.75 + 0.25 * Math.sin(waktu * 5));
    else if (m.efek & EFEK.lambat) e.setHex(0x0c1f2e);
    else if (m.efek & EFEK.darah) e.setHex(0x2c0503);
    else e.setHex(0);
  }

  /** Mata yang terpisah dari kepalanya berpendar dalam gelap. */
  private pasangMata(): void {
    this.bermata = true;
    const mata: Mesh[] = [];
    this.grup.traverse((o) => o.name.endsWith(':mata') && mata.push(o as Mesh));
    for (const m of mata) m.add(pendarMata(m));
  }

  /** Denyut Nadi: menandai musuh yang berdarah, juga di balik dinding. */
  aturNadi(tampil: boolean, tinggi: number, waktu: number): void {
    if (tampil && !this.nadi) this.grup.add((this.nadi = nadi()));
    if (!this.nadi) return;
    this.nadi.visible = tampil;
    this.nadi.position.y = tinggi * 0.6;
    this.nadi.scale.setScalar(0.9 + 0.35 * Math.max(0, Math.sin(waktu * 6.5)) ** 3);
  }

  /** Menjadi bayangan hitam, untuk cutscene. */
  gelapkan(): void {
    this.bahan.color.setHex(0);
    this.bahan.fog = false;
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

export interface Anggota {
  pangkal: Group;
  tengah: Group;
}

export function anggotaBadan(kunci: string, bahan: MeshLambertMaterial, atas: number, bawah: number, tebal: number, ujung: () => BufferGeometry[]): Anggota {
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

export function cakar(y: number): BufferGeometry[] {
  return [-0.07, -0.02, 0.03, 0.08].flatMap((x, i) => [
    olah(new CylinderGeometry(0.014, 0.02, 0.2, 4), { warna: KULIT_GELAP, posisi: [x, y - 0.1, 0], putar: [0.1, 0, x * 2] }),
    olah(new ConeGeometry(0.018, 0.17 + (i % 2) * 0.04, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x * 1.5, y - 0.27, -0.02], putar: [0.25, 0, x * 2] }),
  ]);
}

/** Akar atau dahan yang meruncing sepanjang jalurnya. */
export function akarLancip(jalur: readonly (readonly [number, number, number])[], pangkal: number, ujung: number, ruas = 8, sisi = 5): BufferGeometry {
  const kurva = new CatmullRomCurve3(jalur.map((t) => new Vector3(...t)));
  const g = new TubeGeometry(kurva, ruas, 1, sisi);
  const p = g.getAttribute('position');
  const [t, pusat] = [new Vector3(), new Vector3()];
  for (let i = 0; i < p.count; i++) {
    const s = Math.floor(i / (sisi + 1)) / ruas;
    kurva.getPointAt(s, pusat);
    t.fromBufferAttribute(p as BufferAttribute, i).sub(pusat).multiplyScalar(pangkal + (ujung - pangkal) * s).add(pusat);
    p.setXYZ(i, t.x, t.y, t.z);
  }
  return g;
}
