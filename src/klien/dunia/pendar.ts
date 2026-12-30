import { AdditiveBlending, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, NormalBlending, ShaderMaterial } from 'three';

/** Bentuk setiap titik. Cincin lantai mendatar, dan yang lain selalu menghadap mata. */
export const BENTUK = { bulat: 0, cincin: 1, kilau: 2, lembar: 3, cincinLantai: 4, lidah: 5 } as const;
export type Bentuk = keyof typeof BENTUK;

export interface Titikan {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  /** Umur dalam detik. */
  lama: number;
  /** Jari-jari di awal dan akhir umurnya. */
  besar: number;
  akhir?: number;
  warna: number;
  warnaAkhir?: number;
  /** Terang untuk yang menyala, atau kepekatan untuk asap. */
  kuat: number;
  /** Percepatan ke atas dan hambatan udara. */
  naik?: number;
  seret?: number;
  putar?: number;
  bentuk?: Bentuk;
  /** Menutupi yang di belakangnya, bukan meneranginya. */
  asap?: boolean;
}

const VERTEKS = `attribute vec4 iLetak; attribute vec4 iWarna; attribute vec2 iLain; varying vec4 vWarna; varying vec2 vUv; varying float vBentuk; uniform float pekat;
void main() {
  vUv = position.xy; vWarna = iWarna; vBentuk = iLain.y;
  vec4 mv = modelViewMatrix * vec4(iLetak.xyz, 1.0);
  float c = cos(iLain.x), s = sin(iLain.x);
  vec2 sisi = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * iLetak.w;
  if (vBentuk > 3.5 && vBentuk < 4.5) mv = modelViewMatrix * vec4(iLetak.xyz + vec3(sisi.x, 0.0, sisi.y), 1.0);
  else mv.xy += sisi;
  float jauh = length(mv.xyz) * pekat;
  vWarna.a *= exp(-jauh * jauh);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMEN = `varying vec4 vWarna; varying vec2 vUv; varying float vBentuk;
void main() {
  float r = length(vUv);
  float a;
  if (vBentuk < 0.5) { a = max(0.0, 1.0 - r); a *= a; }
  else if (vBentuk < 1.5 || (vBentuk > 3.5 && vBentuk < 4.5)) a = smoothstep(0.74, 0.92, r) * smoothstep(1.0, 0.94, r);
  else if (vBentuk < 2.5) { vec2 q = abs(vUv); a = max(0.0, 1.0 - r) * (max(0.0, 1.0 - q.x * 9.0) + max(0.0, 1.0 - q.y * 9.0) + 0.35 * max(0.0, 1.0 - r * 3.0)); }
  else if (vBentuk < 3.5) a = step(abs(vUv.x), 0.7) * step(abs(vUv.y), 0.95) * (0.8 + 0.2 * step(0.5, fract(vUv.y * 4.0)));
  else { float lebar = mix(0.62, 0.05, smoothstep(-0.6, 1.0, vUv.y)); a = smoothstep(lebar, lebar * 0.15, abs(vUv.x)) * smoothstep(-1.0, -0.45, vUv.y) * smoothstep(1.0, 0.1, vUv.y); }
  a *= vWarna.a;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vWarna.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const KOLOM = 20;
const [X, Y, Z, VX, VY, VZ, SISA, LAMA, BESAR, AKHIR, R, G, B, R2, G2, B2, KUAT, NAIK, SERET, PUTAR] = Array.from({ length: KOLOM }, (_, i) => i) as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
const warna = new Color();

/** Satu jenis campuran: yang menyala, atau yang menutupi. */
class Kelompok {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly isi: Float32Array;
  private readonly bentuk: Uint8Array;
  private berikut = 0;
  private hidup = 0;

  constructor(private batas: number, asap: boolean) {
    this.isi = new Float32Array(batas * KOLOM);
    this.bentuk = new Uint8Array(batas);
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [nama, n] of [['iLetak', 4], ['iWarna', 4], ['iLain', 2]] as const) g.setAttribute(nama, new InstancedBufferAttribute(new Float32Array(batas * n), n).setUsage(DynamicDrawUsage));
    g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({ vertexShader: VERTEKS, fragmentShader: FRAGMEN, uniforms: { pekat: { value: 0 } }, transparent: true, depthWrite: false, blending: asap ? NormalBlending : AdditiveBlending }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = asap ? 6 : 7;
  }

  atur(batas: number): void {
    this.batas = Math.min(batas, this.bentuk.length);
    this.berikut %= this.batas;
    this.isi.fill(0, this.batas * KOLOM);
  }

  pancar(t: Titikan): void {
    const { isi } = this;
    const o = this.berikut * KOLOM;
    this.bentuk[this.berikut] = BENTUK[t.bentuk ?? 'bulat'];
    this.berikut = (this.berikut + 1) % this.batas;
    isi[o + X] = t.x;
    isi[o + Y] = t.y;
    isi[o + Z] = t.z;
    isi[o + VX] = t.vx ?? 0;
    isi[o + VY] = t.vy ?? 0;
    isi[o + VZ] = t.vz ?? 0;
    isi[o + SISA] = isi[o + LAMA] = t.lama;
    isi[o + BESAR] = t.besar;
    isi[o + AKHIR] = t.akhir ?? t.besar;
    warna.setHex(t.warna).toArray(isi, o + R);
    warna.setHex(t.warnaAkhir ?? t.warna).toArray(isi, o + R2);
    isi[o + KUAT] = t.kuat;
    isi[o + NAIK] = t.naik ?? 0;
    isi[o + SERET] = t.seret ?? 0;
    isi[o + PUTAR] = t.putar ?? 0;
    this.hidup = Math.max(this.hidup, 1);
  }

  /** `geser` menambah kecepatan semua titik, misalnya saat kamera berputar. */
  gerak(dt: number, geser: readonly [number, number, number], asap: boolean): void {
    const { isi, mesh } = this;
    if (!this.hidup) return;
    const g = mesh.geometry;
    const [letak, rupa, lain] = [g.getAttribute('iLetak').array, g.getAttribute('iWarna').array, g.getAttribute('iLain').array] as [Float32Array, Float32Array, Float32Array];
    let n = 0;
    for (let i = 0; i < this.batas; i++) {
      const o = i * KOLOM;
      if (isi[o + SISA]! <= 0) continue;
      isi[o + SISA]! -= dt;
      const sisa = isi[o + SISA]!;
      if (sisa <= 0) continue;
      const hambat = Math.exp(-isi[o + SERET]! * dt);
      isi[o + VX]! *= hambat;
      isi[o + VY] = isi[o + VY]! * hambat + isi[o + NAIK]! * dt;
      isi[o + VZ]! *= hambat;
      isi[o + X]! += (isi[o + VX]! + geser[0]) * dt;
      isi[o + Y]! += (isi[o + VY]! + geser[1]) * dt;
      isi[o + Z]! += (isi[o + VZ]! + geser[2]) * dt;
      const t = 1 - sisa / isi[o + LAMA]!;
      // Muncul cepat lalu memudar, supaya tidak ada titik yang tiba-tiba ada.
      const kuat = isi[o + KUAT]! * Math.min(1, t * 8 + 0.2) * (1 - t) ** (asap ? 1.2 : 0.8);
      letak[n * 4] = isi[o + X]!;
      letak[n * 4 + 1] = isi[o + Y]!;
      letak[n * 4 + 2] = isi[o + Z]!;
      letak[n * 4 + 3] = isi[o + BESAR]! + (isi[o + AKHIR]! - isi[o + BESAR]!) * (1 - (1 - t) * (1 - t));
      // Yang menyala menyimpan terangnya di warna, supaya bisa lebih terang dari putih di efek layar.
      const terang = asap ? 1 : Math.max(1, kuat);
      rupa[n * 4] = (isi[o + R]! + (isi[o + R2]! - isi[o + R]!) * t) * terang;
      rupa[n * 4 + 1] = (isi[o + G]! + (isi[o + G2]! - isi[o + G]!) * t) * terang;
      rupa[n * 4 + 2] = (isi[o + B]! + (isi[o + B2]! - isi[o + B]!) * t) * terang;
      rupa[n * 4 + 3] = Math.min(1, kuat);
      lain[n * 2] = isi[o + PUTAR]! * (1 + t);
      lain[n * 2 + 1] = this.bentuk[i]!;
      n++;
    }
    this.hidup = n;
    g.instanceCount = n;
    for (const nama of ['iLetak', 'iWarna', 'iLain']) {
      const a = g.getAttribute(nama) as InstancedBufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  kosongkan(): void {
    this.isi.fill(0);
    this.hidup = 0;
    this.mesh.geometry.instanceCount = 0;
  }
}

/** Kumpulan titik cahaya dan asap. Letaknya mengikuti `grup`, jadi bisa di dunia atau menempel di kamera. */
export class KumpulanPendar {
  readonly grup = new Group();
  private readonly nyala: Kelompok;
  private readonly asap: Kelompok;

  constructor(maks: number) {
    this.nyala = new Kelompok(maks, false);
    this.asap = new Kelompok(Math.ceil(maks / 3), true);
    this.grup.add(this.asap.mesh, this.nyala.mesh);
  }

  atur(banyak: number): void {
    this.nyala.atur(banyak);
    this.asap.atur(Math.ceil(banyak / 3));
  }

  /** Kepekatan kabut, supaya yang jauh ikut hilang. */
  set pekat(n: number) {
    this.nyala.mesh.material.uniforms.pekat!.value = this.asap.mesh.material.uniforms.pekat!.value = n;
  }

  pancar(t: Titikan): void {
    (t.asap ? this.asap : this.nyala).pancar(t);
  }

  gerak(dt: number, geser: readonly [number, number, number] = [0, 0, 0]): void {
    this.nyala.gerak(dt, geser, false);
    this.asap.gerak(dt, geser, true);
  }

  kosongkan(): void {
    this.nyala.kosongkan();
    this.asap.kosongkan();
  }
}
