import {
  AdditiveBlending, BufferGeometry, DepthTexture, Float32BufferAttribute, HalfFloatType, Matrix4, Mesh, NoBlending, NoToneMapping, OrthographicCamera, Scene, ShaderMaterial, SRGBColorSpace, UnsignedByteType, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
  type Color, type IUniform, type PerspectiveCamera, type PointLight, type WebGLProgram, type WebGLRenderer,
} from 'three';
import './shader-aman';
import type { Tema } from './tema';
import { EFEK_LAYAR, LAMPU_DUNIA, type PilihanGrafik } from '../../data/tampilan';

const TITIK = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const SALIN = 'varying vec2 vUv; uniform sampler2D warna; void main() { gl_FragColor = vec4(texture2D(warna, vUv).rgb, 1.0); }';

/** Mengecilkan dengan 13 cuplikan supaya titik terang tidak berkedip. Langkah pertama hanya mengambil yang terang. */
const KECILKAN = `#include <common>
varying vec2 vUv; uniform sampler2D warna; uniform vec2 titik; uniform float ambang;
vec3 ambil(vec2 g) { return min(bersihkan(texture2D(warna, vUv + g * titik).rgb), vec3(12.0)); }
void main() {
  vec3 dalam = ambil(vec2(-1.0, -1.0)) + ambil(vec2(1.0, -1.0)) + ambil(vec2(-1.0, 1.0)) + ambil(vec2(1.0, 1.0));
  vec3 luar = ambil(vec2(-2.0, -2.0)) + ambil(vec2(2.0, -2.0)) + ambil(vec2(-2.0, 2.0)) + ambil(vec2(2.0, 2.0));
  vec3 sisi = ambil(vec2(0.0, -2.0)) + ambil(vec2(-2.0, 0.0)) + ambil(vec2(2.0, 0.0)) + ambil(vec2(0.0, 2.0));
  vec3 c = dalam * 0.125 + luar * 0.03125 + sisi * 0.0625 + ambil(vec2(0.0)) * 0.125;
  float terang = max(c.r, max(c.g, c.b));
  float lutut = clamp(terang - ambang * 0.6, 0.0, ambang * 0.8);
  c *= max(terang - ambang, lutut * lutut / (ambang * 1.6 + 1e-4)) / max(terang, 1e-4);
  gl_FragColor = vec4(c, 1.0);
}`;
const BESARKAN = `varying vec2 vUv; uniform sampler2D warna; uniform vec2 titik;
vec3 ambil(vec2 g) { return texture2D(warna, vUv + g * titik).rgb; }
void main() {
  vec3 c = ambil(vec2(0.0)) * 4.0 + (ambil(vec2(-1.0, 0.0)) + ambil(vec2(1.0, 0.0)) + ambil(vec2(0.0, -1.0)) + ambil(vec2(0.0, 1.0))) * 2.0
    + ambil(vec2(-1.0, -1.0)) + ambil(vec2(1.0, -1.0)) + ambil(vec2(-1.0, 1.0)) + ambil(vec2(1.0, 1.0));
  gl_FragColor = vec4(c / 16.0, 1.0);
}`;
const LETAK = `uniform sampler2D kedalaman; uniform mat4 balik;
vec3 letak(vec2 p) { vec4 v = balik * vec4(vec3(p, texture2D(kedalaman, p).x) * 2.0 - 1.0, 1.0); return v.xyz / v.w; }`;
/** Sudut dan celah yang sulit dijangkau cahaya menjadi lebih gelap. */
const SUDUT = `varying vec2 vUv; uniform mat4 proyeksi; ${LETAK}
void main() {
  vec3 p = letak(vUv);
  if (p.z < -32.0) { gl_FragColor = vec4(1.0); return; }
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  float mulai = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float r = min(0.25, float(${EFEK_LAYAR.sudut.jangkau}) * proyeksi[1][1] / -p.z * 0.5);
  float gelap = 0.0;
  for (int i = 0; i < ${EFEK_LAYAR.sudut.cuplikan}; i++) {
    float t = (float(i) + 0.5) / float(${EFEK_LAYAR.sudut.cuplikan});
    float s = mulai + float(i) * 2.3999632;
    vec3 d = letak(vUv + vec2(cos(s) * proyeksi[0][0] / proyeksi[1][1], sin(s)) * r * sqrt(t)) - p;
    float jauh = length(d);
    gelap += max(0.0, dot(n, d / max(jauh, 1e-3)) - 0.14) * smoothstep(float(${EFEK_LAYAR.sudut.jangkau * 2}), 0.0, jauh);
  }
  gl_FragColor = vec4(vec3(clamp(1.0 - gelap / float(${EFEK_LAYAR.sudut.cuplikan}) * 2.4, 0.0, 1.0)), 1.0);
}`;
const AKHIR = `varying vec2 vUv; uniform sampler2D warna; uniform sampler2D sudut; uniform sampler2D pijar; uniform vec2 titik; uniform float benih; uniform vec3 nadaGelap; uniform vec3 nadaTerang; uniform float butir;
uniform vec3 letakLampu[${LAMPU_DUNIA.maks}]; uniform vec3 warnaLampu[${LAMPU_DUNIA.maks}];
${LETAK}
#include <common>
#include <tonemapping_pars_fragment>
void main() {
  vec3 c = bersihkan(texture2D(warna, vUv).rgb);
  float gelap = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) gelap += texture2D(sudut, vUv + vec2(x, y) * titik * 1.7).r;
  c *= mix(1.0, gelap / 9.0, float(${EFEK_LAYAR.sudut.kuat}));
  // Cahaya yang dihamburkan kabut sepanjang pandangan, dihitung langsung dari rumusnya.
  vec3 p = letak(vUv);
  float jauh = length(p);
  vec3 arah = p / jauh;
  jauh = min(jauh, 26.0);
  vec3 sebar = vec3(0.0);
  for (int i = 0; i < ${LAMPU_DUNIA.maks}; i++) {
    float b = -dot(arah, letakLampu[i]);
    // Jarak pandangan ke lampu. Di luar jangkauannya cahayanya habis, supaya warna wilayah tidak tertelan.
    float dekat = max(0.0, dot(letakLampu[i], letakLampu[i]) - b * b);
    float s = inversesqrt(dekat + float(${EFEK_LAYAR.inti}));
    sebar += warnaLampu[i] * exp(-dekat * float(${EFEK_LAYAR.pudar})) * s * (atan((jauh + b) * s) - atan(b * s));
  }
  // Banyak api yang berdekatan tidak menumpuk menjadi tirai jingga.
  c += sebar / (1.0 + float(${EFEK_LAYAR.redamSebar}) * max(sebar.r, max(sebar.g, sebar.b)));
  c += texture2D(pijar, vUv).rgb * float(${EFEK_LAYAR.pijar});
  float terang = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(vec3(0.0), mix(vec3(terang), c, float(${EFEK_LAYAR.jenuh})));
  c *= mix(nadaGelap, nadaTerang, smoothstep(0.01, 0.45, terang));
  c *= 1.0 - float(${EFEK_LAYAR.tepiGelap}) * smoothstep(0.3, 0.85, length((vUv - 0.5) * vec2(1.15, 1.0)));
  c = ACESFilmicToneMapping(c * float(${EFEK_LAYAR.terang}));
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  // Derau setengah tingkat warna menghapus garis-garis di gradasi gelap.
  float acak = rand(vUv + benih) - 0.5;
  c += acak / 255.0;
  // Butir film paling terasa di bagian yang redup.
  c += acak * butir * (1.0 - smoothstep(0.1, 0.7, dot(c, vec3(0.333))));
  gl_FragColor = vec4(c, 1.0);
}`;
const LAPIS_PIJAR = 5;

/**
 * Warna latar dan kabut tidak ikut dipetakan terangnya kalau digambar langsung ke layar, tetapi ikut kalau lewat efek layar.
 * Ini kebalikan pemetaannya, supaya keduanya sama terang di semua mutu.
 */
export function sebelumNada(warna: Color, pajanan: number): Color {
  const balik = (y: number) => {
    const [a, b, c] = [0.983729 * y - 1, 0.432951 * y - 0.0245786, 0.238081 * y + 0.000090537];
    return (((-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a)) * 0.6) / pajanan;
  };
  return warna.setRGB(balik(warna.r), balik(warna.g), balik(warna.b));
}

type Nilai = Record<string, IUniform>;
const bahan = (fragmentShader: string, uniforms: Nilai, tambah = false) =>
  new ShaderMaterial({ vertexShader: TITIK, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: tambah ? AdditiveBlending : NoBlending });

/**
 * Menggambar dunia ke layar menurut pilihan grafik.
 * Tanpa penghalus tepi dan efek layar, dunia digambar langsung ke kanvas dan tidak ada langkah tambahan.
 */
export class JalurGambar {
  private readonly layar = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)).setAttribute('uv', new Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2)));
  private readonly panggung = new Scene();
  private readonly mata = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly bersama = { warna: { value: null }, kedalaman: { value: null }, balik: { value: new Matrix4() }, titik: { value: new Vector2() } } satisfies Nilai as Nilai;
  private readonly salin = bahan(SALIN, { warna: this.bersama.warna! });
  private readonly kecilkan = bahan(KECILKAN, { warna: { value: null }, titik: { value: new Vector2() }, ambang: { value: 0 } });
  private readonly besarkan = bahan(BESARKAN, { warna: { value: null }, titik: { value: new Vector2() } }, true);
  private readonly sudut = bahan(SUDUT, { kedalaman: this.bersama.kedalaman!, balik: this.bersama.balik!, proyeksi: { value: new Matrix4() } });
  private readonly akhir: ShaderMaterial;
  private utama: WebGLRenderTarget | null = null;
  private readonly shader = new Set<WebGLProgram>();
  private petaSudut: WebGLRenderTarget | null = null;
  private pijar: WebGLRenderTarget[] = [];
  private pilihan: Pick<PilihanGrafik, 'tepi' | 'efekLayar'> = { tepi: 0, efekLayar: false };

  constructor(private readonly penggambar: WebGLRenderer) {
    this.layar.frustumCulled = false;
    this.panggung.add(this.layar);
    const banyak = () => Array.from({ length: LAMPU_DUNIA.maks }, () => new Vector3());
    this.akhir = bahan(AKHIR, { ...this.bersama, sudut: { value: null }, pijar: { value: null }, benih: { value: 0 }, nadaGelap: { value: new Vector3(1, 1, 1) }, nadaTerang: { value: new Vector3(1, 1, 1) }, butir: { value: 0 }, letakLampu: { value: banyak() }, warnaLampu: { value: banyak() }, toneMappingExposure: { value: penggambar.toneMappingExposure } });
  }

  atur({ tepi, efekLayar }: PilihanGrafik): void {
    if (tepi === this.pilihan.tepi && efekLayar === this.pilihan.efekLayar) return;
    this.pilihan = { tepi, efekLayar };
    this.lepas();
  }

  /** Menyusun semua shader di latar belakang. Selesai setelah kartu grafis siap memakainya. */
  async susunShader(adegan: Scene, kamera: PerspectiveCamera): Promise<void> {
    const { penggambar: p } = this;
    // Tanpa dukungan ini, shadernya langsung ditunggu di gambar pertama.
    await this.keDunia(() => (p.getContext().getExtension('KHR_parallel_shader_compile') ? p.compileAsync(adegan, kamera) : p.compile(adegan, kamera)));
  }

  /** Menggambar dunia tanpa efek layar, supaya bentuk dan shadernya sudah ada di kartu grafis. */
  hangatkan(adegan: Scene, kamera: PerspectiveCamera): void {
    this.pertahankanShader();
    this.keDunia(() => this.penggambar.render(adegan, kamera));
  }

  /** Menjalankan `kerja` dengan tujuan gambar yang sama seperti saat bermain, karena shader menyesuaikannya. */
  private keDunia<H>(kerja: () => H): H {
    const { penggambar: p, pilihan } = this;
    if (pilihan.tepi || pilihan.efekLayar) this.siapkan();
    const nada = p.toneMapping;
    if (pilihan.efekLayar) p.toneMapping = NoToneMapping;
    p.setRenderTarget(this.utama);
    const hasil = kerja();
    p.setRenderTarget(null);
    p.toneMapping = nada;
    return hasil;
  }

  /**
   * three.js membuang shader yang sedang tidak dipakai, misalnya setelah monster terakhir mati, lalu menyusunnya lagi nanti.
   * Penyusunannya menghentikan permainan sesaat, jadi semua shader dipertahankan.
   * Shader dari pilihan grafik lama juga dibiarkan: kalau dibuang sendiri, three.js tetap mengingatnya, dan bendanya hilang saat pilihan itu dipakai lagi.
   */
  private pertahankanShader(): void {
    const { programs } = this.penggambar.info;
    if (!programs || programs.length === this.shader.size) return;
    for (const s of programs) {
      if (this.shader.has(s)) continue;
      s.usedTimes++;
      this.shader.add(s);
    }
  }

  /** Gradasi warna wilayah, dan kuat butir filmnya. */
  aturNada(nada: Tema['nada'], butir: number): void {
    const u = this.akhir.uniforms;
    u.nadaGelap!.value.fromArray(nada.gelap);
    u.nadaTerang!.value.fromArray(nada.terang);
    u.butir!.value = butir;
  }

  /** `lampu` menyebarkan cahayanya di kabut. `lanjutan` menggambar di atas dunia sebelum efek layar. */
  gambar(adegan: Scene, kamera: PerspectiveCamera, lampu: readonly PointLight[], waktu: number, lanjutan: (() => void) | null): void {
    const { penggambar: p, pilihan } = this;
    this.pertahankanShader();
    if (!pilihan.tepi && !pilihan.efekLayar) {
      p.setRenderTarget(null);
      p.render(adegan, kamera);
      lanjutan?.();
      return;
    }
    this.siapkan();
    const nada = p.toneMapping;
    if (pilihan.efekLayar) p.toneMapping = NoToneMapping;
    p.setRenderTarget(this.utama);
    p.render(adegan, kamera);
    lanjutan?.();
    p.toneMapping = nada;
    this.bersama.warna!.value = this.utama!.texture;
    if (!pilihan.efekLayar) return this.lukis(this.salin, null);

    this.bersama.kedalaman!.value = this.utama!.depthTexture;
    this.bersama.balik!.value.copy(kamera.projectionMatrixInverse);
    this.sudut.uniforms.proyeksi!.value.copy(kamera.projectionMatrix);
    this.lukis(this.sudut, this.petaSudut);
    this.pendarkan();
    const u = this.akhir.uniforms;
    u.sudut!.value = this.petaSudut!.texture;
    u.pijar!.value = this.pijar[0]!.texture;
    u.benih!.value = waktu % 1;
    u.titik!.value.set(1 / this.petaSudut!.width, 1 / this.petaSudut!.height);
    for (let i = 0; i < LAMPU_DUNIA.maks; i++) {
      const l = lampu[i];
      const w: Vector3 = u.warnaLampu!.value[i];
      if (!l?.visible || !l.intensity) w.set(0, 0, 0);
      else {
        w.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * EFEK_LAYAR.sebar);
        u.letakLampu!.value[i].copy(l.position).applyMatrix4(kamera.matrixWorldInverse);
      }
    }
    this.lukis(this.akhir, null);
  }

  lepas(): void {
    for (const t of [this.utama, this.petaSudut, ...this.pijar]) {
      t?.depthTexture?.dispose();
      t?.dispose();
    }
    this.utama = this.petaSudut = null;
    this.pijar = [];
  }

  private siapkan(): void {
    const { x, y } = this.penggambar.getDrawingBufferSize(new Vector2());
    if (this.utama?.width === x && this.utama.height === y) return;
    this.lepas();
    const { tepi, efekLayar } = this.pilihan;
    this.utama = new WebGLRenderTarget(x, y, {
      type: efekLayar ? HalfFloatType : UnsignedByteType, samples: tepi, depthTexture: efekLayar ? new DepthTexture(x, y, UnsignedIntType) : null, resolveDepthBuffer: efekLayar,
    });
    if (!efekLayar) {
      // Dianggap layar oleh three.js, jadi warnanya sudah jadi di penampung 8 bit dan tidak butuh penampung HDR yang mahal.
      Object.assign(this.utama, { isXRRenderTarget: true });
      this.utama.texture.colorSpace = SRGBColorSpace;
      this.utama.texture.internalFormat = 'RGBA8';
      return;
    }
    const buat = (bagi: number) => new WebGLRenderTarget(Math.max(1, Math.round(x / bagi)), Math.max(1, Math.round(y / bagi)), { type: HalfFloatType, depthBuffer: false });
    this.petaSudut = new WebGLRenderTarget(Math.max(1, x >> 1), Math.max(1, y >> 1), { depthBuffer: false });
    this.pijar = Array.from({ length: LAPIS_PIJAR }, (_, i) => buat(2 ** (i + 1)));
  }

  /** Yang terang dikecilkan bertahap, lalu dijumlahkan sambil dibesarkan lagi. */
  private pendarkan(): void {
    const [a, b] = [this.kecilkan.uniforms, this.besarkan.uniforms];
    let asal = this.utama!;
    this.pijar.forEach((t, i) => {
      a.warna!.value = asal.texture;
      a.titik!.value.set(1 / asal.width, 1 / asal.height);
      a.ambang!.value = i ? 0 : EFEK_LAYAR.ambang;
      this.lukis(this.kecilkan, t);
      asal = t;
    });
    for (let i = this.pijar.length - 1; i > 0; i--) {
      const t = this.pijar[i]!;
      b.warna!.value = t.texture;
      b.titik!.value.set(1 / t.width, 1 / t.height);
      this.lukis(this.besarkan, this.pijar[i - 1]!);
    }
  }

  private lukis(b: ShaderMaterial, ke: WebGLRenderTarget | null): void {
    const { penggambar: p } = this;
    const bersih = p.autoClear;
    p.autoClear = false;
    this.layar.material = b;
    p.setRenderTarget(ke);
    p.render(this.panggung, this.mata);
    p.autoClear = bersih;
  }
}
