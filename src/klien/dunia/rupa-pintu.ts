import { AdditiveBlending, BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, TorusGeometry, type BufferGeometry } from 'three';
import type { Objek } from '../../bersama/ruangan';
import { gabung, olah } from './bentuk';
import { bola, keping, logam, pipa, putaran } from './bentuk-halus';
import { batangLilin } from './rupa-ruangan';
import type { Tema } from './tema';

const TINGGI = 3.4;
const BESI = 0x4e4a46;
const SEGEL = 0xff3a1c;
export const JAUH_RINCI = 14;

export interface RupaObjek {
  grup: Group;
  /** Lama berpindah keadaan, dalam detik. */
  lama?: number;
  /** `n` adalah 0 untuk keadaan awal dan 1 setelah dipakai. `arah` dan `jauh` menunjuk ke pemain. */
  atur(n: number, waktu: number, arah: number, jauh: number): void;
  angguk?(): void;
}

interface Corak {
  papan: number;
  besi: number;
  hias: number;
  kusen: 'batu' | 'kayu' | 'marmer';
}
const CORAK: Record<Tema['hiasan'], Corak> = {
  hutan: { papan: 0x524130, besi: BESI, hias: 0x8a7a4a, kusen: 'batu' },
  biara: { papan: 0x463527, besi: 0x5a605e, hias: 0x9a8a5a, kusen: 'batu' },
  tambang: { papan: 0x5f4932, besi: 0x5e5c5a, hias: 0x9a6a3a, kusen: 'kayu' },
  kota: { papan: 0x3b2b22, besi: 0x5a4a42, hias: 0x8a5a34, kusen: 'kayu' },
  takhta: { papan: 0x3a1c1c, besi: 0xa8843c, hias: 0xd8b050, kusen: 'marmer' },
};

/** Kusen yang tetap berdiri setelah daunnya turun. */
function kusen(l: number, t: Tema, c: Corak): BufferGeometry[] {
  const g: BufferGeometry[] = [];
  const x = l / 2 - 0.1;
  if (c.kusen === 'kayu') {
    for (const s of [-1, 1]) g.push(olah(new BoxGeometry(0.26, TINGGI + 0.1, 0.42, 1, 2, 1), { warna: c.papan, goyang: 0.02, ragam: 0.2, posisi: [s * x, TINGGI / 2, 0] }), olah(new BoxGeometry(0.16, 0.9, 0.2), { warna: c.papan, putar: [0, 0, s * 0.8], posisi: [s * (x - 0.36), TINGGI - 0.28, 0] }));
    g.push(olah(new BoxGeometry(l + 0.1, 0.3, 0.46, 2, 1, 1), { warna: c.papan, goyang: 0.02, ragam: 0.2, posisi: [0, TINGGI + 0.12, 0] }));
    for (const s of [-1, 1]) for (const z of [-1, 1]) g.push(logam(new BoxGeometry(0.3, 0.07, 0.02), c.besi, { posisi: [s * x, TINGGI - 0.1, z * 0.215] }), logam(new BoxGeometry(0.3, 0.07, 0.02), c.besi, { posisi: [s * x, 0.5, z * 0.215] }));
    return g;
  }
  const [gelap, terang] = [t.batuGelap, t.batu];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) g.push(olah(new BoxGeometry(i % 2 ? 0.26 : 0.34, 0.555, i % 2 ? 0.5 : 0.58), { warna: i % 2 ? terang : gelap, goyang: 0.012, ragam: 0.1, posisi: [s * (l / 2 - (i % 2 ? 0.08 : 0.1)), 0.28 + i * 0.57, 0] }));
    if (c.kusen === 'marmer') g.push(logam(new BoxGeometry(0.03, TINGGI, 0.62), c.hias, { posisi: [s * (l / 2 - 0.285), TINGGI / 2, 0] }));
  }
  // Ambang lengkung dengan batu kunci di tengahnya.
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3;
    const kunci = i === 3;
    g.push(olah(new BoxGeometry(l / 7 + 0.02, kunci ? 0.52 : 0.38, kunci ? 0.66 : 0.54), { warna: kunci ? terang : i % 2 ? gelap : terang, goyang: 0.012, ragam: 0.1, putar: [0, 0, -f * 0.16], posisi: [(f * l) / 2.34, TINGGI + 0.2 - f * f * 0.16, 0] }));
  }
  for (const z of [-1, 1]) g.push(c.kusen === 'marmer' ? mahkota(c.hias).translate(0, TINGGI + 0.12, z * 0.35) : logam(new TorusGeometry(0.1, 0.018, 6, 16), c.hias, { posisi: [0, TINGGI + 0.2, z * 0.335] }));
  return g;
}

const mahkota = (warna: number) => logam(keping([[-0.16, 0], [0.16, 0], [0.2, 0.2], [0.1, 0.1], [0, 0.26], [-0.1, 0.1], [-0.2, 0.2]], 0.03), warna, {}, 0.4);

const PAPAN = 7;
const lebarDaun = (l: number) => l - 0.3;

function papanPintu(l: number, c: Corak): BufferGeometry[] {
  const kayu: BufferGeometry[] = [];
  const [papan, lebar] = [PAPAN, lebarDaun(l)];
  for (let i = 0; i < papan; i++) {
    const w = lebar / papan;
    const warna = new Color(c.papan).multiplyScalar(0.88 + ((i * 5) % 7) * 0.045);
    kayu.push(olah(new BoxGeometry(w - 0.016, TINGGI - 0.04 - (i % 3) * 0.018, 0.11, 1, 3, 1), { warna, goyang: 0.006, ragam: 0.12, posisi: [(i + 0.5) * w - lebar / 2, TINGGI / 2 - 0.02, ((i % 2) - 0.5) * 0.012] }));
  }
  return kayu;
}

/** Besi di satu sisi daun pintu: palang berpaku, engsel, dan gelang penarik. `z` adalah 1 atau -1. */
function besiPintu(l: number, c: Corak, z: number): BufferGeometry[] {
  const g: BufferGeometry[] = [];
  const [papan, lebar] = [PAPAN, lebarDaun(l)];
  for (const y of [0.52, 1.72, 2.9]) {
    g.push(logam(new BoxGeometry(lebar - 0.04, 0.15, 0.022), c.besi, { posisi: [0, y, z * 0.072] }));
    for (let i = 0; i < papan; i++) g.push(logam(putaran([[0.024, 0], [0.015, 0.016], [0, 0.021]], 5), c.hias, { putar: [(z * Math.PI) / 2, 0, 0], posisi: [((i + 0.5) * lebar) / papan - lebar / 2, y, z * 0.082] }));
  }
  // Engsel berujung mata tombak.
  for (const y of [1.12, 2.31]) for (const s of [-1, 1]) g.push(logam(keping([[0, 0.045], [0.5, 0.034], [0.56, 0.085], [0.76, 0], [0.56, -0.085], [0.5, -0.034], [0, -0.045]].map(([a, b]) => [s * a!, s * b!] as const), 0.016), c.besi, { posisi: [-s * (lebar / 2 - 0.03), y, z * 0.073] }, 0.4));
  // Pelat dan gelang penarik.
  for (const s of [-1, 1]) g.push(logam(putaran([[0, 0], [0.095, 0.002], [0.1, 0.012], [0.05, 0.026], [0, 0.034]], 10), c.besi, { putar: [(z * Math.PI) / 2, 0, 0], posisi: [s * 0.24, 1.42, z * 0.066] }), logam(new TorusGeometry(0.105, 0.0145, 5, 13), c.hias, { putar: [z * 0.13, 0, 0], posisi: [s * 0.24, 1.32, z * 0.112] }));
  return g;
}

/** Rantai bersilang di satu sisi, yang menahan pintu selama penjaganya masih hidup. */
function belenggu(l: number, c: Corak, z: number): BufferGeometry[] {
  const g: BufferGeometry[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) {
    const f = i / 17 - 0.5;
    if (Math.abs(f) < 0.07) continue;
    g.push(logam(new TorusGeometry(0.082, 0.021, 3, 7), c.besi, { skala: [1.45, 0.78, 1], putar: [i % 2 ? 1.1 : 0, 0, s * 0.69], posisi: [f * (l - 0.35), 1.72 + s * f * 2.2, z * (0.125 + (i % 2) * 0.012)] }));
  }
  g.push(logam(putaran([[0, 0], [0.27, 0.004], [0.3, 0.02], [0.27, 0.045], [0.21, 0.034], [0.19, 0.046], [0, 0.05]], 18), c.besi, { putar: [(z * Math.PI) / 2, 0, 0], posisi: [0, 1.72, z * 0.1] }));
  g.push(olah(new CylinderGeometry(0.188, 0.188, 0.012, 24), { warna: 0x0c0807, putar: [Math.PI / 2, 0, 0], posisi: [0, 1.72, z * 0.147] }));
  for (let i = 0; i < 6; i++) g.push(logam(bolaKecil(), c.hias, { posisi: [Math.cos(i * 1.047) * 0.245, 1.72 + Math.sin(i * 1.047) * 0.245, z * 0.146] }));
  return g;
}
const bolaKecil = () => new CylinderGeometry(0.012, 0.018, 0.02, 7).rotateX(Math.PI / 2);

/** Lambang di segel: lingkaran, garis silang, dan titik di tengahnya. */
function lambang(r: number, z: number): BufferGeometry[] {
  const o = { warna: 0xffffff, ragam: 0 };
  const g = [olah(new TorusGeometry(r, r * 0.05, 3, 20).translate(0, 0, z), o), olah(new TorusGeometry(r * 0.36, r * 0.05, 3, 12).translate(0, 0, z), o)];
  for (let i = 0; i < 3; i++) g.push(olah(new BoxGeometry(r * 0.07, r * 1.72, 0.004), { ...o, putar: [0, 0, (i * Math.PI) / 3], posisi: [0, 0, z] }));
  return g;
}
const nyalakan = (warna: number) => new MeshBasicMaterial({ color: warna, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });

/** Hiasan kecil. Bayangannya sudah tertutup bayangan papannya. */
export const tanpaBayangan = (m: Mesh): Mesh => {
  m.castShadow = false;
  return m;
};

export function pintu(o: Objek, t: Tema): RupaObjek {
  const c = CORAK[t.hiasan];
  const [grup, daun] = [new Group(), new Group()];
  // Hanya sisi yang menghadap pemain yang digambar.
  const rinci = [1, -1].map((z) => tanpaBayangan(gabung([...besiPintu(o.lebar!, c, z), ...(o.kunci === 'siap' ? [] : belenggu(o.lebar!, c, z))])));
  daun.add(gabung(papanPintu(o.lebar!, c)), ...rinci);
  const bahan = nyalakan(SEGEL);
  const segel = o.kunci === 'siap' ? null : gabung([1, -1].flatMap((s) => lambang(0.16, 0.16).map((g) => (s > 0 ? g : g.rotateY(Math.PI)))), bahan);
  if (segel) {
    segel.receiveShadow = false;
    segel.position.y = 1.72;
    daun.add(tanpaBayangan(segel));
  }
  grup.add(gabung(kusen(o.lebar!, t, c)), daun);
  const dasar = new Color(SEGEL);
  return {
    grup,
    lama: 0.42,
    atur: (n, w, arah, jauh) => {
      // Paku dan rantainya tidak terbaca dari jauh.
      rinci.forEach((m, i) => (m.visible = jauh < JAUH_RINCI && Math.abs(arah) < Math.PI / 2 === !i));
      daun.position.set(n > 0.01 && n < 0.99 ? Math.sin(w * 70) * 0.008 : 0, -(1 - n) * (TINGGI + 0.1), 0);
      daun.visible = n > 0.01;
      if (!segel) return;
      segel.rotation.z = w * 0.22;
      bahan.color.copy(dasar).multiplyScalar(n * (1 + 0.45 * Math.sin(w * 2.4)));
    },
  };
}

/** Tirai cahaya yang mengalir ke atas. Selama terkunci warnanya merah dan hampir padam. */
const bahanTirai = () => new ShaderMaterial({
  uniforms: { waktu: { value: 0 }, kunci: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float waktu, kunci;
float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acak(i), acak(i + vec2(1.0, 0.0)), f.x), mix(acak(i + vec2(0.0, 1.0)), acak(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = vUv * vec2(5.0, 3.4);
  float alir = derau(p * vec2(1.6, 0.7) + vec2(derau(p + waktu * 0.2) * 1.4, -waktu * 0.55)) * 0.6 + derau(p * vec2(4.2, 1.1) + vec2(0.0, -waktu * 1.25)) * 0.4;
  float berkas = pow(alir, 2.4) * 1.9;
  float tepi = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x) * smoothstep(1.0, 0.72, vUv.y);
  float bawah = exp(-vUv.y * 3.4) * 0.55;
  vec3 warna = mix(vec3(1.0, 0.55, 0.16), vec3(0.75, 0.06, 0.03), kunci);
  gl_FragColor = vec4(warna * (berkas + bawah) * tepi * mix(0.5, 0.2, kunci), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
});

export function gerbang(t: Tema): RupaObjek {
  const grup = new Group();
  const c = CORAK[t.hiasan];
  const p: BufferGeometry[] = [
    olah(new BoxGeometry(3.7, 0.12, 1.7, 5, 1, 2), { warna: t.batuGelap, goyang: 0.015, ragam: 0.1, posisi: [0, 0.03, 0.1] }),
    olah(new BoxGeometry(3.2, 0.12, 1.2, 4, 1, 2), { warna: t.batu, goyang: 0.015, ragam: 0.1, posisi: [0, 0.13, 0] }),
  ];
  const ukir: BufferGeometry[] = [];
  const hias: BufferGeometry[] = [];
  const garis = (x: number, y: number, l: number, h: number, putar = 0) => ukir.push(olah(new BoxGeometry(l, h, 0.012), { warna: 0xffffff, ragam: 0, putar: [0, 0, putar], posisi: [x, y, 0.366] }));
  for (const s of [-1, 1]) {
    p.push(olah(new BoxGeometry(0.88, 0.34, 0.92), { warna: t.batuGelap, goyang: 0.012, posisi: [s * 1.36, 0.32, 0] }));
    for (let i = 0; i < 5; i++) {
      const y = 0.76 + i * 0.52;
      p.push(olah(new BoxGeometry(i % 2 ? 0.66 : 0.72, 0.505, i % 2 ? 0.68 : 0.72), { warna: i % 2 ? t.batu : t.batuGelap, goyang: 0.012, ragam: 0.1, posisi: [s * 1.36, y, 0] }));
      // Aksara di setiap batu tiang.
      garis(s * 1.36, y, 0.026, 0.26);
      garis(s * 1.36 + 0.06 * (i % 2 ? 1 : -1), y + 0.05, 0.13, 0.024, (i % 3) * 0.5 - 0.5);
      if (i % 2) garis(s * 1.36 - 0.05, y - 0.07, 0.1, 0.024, 0.6);
    }
    p.push(olah(new BoxGeometry(0.86, 0.16, 0.86), { warna: t.batu, goyang: 0.01, posisi: [s * 1.36, 3.1, 0] }));
    hias.push(...[[0.95, 0.55, 0.24, 0.05], [1.16, 0.66, 0.36, 0.06], [1.42, 0.58, 0.18, 0.055]].map(([x, z, h, r]) => batangLilin(h!, r!).translate(s * x!, 0.08, z!)), ...[[0.95, 0.55, 0.24], [1.16, 0.66, 0.36], [1.42, 0.58, 0.18]].map(([x, z, h]) => olah(putaran([[0, 0], [0.014, 0.015], [0.015, 0.036], [0.005, 0.068], [0, 0.08]], 7), { warna: 0xffb048, pijar: 1.8, ragam: 0, posisi: [s * x!, 0.09 + h!, z!] })));
    // Anglo besi yang tergantung di sisi luar tiang.
    hias.push(logam(putaran([[0, 0], [0.09, 0.02], [0.16, 0.1], [0.18, 0.17], [0.165, 0.17], [0.12, 0.09], [0, 0.05]], 12), c.besi, { posisi: [s * 1.36, 2.52, 0.62] }), logam(pipa([[s * 1.36, 2.72, 0.34], [s * 1.36, 2.8, 0.52], [s * 1.36, 2.68, 0.62]], 0.018, 8, 6), c.besi), bola(0.1, [s * 1.36, 2.69, 0.62], 0xff6a20, { pijar: 1.1, skala: [1.5, 0.6, 1.5], goyang: 0.02, ragam: 0.5 }));
  }
  const batu = 9;
  for (let i = 0; i < batu; i++) {
    const s = ((i + 0.5) / batu) * Math.PI;
    const kunci = i === 4;
    p.push(olah(new BoxGeometry(0.6, kunci ? 0.8 : 0.62, kunci ? 0.84 : 0.7), { warna: i % 2 ? t.batu : t.batuGelap, goyang: 0.012, ragam: 0.1, putar: [0, 0, s - Math.PI / 2], posisi: [Math.cos(s) * 1.36, 3.16 + Math.sin(s) * 0.98, 0] }));
  }
  ukir.push(...lambang(0.21, 0.434).map((g) => g.translate(0, 4.14, 0)));
  // Jeruji yang turun selama terkunci.
  const jeruji: BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.29;
    jeruji.push(logam(new CylinderGeometry(0.027, 0.027, 3.5, 7), c.besi, { posisi: [x, 1.95, 0.02] }), logam(keping([[0, -0.16], [0.05, 0], [0, 0.07], [-0.05, 0]], 0.03), c.besi, { posisi: [x, 0.22, 0.02] }, 0.3));
  }
  for (const y of [0.75, 1.75, 2.75]) jeruji.push(logam(new BoxGeometry(2, 0.075, 0.075), c.besi, { posisi: [0, y, 0.02] }), ...Array.from({ length: 7 }, (_, i) => logam(bolaKecil(), c.hias, { posisi: [(i - 3) * 0.29, y, 0.066] })));
  const turun = tanpaBayangan(gabung(jeruji));
  const gelap = new Mesh(new PlaneGeometry(2.15, 4).translate(0, 2, -0.16), new MeshBasicMaterial({ color: 0x050403, fog: false }));
  const tirai = new Mesh(new PlaneGeometry(2.05, 3.9).translate(0, 2.05, -0.06), bahanTirai());
  const bahan = nyalakan(0xffc060);
  const aksara = gabung(ukir, bahan);
  aksara.castShadow = aksara.receiveShadow = false;
  const [terbuka, tertutup] = [new Color(0xffb84a), new Color(SEGEL)];
  const kecil = tanpaBayangan(gabung(hias));
  grup.add(gabung(p), kecil, gelap, tirai, turun, aksara);
  return {
    grup,
    lama: 0.7,
    atur: (n, w, _, jauh) => {
      kecil.visible = jauh < JAUH_RINCI * 1.6;
      turun.position.y = (1 - n) * 3.7;
      turun.visible = n > 0.01;
      tirai.material.uniforms.waktu!.value = w;
      tirai.material.uniforms.kunci!.value = n;
      bahan.color.copy(terbuka).lerp(tertutup, n).multiplyScalar(0.75 + 0.25 * Math.sin(w * 1.8));
    },
  };
}
