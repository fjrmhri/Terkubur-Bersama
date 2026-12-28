import { AdditiveBlending, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { Titik } from '../../bersama/ruangan';

/** Arah datangnya cahaya bulan, dipakai juga oleh bayangan dan langit. */
export const ARAH_BULAN = new Vector3(9, 16, -6).normalize();
const PANJANG = 9.5;

/** Letak kaki berkas, lebarnya, dan kuatnya. */
export interface Berkas extends Titik {
  lebar: number;
  kuat: number;
}

/** Berkas cahaya bulan yang turun ke lantai. Lembarnya selalu menghadap mata, jadi satu lembar cukup untuk setiap berkas. */
export function sinarBulan(berkas: readonly Berkas[], warna: number, kuat: number): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const g = new InstancedBufferGeometry();
  const satu = new PlaneGeometry(1, 1, 1, 8);
  g.index = satu.index;
  for (const n of ['position', 'uv'] as const) g.setAttribute(n, satu.getAttribute(n));
  g.instanceCount = berkas.length;
  g.setAttribute('letak', new InstancedBufferAttribute(new Float32Array(berkas.flatMap((b) => [b.x, b.z, b.lebar, b.kuat])), 4));
  const bahan = new ShaderMaterial({
    uniforms: { waktu: { value: 0 }, arah: { value: ARAH_BULAN }, warna: { value: new Color(warna).multiplyScalar(kuat) } },
    vertexShader: `attribute vec4 letak; uniform vec3 arah; varying vec2 vLembar; varying float vKuat; varying vec3 vP;
void main() {
  vLembar = uv; vec3 kaki = vec3(letak.x, -0.1, letak.y); vec3 p = kaki + arah * uv.y * ${PANJANG.toFixed(1)};
  vec3 samping = normalize(cross(arah, cameraPosition - p));
  p += samping * position.x * letak.z * (0.75 + 0.5 * uv.y); vP = p;
  float d = length((cameraPosition - p).xz);
  // Memudar saat mata berada di dalamnya, dan di kejauhan yang tertutup kabut.
  vKuat = letak.w * smoothstep(0.6, 3.2, d) * exp(-d * 0.05);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `varying vec2 vLembar; varying float vKuat; varying vec3 vP; uniform float waktu; uniform vec3 warna;
float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acak(i), acak(i + vec2(1.0, 0.0)), f.x), mix(acak(i + vec2(0.0, 1.0)), acak(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  // Di tepi lembarnya nilai ini bisa sedikit di luar 0 sampai 1, dan pangkat dari angka negatif tidak punya hasil.
  vec2 vUv = clamp(vLembar, 0.0, 1.0);
  float lebar = pow(max(0.0, sin(3.14159 * vUv.x)), 2.0) * (0.55 + 0.45 * derau(vec2(vUv.x * 7.0 + vP.x, waktu * 0.12)));
  float debu = 0.55 + 0.45 * derau(vec2(vUv.x * 3.0 + waktu * 0.05, vUv.y * 5.0 - waktu * 0.09) + vP.xz * 0.3);
  float naik = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 0.75);
  gl_FragColor = vec4(warna * lebar * debu * naik * vKuat, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
  });
  const mesh = new Mesh(g, bahan);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return mesh;
}
