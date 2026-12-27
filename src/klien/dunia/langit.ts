import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3, type IUniform } from 'three';
import { sebelumNada } from './jalur-gambar';
import type { Tema } from './tema';

const FRAGMEN = `varying vec3 vArah; uniform vec3 kabut; uniform vec3 puncak; uniform vec3 awan; uniform vec3 bulan; uniform vec3 arahBulan; uniform float waktu; uniform float besarBulan; uniform float bentuk; uniform float terang;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float n2(vec2 p) { return n(p) * 0.6 + n(p * 2.3 + 5.0) * 0.28 + n(p * 5.1 + 9.0) * 0.12; }
/** Tinggi siluet di kaki langit menurut wilayahnya. */
float siluet(float s) {
  if (bentuk < 0.5) return 0.05 + 0.05 * n(vec2(s * 14.0, 1.0)) + 0.05 * pow(n(vec2(s * 60.0, 3.0)), 3.0);
  if (bentuk < 1.5) return 0.05 + 0.04 * n(vec2(s * 5.0, 2.0)) + 0.2 * step(0.93, n(vec2(floor(s * 22.0), 4.0))) * smoothstep(0.5, 0.1, abs(fract(s * 22.0) - 0.5));
  if (bentuk < 2.5) return 0.05 + 0.16 * n(vec2(s * 5.0, 6.0)) + 0.05 * n(vec2(s * 17.0, 7.0));
  return 0.05 + 0.1 * n(vec2(floor(s * 26.0), 8.0)) + 0.05 * step(0.8, n(vec2(floor(s * 52.0), 9.0)));
}
void main() {
  vec3 d = normalize(vArah);
  float naik = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(kabut, puncak, smoothstep(0.05, 0.85, naik));
  float keBulan = dot(d, arahBulan);
  float piringan = smoothstep(1.0 - besarBulan, 1.0 - besarBulan * 0.86, keBulan);
  float halo = pow(max(0.0, keBulan), 60.0) * 0.5 + pow(max(0.0, keBulan), 9.0) * 0.16;
  vec2 p = d.xz / (d.y + 0.22) * 1.3;
  float gumpal = smoothstep(0.42, 0.86, n2(p + vec2(waktu * 0.012, waktu * 0.007)));
  float tepi = smoothstep(0.03, 0.3, naik);
  // Awan yang dekat bulan tepinya ikut terang.
  c = mix(c, awan + bulan * halo * 0.55, gumpal * tepi * 0.7);
  float bercak = 0.78 + 0.22 * n2(d.xz * 26.0);
  c += bulan * (piringan * bercak * (1.0 - gumpal * 0.75) + halo * (1.0 - gumpal * 0.4) * 0.5) * terang;
  float s = atan(d.x, d.z) / 6.2831853 + 0.5;
  float t = siluet(s);
  c = mix(c, mix(kabut, kabut * 0.72, 0.6), smoothstep(t + 0.006, t - 0.006, d.y) * smoothstep(-0.02, 0.05, d.y));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const BENTUK: Record<Tema['hiasan'], number> = { hutan: 0, biara: 1, tambang: 2, kota: 3, takhta: 3 };

/** Langit malam: awan yang bergerak, bulan, dan siluet jauh. Di kaki langit warnanya sama dengan kabut, jadi yang jauh tetap hilang di sana. */
export class Langit {
  private readonly u: Record<'kabut' | 'puncak' | 'awan' | 'bulan', { value: Color }> & Record<string, IUniform>;
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;

  constructor(arahBulan: Vector3) {
    this.u = {
      kabut: { value: new Color() }, puncak: { value: new Color() }, awan: { value: new Color() }, bulan: { value: new Color() },
      arahBulan: { value: arahBulan.clone().normalize() }, waktu: { value: 0 }, besarBulan: { value: 0.0016 }, bentuk: { value: 0 }, terang: { value: 1 },
    };
    this.mesh = new Mesh(
      new SphereGeometry(1, 24, 12),
      new ShaderMaterial({
        uniforms: this.u, fragmentShader: FRAGMEN, side: BackSide, depthWrite: false, toneMapped: false,
        // Selalu di jarak terjauh, dan digambar setelah dunia supaya hanya titik yang kosong yang dihitung.
        vertexShader: 'varying vec3 vArah; void main() { vArah = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  /** `kabut` adalah warna kabut yang tampak di layar. `terang` mengikuti cahaya bulan setelah anomali. */
  atur(tema: Tema, kabut: Color, bulan: Color, terang: number, darah: boolean, pajanan: number | null): void {
    const { u } = this;
    u.kabut.value.copy(kabut);
    u.puncak.value.copy(kabut).multiplyScalar(0.62);
    u.awan.value.copy(kabut).lerp(bulan, 0.045 * terang).multiplyScalar(1.12);
    u.bulan.value.copy(bulan);
    if (pajanan !== null) for (const n of ['kabut', 'puncak', 'awan'] as const) sebelumNada(u[n].value, pajanan);
    u.terang!.value = terang;
    u.besarBulan!.value = darah ? 0.0042 : 0.0016;
    u.bentuk!.value = BENTUK[tema.hiasan];
  }

  gerak(waktu: number): void {
    this.u.waktu!.value = waktu;
  }
}
