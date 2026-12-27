import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type Mesh,
} from 'three';
import { SENJATA, type IdSenjata, type JenisSenjata } from '../../data/senjata';
import { BAHAN_DASAR, gabungBersama, olah } from './bentuk';

interface Corak {
  logam: number;
  gagang: number;
  hias: number;
}

const CORAK: Record<IdSenjata, Corak> = {
  taringGerhana: { logam: 0x6d6a70, gagang: 0x2a1c18, hias: 0x8f2f24 },
  janjiAlgojo: { logam: 0x8d897c, gagang: 0x332a22, hias: 0x4a4038 },
  duaSumpah: { logam: 0x9a9a8c, gagang: 0x3a2f1e, hias: 0xb9954a },
  uratBangkai: { logam: 0x6e5a48, gagang: 0x4d2a22, hias: 0xa85a4a },
  mataPemburu: { logam: 0x4e4030, gagang: 0x2c2319, hias: 0xd9b45a },
  busurSunyi: { logam: 0x33343a, gagang: 0x1f2024, hias: 0x77757e },
  tongkatBara: { logam: 0x3a2a20, gagang: 0x241913, hias: 0xe8803a },
  tongkatBadai: { logam: 0x3d434c, gagang: 0x23272d, hias: 0x8fc4ea },
  tongkatNaskah: { logam: 0x4a3c2c, gagang: 0x2b2219, hias: 0xd8c79a },
  tongkatPerjanjian: { logam: 0x5b5648, gagang: 0x2a2620, hias: 0x9fc2a8 },
  gerbangBesi: { logam: 0x5a5a58, gagang: 0x2b2723, hias: 0x3a3a3a },
  penyesalan: { logam: 0x6f6350, gagang: 0x332719, hias: 0x8d6a3a },
  dindingDuri: { logam: 0x4c4a44, gagang: 0x2a211b, hias: 0x9a8f78 },
  kitabLuka: { logam: 0x5c1f1a, gagang: 0x2b1411, hias: 0xb5452f },
  kitabLilin: { logam: 0x5a4a28, gagang: 0x2c2416, hias: 0xf0ce6a },
  kitabRatapan: { logam: 0x2f3340, gagang: 0x1a1c24, hias: 0x8f8ab0 },
  pohonDuka: { logam: 0x8a6a34, gagang: 0x2f2419, hias: 0xb0803a },
  pohonFajar: { logam: 0xb9a05a, gagang: 0x3a2f1e, hias: 0xe8d08a },
  pohonBisu: { logam: 0x4d4b4a, gagang: 0x25211d, hias: 0x6d6864 },
};

const PERKAMEN = 0xcbb98c;

function pedang(c: Corak, id: IdSenjata): BufferGeometry[] {
  const lebar = id === 'janjiAlgojo' ? 0.085 : 0.055;
  const panjang = id === 'janjiAlgojo' ? 0.78 : 0.9;
  const g = [
    olah(new CylinderGeometry(0.018, 0.022, 0.2, 6), { warna: c.gagang, goyang: 0.003 }),
    olah(new IcosahedronGeometry(0.032, 0), { warna: c.hias, posisi: [0, -0.12, 0] }),
    olah(new BoxGeometry(0.24, 0.03, 0.045), { warna: c.hias, goyang: 0.004, posisi: [0, 0.11, 0] }),
  ];
  // Bilah belah ketupat: empat ruas yang mengecil supaya siluetnya hidup.
  for (let i = 0; i < 4; i++) {
    const l = lebar * (1 - i * 0.13);
    g.push(olah(new CylinderGeometry(l * 0.88, l, panjang / 4, 4).rotateY(Math.PI / 4), {
      warna: c.logam, ragam: 0.3, skala: [1, 1, 0.22], posisi: [0, 0.125 + (panjang / 4) * (i + 0.5), 0],
    }));
  }
  const ujung = lebar * 0.53;
  if (id === 'janjiAlgojo') g.push(olah(new BoxGeometry(ujung * 2, 0.02, 0.02), { warna: c.logam, posisi: [0, 0.125 + panjang, 0] }));
  else g.push(olah(new ConeGeometry(ujung, 0.12, 4).rotateY(Math.PI / 4), { warna: c.logam, skala: [1, 1, 0.22], posisi: [0, 0.185 + panjang, 0] }));
  if (id === 'taringGerhana') for (let i = 0; i < 3; i++) g.push(olah(new ConeGeometry(0.022, 0.09, 4), { warna: c.hias, putar: [0, 0, -1.1], posisi: [0.065, 0.3 + i * 0.2, 0] }));
  if (id === 'duaSumpah') g.push(olah(new BoxGeometry(0.012, panjang * 0.8, 0.03), { warna: c.hias, posisi: [0, 0.14 + panjang * 0.4, 0] }));
  return g;
}

/** Busur tegak: tali di sisi +z, anak panah menghadap -z. */
function busur(c: Corak, id: IdSenjata): BufferGeometry[] {
  const lengkung = new CatmullRomCurve3([[0.62, 0.17], [0.42, 0.03], [0.16, -0.045], [0, -0.03], [-0.16, -0.045], [-0.42, 0.03], [-0.62, 0.17]].map(([y, z]) => new Vector3(0, y, z)));
  const g = [
    olah(new TubeGeometry(lengkung, 16, 0.018, 5), { warna: c.logam, goyang: 0.004, ragam: 0.3 }),
    olah(new CylinderGeometry(0.026, 0.026, 0.17, 6), { warna: c.gagang, posisi: [0, 0, -0.03] }),
  ];
  for (const s of [-1, 1]) g.push(olah(new ConeGeometry(0.02, 0.1, 4), { warna: c.hias, putar: [s * 0.9, 0, 0], posisi: [0, s * 0.64, 0.2] }));
  if (id === 'mataPemburu') g.push(olah(new SphereGeometry(0.035, 7, 5), { warna: c.hias, posisi: [0, 0.14, -0.06] }), olah(new SphereGeometry(0.016, 5, 4), { warna: 0x0b0908, posisi: [0, 0.14, -0.09] }));
  if (id === 'uratBangkai') for (let i = 0; i < 4; i++) g.push(olah(new TorusGeometry(0.026, 0.008, 4, 7), { warna: c.hias, putar: [Math.PI / 2, 0, 0], posisi: [0, (i - 1.5) * 0.25, i % 3 ? -0.04 : 0.01] }));
  return g;
}

function tongkat(c: Corak, id: IdSenjata): BufferGeometry[] {
  const batang = new CatmullRomCurve3([[-0.75, 0, 0], [-0.3, 0.012, 0.01], [0.2, -0.012, 0], [0.66, 0.004, 0]].map(([y, x, z]) => new Vector3(x, y, z)));
  const g = [olah(new TubeGeometry(batang, 10, 0.021, 6), { warna: c.gagang, goyang: 0.006, ragam: 0.3 })];
  if (id === 'tongkatBara' || id === 'tongkatBadai') {
    for (let i = 0; i < 4; i++) {
      const s = (i / 4) * Math.PI * 2;
      g.push(olah(new ConeGeometry(0.018, 0.24, 4), { warna: c.logam, goyang: 0.004, putar: [Math.sin(s) * 0.35, 0, -Math.cos(s) * 0.35], posisi: [Math.cos(s) * 0.055, 0.73, Math.sin(s) * 0.055] }));
    }
    g.push(olah(new OctahedronGeometry(0.06, 0), { warna: c.hias, ragam: 0.35, skala: [0.8, 1.5, 0.8], posisi: [0, 0.76, 0] }));
  } else if (id === 'tongkatNaskah') {
    g.push(
      olah(new CylinderGeometry(0.035, 0.035, 0.3, 7), { warna: PERKAMEN, goyang: 0.004, putar: [0, 0, Math.PI / 2], posisi: [0, 0.68, 0] }),
      olah(new BoxGeometry(0.24, 0.22, 0.006), { warna: PERKAMEN, goyang: 0.008, posisi: [0, 0.55, -0.035] }),
      olah(new IcosahedronGeometry(0.03, 0), { warna: c.logam, posisi: [0.17, 0.68, 0] }),
      olah(new IcosahedronGeometry(0.03, 0), { warna: c.logam, posisi: [-0.17, 0.68, 0] }),
    );
  } else {
    g.push(
      olah(new TorusGeometry(0.12, 0.016, 5, 12), { warna: c.logam, goyang: 0.004, posisi: [0, 0.76, 0] }),
      olah(new TorusGeometry(0.075, 0.01, 4, 10), { warna: c.hias, putar: [0, 0.9, 0], posisi: [0, 0.76, 0] }),
      olah(new OctahedronGeometry(0.035, 0), { warna: c.hias, posisi: [0, 0.76, 0] }),
    );
  }
  return g;
}

function palu(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g = [
    olah(new CylinderGeometry(0.02, 0.024, 0.72, 6), { warna: c.gagang, goyang: 0.004, posisi: [0, 0.2, 0] }),
    olah(new BoxGeometry(0.13, 0.15, 0.26), { warna: c.logam, goyang: 0.012, posisi: [0, 0.58, 0] }),
    olah(new BoxGeometry(0.15, 0.17, 0.05), { warna: c.hias, goyang: 0.008, posisi: [0, 0.58, -0.12] }),
  ];
  if (id === 'dindingDuri') g.push(olah(new ConeGeometry(0.04, 0.16, 4), { warna: c.hias, putar: [Math.PI / 2, 0, 0], posisi: [0, 0.58, 0.2] }));
  return g;
}

/** Perisai menghadap -z. */
function perisai(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g = [
    olah(new BoxGeometry(0.52, 0.72, 0.05, 3, 3, 1), { warna: c.logam, goyang: 0.014, ragam: 0.28 }),
    olah(new ConeGeometry(0.26, 0.26, 4).rotateY(Math.PI / 4).rotateX(Math.PI), { warna: c.logam, skala: [1.4, 1, 0.13], posisi: [0, -0.48, 0] }),
    olah(new BoxGeometry(0.56, 0.05, 0.07), { warna: c.hias, goyang: 0.006, posisi: [0, 0.36, 0] }),
    olah(new BoxGeometry(0.05, 0.76, 0.07), { warna: c.hias, goyang: 0.006 }),
    olah(new IcosahedronGeometry(0.075, 0), { warna: c.hias, posisi: [0, 0.02, -0.05] }),
  ];
  if (id === 'gerbangBesi') for (const x of [-0.17, 0.17]) g.push(olah(new BoxGeometry(0.03, 0.76, 0.07), { warna: c.hias, posisi: [x, 0, 0] }));
  if (id === 'dindingDuri') {
    for (const [x, y] of [[-0.18, 0.2], [0.18, 0.2], [-0.18, -0.16], [0.18, -0.16], [0, -0.32]] as const) {
      g.push(olah(new ConeGeometry(0.028, 0.15, 4), { warna: c.hias, putar: [-Math.PI / 2, 0, 0], posisi: [x, y, -0.09] }));
    }
  }
  return g;
}

/** Buku terbuka menghadap pemegangnya di +z. */
function buku(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g: BufferGeometry[] = [olah(new BoxGeometry(0.03, 0.3, 0.03), { warna: c.gagang })];
  for (const s of [-1, 1]) {
    const putar: [number, number, number] = [0, s * -0.32, 0];
    g.push(
      olah(new BoxGeometry(0.22, 0.3, 0.014), { warna: c.logam, goyang: 0.003, putar, posisi: [s * 0.11, 0, 0.025] }),
      olah(new BoxGeometry(0.2, 0.27, 0.03), { warna: PERKAMEN, goyang: 0.003, putar, posisi: [s * 0.105, 0, 0.048] }),
      olah(new BoxGeometry(0.035, 0.035, 0.02), { warna: c.hias, putar, posisi: [s * 0.2, 0.13, -0.005] }),
      olah(new BoxGeometry(0.035, 0.035, 0.02), { warna: c.hias, putar, posisi: [s * 0.2, -0.13, -0.005] }),
    );
    for (let i = 0; i < 5; i++) g.push(olah(new BoxGeometry(0.14 - (i % 3) * 0.02, 0.008, 0.004), { warna: id === 'kitabLuka' ? c.hias : 0x4a3a28, putar, posisi: [s * 0.1, 0.09 - i * 0.042, 0.066] }));
  }
  if (id === 'kitabLilin') g.push(olah(new CylinderGeometry(0.014, 0.018, 0.1, 6), { warna: 0xd8c9a0, posisi: [0, 0.2, 0.01] }), olah(new ConeGeometry(0.012, 0.05, 5), { warna: 0xffc46a, posisi: [0, 0.275, 0.01] }));
  return g;
}

/** Bell tree: tongkat dengan deretan genta yang makin kecil ke atas. */
function lonceng(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g = [
    olah(new CylinderGeometry(0.017, 0.021, 0.95, 6), { warna: c.gagang, goyang: 0.003, posisi: [0, 0.25, 0] }),
    olah(new TorusGeometry(0.05, 0.012, 5, 9), { warna: c.hias, posisi: [0, 0.78, 0] }),
  ];
  for (let i = 0; i < 7; i++) {
    const r = 0.085 - i * 0.008;
    g.push(olah(new CylinderGeometry(r * 0.35, r, r * 0.95, 8, 1, true), { warna: i % 2 ? c.hias : c.logam, ragam: 0.3, posisi: [0, 0.17 + i * 0.08, 0] }));
  }
  if (id === 'pohonBisu') for (let i = 0; i < 3; i++) g.push(olah(new TorusGeometry(0.075, 0.014, 4, 8), { warna: c.gagang, putar: [Math.PI / 2, i, 0], posisi: [0, 0.2 + i * 0.16, 0] }));
  return g;
}

const BENTUK: Record<JenisSenjata, (c: Corak, id: IdSenjata) => BufferGeometry[]> = {
  pedang, busur, mage: tongkat, scholar: tongkat, perisai: palu, buku, lonceng,
};
const BAHAN_TALI = new LineBasicMaterial({ color: 0xb8ad94 });

export interface Senjata3d {
  /** Yang dipegang tangan kanan, dengan genggaman di titik nol. */
  utama: Group;
  /** Perisai di tangan kiri. */
  kiri: Mesh | null;
  /** Menarik tali busur, 0 sampai 1. Tanpa panah, talinya hanya bergetar. */
  tarik(n: number, berpanah?: boolean): void;
}

export function buatSenjata3d(id: IdSenjata, bahan: Material = BAHAN_DASAR, kunci = '', bakar: (g: BufferGeometry) => void = () => {}): Senjata3d {
  const { jenis } = SENJATA[id];
  const buat = (nama: string, potongan: () => BufferGeometry[]) => {
    const m = gabungBersama(`senjata:${id}:${nama}:${kunci}`, potongan, bahan);
    if (!m.geometry.userData.siap) bakar(m.geometry);
    m.geometry.userData.siap = true;
    return m;
  };
  const utama = new Group();
  utama.add(buat('utama', () => BENTUK[jenis](CORAK[id], id)));
  const kiri = jenis === 'perisai' ? buat('kiri', () => perisai(CORAK[id], id)) : null;
  if (jenis !== 'busur') return { utama, kiri, tarik: () => {} };

  const tali = new Line(new BufferGeometry().setFromPoints([new Vector3(0, 0.62, 0.17), new Vector3(0, 0, 0.17), new Vector3(0, -0.62, 0.17)]), BAHAN_TALI);
  tali.frustumCulled = false;
  const panah = buat('panah', () => anakPanah());
  utama.add(tali, panah);
  return {
    utama,
    kiri,
    tarik: (n, berpanah = n > 0) => {
      const z = 0.17 + n * 0.34;
      tali.geometry.getAttribute('position').setZ(1, z);
      tali.geometry.getAttribute('position').needsUpdate = true;
      panah.visible = berpanah;
      panah.position.z = z - 0.36;
    },
  };
}

/** Anak panah menghadap -z dengan titik tengah di nol. */
export function anakPanah(): BufferGeometry[] {
  return [
    olah(new CylinderGeometry(0.007, 0.007, 0.7, 5).rotateX(Math.PI / 2), { warna: 0x6b5a42 }),
    olah(new ConeGeometry(0.018, 0.07, 4).rotateX(-Math.PI / 2), { warna: 0x9a978c, posisi: [0, 0, -0.38] }),
    olah(new BoxGeometry(0.05, 0.004, 0.1), { warna: 0xb8ad94, posisi: [0, 0, 0.29] }),
    olah(new BoxGeometry(0.004, 0.05, 0.1), { warna: 0xb8ad94, posisi: [0, 0, 0.29] }),
  ];
}

/** Kapak lempar. Ujungnya di arah -z, dan berputar di sumbu x. */
export const kapakLempar = (): BufferGeometry[] => [
  olah(new CylinderGeometry(0.015, 0.02, 0.42, 6), { warna: 0x5a4630, goyang: 0.003, posisi: [0, -0.08, 0] }),
  olah(new BoxGeometry(0.03, 0.1, 0.12), { warna: 0x55524c, posisi: [0, 0.1, -0.03] }),
  olah(new CylinderGeometry(0.1, 0.13, 0.022, 10, 1, false, Math.PI * 0.72, Math.PI * 0.56), { warna: 0xa8a59a, putar: [0, 0, Math.PI / 2], posisi: [0, 0.1, -0.03] }),
];
