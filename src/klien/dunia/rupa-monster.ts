import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  MeshLambertMaterial,
  Vector2,
} from 'three';
import type { PotretMonster } from '../jaringan/simulasi';
import { gabung, olah, warnaiTitik } from './bentuk';

const KULIT = 0x777a70;
const KULIT_GELAP = 0x454039;
const DAGING = 0x4d1712;
const TULANG = 0xa8a390;

const BAHAN_TELINGA = new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide });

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

function anggotaBadan(atas: number, bawah: number, tebal: number, ujung: BufferGeometry[]): Anggota {
  const pangkal = new Group();
  const tengah = new Group();
  pangkal.add(
    gabung([
      olah(new CylinderGeometry(tebal * 0.7, tebal, atas, 6, 2).translate(0, -atas / 2, 0), { warna: KULIT, goyang: tebal * 0.22, ragam: 0.28 }),
      olah(new IcosahedronGeometry(tebal * 1.05, 0), { warna: KULIT_GELAP, goyang: 0.01 }),
    ]),
  );
  tengah.add(
    gabung([
      olah(new IcosahedronGeometry(tebal * 0.95, 0), { warna: TULANG, goyang: 0.008 }),
      olah(new CylinderGeometry(tebal * 0.45, tebal * 0.72, bawah, 6, 2).translate(0, -bawah / 2, 0), { warna: KULIT_GELAP, goyang: tebal * 0.2, ragam: 0.28 }),
      ...ujung,
    ]),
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
export class RupaMonster {
  readonly grup = new Group();
  private readonly tubuh = new Group();
  private readonly dada = new Group();
  private readonly kepala = new Group();
  private readonly telinga: Group[] = [];
  private readonly lengan: Anggota[] = [];
  private readonly kaki: Anggota[] = [];
  private fase = 0;
  private buka = 0;
  private laju = 0;
  private sentak = 0;

  constructor() {
    const profil = [[0.13, 0], [0.17, 0.12], [0.12, 0.3], [0.19, 0.55], [0.27, 0.78], [0.2, 0.95], [0.08, 1.02]].map(([r, y]) => new Vector2(r, y));
    const badan: BufferGeometry[] = [olah(new LatheGeometry(profil, 8), { warna: KULIT, goyang: 0.035, ragam: 0.3, skala: [1.1, 1, 0.8] })];
    for (let i = 0; i < 5; i++) {
      for (const s of [-1, 1]) {
        badan.push(olah(new BoxGeometry(0.2, 0.025, 0.03), { warna: TULANG, goyang: 0.008, posisi: [s * 0.1, 0.48 + i * 0.085, -0.19 - i * 0.008], putar: [0, s * 0.5, s * -0.22] }));
      }
      badan.push(olah(new ConeGeometry(0.035, 0.12, 4), { warna: TULANG, posisi: [0, 0.3 + i * 0.15, 0.19 + i * 0.012], putar: [1.2, 0, 0] }));
    }
    badan.push(olah(new BoxGeometry(0.13, 0.16, 0.03), { warna: DAGING, goyang: 0.02, posisi: [0.09, 0.36, -0.12] }));
    this.dada.add(gabung(badan));
    this.dada.rotation.x = -0.42;

    this.kepala.add(
      gabung([
        olah(new CylinderGeometry(0.07, 0.1, 0.34, 6), { warna: KULIT_GELAP, goyang: 0.012, posisi: [0, -0.12, 0.05], putar: [-0.3, 0, 0] }),
        olah(new IcosahedronGeometry(0.17, 1), { warna: KULIT, goyang: 0.018, skala: [0.85, 1.25, 1], posisi: [0, 0.12, 0] }),
        olah(new BoxGeometry(0.15, 0.2, 0.06), { warna: 0x120505, goyang: 0.012, posisi: [0, 0, -0.15] }),
        ...[-0.05, -0.017, 0.017, 0.05].flatMap((x) => [
          olah(new ConeGeometry(0.014, 0.07, 4).rotateX(Math.PI), { warna: TULANG, posisi: [x, 0.07, -0.185] }),
          olah(new ConeGeometry(0.014, 0.06, 4), { warna: TULANG, posisi: [x, -0.07, -0.18] }),
        ]),
      ]),
    );
    this.kepala.position.set(0, 1.1, -0.04);
    for (const s of [-1, 1]) {
      const g = new Group();
      const daun = gabung([daunTelinga()], BAHAN_TELINGA);
      daun.position.set(0.3, 0.1, 0);
      const sisi = new Group();
      sisi.add(daun);
      sisi.scale.x = s;
      g.add(sisi);
      g.position.set(s * 0.07, 0.16, 0);
      this.telinga.push(g);
      this.kepala.add(g);
      const l = anggotaBadan(0.66, 0.74, 0.062, cakar(-0.74));
      l.pangkal.position.set(s * 0.3, 0.86, 0);
      this.lengan.push(l);
      this.dada.add(l.pangkal);
      const k = anggotaBadan(0.6, 0.62, 0.08, [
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

  gerak(m: PotretMonster, lantai: number, waktu: number, dt: number): void {
    this.grup.position.set(m.x, lantai, m.z);
    this.grup.rotation.y = m.arah;
    this.laju += (m.laju - this.laju) * Math.min(1, dt * 8);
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
