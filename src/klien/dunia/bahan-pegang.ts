import { Color, ShaderMaterial, Vector3, type HemisphereLight, type IUniform, type PerspectiveCamera, type PointLight } from 'three';
import { teksturUntuk } from './permukaan';
import './shader-aman';

/** Api lentera sendiri, sebaran cahayanya dari depan, lalu lampu dunia yang paling terang di dekat pemain. */
const BANYAK_LAMPU = 4;
const SENDIRI = 2;
const SEBARAN = new Vector3(-0.2, 0.22, 0.25);

const uniform = {
  tekstur: { value: null } as IUniform,
  rinci: { value: 0 },
  atas: { value: new Vector3(0, 1, 0) },
  langit: { value: new Color(0.3, 0.3, 0.3) },
  tanah: { value: new Color(0.1, 0.1, 0.1) },
  letak: { value: Array.from({ length: BANYAK_LAMPU }, () => new Vector3(0, 0, 9)) },
  warna: { value: Array.from({ length: BANYAK_LAMPU }, () => new Color(0, 0, 0)) },
};

/**
 * Bahan untuk semua yang dipegang sendiri: tangan, lentera, dan senjata.
 * Lampu biasa terlalu silau pada jarak sedekat ini, jadi cahayanya dihitung sendiri di setiap titik gambar.
 */
export const BAHAN_PEGANG = new ShaderMaterial({
  uniforms: uniform,
  vertexShader: `attribute vec4 color; attribute vec4 tepi; varying vec4 vWarna, vTepi; varying vec3 vP, vN, vT;
void main() { vWarna = color; vTepi = tepi; vT = position; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `varying vec4 vWarna, vTepi; varying vec3 vP, vN, vT;
uniform sampler2D tekstur; uniform float rinci; uniform vec3 atas, langit, tanah; uniform vec3 letak[${BANYAK_LAMPU}]; uniform vec3 warna[${BANYAK_LAMPU}];
#include <common>
vec3 belokkan(vec3 n, vec2 uv, vec2 miring) {
  vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0); vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B)); if (d <= 0.0) return n;
  return normalize(n - (T * miring.x + B * miring.y) * inversesqrt(d));
}
void main() {
  vec3 n = normalize(vN), v = normalize(-vP); if (!gl_FrontFacing) n = -n;
  float logam = max(0.0, 1.0 - vWarna.a), isi = 0.5, gores = 0.5;
  if (rinci > 0.0) {
    vec3 a = abs(normalize(cross(dFdx(vT), dFdy(vT))));
    vec2 uv = (a.y > a.x && a.y > a.z ? vT.xz : a.x > a.z ? vT.zy : vT.xy) * 2.6;
    vec4 t = texture2D(tekstur, uv); vec4 h = texture2D(tekstur, uv * 3.1 + 0.4);
    isi = t.r * 0.6 + h.r * 0.4; gores = t.a * 0.5 + h.a * 0.5;
    vec2 e = vec2(1.0 / 512.0, 0.0);
    vec2 m = (vec2(texture2D(tekstur, uv + e.xy).r, texture2D(tekstur, uv + e.yx).r) - t.r) * mix(1.7, 0.35, logam);
    n = belokkan(n, uv, m * rinci);
  }
  // Tepi balok kecil ikut dibulatkan.
  vec2 dalam = min(vTepi.xy, vTepi.zw - vTepi.xy); float lebar = min(0.006, 0.25 * min(vTepi.z, vTepi.w));
  float rusuk = vTepi.z > 0.0 && vTepi.z < 8.0 ? 1.0 - clamp(min(dalam.x, dalam.y) / lebar, 0.0, 1.0) : 0.0;
  if (rusuk > 0.0) n = belokkan(n, vTepi.xy, -(step(vTepi.zw * 0.5, vTepi.xy) * 2.0 - 1.0) * pow(vec2(1.0) - clamp(dalam / lebar, 0.0, 1.0), vec2(2.0)));
  vec3 dasar = vWarna.rgb * mix(1.0, 0.62 + 0.76 * isi, rinci) * (1.0 + rusuk * 0.35 * logam);
  vec3 kilau = mix(vec3(0.05), dasar * 1.5 + 0.08, logam);
  float tajam = mix(16.0, 40.0 + 90.0 * gores, logam);
  vec3 redup = dasar * (1.0 - 0.72 * logam);
  vec3 c = redup * mix(tanah, langit, 0.5 + 0.5 * dot(n, atas));
  for (int i = 0; i < ${BANYAK_LAMPU}; i++) {
    vec3 l = letak[i] - vP; float d = length(l); l /= d;
    float s = dot(n, l);
    vec3 w = warna[i] / (1.0 + d * d * (i == 0 ? 5.0 : 0.35));
    // Kulit dan kain tipis meneruskan sedikit cahaya dari belakang.
    c += w * redup * mix(max(s, 0.0), abs(s) * 0.55 + 0.3 * max(s, 0.0) + 0.12, i == 0 ? 0.55 : 0.2);
    c += w * kilau * pow(max(dot(n, normalize(l + v)), 0.0), tajam) * (tajam * 0.5 + 1.0) * 0.22 * step(0.0, s);
  }
  // Logam memantulkan langit, garis kaki langit, dan nyala api di sekitarnya.
  vec3 r = reflect(-v, n); float naik = dot(r, atas);
  float miring = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 sekitar = mix(tanah, langit, smoothstep(-0.3, 0.6, naik)) * (0.7 + 1.6 * exp(-naik * naik * 26.0)) + warna[0] * 0.35 * pow(max(dot(r, normalize(letak[0] - vP)), 0.0), 7.0) + warna[2] * 0.12 * pow(max(dot(r, normalize(letak[2] - vP)), 0.0), 9.0);
  c += sekitar * kilau * (logam * (0.75 + 0.5 * gores) + 0.6 * miring);
  c += dasar * max(vWarna.a - 1.0, 0.0);
  // Kertas dan emas di dekat lentera tidak sampai putih rata.
  c /= 1.0 + 0.45 * max(0.0, max(c.r, max(c.g, c.b)) - 0.55);
  gl_FragColor = vec4(bersihkan(c), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
});

/** Tekstur dan relief mulai dari Permukaan Kilau, karena butuh empat cuplikan di setiap titik gambar. */
export function rincikanPegangan(tingkat: number): void {
  uniform.rinci.value = tingkat > 1 ? 1 : 0;
  uniform.tekstur.value = tingkat > 1 ? teksturUntuk(tingkat) : null;
}

const [sini, w] = [new Vector3(), new Color()];

/** `api` adalah letak api lentera di ruang kamera, dan `kuat` terangnya. */
export function sinariPegangan(kamera: PerspectiveCamera, langit: HemisphereLight, lampu: readonly PointLight[], api: Vector3, kuat: number): void {
  uniform.atas.value.set(0, 1, 0).transformDirection(kamera.matrixWorldInverse);
  uniform.langit.value.copy(langit.color).multiplyScalar(langit.intensity * 0.3);
  uniform.tanah.value.copy(langit.groundColor).multiplyScalar(langit.intensity * 0.3);
  uniform.letak.value[0]!.copy(api);
  uniform.warna.value[0]!.setRGB(1, 0.6, 0.29).multiplyScalar(kuat);
  uniform.letak.value[1]!.copy(SEBARAN);
  uniform.warna.value[1]!.setRGB(1, 0.72, 0.46).multiplyScalar(kuat * 0.42);
  const nilai = lampu.map((l) => ({ l, terang: l.visible ? l.intensity / (1 + l.getWorldPosition(sini).distanceToSquared(kamera.position)) : 0 })).sort((a, b) => b.terang - a.terang);
  for (let i = SENDIRI; i < BANYAK_LAMPU; i++) {
    const n = nilai[i - SENDIRI];
    uniform.warna.value[i]!.copy(n && n.terang > 0.01 ? w.copy(n.l.color).multiplyScalar(n.l.intensity * 0.12) : w.setRGB(0, 0, 0));
    if (n) uniform.letak.value[i]!.copy(n.l.getWorldPosition(sini).applyMatrix4(kamera.matrixWorldInverse));
  }
}
