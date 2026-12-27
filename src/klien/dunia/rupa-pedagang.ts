import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, PlaneGeometry, TorusGeometry, Vector3 } from 'three';
import { gabung, olah, warnaiTitik } from './bentuk';
import { bola, halus, keping, logam, pipa, putaran, type Titik } from './bentuk-halus';
import { lentera } from './lentera';
import { beriPermukaan } from './permukaan';
import { BAHAN_SENJATA } from './rupa-senjata';
import { BAHAN_TUBUH, GENGGAMAN, lenganBawah, pindah, selongsong, tangan, type Irisan } from './tubuh-manusia';

const KAYU = 0x5e4028;
const KAYU_TUA = 0x3d2a1b;
const BESI = 0x55504a;
const KUNINGAN = 0xb08a42;
const KAIN = [0x5a2438, 0xa87a3a] as const;
const JUBAH = 0x33283c;
const TOPENG = 0xd8c8a4;
const TALI = 0x8a7550;
/** Lantai gerobak, meja dagangan, dan tepi atap, dalam meter. */
const GEROBAK = { lebar: 2.5, dalam: 1.2, lantai: 0.62, meja: 1.02, atap: 2.24 };
/** Seberapa jauh kepalanya mengikuti pemain, dalam radian. */
const TOLEH_MAKS = 1.05;
const JARAK_SAPA = 7;

const BAHAN_ATAP = beriPermukaan(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), 3, false, 0, 0.25);

/** Roda kayu berjari-jari dengan ban besi. */
function roda(x: number, z: number, r: number): BufferGeometry[] {
  const g = [
    halus(new TorusGeometry(r - 0.045, 0.042, 7, 26), { warna: KAYU, ragam: 0.12, posisi: [x, r, z] }, 1),
    logam(new CylinderGeometry(r, r, 0.055, 26, 1, true), BESI, { putar: [Math.PI / 2, 0, 0], posisi: [x, r, z] }),
    logam(putaran([[0, -0.085], [0.04, -0.082], [0.052, -0.05], [0.074, -0.03], [0.074, 0.03], [0.052, 0.05], [0.04, 0.082], [0, 0.085]], 12), BESI, { putar: [Math.PI / 2, 0, 0], posisi: [x, r, z] }),
  ];
  for (let i = 0; i < 10; i++) {
    const s = (i / 10) * Math.PI * 2 + 0.2;
    g.push(olah(new CylinderGeometry(0.019, 0.026, r - 0.11, 6).translate(0, r / 2 + 0.005, 0), { warna: KAYU, ragam: 0.2, putar: [0, 0, s], posisi: [x, r, z] }));
  }
  return g;
}

/** Atap kain bergaris yang melendut di antara rusuknya, dengan rumbai di kedua tepinya. */
function atap(): BufferGeometry[] {
  const [l, d] = [GEROBAK.lebar + 0.5, GEROBAK.dalam + 0.62];
  const [ruas, garis] = [28, 14];
  const tinggi = (x: number, t: number) => GEROBAK.atap + Math.sin(t * Math.PI) ** 0.8 * 0.46 - 0.05 * Math.abs(Math.sin((x / l + 0.5) * Math.PI * 4)) * Math.sin(t * Math.PI);
  const g = new PlaneGeometry(1, 1, ruas, 12);
  const p = g.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, t] = [p.getX(i) * l, p.getY(i) + 0.5];
    p.setXYZ(i, x, tinggi(x, t), (0.5 - t) * d);
  }
  const rumbai: number[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < garis; i++) {
    const [a, b] = [(i / garis - 0.5) * l, ((i + 1) / garis - 0.5) * l];
    const lengkung = [0, 0.09, 0.15, 0.17, 0.15, 0.09, 0];
    for (let k = 0; k < 6; k++) {
      const [x0, x1] = [a + ((b - a) * k) / 6, a + ((b - a) * (k + 1)) / 6];
      const [y, z] = [GEROBAK.atap + 0.004, (s * d) / 2];
      const [z0, z1] = [z + s * lengkung[k]! * 0.12, z + s * lengkung[k + 1]! * 0.12];
      rumbai.push(x0, y, z, x0, y - 0.07 - lengkung[k]!, z0, x1, y, z, x1, y, z, x0, y - 0.07 - lengkung[k]!, z0, x1, y - 0.07 - lengkung[k + 1]!, z1);
    }
  }
  const r = new BufferGeometry();
  r.setAttribute('position', new BufferAttribute(new Float32Array(rumbai), 3));
  const warnai = (b: BufferGeometry, kali: number) => warnaiTitik(b, (_, w) => w.multiplyScalar(kali));
  const bergaris = (b: BufferGeometry) => {
    // Warna dipilih per segitiga supaya batas garisnya tegas.
    const [q, c] = [b.getAttribute('position'), b.getAttribute('color')];
    const w = new Color();
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3;
      w.set(KAIN[Math.floor((x / l + 0.5) * garis) % 2]!);
      for (let k = i; k < i + 3; k++) c.setXYZ(k, w.r, w.g, w.b);
    }
    return b;
  };
  return [warnai(bergaris(halus(g, { warna: KAIN[0], ragam: 0.1 })), 1), warnai(bergaris(olah(r, { warna: KAIN[0], ragam: 0.1 })), 0.85)];
}

function gerobak(): BufferGeometry[] {
  const { lebar: l, dalam: d, lantai, meja } = GEROBAK;
  const papan = (w: number, h: number, p: number, x: number, y: number, z: number, warna = KAYU) => olah(new BoxGeometry(w, h, p, 3, 1, 1), { warna, goyang: 0.006, ragam: 0.16, posisi: [x, y, z] });
  const g: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) g.push(papan(l - (i % 2) * 0.05, 0.05, d / 6 - 0.012, 0, lantai, (i + 0.5) * (d / 6) - d / 2));
  for (const z of [-1, 1]) g.push(papan(l + 0.5, 0.11, 0.09, 0.1, lantai - 0.08, z * (d / 2 - 0.16), KAYU_TUA));
  // Dinding depan berpanel, dengan meja dagangan di atasnya.
  for (let i = 0; i < 9; i++) g.push(papan(l / 9 - 0.014, meja - lantai - 0.05, 0.04, (i + 0.5) * (l / 9) - l / 2, (meja + lantai) / 2 - 0.005, d / 2 - 0.05));
  g.push(papan(l + 0.02, 0.06, 0.055, 0, lantai + 0.07, d / 2 - 0.028, KAYU_TUA), papan(l + 0.16, 0.05, 0.24, 0, meja, d / 2 + 0.04, 0x6e4c30), papan(l + 0.16, 0.05, 0.22, 0, meja, d / 2 - 0.2, 0x684629));
  for (const x of [-1, 1]) g.push(papan(0.05, meja - lantai, d - 0.06, x * (l / 2 - 0.02), (meja + lantai) / 2, 0));
  // Tiang berbubut, balok atap, dan rusuk lengkungnya.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [r, y0, y1] = [0.034, lantai, GEROBAK.atap + 0.03];
    g.push(halus(putaran([[r * 1.25, y0], [r * 1.25, y0 + 0.5], [r * 0.8, y0 + 0.55], [r * 1.35, y0 + 0.61], [r * 0.8, y0 + 0.67], [r, y0 + 0.75], [r * 0.9, y1 - 0.2], [r * 1.3, y1 - 0.12], [r, y1 - 0.05], [r, y1]], 9), { warna: KAYU, ragam: 0.12, posisi: [x * (l / 2 - 0.05), 0, z * (d / 2 - 0.02)] }, 0.9));
    if (z > 0) g.push(olah(new BoxGeometry(0.04, 0.34, 0.04), { warna: KAYU_TUA, putar: [0, 0, x * -0.8], posisi: [x * (l / 2 - 0.17), GEROBAK.atap - 0.13, d / 2 - 0.02] }));
  }
  for (const z of [-1, 1]) g.push(papan(l + 0.42, 0.06, 0.06, 0, GEROBAK.atap - 0.02, z * (d / 2 - 0.02), KAYU_TUA));
  for (const x of [-1, 0, 1]) g.push(halus(pipa([-0.5, -0.3, 0, 0.3, 0.5].map((t): Titik => [(x * l) / 2, GEROBAK.atap + 0.42 * Math.cos(t * Math.PI) ** 0.8, t * (d + 0.4)]), 0.022, 10, 5), { warna: KAYU_TUA }));
  // Rak di belakang penjual.
  for (const y of [1.18, 1.52]) g.push(papan(l - 0.12, 0.035, 0.2, 0, y, -d / 2 + 0.12, KAYU_TUA));
  for (let i = 0; i < 10; i++) g.push(papan(l / 10 - 0.02, 1.36, 0.03, (i + 0.5) * (l / 10) - l / 2, lantai + 0.7, -d / 2 + 0.01, KAYU_TUA));
  g.push(...[-0.86, 0.86].flatMap((x) => [...roda(x, d / 2 + 0.09, 0.5), ...roda(x, -d / 2 - 0.09, 0.5)]));
  // Batang penarik yang bertumpu di tanah.
  for (const z of [-1, 1]) g.push(halus(selongsong([[-l / 2, lantai - 0.08, z * 0.34, 0.038], [-l / 2 - 0.55, lantai - 0.16, z * 0.32, 0.032], [-l / 2 - 1.12, 0.22, z * 0.28, 0.026], [-l / 2 - 1.3, 0.04, z * 0.27, 0.024]], { sisi: 7, tutup: 'dua' }), { warna: KAYU }, 1));
  g.push(halus(new CylinderGeometry(0.022, 0.022, 0.72, 7), { warna: KAYU_TUA, putar: [Math.PI / 2, 0, 0], posisi: [-l / 2 - 1.02, 0.27, 0] }));
  return g;
}

/** Botol, peti kecil, timbunan koin, tengkorak, dan buku di meja dan di rak. */
function dagangan(): BufferGeometry[] {
  const { lebar: l, dalam: d, meja } = GEROBAK;
  const atas = meja + 0.025;
  const g: BufferGeometry[] = [];
  const botol = (x: number, y: number, z: number, isi: number, r = 0.05, t = 0.17) => g.push(
    halus(putaran([[0, 0], [r * 0.92, 0], [r, t * 0.1], [r, t * 0.42], [r * 0.4, t * 0.66], [r * 0.36, t * 0.86], [r * 0.5, t * 0.9], [r * 0.42, t * 0.96]], 11), { warna: isi, pijar: 0.55, logam: 0, posisi: [x, y, z] }, 0.9),
    halus(new CylinderGeometry(r * 0.38, r * 0.32, t * 0.16, 7), { warna: 0x8a6a48, posisi: [x, y + t * 1.0, z] }),
  );
  const CAIRAN = [0x9a2a24, 0x3a8a5a, 0x3a6aa8, 0xc08a2a, 0x7a3a9a];
  for (const [i, x] of [-1.12, -0.98, -1.05].entries()) botol(x, atas, d / 2 + (i === 2 ? 0.1 : -0.02), CAIRAN[i]!, 0.045 + (i % 2) * 0.012, 0.16 + i * 0.03);
  for (let i = 0; i < 9; i++) botol(-l / 2 + 0.22 + i * 0.13, 1.2 + (i > 4 ? 0.34 : 0), -d / 2 + 0.12, CAIRAN[(i * 2) % 5]!, 0.042 + ((i * 3) % 4) * 0.006, 0.15 + ((i * 5) % 3) * 0.035);
  // Buku berjejer di rak.
  for (let i = 0; i < 8; i++) g.push(olah(new BoxGeometry(0.042, 0.2 + ((i * 3) % 4) * 0.02, 0.14), { warna: [0x6a2a24, 0x2a3a4a, 0x4a4a2a, 0x3a2a3a][i % 4]!, putar: [0, 0, i === 7 ? -0.3 : 0], posisi: [0.42 + i * 0.05 + (i === 7 ? 0.03 : 0), 1.64, -d / 2 + 0.12] }));
  // Peti permata yang terbuka.
  const [px, pz] = [-0.62, d / 2];
  g.push(olah(new BoxGeometry(0.34, 0.1, 0.24), { warna: 0x5a2f22, posisi: [px, atas + 0.05, pz] }), olah(new BoxGeometry(0.34, 0.03, 0.22), { warna: 0x5a2f22, putar: [-1.15, 0, 0], posisi: [px, atas + 0.2, pz - 0.15] }), olah(new BoxGeometry(0.3, 0.012, 0.2), { warna: 0x1c1218, posisi: [px, atas + 0.1, pz] }));
  for (const x of [-0.165, 0.165]) g.push(logam(new BoxGeometry(0.022, 0.108, 0.25), KUNINGAN, { posisi: [px + x, atas + 0.05, pz] }));
  for (let i = 0; i < 9; i++) g.push(halus(new IcosahedronGeometry(0.026 + (i % 3) * 0.005, 0), { warna: [0xd05a6a, 0x6ac0e0, 0x9a5ad8][i % 3]!, pijar: 0.45, skala: [1, 1.2, 1], putar: [i, i * 2, 0], posisi: [px - 0.11 + (i % 5) * 0.055, atas + 0.115, pz - 0.05 + (i % 2) * 0.09] }, 0.2));
  // Timbunan koin dan sekantung lagi yang tumpah.
  for (let i = 0; i < 26; i++) {
    const [s, r] = [i * 2.4, 0.016 * Math.sqrt(i) * 1.5];
    g.push(logam(new CylinderGeometry(0.0195, 0.0195, 0.0052, 9), 0xd0a040, { putar: [Math.sin(i * 7) * 0.4, 0, Math.cos(i * 5) * 0.4], posisi: [0.62 + Math.cos(s) * r, atas + 0.008 + Math.max(0, 0.06 - r * 0.55), d / 2 + 0.03 + Math.sin(s) * r] }));
  }
  g.push(halus(selongsong([[0.82, atas, d / 2 - 0.08, 0.075, 0.07], [0.82, atas + 0.05, d / 2 - 0.08, 0.09, 0.082], [0.82, atas + 0.12, d / 2 - 0.08, 0.055, 0.05], [0.82, atas + 0.145, d / 2 - 0.08, 0.026, 0.026], [0.82, atas + 0.19, d / 2 - 0.08, 0.055, 0.05]], { sisi: 9, lipat: (i, s) => 1 + Math.sin(s * 5) * 0.03 * i }), { warna: 0x6a4a30 }, 1), logam(new TorusGeometry(0.029, 0.005, 4, 10).rotateX(Math.PI / 2), TALI, { logam: 0, posisi: [0.82, atas + 0.146, d / 2 - 0.08] }));
  // Tengkorak dengan lilin di ubun-ubunnya.
  const t: Titik = [1.06, atas, d / 2 + 0.02];
  g.push(halus(selongsong([[t[0], atas + 0.005, t[2] + 0.02, 0.034, 0.03], [t[0], atas + 0.045, t[2] + 0.012, 0.044, 0.045], [t[0], atas + 0.09, t[2], 0.062, 0.07], [t[0], atas + 0.13, t[2] - 0.006, 0.06, 0.068], [t[0], atas + 0.165, t[2] - 0.008, 0.03, 0.035]], { sisi: 11, tutup: 'dua' }), { warna: 0xc8b890 }, 1.1),
    ...[-1, 1].map((s) => bola(0.0155, [t[0] + s * 0.025, atas + 0.083, t[2] + 0.06], 0x0c0806, { skala: [1, 1.1, 0.7] })), halus(new ConeGeometry(0.009, 0.022, 3), { warna: 0x0c0806, posisi: [t[0], atas + 0.058, t[2] + 0.062] }),
    halus(putaran([[0, 0], [0.028, 0.002], [0.021, 0.012], [0.0145, 0.02], [0.0135, 0.075], [0, 0.078]], 9), { warna: 0xe6d9b4, posisi: [t[0], atas + 0.16, t[2] - 0.008] }), halus(putaran([[0, 0], [0.0065, 0.008], [0.0075, 0.019], [0.0025, 0.036], [0, 0.044]], 7), { warna: 0xffb648, pijar: 2.2, posisi: [t[0], atas + 0.24, t[2] - 0.008] }));
  // Gulungan peta dan pisau di atas kain merah.
  g.push(olah(new BoxGeometry(0.42, 0.006, 0.24, 4, 1, 3), { warna: 0x6a1c20, goyang: 0.003, posisi: [-0.2, atas + 0.004, d / 2 + 0.02] }), halus(new CylinderGeometry(0.02, 0.02, 0.27, 9), { warna: 0xcbb98c, putar: [0.3, 0, Math.PI / 2], posisi: [-0.2, atas + 0.026, d / 2 - 0.05] }), logam(new TorusGeometry(0.0215, 0.004, 4, 9).rotateY(Math.PI / 2), 0x8f2f24, { logam: 0, posisi: [-0.2, atas + 0.026, d / 2 - 0.05] }));
  g.push(logam(keping([[-0.13, 0], [-0.05, 0.017], [0.0, 0.014], [0.0, -0.014], [-0.05, -0.012]], 0.004).rotateX(-Math.PI / 2), 0xb0b4b8, { posisi: [-0.17, atas + 0.012, d / 2 + 0.075] }, 0.3), halus(new CylinderGeometry(0.01, 0.012, 0.09, 7), { warna: 0x3a2418, putar: [0, 0, Math.PI / 2], posisi: [-0.12, atas + 0.013, d / 2 + 0.075] }));
  // Tong dan karung di samping gerobak.
  const tong = (x: number, z: number) => g.push(halus(putaran([[0, 0], [0.2, 0], [0.235, 0.16], [0.245, 0.3], [0.235, 0.44], [0.2, 0.6], [0.18, 0.6], [0.18, 0.56], [0, 0.56]], 14), { warna: KAYU, ragam: 0.2, posisi: [x, 0, z] }, 0.6), ...[0.12, 0.3, 0.48].map((y) => logam(new CylinderGeometry(0.247 - Math.abs(y - 0.3) * 0.085, 0.247 - Math.abs(y - 0.3) * 0.085, 0.036, 14, 1, true), BESI, { posisi: [x, y, z] })));
  tong(1.52, 0.38);
  for (const [x, z, k] of [[1.5, -0.24, 1], [-1.5, 0.52, 0.85]] as const) g.push(halus(selongsong([[x, 0, z, 0.2 * k, 0.17 * k], [x, 0.14 * k, z, 0.235 * k, 0.2 * k], [x, 0.34 * k, z, 0.18 * k, 0.16 * k], [x + 0.02, 0.45 * k, z, 0.055 * k, 0.05 * k], [x + 0.03, 0.55 * k, z, 0.1 * k, 0.09 * k]], { sisi: 11, lipat: (i, s) => 1 + Math.sin(s * 4 + i) * 0.05, tutup: 'awal' }), { warna: 0x84704c, ragam: 0.12 }, 1));
  return g;
}

/** Yang tergantung di balok depan dan ikut berayun: panci, ikat herbal, lonceng, dan jimat. */
function gantungan(): { mesh: Mesh; fase: number }[] {
  const tali = (p: number) => halus(new CylinderGeometry(0.0035, 0.0035, p, 4).translate(0, -p / 2, 0), { warna: TALI });
  const isi: [number, () => BufferGeometry[]][] = [
    [-1.0, () => [tali(0.2), logam(putaran([[0, -0.36], [0.085, -0.35], [0.105, -0.28], [0.11, -0.25], [0.1, -0.25], [0.09, -0.33], [0, -0.34]], 14), 0xa86a3a), logam(new TorusGeometry(0.075, 0.005, 4, 12, Math.PI), BESI, { posisi: [0, -0.25, 0] })]],
    [-0.66, () => [tali(0.12), ...Array.from({ length: 9 }, (_, i) => halus(new ConeGeometry(0.02, 0.2, 5), { warna: i % 3 ? 0x5f7a45 : 0x8a6a9a, putar: [Math.PI + Math.sin(i * 2.1) * 0.26, 0, Math.cos(i * 2.1) * 0.26], posisi: [Math.cos(i * 2.1) * 0.022, -0.21, Math.sin(i * 2.1) * 0.022] }))]],
    [0.72, () => [tali(0.1), logam(putaran([[0.008, -0.1], [0.026, -0.11], [0.034, -0.15], [0.05, -0.185], [0.042, -0.182], [0.02, -0.12]], 12), KUNINGAN), bola(0.0095, [0, -0.19, 0], 0x4a3a2a)]],
    [1.02, () => [tali(0.09), halus(new TorusGeometry(0.06, 0.0055, 5, 18), { warna: TALI, posisi: [0, -0.15, 0] }), ...[0, 1, 2, 3].map((i) => halus(new CylinderGeometry(0.0016, 0.0016, 0.118, 3), { warna: TALI, putar: [0, 0, (i * Math.PI) / 4], posisi: [0, -0.15, 0] })), ...[-1, 0, 1].map((s) => halus(keping([[0, 0], [0.014, -0.05], [0, -0.115], [-0.014, -0.05]], 0.003), { warna: s ? 0x3a3a44 : 0xc8bc9c, posisi: [s * 0.036, -0.2, 0] }, 0.3)), bola(0.0095, [0, -0.15, 0.004], 0x3a8a9a, { pijar: 0.5 })]],
  ];
  return isi.map(([x, buat], i) => {
    const mesh = gabung(buat(), BAHAN_SENJATA);
    mesh.position.set(x, GEROBAK.atap - 0.05, GEROBAK.dalam / 2 + 0.03);
    return { mesh, fase: i * 1.9 };
  });
}

/** Papan nama bergambar koin, tergantung di sisi kanan gerobak. */
function papanNama(): BufferGeometry[] {
  const x = GEROBAK.lebar / 2 + 0.36;
  return [
    halus(pipa([[x - 0.4, GEROBAK.atap - 0.04, 0.56], [x - 0.1, GEROBAK.atap + 0.01, 0.56], [x + 0.2, GEROBAK.atap - 0.03, 0.56]], 0.018, 8, 6), { warna: BESI, logam: 0.9 }),
    ...[-0.12, 0.12].map((s) => logam(new CylinderGeometry(0.004, 0.004, 0.13, 4), BESI, { posisi: [x + s, GEROBAK.atap - 0.08, 0.56] })),
    olah(new BoxGeometry(0.38, 0.27, 0.035, 3, 2, 1), { warna: 0x6a4a2e, goyang: 0.005, posisi: [x, GEROBAK.atap - 0.27, 0.56] }),
    ...[-1, 1].flatMap((s) => [logam(putaran([[0, 0], [0.074, 0.001], [0.082, 0.007], [0.074, 0.012], [0, 0.009]], 20), 0xd0a040, { putar: [(s * Math.PI) / 2, 0, 0], posisi: [x, GEROBAK.atap - 0.27, 0.56 + s * 0.017] }), halus(new BoxGeometry(0.03, 0.03, 0.006), { warna: 0x3a2616, putar: [0, 0, Math.PI / 4], posisi: [x, GEROBAK.atap - 0.27, 0.56 + s * 0.029] })]),
  ];
}

/** Gagak yang menunggui timbunan koin. Badannya menghadap +z. */
const gagak = (): BufferGeometry[] => [
  halus(selongsong([[0, 0.05, -0.16, 0.012, 0.006], [0, 0.07, -0.08, 0.034, 0.022], [0, 0.092, -0.01, 0.046, 0.045], [0, 0.125, 0.045, 0.034, 0.036], [0, 0.155, 0.062, 0.022, 0.024]], { sisi: 9, tutup: 'dua' }), { warna: 0x1e1f28, logam: 0.25 }, 1),
  ...[-1, 1].flatMap((s) => [halus(keping([[-0.02, 0.03], [0.02, 0.026], [0.012, -0.06], [-0.004, -0.13], [-0.016, -0.05]], 0.012).rotateX(1.25), { warna: 0x15161d, logam: 0.25, posisi: [s * 0.042, 0.1, -0.02] }, 0.6), halus(new CylinderGeometry(0.0028, 0.0028, 0.055, 4), { warna: 0x2a2622, posisi: [s * 0.018, 0.027, 0.005] }), halus(new BoxGeometry(0.018, 0.004, 0.035), { warna: 0x2a2622, posisi: [s * 0.018, 0.002, 0.012] })]),
];
const kepalaGagak = (): BufferGeometry[] => [bola(0.028, [0, 0.01, 0.006], 0x1e1f28, { logam: 0.25, skala: [0.92, 0.95, 1.1] }), halus(new ConeGeometry(0.0095, 0.052, 6), { warna: 0x33302c, putar: [Math.PI / 2 + 0.12, 0, 0], posisi: [0, 0.006, 0.055] }), ...[-1, 1].map((s) => bola(0.0046, [s * 0.021, 0.017, 0.02], 0xd8a040, { pijar: 0.8 }))];

/** Titik nol penjual ada di pinggangnya, dan badannya menghadap -z seperti pemain. */
function badan(): BufferGeometry[] {
  const lipat = (kuat: number, n = 7) => (i: number, s: number) => 1 + Math.sin(s * n + i * 0.5) * kuat * (0.3 + i * 0.55);
  const kalung = Array.from({ length: 11 }, (_, i) => {
    const s = ((i - 5) / 5) * 1.05;
    const x = Math.sin(s) * 0.17;
    return logam(putaran([[0, 0], [0.0185, 0.001], [0.0185, 0.004], [0, 0.005]], 10), i % 3 ? 0xc79a42 : 0x9aa0a4, { putar: [-Math.PI / 2 + 0.2, 0, 0], posisi: [x, 0.52 - Math.cos(s) * 0.13, -0.036 - 0.212 * Math.sqrt(1 - (x / 0.3) ** 2)] });
  });
  return [
    halus(selongsong([[0, -0.36, 0.02, 0.27, 0.22], [0, -0.05, 0.01, 0.2, 0.16], [0, 0.18, 0, 0.196, 0.155], [0, 0.4, -0.025, 0.2, 0.14], [0, 0.54, -0.045, 0.17, 0.11], [0, 0.6, -0.055, 0.08, 0.08]], { sisi: 16, lipat: lipat(0.02) }), { warna: 0x4c3a44, ragam: 0.1 }, 0.9),
    // Dua lapis jubah bahu yang tepinya compang-camping.
    halus(selongsong([[0, 0.63, -0.05, 0.085, 0.09], [0, 0.57, -0.045, 0.17, 0.13], [0, 0.48, -0.03, 0.245, 0.172], [0, 0.33, -0.01, 0.292, 0.212], [0, 0.17, 0.005, 0.335, 0.25]], { sisi: 22, lipat: (i, s) => lipat(0.028, 8)(i, s) - (i === 4 ? 0.09 * Math.max(0, Math.sin(s * 11)) : 0) }), { warna: JUBAH, ragam: 0.12 }, 0.9),
    halus(selongsong([[0, 0.645, -0.052, 0.09, 0.095], [0, 0.585, -0.048, 0.18, 0.14], [0, 0.49, -0.032, 0.25, 0.182], [0, 0.39, -0.02, 0.29, 0.212]], { sisi: 22, lipat: (i, s) => lipat(0.03, 6)(i, s) }), { warna: 0x44324e, ragam: 0.12 }, 0.9),
    halus(selongsong([[0, 0.405, -0.021, 0.287, 0.21], [0, 0.383, -0.019, 0.297, 0.218]], { sisi: 22, lipat: (_, s) => lipat(0.03, 6)(3, s) }), { warna: 0xa87a3a }, 0.9),
    halus(selongsong([[0, 0.02, 0, 0.202, 0.162], [0, 0.07, 0, 0.2, 0.16]], { sisi: 16 }), { warna: 0x6a3a22 }), logam(new TorusGeometry(0.026, 0.006, 5, 4).rotateZ(Math.PI / 4), KUNINGAN, { posisi: [0, 0.045, -0.163] }),
    ...kalung,
    // Selempang bersulam yang menjuntai dari lehernya.
    ...[-1, 1].flatMap((s) => [halus(selongsong([[s * 0.07, 0.6, -0.15, 0.036, 0.006], [s * 0.09, 0.49, -0.235, 0.04, 0.006], [s * 0.095, 0.38, -0.243, 0.042, 0.006], [s * 0.09, 0.1, -0.2, 0.044, 0.006], [s * 0.095, -0.2, -0.215, 0.048, 0.006]], { sisi: 4, tutup: 'ujung' }), { warna: 0x7a2430, ragam: 0.08 }, 0.6), ...[0.3, 0.2, -0.02, -0.12].map((y, i) => halus(keping([[0, 0.034], [0.024, 0], [0, -0.034], [-0.024, 0]], 0.004), { warna: 0xc79a42, logam: 0.25, posisi: [s * 0.093, y, [-0.236, -0.221, -0.209, -0.212][i]! - 0.007] }, 0.3))]),
    // Lengan kiri bertumpu di meja.
    halus(selongsong([[-0.21, 0.5, -0.03, 0.075], [-0.3, 0.33, -0.08, 0.072], [-0.33, 0.2, -0.14, 0.07]], { sisi: 9, lipat: lipat(0.03, 4) }), { warna: JUBAH, ragam: 0.12 }, 1),
    ...lenganPalsu(new Vector3(-0.24, 0.13, -0.42), new Vector3(-0.33, 0.21, -0.13)),
    ...tangan('lemas', 1).map((g) => pindah(g, new Matrix4().makeTranslation(-0.24, 0.13, -0.42).multiply(new Matrix4().makeRotationX(-0.12)).multiply(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1))))),
  ];
}
/** Lengan bawah yang dibalut kain lusuh. */
const lenganPalsu = (dari: Vector3, ke: Vector3) => lenganBawah(dari, ke, [1, 0, 0], 1, JUBAH);

function kepala(): BufferGeometry[] {
  const lubang: Irisan[] = [[0, 0.168, -0.1, 0.095, 0.136], [0, 0.172, -0.07, 0.114, 0.158], [0, 0.178, -0.005, 0.126, 0.17], [0, 0.165, 0.075, 0.12, 0.155], [0, 0.12, 0.145, 0.09, 0.12], [0, 0.05, 0.19, 0.03, 0.05]];
  const g = [
    halus(selongsong(lubang, { sisi: 16, tutup: 'ujung', lipat: (i, s) => 1 + Math.sin(s * 5 + i) * 0.018 }), { warna: JUBAH, ragam: 0.12 }, 0.9),
    halus(selongsong([[0, 0.168, -0.06, 0.09, 0.128], [0, 0.168, -0.058, 0.002, 0.002]], { sisi: 14, sumbu: [0, 0, 1] }), { warna: 0x080607 }),
    // Topeng kayu pucat yang selalu tersenyum.
    warnaiTitik(halus(selongsong([[0, 0.045, -0.088, 0.018, 0.016], [0, 0.066, -0.094, 0.042, 0.03], [0, 0.11, -0.094, 0.064, 0.044], [0, 0.165, -0.09, 0.076, 0.052], [0, 0.22, -0.086, 0.071, 0.048], [0, 0.262, -0.078, 0.046, 0.032], [0, 0.276, -0.072, 0.012, 0.01]], { sisi: 18, tutup: 'dua' }), { warna: TOPENG, ragam: 0.05 }, 1.2), (p, w) => {
      const pipi = Math.max(0, 1 - Math.hypot((Math.abs(p.x) - 0.042) / 0.02, (p.y - 0.125) / 0.018));
      if (p.z < -0.1) w.lerp(new Color(0x9a2a1c), pipi * 0.85);
      w.multiplyScalar(0.78 + 0.22 * Math.min(1, Math.max(0, (p.y - 0.04) / 0.1)));
    }),
    halus(selongsong([[0, 0.2, -0.137, 0.007, 0.006], [0, 0.165, -0.147, 0.0095, 0.012], [0, 0.146, -0.15, 0.0135, 0.0125], [0, 0.139, -0.141, 0.008, 0.007]], { sisi: 6, tutup: 'dua' }), { warna: TOPENG }, 1),
    halus(pipa([[-0.043, 0.112, -0.1295], [-0.026, 0.094, -0.1365], [0, 0.0865, -0.139], [0.026, 0.094, -0.1365], [0.043, 0.112, -0.1295]], 0.0046, 14, 5), { warna: 0x140a08 }),
    logam(pipa([[0, 0.268, -0.108], [0, 0.245, -0.128], [0, 0.222, -0.1375]], 0.0045, 6, 5), KUNINGAN),
    // Topi bertepi lebar yang ujungnya layu.
    halus(selongsong([[0, 0.262, 0.0, 0.33, 0.33], [0, 0.274, 0.0, 0.32, 0.32], [0, 0.292, 0.0, 0.15, 0.155], [0, 0.35, 0.01, 0.13, 0.135], [0.012, 0.43, 0.035, 0.1, 0.1], [0.04, 0.49, 0.085, 0.055, 0.055], [0.075, 0.5, 0.14, 0.016, 0.016]], { sisi: 20, tutup: 'ujung', acuan: [1, 0, 0], sumbu: [0, 1, 0], lipat: (i, s) => (i < 2 ? 1 + Math.sin(s * 3 + 0.6) * 0.045 : 1) }), { warna: 0x2c2430, ragam: 0.1 }, 0.9),
    halus(selongsong([[0, 0.268, 0.0, 0.32, 0.32], [0, 0.27, 0.0, 0.12, 0.12]], { sisi: 20, sumbu: [0, -1, 0], lipat: (i, s) => (i ? 1 : 1 + Math.sin(-s * 3 + 0.6) * 0.045) }), { warna: 0x1b161e }),
    halus(selongsong([[0, 0.296, 0.002, 0.152, 0.157], [0, 0.326, 0.006, 0.144, 0.149]], { sisi: 18 }), { warna: 0xa87a3a }), logam(new TorusGeometry(0.02, 0.0045, 5, 12), KUNINGAN, { posisi: [0, 0.31, -0.158] }),
    halus(keping([[0, 0], [0.018, 0.06], [0.012, 0.15], [0, 0.19], [-0.014, 0.13], [-0.012, 0.05]], 0.004), { warna: 0x8a2a30, putar: [0.5, 0.4, -0.5], posisi: [0.13, 0.31, -0.02] }, 0.4),
  ];
  for (const s of [-1, 1]) {
    // Mata sabit yang terpejam karena tersenyum, dengan titik cahaya di baliknya.
    g.push(halus(pipa([[s * 0.013, 0.168, -0.139], [s * 0.03, 0.18, -0.1365], [s * 0.049, 0.167, -0.126]], 0.0058, 9, 5), { warna: 0x100806 }), bola(0.0028, [s * 0.031, 0.1785, -0.1425], 0xffb040, { pijar: 2.5 }));
    g.push(halus(pipa([[s * 0.012, 0.204, -0.137], [s * 0.034, 0.215, -0.1315], [s * 0.056, 0.203, -0.117]], 0.0036, 8, 4), { warna: 0x5a2a1c }));
  }
  // Untaian koin dan manik di tepi topinya.
  for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 + ((i - 4) / 4) * 1.75;
    const r = 0.312 * (1 + Math.sin(a * 3 + 0.6) * 0.045);
    const [x, z, p] = [Math.cos(a) * r, -Math.sin(a) * r, 0.05 + ((i * 5) % 4) * 0.018];
    if (Math.abs(x) < 0.09) continue;
    g.push(halus(new CylinderGeometry(0.0015, 0.0015, p, 3), { warna: TALI, posisi: [x, 0.262 - p / 2, z] }), i % 2 ? logam(putaran([[0, 0], [0.0125, 0.001], [0.0125, 0.0035], [0, 0.0045]], 9), 0xd0a040, { putar: [Math.PI / 2, 0, 0], posisi: [x, 0.25 - p, z] }) : bola(0.0085, [x, 0.254 - p, z], [0x3a8a9a, 0xa83a2a][(i / 2) % 2]!, { pijar: 0.2 }));
  }
  return g;
}

/** Lengan kanan dari siku: mengangkat timbangan. Titik nolnya di siku. */
function lenganTimbang(): BufferGeometry[] {
  const pergelangan = new Vector3(-0.02, 0.17, -0.2);
  const letak = new Matrix4().makeTranslation(pergelangan.x, pergelangan.y, pergelangan.z).multiply(new Matrix4().makeRotationX(0.55)).multiply(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, 1)));
  return [...lenganPalsu(pergelangan, new Vector3()), ...tangan('kepal', 1).map((g) => pindah(g, letak))];
}
/** Letak kepalan kanan dari sikunya. */
const KEPALAN = GENGGAMAN.clone().applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(-1, 0, 0), new Vector3(0, 0, 1))).applyMatrix4(new Matrix4().makeRotationX(0.55)).add(new Vector3(-0.02, 0.17, -0.2));

const palangTimbang = (): BufferGeometry[] => [
  logam(new CylinderGeometry(0.003, 0.003, 0.1, 5), KUNINGAN, { posisi: [0, -0.05, 0] }), logam(new TorusGeometry(0.014, 0.0032, 4, 10), KUNINGAN),
  logam(selongsong([[-0.17, -0.1, 0, 0.0035], [-0.09, -0.094, 0, 0.0055], [0, -0.098, 0, 0.0085], [0.09, -0.094, 0, 0.0055], [0.17, -0.1, 0, 0.0035]], { sisi: 6, acuan: [0, 1, 0], tutup: 'dua' }), KUNINGAN, {}, 1), logam(keping([[0, 0.055], [0.006, 0], [-0.006, 0]], 0.003), KUNINGAN, { posisi: [0, -0.09, 0.008] }),
];
const cawan = (isi: number): BufferGeometry[] => [
  ...[0, 2.1, 4.2].map((s) => logam(pipa([[0, 0, 0], [Math.cos(s) * 0.045, -0.16, Math.sin(s) * 0.045]], 0.0014, 1, 3), KUNINGAN)), logam(putaran([[0, -0.18], [0.03, -0.177], [0.05, -0.16], [0.047, -0.16], [0.028, -0.172], [0, -0.174]], 14), KUNINGAN),
  ...(isi ? [bola(0.021, [0, -0.157, 0], isi, { pijar: 0.7, skala: [1, 1.2, 1] })] : [0, 1, 2].map((i) => logam(new CylinderGeometry(0.016, 0.016, 0.005, 9), 0xd0a040, { putar: [0.2 * i, 0, 0.15], posisi: [i * 0.012 - 0.012, -0.168 + i * 0.005, 0] }))),
];

export interface Pedagang3d {
  grup: Group;
  /** `arah` adalah arah pemain dilihat dari depan gerobak, dan `jauh` jaraknya. */
  gerak(waktu: number, arah: number, jauh: number): void;
  angguk(): void;
}

/** Lapak pedagang: depannya di +z. */
export function buatPedagang(): Pedagang3d {
  const grup = new Group();
  const kain = gabung(atap(), BAHAN_ATAP);
  const tergantung = gantungan();
  const orang = new Group();
  const [dada, leher, siku, palang, kiri, kanan] = [new Group(), new Group(), new Group(), new Group(), new Group(), new Group()];
  orang.position.set(0.12, 1.02, -0.12);
  orang.rotation.y = Math.PI;
  leher.position.set(0, 0.6, -0.06);
  leher.add(gabung(kepala(), BAHAN_TUBUH));
  siku.position.set(0.33, 0.21, -0.13);
  palang.position.copy(KEPALAN).y -= 0.035;
  palang.add(gabung(palangTimbang(), BAHAN_SENJATA), kiri, kanan);
  kiri.position.set(-0.17, -0.1, 0);
  kanan.position.set(0.17, -0.1, 0);
  kiri.add(gabung(cawan(0), BAHAN_SENJATA));
  kanan.add(gabung(cawan(0xb04ad0), BAHAN_SENJATA));
  siku.add(gabung(lenganTimbang(), BAHAN_TUBUH), palang);
  dada.add(gabung([...badan(), halus(selongsong([[0.21, 0.5, -0.03, 0.075], [0.3, 0.34, -0.07, 0.072], [0.335, 0.2, -0.13, 0.07]], { sisi: 9, lipat: (i, s) => 1 + Math.sin(s * 4 + i) * 0.035 }), { warna: JUBAH, ragam: 0.12 }, 1)], BAHAN_TUBUH), leher, siku);
  orang.add(dada);
  const burung = new Group();
  const tengadah = new Group();
  burung.position.set(0.42, GEROBAK.meja + 0.025, GEROBAK.dalam / 2 - 0.02);
  burung.rotation.y = 0.5;
  tengadah.position.set(0, 0.162, 0.066);
  tengadah.add(gabung(kepalaGagak(), BAHAN_SENJATA));
  burung.add(gabung(gagak(), BAHAN_SENJATA), tengadah);
  const lampu = [-1, 1].map((s) => {
    const l = lentera();
    l.grup.scale.setScalar(1.15);
    l.grup.position.set(s * (GEROBAK.lebar / 2 + 0.02), GEROBAK.atap - 0.5, GEROBAK.dalam / 2 + 0.05);
    grup.add(l.grup);
    return l;
  });
  grup.add(gabung([...gerobak(), ...papanNama()]), gabung(dagangan(), BAHAN_SENJATA), kain, orang, burung, ...tergantung.map((t) => t.mesh));
  grup.traverse((o) => {
    if (o instanceof Mesh && o.geometry.getAttribute('position').count < 1500) o.castShadow = false;
  });
  let toleh = 0;
  let [kini, mengangguk] = [0, -9];
  return {
    grup,
    angguk: () => (mengangguk = kini),
    gerak: (w, arah, jauh) => {
      kini = w;
      const dekat = jauh < JARAK_SAPA;
      const angguk = Math.max(0, 1 - (w - mengangguk) / 1.1);
      const tuju = dekat && Math.abs(arah) < 2.1 ? Math.max(-TOLEH_MAKS, Math.min(TOLEH_MAKS, arah)) : Math.sin(w * 0.31) * 0.5;
      toleh += (tuju - toleh) * 0.05;
      const napas = Math.sin(w * 1.25);
      dada.scale.set(1 + napas * 0.008, 1, 1 + napas * 0.014);
      dada.rotation.set(-0.03 + napas * 0.008, toleh * 0.28, 0);
      // Kepalanya ikut miring, seperti orang yang menaksir barang.
      leher.rotation.set(0.06 + Math.sin(w * 0.7) * 0.03 - 0.34 * Math.sin(angguk * Math.PI * 2) * angguk, toleh * 0.72, dekat ? 0.13 * Math.sin(w * 0.55) : 0.04, 'YXZ');
      siku.rotation.x = 0.05 * Math.sin(w * 0.8);
      const timbang = Math.sin(w * 0.9) * 0.13 + Math.sin(w * 2.3) * 0.02 + 0.3 * Math.sin(w * 13) * angguk;
      palang.rotation.set(-siku.rotation.x, 0, timbang);
      kiri.rotation.z = kanan.rotation.z = -timbang + Math.sin(w * 1.9) * 0.03;
      // Gagak mematuk sesekali.
      const patuk = Math.max(0, Math.sin(w * 0.83)) ** 24;
      tengadah.rotation.set(patuk * 0.9, Math.round(Math.sin(w * 0.47) * 2) * 0.45, 0);
      burung.rotation.x = patuk * 0.35;
      for (const { mesh, fase } of tergantung) mesh.rotation.set(Math.sin(w * 1.1 + fase) * 0.045, 0, Math.sin(w * 0.9 + fase * 1.7) * 0.06);
      for (const l of lampu) l.api.gerak(w);
    },
  };
}
