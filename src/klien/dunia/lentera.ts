import { AdditiveBlending, CircleGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, type BufferGeometry } from 'three';
import { gabung, gabungBersama, olah, warnaiTitik } from './bentuk';
import { Api } from './rupa-ruangan';
import { halus } from './tubuh-manusia';

const BESI = 0x3a332d;
const KUNINGAN = 0x8a6c3a;
const LILIN = 0xd8c9a0;
/** Tinggi pegangan kawat dari dasar lentera, tempat lentera tergantung. */
export const GANTUNG = 0.352;
/** Letak sumbu lilin dari dasar lentera. */
const SUMBU = 0.098;

const putaran = (titik: readonly (readonly [number, number])[], sisi: number) => new LatheGeometry(titik.map(([r, y]) => new Vector2(r, y)), sisi);

/** Lidah api membulat di bawah dan meruncing di atas. */
const lidahApi = (r: number, t: number, bawah: number, tengah: number, atas: number): BufferGeometry =>
  warnaiTitik(olah(putaran([[0, 0], [r * 0.7, t * 0.1], [r, t * 0.28], [r * 0.72, t * 0.52], [r * 0.3, t * 0.78], [0, t]], 6), { warna: 0xffffff, ragam: 0 }), (p, w) => {
    const n = p.y / t;
    w.set(n < 0.12 ? bawah : n < 0.6 ? tengah : atas);
  });

/** Kaca bening yang menangkap cahaya apinya. Dua sisinya memantul lebih terang. */
const kaca = (sisi: number) => warnaiTitik(olah(putaran([[0.05, 0.046], [0.0605, 0.075], [0.0615, 0.13], [0.05, 0.196]], sisi), { warna: 0xffffff, ragam: 0 }), (p, w) => {
  const s = Math.atan2(p.z, p.x);
  const pantul = Math.max(0, 1 - Math.abs(Math.sin(s * 1 + 0.6)) * 3.2);
  w.setRGB(1, 0.66, 0.3).multiplyScalar(0.03 + 0.05 * Math.max(0, 1 - Math.abs(p.y - 0.12) / 0.08) + 0.16 * pantul);
});
const BAHAN_KACA = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true });
const BAHAN_NYALA = new MeshBasicMaterial({ vertexColors: true, fog: false });

/** Bentuk sederhana untuk pemain yang jauh. */
export const lenteraJauh = (): BufferGeometry[] => [
  halus(putaran([[0.072, 0], [0.064, 0.05], [0, 0.04]], 6), { warna: BESI }, 0.6),
  halus(putaran([[0.05, 0.19], [0.084, 0.205], [0.032, 0.243], [0, 0.286]], 6), { warna: BESI }, 0.6),
  olah(new CylinderGeometry(0.0195, 0.021, 0.055, 4, 1, true), { warna: LILIN, posisi: [0, 0.0615, 0] }),
  olah(new CylinderGeometry(0.066, 0.066, 0.15, 3, 1, true), { warna: BESI, skala: [0.06, 1, 1], posisi: [0, 0.12, 0] }),
];

export function rangka(rinci: boolean): BufferGeometry[] {
  const sisi = rinci ? 11 : 8;
  const g = [
    // Alas bertingkat dengan bibir untuk menampung lelehan.
    halus(putaran([[0.062, 0], [0.072, 0.006], [0.073, 0.02], [0.062, 0.028], [0.06, 0.042], [0.066, 0.047], [0.052, 0.05], [0, 0.036]], sisi), { warna: BESI }, 0.6),
    // Kerah, atap melengkung, cerobong, dan tudungnya.
    halus(putaran([[0.05, 0.19], [0.067, 0.193], [0.069, 0.202], [0.084, 0.205], [0.066, 0.219], [0.044, 0.23], [0.032, 0.243], [0.03, 0.262]], sisi), { warna: BESI }, 0.6),
    halus(putaran([[0.022, 0.262], [0.041, 0.264], [0.027, 0.278], [0, 0.286]], rinci ? 10 : 7), { warna: BESI }, 0.6),
    olah(new CylinderGeometry(0.0195, 0.021, 0.055, rinci ? 9 : 6), { warna: LILIN, goyang: 0.0012, ragam: 0.06, posisi: [0, 0.0615, 0] }),
  ];
  const tiang = rinci ? 6 : 4;
  for (let i = 0; i < tiang; i++) {
    const s = ((i + 0.5) / tiang) * Math.PI * 2;
    g.push(olah(new CylinderGeometry(0.0032, 0.0032, 0.15, 4, 1, true), { warna: BESI, posisi: [Math.cos(s) * 0.0665, 0.12, Math.sin(s) * 0.0665] }));
  }
  // Pegangan kawat dari dua telinga di samping, dengan gagang kayu di puncaknya.
  const kawat = new CatmullRomCurve3([[-0.079, 0.206], [-0.09, 0.262], [-0.078, 0.318], [-0.048, GANTUNG], [0, GANTUNG], [0.048, GANTUNG], [0.078, 0.318], [0.09, 0.262], [0.079, 0.206]].map(([x, y]) => new Vector3(x, y, 0)));
  g.push(olah(new TubeGeometry(kawat, rinci ? 14 : 10, 0.003, 3), { warna: BESI, ragam: 0.1 }));
  if (!rinci) return g;
  g.push(
    halus(new CylinderGeometry(0.0105, 0.0105, 0.086, 7), { warna: 0x5a3f28, putar: [0, 0, Math.PI / 2], posisi: [0, GANTUNG, 0] }),
    // Kawat pelindung kaca.
    olah(new TorusGeometry(0.0665, 0.0022, 3, 10).rotateX(Math.PI / 2), { warna: BESI, posisi: [0, 0.122, 0] }),
    olah(new CylinderGeometry(0.0013, 0.0013, 0.014, 3), { warna: 0x17110c, posisi: [0.001, 0.094, 0] }),
  );
  for (const s of [-1, 1]) g.push(olah(new CylinderGeometry(0.009, 0.009, 0.007, 6), { warna: KUNINGAN, putar: [0, 0, Math.PI / 2], posisi: [s * 0.081, 0.208, 0] }));
  // Lubang udara di cerobong dan lelehan di lilinnya.
  for (let i = 0; i < 5; i++) {
    const s = (i / 5) * Math.PI * 2;
    g.push(olah(new CircleGeometry(0.0042, 5), { warna: 0x0c0907, putar: [0, s, 0], posisi: [Math.sin(s) * 0.0318, 0.253, Math.cos(s) * 0.0318] }));
    if (i < 3) g.push(olah(new CylinderGeometry(0.003, 0.0045, 0.02 + i * 0.009, 4, 1, true), { warna: 0xe6d9b4, posisi: [Math.cos(s + 0.4) * 0.0205, 0.079 - i * 0.0045, Math.sin(s + 0.4) * 0.0205] }));
  }
  return g;
}

export interface Lentera3d {
  grup: Group;
  rangka: Mesh;
  api: Api;
}

/** Lentera besi berisi lilin, tinggi 28 cm tanpa pegangannya. `rinci` untuk yang dipegang sendiri. */
export function lentera(rinci = false): Lentera3d {
  const grup = new Group();
  // Yang rinci dipanggang cahayanya oleh pemakainya, jadi bentuknya tidak dipakai bersama.
  const besi = rinci ? gabung(rangka(true)) : gabungBersama('lentera', () => rangka(false));
  const gelas = gabungBersama(`lentera:kaca:${rinci}`, () => [kaca(rinci ? 12 : 8)], BAHAN_KACA);
  besi.castShadow = gelas.castShadow = gelas.receiveShadow = false;
  gelas.renderOrder = 2;
  const api = new Api(0.6, [
    gabungBersama('lentera:api', () => [lidahApi(0.0115, 0.062, 0x9a5a2a, 0xffb648, 0xff8420)], BAHAN_NYALA),
    gabungBersama('lentera:inti', () => [lidahApi(0.0062, 0.036, 0xffd890, 0xfff3d0, 0xffe2a0)], BAHAN_NYALA),
  ]);
  api.nyala.position.y = SUMBU;
  for (const m of api.nyala.children) m.castShadow = m.receiveShadow = false;
  grup.add(besi, api.nyala, gelas);
  return { grup, rangka: besi, api };
}
