import { bingkai, LEBAR, lembar, TINGGI, type JenisBingkai, type Kuas } from './siluet';

/** Warna satu babak: bagian gelap, bagian terang, dan inti cahayanya. */
export interface Nada {
  gelap: readonly [number, number, number];
  terang: readonly [number, number, number];
  inti: readonly [number, number, number];
  /** Butiran di udara: -1 bara yang naik, 1 salju atau abu yang jatuh, dan 0 debu. */
  butir: number;
}

export const NADA = {
  liang: { gelap: [0.05, 0.022, 0.01], terang: [0.62, 0.36, 0.14], inti: [1, 0.72, 0.34], butir: 0 },
  hutan: { gelap: [0.018, 0.032, 0.018], terang: [0.42, 0.46, 0.2], inti: [0.98, 0.86, 0.44], butir: 0 },
  biara: { gelap: [0.01, 0.028, 0.036], terang: [0.2, 0.42, 0.46], inti: [0.82, 0.95, 0.84], butir: 0 },
  tambang: { gelap: [0.012, 0.022, 0.045], terang: [0.24, 0.38, 0.58], inti: [0.8, 0.92, 1], butir: 1 },
  kota: { gelap: [0.05, 0.014, 0.008], terang: [0.68, 0.24, 0.08], inti: [1, 0.6, 0.22], butir: -1 },
  takhta: { gelap: [0.03, 0.012, 0.04], terang: [0.46, 0.2, 0.36], inti: [1, 0.66, 0.4], butir: -1 },
  pagi: { gelap: [0.09, 0.05, 0.06], terang: [0.95, 0.6, 0.32], inti: [1, 0.9, 0.66], butir: 0 },
} as const satisfies Record<string, Nada>;

/** Tempat menggambar satu babak. Latar belakang dan tokohnya dipisah supaya bergeser berbeda saat kamera bergerak. */
export interface Panggung {
  /** Lapisan belakang: pohon, bangunan, dan gua. */
  b: Kuas;
  /** Lapisan tokoh dan tanah. */
  c: Kuas;
  terang: number;
  nada: Nada;
  /** Letak sumber cahaya dalam satuan gambar, dan kuatnya. */
  cahaya: [x: number, y: number, kuat: number];
  /** Geser kamera dalam satuan gambar, dan pembesarannya. */
  kamera: [x: number, y: number, besar: number];
  bingkai: JenisBingkai;
}

const LANGKAH = { rinci: 34, hemat: 14 };

const TITIK = `#version 300 es
in vec2 a; out vec2 uv; void main() { uv = a * 0.5 + 0.5; uv.y = 1.0 - uv.y; gl_Position = vec4(a, 0.0, 1.0); }`;

/** Berkas cahaya makin lemah di setiap langkah, dan jumlah seluruhnya satu. */
const SUSUT = 0.94;
const GAMBAR = (langkah: number) => {
  const susut = SUSUT ** (LANGKAH.rinci / langkah);
  const jumlah = (1 - susut ** langkah) / (1 - susut);
  return `#version 300 es
precision highp float;
in vec2 uv; out vec4 hasil;
uniform sampler2D belakang, tokoh, depan, kertas;
uniform vec2 isi; uniform vec3 kamera, cahaya, gelap, terangi, inti; uniform float waktu, terang, buka, butir;
float acak(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acak(i), acak(i + vec2(1, 0)), f.x), mix(acak(i + vec2(0, 1)), acak(i + vec2(1, 1)), f.x), f.y); }
float asap(vec2 p) { float n = 0.0, k = 0.5; for (int i = 0; i < 4; i++) { n += derau(p) * k; p = p * 2.03 + 7.1; k *= 0.5; } return n; }
/** Letak satu lapisan setelah kamera bergeser. Yang lebih dekat bergeser lebih jauh. */
vec2 lapis(vec2 p, float dekat) { return (p - 0.5 - kamera.xy * dekat) / (1.0 + (kamera.z - 1.0) * dekat) + 0.5; }
/** Letak sumber cahaya di layar setelah kamera bergeser. Letaknya di antara latar dan tokoh. */
vec2 letakSumber() { return (cahaya.xy - 0.5) * (1.0 + (kamera.z - 1.0) * 0.8) + 0.5 + kamera.xy * 0.8; }
/** Warna yang menyala sendiri di sebuah lapisan, seperti api dan jendela. */
vec3 nyala(vec4 w) { float t = max(w.r, max(w.g, w.b)); return w.rgb * smoothstep(0.24, 0.62, t); }
float butiran(vec2 p, float kisi, float laju, float biji) {
  p.x *= 1.78; p.y -= waktu * laju * (butir == 0.0 ? -0.25 : butir);
  p.x += sin(p.y * 5.0 + waktu * 0.6 + biji) * 0.03;
  vec2 q = p * kisi, i = floor(q), f = fract(q) - 0.5; float r = acak(i + biji);
  vec2 g = vec2(acak(i + 3.1 + biji), acak(i + 9.7 + biji)) - 0.5;
  return step(0.72, r) * smoothstep(0.09 * r, 0.0, length(f - g * 0.7)) * (0.45 + 0.55 * sin(waktu * (2.0 + r * 3.0) + r * 40.0));
}
void main() {
  vec2 p = (uv - 0.5) * isi + 0.5;
  // Kamera dipegang tangan, jadi tidak pernah benar-benar diam.
  p += vec2(sin(waktu * 0.7) + sin(waktu * 1.3 + 1.0) * 0.5, cos(waktu * 0.9)) * 0.0011;
  vec2 sumber = letakSumber();
  float kedip = 0.92 + 0.05 * sin(waktu * 7.3) + 0.03 * sin(waktu * 13.1 + 1.0);
  float kuat = cahaya.z * kedip * terang;
  vec2 jarak = (p - sumber) * vec2(1.78, 1.0); float d = length(jarak);
  // Langit perkamen yang berasap.
  vec2 pk = lapis(p, 0.22); float serat = texture(kertas, clamp(pk, 0.0, 1.0)).r;
  float a1 = asap(pk * vec2(4.2, 3.0) + vec2(waktu * 0.03, -waktu * 0.012)); float a2 = asap(pk * vec2(8.0, 5.0) - vec2(waktu * 0.05, 0.0) + a1);
  float sebar = exp(-d * 1.75) * 0.95 + exp(-d * d * 9.0) * 0.5;
  vec3 w = mix(gelap, terangi, clamp(sebar * (0.72 + 0.62 * a2) + (a1 - 0.5) * 0.24, 0.0, 1.0)) * (0.5 + 0.85 * serat);
  w += inti * exp(-d * d * 15.0) * 0.55 * kuat + inti * exp(-d * 3.0) * 0.16 * kuat;
  w *= 0.16 + 0.84 * terang;
  vec2 arah = normalize(sumber - p + 1e-4) * vec2(0.5625, 1.0);
  // Lapisan belakang memudar ke warna udaranya.
  vec2 pb = lapis(p, 0.62) + vec2(0.0, -0.013); vec4 tb = textureLod(belakang, pb, 1.1); vec4 lb = textureLod(belakang, pb, 3.4);
  float rb = clamp(tb.a - textureLod(belakang, pb + arah * 0.012, 2.2).a, 0.0, 1.0);
  vec3 wb = mix(gelap * 0.55, w, 0.46 + 0.22 * a2) + inti * rb * exp(-d * 1.5) * 0.55 * kuat;
  w = mix(w * (1.0 - 0.35 * lb.a), wb, tb.a) + nyala(tb) * 0.9;
  // Tokoh: tinta gelap dengan tepi yang menangkap cahaya dan serat kertas di dalamnya.
  vec2 pt = lapis(p, 1.0); vec4 tt = texture(tokoh, pt);
  float bayang = textureLod(tokoh, pt + arah * 0.02, 3.6).a;
  w *= 1.0 - 0.42 * bayang * (1.0 - tt.a);
  float r1 = clamp(tt.a - textureLod(tokoh, pt + arah * 0.0052, 1.0).a, 0.0, 1.0), r2 = clamp(tt.a - textureLod(tokoh, pt + arah * 0.02, 3.0).a, 0.0, 1.0);
  vec3 tinta = tt.rgb / max(tt.a, 1e-3);
  float serat2 = texture(kertas, fract(pt * 2.7)).r;
  vec3 wt = tinta * (0.55 + 0.75 * serat2) * (0.6 + 0.55 * terang) + gelap * 0.35 * (0.5 + a1);
  wt += inti * (r1 * 0.85 + r2 * 0.3) * exp(-d * 1.25) * kuat;
  w = mix(w, wt, tt.a * (1.0 - smoothstep(0.3, 0.7, max(tinta.r, max(tinta.g, tinta.b))) * 0.35));
  // Berkas cahaya yang terpotong siluet.
  float berkas = 0.0, k = 1.0; float goyang = acak(gl_FragCoord.xy + fract(waktu) * 61.0);
  for (int i = 0; i < ${langkah}; i++) {
    vec2 q = mix(p, sumber, (float(i) + goyang) / ${langkah}.0 * 0.92);
    berkas += (1.0 - textureLod(tokoh, lapis(q, 1.0), 2.4).a) * (1.0 - textureLod(belakang, lapis(q, 0.62), 2.4).a * 0.82) * k;
    k *= ${susut.toFixed(4)};
  }
  berkas *= ${(1 / jumlah).toFixed(5)};
  w += inti * pow(berkas, 1.6) * exp(-d * 1.35) * (0.16 + 0.34 * a2) * kuat * (1.0 - 0.72 * tt.a);
  // Pendar dari yang menyala.
  w += nyala(tt) * 0.55 * tt.a;
  w += (nyala(textureLod(tokoh, pt, 4.0) * 1.7) * 0.4 + nyala(textureLod(tokoh, pt, 6.0) * 3.0) * 0.32 + max(textureLod(belakang, pb, 4.6).rgb - 0.3, 0.0) * 1.5);
  float titik = butiran(p, 9.0, 0.05, 1.0) + butiran(lapis(p, 1.4), 5.0, 0.085, 5.0) * 1.3 + butiran(p, 16.0, 0.03, 9.0) * 0.6;
  w += mix(inti, vec3(0.9), max(0.0, butir) * 0.6) * titik * (0.22 + 0.9 * exp(-d * 1.6)) * terang * (butir < 0.0 ? 1.25 : 0.6);
  // Bingkai paling depan, kabur karena dekat dengan mata.
  float f = textureLod(depan, lapis(p, 1.75), 2.6).a, f2 = textureLod(depan, lapis(p, 1.75) + arah * 0.018, 3.4).a;
  w = mix(w, gelap * 0.16 + inti * clamp(f - f2, 0.0, 1.0) * 0.12 * kuat, f * 0.97);
  vec2 v = uv - 0.5; w *= 1.0 - dot(v, v) * 1.25;
  w = 1.0 - exp(-w * 1.55);
  w = mix(vec3(dot(w, vec3(0.3, 0.59, 0.11))), w, 1.1);
  w += (acak(gl_FragCoord.xy + fract(waktu * 7.0) * 91.0) - 0.5) * 0.035;
  // Perkamen terbakar dari tepi, lalu babak berikutnya muncul dari baranya.
  if (buka < 1.0) {
    float batas = asap(uv * vec2(9.0, 5.5) + 3.0) * 0.62 + (1.0 - length(v * vec2(1.25, 1.0))) * 0.62;
    float sisa = batas - (1.0 - buka) * 1.32;
    w = mix(vec3(0.0), w, smoothstep(0.0, 0.035, sisa)) + vec3(1.0, 0.36, 0.08) * exp(-abs(sisa - 0.012) * 58.0) * 1.35 * smoothstep(0.0, 0.08, buka) * smoothstep(1.0, 0.86, buka);
  }
  hasil = vec4(w, 1.0);
}`;
};

const UNIFORM = ['belakang', 'tokoh', 'depan', 'kertas', 'isi', 'kamera', 'cahaya', 'gelap', 'terangi', 'inti', 'waktu', 'terang', 'buka', 'butir'] as const;
const LAPISAN = ['belakang', 'tokoh', 'depan', 'kertas'] as const;
type Lapisan = (typeof LAPISAN)[number];

/** Menyatukan lapisan siluet dengan cahaya, asap, dan butiran di kartu grafis. */
export class PanggungCerita {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: Record<'rinci' | 'hemat', { p: WebGLProgram; u: Record<(typeof UNIFORM)[number], WebGLUniformLocation | null> } | null> = { rinci: null, hemat: null };
  private readonly tekstur = {} as Record<Lapisan, WebGLTexture>;
  private readonly kuas = {} as Record<'belakang' | 'tokoh', Kuas>;
  private bingkaiKini: JenisBingkai | null = null;
  private skala = 0;
  rinci = true;

  constructor(private readonly kanvas: HTMLCanvasElement) {
    const gl = (this.gl = kanvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })!);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const n of LAPISAN) this.tekstur[n] = gl.createTexture()!;
    for (const n of ['belakang', 'tokoh'] as const) this.kuas[n] = document.createElement('canvas').getContext('2d')!;
    this.unggah('kertas', lembar());
  }

  /** `buka` 0 sampai 1: 0 gelap, dan 1 terlihat seluruhnya. */
  gambar(waktu: number, buka: number, isi: (p: Panggung) => void): void {
    const { gl, kanvas, kuas } = this;
    const rapat = Math.min(devicePixelRatio, this.rinci ? 1.5 : 1);
    const [l, t] = [Math.max(1, Math.round(kanvas.clientWidth * rapat)), Math.max(1, Math.round(kanvas.clientHeight * rapat))];
    if (kanvas.width !== l || kanvas.height !== t) Object.assign(kanvas, { width: l, height: t });
    const skala = this.rinci ? 1 : 0.6;
    if (skala !== this.skala) {
      this.skala = skala;
      for (const k of Object.values(kuas)) Object.assign(k.canvas, { width: LEBAR * skala, height: TINGGI * skala });
    }
    for (const k of Object.values(kuas)) {
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalAlpha = 1;
      k.clearRect(0, 0, k.canvas.width, k.canvas.height);
      k.setTransform(skala, 0, 0, skala, 0, 0);
    }
    const p: Panggung = { b: kuas.belakang, c: kuas.tokoh, terang: 1, nada: NADA.liang, cahaya: [LEBAR / 2, TINGGI * 0.5, 1], kamera: [0, 0, 1.05], bingkai: 'kosong' };
    isi(p);
    this.unggah('belakang', kuas.belakang.canvas);
    this.unggah('tokoh', kuas.tokoh.canvas);
    if (p.bingkai !== this.bingkaiKini) {
      this.bingkaiKini = p.bingkai;
      this.unggah('depan', bingkai(p.bingkai));
    }
    const { p: program, u } = this.siapkan(this.rinci ? 'rinci' : 'hemat');
    gl.viewport(0, 0, l, t);
    gl.useProgram(program);
    LAPISAN.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tekstur[n]);
      gl.uniform1i(u[n], i);
    });
    // Gambarnya menutupi layar tanpa berubah perbandingan.
    const rasio = l / t / (LEBAR / TINGGI);
    gl.uniform2f(u.isi, Math.min(1, rasio), Math.min(1, 1 / rasio));
    gl.uniform3f(u.kamera, p.kamera[0] / LEBAR, p.kamera[1] / TINGGI, p.kamera[2]);
    gl.uniform3f(u.cahaya, p.cahaya[0] / LEBAR, p.cahaya[1] / TINGGI, p.cahaya[2]);
    gl.uniform3f(u.gelap, ...p.nada.gelap);
    gl.uniform3f(u.terangi, ...p.nada.terang);
    gl.uniform3f(u.inti, ...p.nada.inti);
    gl.uniform1f(u.waktu, waktu);
    gl.uniform1f(u.terang, p.terang);
    gl.uniform1f(u.buka, buka);
    gl.uniform1f(u.butir, p.nada.butir);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private unggah(n: Lapisan, dari: HTMLCanvasElement | OffscreenCanvas): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tekstur[n]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dari);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  }

  private siapkan(jenis: 'rinci' | 'hemat') {
    const ada = this.program[jenis];
    if (ada) return ada;
    const { gl } = this;
    const p = gl.createProgram()!;
    for (const [n, isi] of [[gl.VERTEX_SHADER, TITIK], [gl.FRAGMENT_SHADER, GAMBAR(LANGKAH[jenis])]] as const) {
      const s = gl.createShader(n)!;
      gl.shaderSource(s, isi);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p), gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join('\n'));
    const u = Object.fromEntries(UNIFORM.map((n) => [n, gl.getUniformLocation(p, n)])) as Record<(typeof UNIFORM)[number], WebGLUniformLocation | null>;
    return (this.program[jenis] = { p, u });
  }
}
