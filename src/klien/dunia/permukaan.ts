import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, type MeshLambertMaterial } from 'three';
import { buatAcak } from '../../bersama/acak';

const SISI = 256;

/** Derau halus yang menyambung di tepinya. */
function derau(acak: () => number, petak: number): (x: number, y: number) => number {
  const isi = Float32Array.from({ length: petak * petak }, () => acak());
  const di = (x: number, y: number) => isi[((y % petak) + petak) % petak * petak + (((x % petak) + petak) % petak)]!;
  return (u, v) => {
    const [x, y] = [u * petak, v * petak];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
    return (di(i, j) * (1 - a) + di(i + 1, j) * a) * (1 - b) + (di(i, j + 1) * (1 - a) + di(i + 1, j + 1) * a) * b;
  };
}

/**
 * Satu gambar kecil untuk semua permukaan, dibentuk sekali saat memuat.
 * Merah: batu dan tanah. Hijau: serat kayu. Biru: bercak besar. Alfa: goresan logam dan tenunan kain.
 */
function buatTekstur(): DataTexture {
  const acak = buatAcak(4711);
  const [a, b, c, d] = [derau(acak, 8), derau(acak, 21), derau(acak, 58), derau(acak, 128)];
  const [s1, s2] = [derau(acak, 34), derau(acak, 90)];
  const [g1, g2] = [derau(acak, 3), derau(acak, 6)];
  const data = new Uint8Array(SISI * SISI * 4);
  for (let y = 0; y < SISI; y++) for (let x = 0; x < SISI; x++) {
    const [u, v] = [x / SISI, y / SISI];
    const retak = a(u, v) > 0.56 ? 1 - 0.32 * Math.max(0, 1 - Math.abs(b(u, v) - 0.5) / 0.03) : 1;
    const batu = (a(u, v) * 0.34 + b(u, v) * 0.3 + c(u, v) * 0.22 + d(u, v) * 0.14) * retak;
    // Serat kayu memanjang di sumbu tegak, dan sedikit berkelok.
    const kelok = u + (g2(u, v) - 0.5) * 0.045;
    const serat = s1(kelok, v * 0.12) * 0.6 + s2(kelok, v * 0.2) * 0.4;
    const mata = Math.max(0, 1 - Math.hypot((u - 0.31) * 9, (v - 0.62) * 4)) * 0.4;
    const kayu = Math.max(0, serat - mata) * (serat < 0.32 ? 0.65 : 1);
    const besar = g1(u, v) * 0.6 + g2(u, v) * 0.4;
    const logam = s2(v * 0.7 + u * 0.3, u * 0.05) * 0.5 + c(u, v) * 0.3 + 0.2 * (Math.sin(x * 1.57) * Math.sin(y * 1.57) * 0.5 + 0.5);
    data.set([batu, kayu, besar, logam].map((n) => Math.max(0, Math.min(255, Math.round(n * 255)))), (y * SISI + x) * 4);
  }
  const t = new DataTexture(data, SISI, SISI, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

let tekstur: DataTexture | null = null;
/** 0 polos, 1 bertekstur, 2 berelief. */
let tingkat = 0;
const terdaftar = new Set<MeshLambertMaterial>();
const pudar = { value: 1 };

/**
 * Menambah tekstur ke bahan bervariasi warna. Jenisnya dibaca dari warna titiknya: yang cokelat menjadi kayu, dan yang kelabu menjadi batu.
 * Tanah juga cokelat, jadi lantai memakai `berkayu` salah.
 * Letaknya mengikuti bendanya sendiri, jadi tidak berenang saat bendanya bergerak.
 */
export function beriPermukaan<T extends MeshLambertMaterial>(bahan: T, kerapatan = 1, berkayu = true): T {
  terdaftar.add(bahan);
  bahan.addEventListener('dispose', () => terdaftar.delete(bahan));
  bahan.customProgramCacheKey = () => `permukaan:${tingkat}:${kerapatan}:${berkayu}`;
  bahan.onBeforeCompile = (s) => {
    if (!tingkat) return;
    s.uniforms.petaPermukaan = { value: (tekstur ??= buatTekstur()) };
    s.uniforms.pudarPermukaan = pudar;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTempat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTempat = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vTempat; uniform sampler2D petaPermukaan; uniform float pudarPermukaan;
float tinggiPermukaan;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 arah = abs(normalize(cross(dFdx(vTempat), dFdy(vTempat))));
  vec3 p = vTempat * ${(0.42 * kerapatan).toFixed(3)};
  // Cukup satu bidang yang paling menghadap, karena semua sisinya datar.
  vec2 uv = arah.y > arah.x && arah.y > arah.z ? p.xz : arah.x > arah.z ? p.zy : p.xy;
  vec4 t = texture2D(petaPermukaan, uv);
  float besar = texture2D(petaPermukaan, uv * 0.19).b;
  float maks = max(vColor.r, max(vColor.g, vColor.b));
  float jenuh = (maks - min(vColor.r, min(vColor.g, vColor.b))) / max(maks, 1e-4);
  float kayu = ${berkayu ? 'smoothstep(0.42, 0.62, jenuh) * step(vColor.b, vColor.g) * step(vColor.g, vColor.r)' : '0.0'};
  float isi = mix(t.r, t.g * 0.92 + 0.06, kayu);
  tinggiPermukaan = isi;
  float jauh = exp(-vViewPosition.z * 0.045);
  diffuseColor.rgb *= mix(1.0, (0.42 + 1.12 * isi) * (0.74 + 0.52 * besar), jauh * pudarPermukaan);
}`);
    if (tingkat > 1) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  // Relief dari beda tinggi antar titik layar, tanpa membaca tekstur lagi.
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  float dekat = exp(-vViewPosition.z * 0.13);
  vec2 beda = vec2(dFdx(tinggiPermukaan), dFdy(tinggiPermukaan)) * 0.05 * dekat;
  normal = normalize(abs(det) * normal - sign(det) * (beda.x * r1 + beda.y * r2));
}`);
  };
  return bahan;
}

/** Berlaku untuk semua bahan yang terdaftar, tanpa memuat ulang tempatnya. */
export function aturPermukaan(n: number): void {
  if (n === tingkat) return;
  tingkat = n;
  for (const b of terdaftar) b.needsUpdate = true;
}
