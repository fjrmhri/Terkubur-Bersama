import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, NormalBlending, ShaderMaterial, Vector3, Vector4, type Object3D } from 'three';
import type { JenisSenjata } from '../../data/senjata';
import { WARNA_TANDA, type Tanda } from '../../data/tanda';
import type { KumpulanPendar } from './pendar';

const acak = (dari: number, ke: number) => dari + Math.random() * (ke - dari);
export const warnaTanda = (t: Tanda): number => new Color(WARNA_TANDA[t]).getHex();
/** Garis di badan senjata tempat tandanya keluar, dan lebar sebarannya. Koordinatnya mengikuti genggaman. */
const JALUR: Record<JenisSenjata, { a: readonly [number, number, number]; b: readonly [number, number, number]; r: number }> = {
  pedang: { a: [0, 0.18, 0], b: [0, 1.02, 0], r: 0.022 },
  busur: { a: [0, -0.6, 0.14], b: [0, 0.6, 0.14], r: 0.02 },
  mage: { a: [0, 0.68, 0], b: [0, 0.86, 0], r: 0.045 },
  scholar: { a: [0, 0.6, 0], b: [0, 0.86, 0], r: 0.1 },
  perisai: { a: [0, 0.52, -0.12], b: [0, 0.64, 0.12], r: 0.075 },
  buku: { a: [-0.16, -0.1, 0.07], b: [0.16, 0.14, 0.07], r: 0.05 },
  lonceng: { a: [0, 0.2, 0], b: [0, 0.76, 0], r: 0.06 },
};
/** Pangkal dan ujung yang meninggalkan pita saat ditebaskan. */
const BILAH: Partial<Record<JenisSenjata, readonly [number, number]>> = { pedang: [0.32, 1.06], perisai: [0.42, 0.72], lonceng: [0.4, 0.82] };

/** Terang lampu yang dipinjam senjata, supaya tandanya ikut menerangi sekitar. */
export const TERANG_TANDA: Record<Tanda, number> = { api: 5, es: 2.2, darah: 1, cahaya: 4, gema: 2, bayangan: 0 };

interface Kulit {
  warna: number;
  /** Kerapatan, kecepatan mengalir, ketajaman urat, denyut per detik, dan kuatnya. */
  rapat: number;
  laju: number;
  tajam: number;
  denyut: number;
  kuat: number;
}

const KULIT: Record<Tanda, Kulit> = {
  api: { warna: 0xff5a14, rapat: 13, laju: 0.55, tajam: 5, denyut: 2.2, kuat: 1.5 },
  es: { warna: 0x8fd8ff, rapat: 9, laju: 0.02, tajam: 2.2, denyut: 0.3, kuat: 0.75 },
  darah: { warna: 0x6a0502, rapat: 8, laju: 0.1, tajam: 2.4, denyut: 1.15, kuat: 1.25 },
  cahaya: { warna: 0xffd873, rapat: 7, laju: 0.3, tajam: 4, denyut: 0.6, kuat: 1 },
  gema: { warna: 0xa070f0, rapat: 6, laju: 0.9, tajam: 6, denyut: 1.8, kuat: 1.1 },
  bayangan: { warna: 0x030205, rapat: 8, laju: 0.25, tajam: 1.2, denyut: 0.5, kuat: 0.9 },
};

/** Tanda yang melapisi warna senjatanya, bukan menyala di atasnya. */
const MENUTUPI: ReadonlySet<Tanda> = new Set(['bayangan', 'darah']);
/** Jam bersama semua kulit senjata. */
const WAKTU = { value: 0 };
export const majukanTanda = (waktu: number): void => {
  WAKTU.value = waktu % 600;
};

/** Tetesan dan cipratan darah mengikuti pilihan pemain. */
let berdarah = true;
export const aturDarah = (ya: boolean): void => {
  berdarah = ya;
};

const bahanKulit = new Map<string, ShaderMaterial>();
function kulit(tanda: Tanda, jenis: JenisSenjata): ShaderMaterial {
  const kunci = `${tanda}:${jenis}`;
  const ada = bahanKulit.get(kunci);
  if (ada) return ada;
  const k = KULIT[tanda];
  const { a, b } = JALUR[jenis];
  const bawah = Math.min(a[1], b[1]);
  const menutupi = MENUTUPI.has(tanda);
  // Angkanya dikirim sebagai uniform, jadi semua tanda dan senjata cukup memakai satu shader.
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    blending: menutupi ? NormalBlending : AdditiveBlending,
    uniforms: {
      waktu: WAKTU, warna: { value: new Color(k.warna).multiplyScalar(menutupi ? 1 : k.kuat) }, pekat: { value: menutupi ? k.kuat : 1 },
      aliran: { value: new Vector4(k.rapat, k.laju * k.rapat, k.tajam, k.denyut * Math.PI * 2) }, bawah: { value: bawah },
    },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float waktu, pekat, bawah; uniform vec3 warna; uniform vec4 aliran;
float h(vec3 p) { p = fract(p * 0.3183099 + 0.1) * 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  vec3 p = vP * aliran.x * vec3(1.6, 1.0, 1.6) - vec3(0.0, waktu * aliran.y, 0.0);
  float urat = pow(max(0.0, 1.0 - abs(2.0 * n(p) - 1.0)), aliran.z) + 0.5 * pow(max(0.0, 1.0 - abs(2.0 * n(p * 2.3 + 7.0) - 1.0)), aliran.z * 1.3);
  float naik = smoothstep(bawah - 0.12, bawah + 0.18, vP.y);
  float denyut = 0.72 + 0.28 * sin(waktu * aliran.w - vP.y * 5.0);
  gl_FragColor = vec4(warna, clamp(urat * naik * denyut * pekat, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  bahanKulit.set(kunci, m);
  return m;
}

/** Melapisi senjata dengan urat energi tandanya. */
export function lapisi(senjata: Object3D, tanda: Tanda, jenis: JenisSenjata): void {
  const mesh: Mesh[] = [];
  senjata.traverse((o) => (o as Mesh).isMesh && !o.userData.kulit && mesh.push(o as Mesh));
  for (const m of mesh) {
    const k = new Mesh(m.geometry, kulit(tanda, jenis));
    k.userData.kulit = true;
    k.renderOrder = 5;
    m.add(k);
  }
}

/** Titik keluar tanda per detik, sebelum dikali kelangkaannya. */
const LAJU: Record<Tanda, number> = { api: 42, es: 15, darah: 7, cahaya: 13, gema: 1.5, bayangan: 24 };
/** Titikan terbanyak dalam satu bingkai, supaya layar yang tersendat tidak memancarkan semuanya sekaligus. */
const SEKALI_MAKS = 10;

/** Satu titikan tanda di `p`. `skala` 1 untuk senjata di tangan. */
function satu(ke: KumpulanPendar, tanda: Tanda, p: Vector3, skala: number): void {
  const { x, y, z } = p;
  const s = skala;
  switch (tanda) {
    case 'api':
      if (Math.random() < 0.14) return ke.pancar({ x, y, z, vx: acak(-0.12, 0.12) * s, vy: acak(0.3, 0.7) * s, vz: acak(-0.12, 0.12) * s, lama: acak(0.5, 1), besar: 0.007 * s, akhir: 0.002, warna: 0xffc060, warnaAkhir: 0xff3a08, kuat: 2.2, seret: 0.8 });
      return ke.pancar({ x, y, z, vx: acak(-0.05, 0.05) * s, vy: acak(0.16, 0.34) * s, vz: acak(-0.05, 0.05) * s, lama: acak(0.3, 0.55), besar: acak(0.055, 0.095) * s, akhir: 0.012 * s, warna: 0xff9a30, warnaAkhir: 0xb81c02, kuat: 0.75, putar: acak(-0.35, 0.35), bentuk: 'lidah' });
    case 'es':
      if (Math.random() < 0.3) return ke.pancar({ x, y, z, lama: acak(0.25, 0.5), besar: acak(0.02, 0.045) * s, akhir: 0, warna: 0xdff6ff, kuat: 1.3, putar: acak(0, 1), bentuk: 'kilau' });
      return ke.pancar({ x, y, z, vx: acak(-0.05, 0.05) * s, vy: -acak(0.08, 0.2) * s, vz: acak(-0.05, 0.05) * s, lama: acak(0.7, 1.2), besar: 0.03 * s, akhir: 0.12 * s, warna: 0x7cc4e8, warnaAkhir: 0x3a7a9c, kuat: 0.2 });
    case 'darah':
      if (!berdarah || Math.random() < 0.25) return ke.pancar({ x, y, z, lama: 0.5, besar: 0.05 * s, akhir: 0.11 * s, warna: 0xa01005, warnaAkhir: 0x400300, kuat: 0.3 });
      return ke.pancar({ x, y, z, vy: -0.05, naik: -3.2 * s, lama: 0.6, besar: 0.014 * s, akhir: 0.009 * s, warna: 0x7a0d06, warnaAkhir: 0x3a0402, kuat: 1, asap: true });
    case 'cahaya': {
      const a = Math.random() * Math.PI * 2;
      return ke.pancar({ x: x + Math.cos(a) * 0.05 * s, y, z: z + Math.sin(a) * 0.05 * s, vx: -Math.sin(a) * 0.09 * s, vy: acak(0.04, 0.14) * s, vz: Math.cos(a) * 0.09 * s, lama: acak(0.8, 1.5), besar: acak(0.008, 0.02) * s, akhir: 0.004 * s, warna: 0xffeab0, warnaAkhir: 0xf0b83a, kuat: 1.6, bentuk: Math.random() < 0.3 ? 'kilau' : 'bulat' });
    }
    case 'gema': return ke.pancar({ x, y, z, lama: 0.8, besar: 0.03 * s, akhir: acak(0.2, 0.32) * s, warna: 0xb890ff, warnaAkhir: 0x5a30a0, kuat: 0.5, bentuk: 'cincin' });
    case 'bayangan':
      if (Math.random() < 0.12) return ke.pancar({ x, y, z, vy: 0.12 * s, lama: 0.5, besar: 0.012 * s, akhir: 0.003, warna: 0xb8b0d0, warnaAkhir: 0x4a4460, kuat: 1.1 });
      return ke.pancar({ x, y, z, vx: acak(-0.07, 0.07) * s, vy: acak(0.02, 0.16) * s, vz: acak(-0.07, 0.07) * s, lama: acak(0.6, 1.1), besar: 0.03 * s, akhir: acak(0.11, 0.2) * s, warna: 0x050308, warnaAkhir: 0x0c0812, kuat: 0.7, asap: true });
  }
}

/** Memancarkan tanda dari senjata yang sedang dipegang, tergeletak, atau melayang. */
export class PancaranTanda {
  private sisa = 0;
  private readonly p = new Vector3();

  constructor(private readonly tanda: Tanda, private readonly jenis: JenisSenjata, private readonly langka: number) {}

  /** `ruang` mengubah titik di badan senjata ke ruang milik `ke`. */
  gerak(dt: number, ke: KumpulanPendar, ruang: (p: Vector3) => Vector3, kali = 1, skala = 1): void {
    this.sisa += dt * LAJU[this.tanda] * (0.7 + this.langka * 0.2) * kali;
    this.sisa = Math.min(this.sisa, SEKALI_MAKS);
    for (; this.sisa >= 1; this.sisa--) satu(ke, this.tanda, ruang(this.titik()), skala);
  }

  private titik(): Vector3 {
    const { a, b, r } = JALUR[this.jenis];
    const t = Math.random();
    return this.p.set(a[0] + (b[0] - a[0]) * t + acak(-r, r), a[1] + (b[1] - a[1]) * t + acak(-r, r) * 0.4, a[2] + (b[2] - a[2]) * t + acak(-r, r));
  }
}

/** Tengah garis tanda, untuk letak lampunya. */
export const tengahTanda = (jenis: JenisSenjata, ke: Vector3): Vector3 => {
  const { a, b } = JALUR[jenis];
  return ke.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};

/** Letupan saat serangan bertanda mengenai sesuatu. */
export function letupkan(ke: KumpulanPendar, tanda: Tanda, x: number, y: number, z: number, keras: boolean): void {
  const k = keras ? 1.6 : 1;
  const ulang = (n: number, f: (vx: number, vy: number, vz: number) => void) => {
    for (let i = 0; i < Math.round(n * k); i++) {
      const [s, t] = [Math.random() * Math.PI * 2, acak(-0.4, 1)];
      f(Math.cos(s) * Math.sqrt(1 - t * t), t, Math.sin(s) * Math.sqrt(1 - t * t));
    }
  };
  switch (tanda) {
    case 'api':
      ulang(12, (a, b, c) => ke.pancar({ x, y, z, vx: a * 1.4, vy: b * 1.1 + 0.6, vz: c * 1.4, lama: acak(0.25, 0.5), besar: acak(0.1, 0.18) * k, akhir: 0.03, warna: 0xffa030, warnaAkhir: 0xa01400, kuat: 0.9, seret: 3, bentuk: 'lidah', putar: acak(-0.6, 0.6) }));
      ulang(9, (a, b, c) => ke.pancar({ x, y, z, vx: a * 3, vy: b * 2.6 + 1, vz: c * 3, naik: -5, lama: acak(0.4, 0.8), besar: 0.02, akhir: 0.005, warna: 0xffd080, warnaAkhir: 0xff3000, kuat: 2.4, seret: 1.2 }));
      return ke.pancar({ x, y, z, lama: 0.16, besar: 0.35 * k, akhir: 0.55 * k, warna: 0xff8a30, kuat: 0.8 });
    case 'es':
      ulang(14, (a, b, c) => ke.pancar({ x, y, z, vx: a * 2.6, vy: b * 2 + 0.6, vz: c * 2.6, naik: -6, lama: acak(0.35, 0.7), besar: acak(0.03, 0.07), akhir: 0.02, warna: 0xdff6ff, warnaAkhir: 0x5ab0e0, kuat: 1.4, seret: 1.4, bentuk: 'kilau', putar: acak(0, 3) }));
      return ulang(7, (a, b, c) => ke.pancar({ x, y, z, vx: a * 0.7, vy: b * 0.3, vz: c * 0.7, lama: acak(0.7, 1.1), besar: 0.1, akhir: 0.38 * k, warna: 0x8accec, warnaAkhir: 0x35708c, kuat: 0.28, seret: 2 }));
    case 'darah':
      if (berdarah) ulang(16, (a, b, c) => ke.pancar({ x, y, z, vx: a * 2.4, vy: b * 1.8 + 1.1, vz: c * 2.4, naik: -8, lama: acak(0.35, 0.65), besar: acak(0.018, 0.045), akhir: 0.01, warna: 0x8a0f08, warnaAkhir: 0x300301, kuat: 1, seret: 0.6, asap: true }));
      return ke.pancar({ x, y, z, lama: 0.28, besar: 0.16 * k, akhir: 0.42 * k, warna: 0xd01808, warnaAkhir: 0x400300, kuat: 0.7 });
    case 'cahaya':
      ke.pancar({ x, y, z, lama: 0.2, besar: 0.26 * k, akhir: 0.36 * k, warna: 0xfff0c0, kuat: 1, bentuk: 'kilau', putar: 0.4 });
      ke.pancar({ x, y, z, lama: 0.2, besar: 0.2 * k, akhir: 0.4 * k, warna: 0xffdc8a, kuat: 0.6 });
      return ulang(13, (a, b, c) => ke.pancar({ x, y, z, vx: a * 1.5, vy: b * 1.5 + 0.5, vz: c * 1.5, naik: 0.5, lama: acak(0.6, 1.1), besar: acak(0.018, 0.04), akhir: 0.006, warna: 0xffeab0, warnaAkhir: 0xf0b83a, kuat: 1.8, seret: 2.4 }));
    case 'gema':
      for (const [i, r] of [0.3, 0.5, 0.72].entries()) ke.pancar({ x, y, z, lama: 0.3 + i * 0.12, besar: 0.05, akhir: r * k, warna: 0xc8a4ff, warnaAkhir: 0x5a30a0, kuat: 0.6 - i * 0.12, bentuk: 'cincin' });
      return ke.pancar({ x, y: 0.06, z, lama: 0.7, besar: 0.2, akhir: 2.3 * k, warna: 0xb08ae0, warnaAkhir: 0x3a2070, kuat: 0.6, bentuk: 'cincinLantai' });
    case 'bayangan':
      ulang(11, (a, b, c) => ke.pancar({ x, y, z, vx: a * 1.1, vy: b * 0.7 + 0.2, vz: c * 1.1, lama: acak(0.6, 1.1), besar: 0.09, akhir: acak(0.24, 0.42) * k, warna: 0x040206, warnaAkhir: 0x0c0812, kuat: 0.75, seret: 2.6, asap: true }));
      return ulang(5, (a, b, c) => ke.pancar({ x, y, z, vx: a * 2.4, vy: b * 2, vz: c * 2.4, lama: 0.3, besar: 0.016, akhir: 0.004, warna: 0xc8c2d8, warnaAkhir: 0x5a5468, kuat: 1.2, seret: 2 }));
  }
}

const RUAS = 26;
const LAMA_PITA = 0.17;

/** Pita cahaya yang ditinggalkan bilah saat ditebaskan. */
export class PitaJejak {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly titik: { a: Vector3; b: Vector3; umur: number }[] = [];
  private readonly bilah: readonly [number, number] | undefined;
  private readonly dasar: Color;

  constructor(tanda: Tanda, jenis: JenisSenjata) {
    this.bilah = BILAH[jenis];
    this.dasar = new Color(tanda === 'bayangan' ? 0x07040c : tanda === 'darah' ? 0xc01408 : warnaTanda(tanda));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(RUAS * 6), 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(new Float32Array(RUAS * 8), 4).setUsage(DynamicDrawUsage));
    g.setIndex(Array.from({ length: RUAS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    g.setDrawRange(0, 0);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false, blending: tanda === 'bayangan' ? NormalBlending : AdditiveBlending }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  /** Mencatat letak bilah sekarang. `ruang` mengubah titik di badan senjata ke ruang pitanya. `mundur` adalah umurnya. */
  catat(ruang: (p: Vector3) => Vector3, mundur = 0): void {
    if (!this.bilah) return;
    if (this.titik.length >= RUAS) this.titik.shift();
    this.titik.push({ a: ruang(new Vector3(0, this.bilah[0], 0)).clone(), b: ruang(new Vector3(0, this.bilah[1], 0)).clone(), umur: mundur });
  }

  gerak(dt: number): void {
    for (const t of this.titik) t.umur += dt;
    while (this.titik.length && this.titik[0]!.umur > LAMA_PITA) this.titik.shift();
    const g = this.mesh.geometry;
    const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
    this.titik.forEach(({ a, b, umur }, i) => {
      p.setXYZ(i * 2, a.x, a.y, a.z);
      p.setXYZ(i * 2 + 1, b.x, b.y, b.z);
      const kuat = Math.max(0, 1 - umur / LAMA_PITA) ** 1.5;
      const { r, g: h, b: l } = this.dasar;
      c.setXYZW(i * 2, r, h, l, kuat * 0.08);
      c.setXYZW(i * 2 + 1, r * 2, h * 2, l * 2, kuat * 0.85);
    });
    p.needsUpdate = c.needsUpdate = true;
    g.setDrawRange(0, Math.max(0, this.titik.length - 1) * 6);
    this.mesh.visible = this.titik.length > 1;
  }

  lepas(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
