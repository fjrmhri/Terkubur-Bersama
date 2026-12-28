import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, ShaderChunk, type MeshLambertMaterial } from 'three';
import { buatAcak } from '../../bersama/acak';
import './shader-aman';

/** Derau halus yang menyambung di tepinya. */
function derau(acak: () => number, petak: number, tegak = petak): (x: number, y: number) => number {
  const isi = Float32Array.from({ length: petak * tegak }, () => acak());
  const di = (x: number, y: number) => isi[(((y % tegak) + tegak) % tegak) * petak + (((x % petak) + petak) % petak)]!;
  return (u, v) => {
    // Dipanggil jutaan kali saat memuat, jadi tanpa larik sementara.
    const x = u * petak;
    const y = v * tegak;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const a = (x - i) ** 2 * (3 - 2 * (x - i));
    const b = (y - j) ** 2 * (3 - 2 * (y - j));
    return (di(i, j) * (1 - a) + di(i + 1, j) * a) * (1 - b) + (di(i, j + 1) * (1 - a) + di(i + 1, j + 1) * a) * b;
  };
}

/** Jarak ke batas antara dua petak acak terdekat, dan menyambung di tepinya. */
function retakan(acak: () => number, petak: number): (x: number, y: number) => number {
  const titik = Float32Array.from({ length: petak * petak * 2 }, () => acak());
  return (u, v) => {
    const x = u * petak;
    const y = v * petak;
    let dekat = 9;
    let kedua = 9;
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      const k = ((((j % petak) + petak) % petak) * petak + (((i % petak) + petak) % petak)) * 2;
      const d = (i + titik[k]! - x) ** 2 + (j + titik[k + 1]! - y) ** 2;
      if (d < dekat) {
        kedua = dekat;
        dekat = d;
      } else if (d < kedua) kedua = d;
    }
    return Math.sqrt(kedua) - Math.sqrt(dekat);
  };
}

function siapkan(data: Uint8Array<ArrayBuffer>, sisi: number): DataTexture {
  const t = new DataTexture(data, sisi, sisi, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/**
 * Satu gambar kecil untuk semua permukaan, dibentuk sekali saat memuat.
 * Merah: batu dan tanah. Hijau: serat kayu. Biru: bercak besar. Alfa: goresan logam dan tenunan kain.
 */
function buatTekstur(sisi: number): DataTexture {
  const acak = buatAcak(4711);
  const [a, b, c, d, e] = [derau(acak, 8), derau(acak, 21), derau(acak, 58), derau(acak, 128), derau(acak, 233)];
  // Serat kayu jauh lebih rapat ke samping daripada ke atas, dan goresan logam sebaliknya.
  const [s1, s2, gores] = [derau(acak, 34, 4), derau(acak, 90, 16), derau(acak, 7, 120)];
  const pecah = retakan(acak, 6);
  const [g1, g2] = [derau(acak, 3), derau(acak, 6)];
  const data = new Uint8Array(sisi * sisi * 4);
  for (let y = 0; y < sisi; y++) for (let x = 0; x < sisi; x++) {
    const [u, v] = [x / sisi, y / sisi];
    // Retakan tipis yang bercabang, dan lubang kecil bekas pahatan.
    const garis = pecah(u + (b(u, v) - 0.5) * 0.05 + (d(u, v) - 0.5) * 0.006, v + (b(v, u) - 0.5) * 0.05);
    const retak = 1 - 0.4 * Math.max(0, 1 - garis / 0.032) * Math.max(0, Math.min(1, (g2(u, v) - 0.52) * 5));
    const lubang = 1 - 0.3 * Math.max(0, (d(u, v) - 0.78) / 0.22);
    const batu = (a(u, v) * 0.34 + b(u, v) * 0.28 + c(u, v) * 0.2 + d(u, v) * 0.11 + e(u, v) * 0.07) * retak * lubang;
    // Serat kayu memanjang di sumbu tegak, dan sedikit berkelok.
    const kelok = u + (g2(u, v) - 0.5) * 0.045;
    const serat = s1(kelok, v) * 0.6 + s2(kelok, v) * 0.4;
    const mata = Math.max(0, 1 - Math.hypot((u - 0.31) * 9, (v - 0.62) * 4)) * 0.4;
    const kayu = Math.max(0, serat - mata) * (serat < 0.32 ? 0.65 : 1);
    const besar = g1(u, v) * 0.6 + g2(u, v) * 0.4;
    const logam = gores(u, v) * 0.5 + c(u, v) * 0.3 + 0.2 * (Math.sin(u * 402) * Math.sin(v * 402) * 0.5 + 0.5);
    data.set([batu, kayu, besar, logam].map((n) => Math.max(0, Math.min(255, Math.round(n * 255)))), (y * sisi + x) * 4);
  }
  return siapkan(data, sisi);
}

/** Kemiringan paling curam yang disimpan di tekstur, dalam tinggi per lebar gambar. */
const CURAM_MAKS = 64;
/** Kemiringan batu di merah dan hijau, dan kemiringan kayu di biru dan alfa. */
function buatMiring(asal: DataTexture): DataTexture {
  const sisi = asal.image.width;
  const dari = asal.image.data as Uint8Array;
  const data = new Uint8Array(sisi * sisi * 4);
  const di = (x: number, y: number, k: number) => dari[(((y + sisi) % sisi) * sisi + ((x + sisi) % sisi)) * 4 + k]!;
  const simpan = (d: number) => Math.max(0, Math.min(255, Math.round((d * sisi) / 4 / CURAM_MAKS + 127.5)));
  for (let y = 0; y < sisi; y++) for (let x = 0; x < sisi; x++) for (let k = 0; k < 2; k++) {
    data[(y * sisi + x) * 4 + k * 2] = simpan(di(x + 1, y, k) - di(x - 1, y, k));
    data[(y * sisi + x) * 4 + k * 2 + 1] = simpan(di(x, y + 1, k) - di(x, y - 1, k));
  }
  return siapkan(data, sisi);
}

const tekstur = new Map<number, DataTexture>();
let miringBersama: DataTexture | null = null;
export const teksturUntuk = (n: number): DataTexture => {
  const sisi = n > 2 ? 512 : 256;
  const ada = tekstur.get(sisi) ?? buatTekstur(sisi);
  tekstur.set(sisi, ada);
  return ada;
};

/** 0 polos, 1 bertekstur, 2 bertepi bulat dan berkilau, 3 berelief rinci dan memantulkan langit. */
let tingkat = 0;
const terdaftar = new Set<MeshLambertMaterial>();

/** Kilau untuk setiap lampu, ditambahkan ke hitungan cahaya Lambert. */
const CAHAYA_KILAU = `float kilap = 0.0; float tajam = 20.0; vec3 warnaKilap = vec3(1.0);\n${ShaderChunk.lights_lambert_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  float sorot = pow(saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir))), tajam);
  vec3 kilat = irradiance * warnaKilap * (kilap * 0.25 * RECIPROCAL_PI * (tajam * 0.5 + 1.0) * sorot);
  // Lentera di dekat logam tidak sampai menyilaukan.
  reflectedLight.directDiffuse += kilat / (1.0 + 0.9 * max(kilat.r, max(kilat.g, kilat.b)));`,
)}`;

const PEMBUKA = `#include <common>
varying vec3 vTempat; uniform sampler2D petaPermukaan;
float tinggiPermukaan; float logamPermukaan;`;

const TEKSTUR = `
{
  vec3 arah = abs(normalize(cross(dFdx(vTempat), dFdy(vTempat))));
  vec3 p = vTempat * SKALA;
  // Cukup satu bidang yang paling menghadap, karena semua sisinya datar.
  vec2 uv = arah.y > arah.x && arah.y > arah.z ? p.xz : arah.x > arah.z ? p.zy : p.xy;
  vec4 t = texture2D(petaPermukaan, uv);
  float besar = texture2D(petaPermukaan, uv * 0.19).b;
  float maks = max(vColor.r, max(vColor.g, vColor.b));
  float jenuh = (maks - min(vColor.r, min(vColor.g, vColor.b))) / max(maks, 1e-4);
  float kayu = KAYU;
  // Yang menyala sendiri, misalnya kaca berisi cairan, permukaannya licin.
  float kasar = KASAR * (1.0 - clamp(vColor.a - 1.0, 0.0, 1.0));
  float isi = mix(mix(0.46, t.r, kasar), t.g * 0.92 + 0.06, kayu);
  float jauh = exp(-max(vViewPosition.z, 0.0) * 0.045);
  logamPermukaan = max(0.0, 1.0 - vColor.a);`;

/** Bagian yang hanya ada di tingkat 2 ke atas. */
const TEPI = `
  // Tepi balok dibulatkan: aus dan terang di rusuknya, gelap di celah antar balok.
  float lebarTepi = min(0.05, 0.2 * min(vTepi.z, vTepi.w)) * (0.55 + 0.9 * t.r);
  vec2 dalam = min(vTepi.xy, vTepi.zw - vTepi.xy);
  float dariTepi = vTepi.z > 0.0 ? min(dalam.x, dalam.y) : 9.0;
  float bulat = clamp(dariTepi / max(lebarTepi, 1e-4), 0.0, 1.0);
  float rusuk = (1.0 - bulat) * step(1e-3, lebarTepi) * step(dariTepi, 8.0);
  isi *= 1.0 + rusuk * 0.4 * smoothstep(0.35, 0.65, t.a) - 0.55 * smoothstep(0.3, 0.0, bulat) * rusuk;
  // Batu yang lembap berkilau, terutama yang lebih rendah dan yang cekung.
  float lembap = smoothstep(0.42, 0.7, besar + (0.5 - t.r) * 0.35) * (1.0 - kayu);
  kilap = mix(0.03 + 0.3 * lembap * LEMBAP, 0.1, kayu) * (1.0 - jenuh * 0.35);
  tajam = mix(14.0 + 74.0 * lembap * LEMBAP, 16.0, kayu);
  float gores = 0.55 + 0.75 * t.a;
  kilap = mix(kilap, 1.9 * gores, logamPermukaan);
  tajam = mix(tajam, 34.0 + 70.0 * t.a, logamPermukaan);
  warnaKilap = mix(vec3(1.0), vColor.rgb * 1.8 + 0.12, logamPermukaan);
  isi = mix(isi, 0.36 + 0.3 * t.a, logamPermukaan);`;

const RINCI = `
  float dekat = exp(-max(vViewPosition.z, 0.0) * 0.32);
  vec4 halus = texture2D(petaPermukaan, uv * 4.3 + 0.37);
  isi *= 1.0 + (mix(halus.r, halus.g, kayu) - 0.45) * 0.55 * dekat * (1.0 - logamPermukaan) * kasar;
  // Kemiringan relief sudah dihitung di tekstur kedua, jadi tetap halus saat dilihat dari dekat.
  vec4 m1 = texture2D(petaMiring, uv) * 2.0 - 1.0, m2 = texture2D(petaMiring, uv * 4.3 + 0.37) * 2.0 - 1.0;
  vec2 miring = mix(m1.xy, m1.zw, kayu) * (SKALA * ${(0.02 * CURAM_MAKS).toFixed(3)}) + mix(m2.xy, m2.zw, kayu) * (SKALA * ${(0.0138 * CURAM_MAKS).toFixed(3)}) * dekat * (1.0 - kayu * 0.5);
  miringPermukaan = miring * exp(-max(vViewPosition.z, 0.0) * 0.11) * (1.0 - logamPermukaan * 0.995) * kasar;
  uvPermukaan = uv;`;

/** Membelokkan arah hadap menurut kemiringan di bidang permukaannya. */
const BELOK = `
vec3 belokkan(vec3 n, vec2 uv, vec2 miring) {
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0);
  vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B));
  if (d <= 0.0) return n;
  float k = inversesqrt(d);
  return normalize(n - T * k * miring.x - B * k * miring.y);
}`;

/**
 * Menambah tekstur ke bahan bervariasi warna. Jenisnya dibaca dari warna titiknya: yang cokelat menjadi kayu, dan yang kelabu menjadi batu.
 * Bata yang lebih merah tetap menjadi batu. Tanah juga cokelat, jadi lantai memakai `berkayu` salah. Logam dibaca dari bagian keempat warnanya.
 * Letaknya mengikuti bendanya sendiri, jadi tidak berenang saat bendanya bergerak.
 * `lembap` mengatur kilau basahnya, dan nol untuk kulit, kain, dan bulu. `kasar` mengatur dalamnya relief batunya.
 */
export function beriPermukaan<T extends MeshLambertMaterial>(bahan: T, kerapatan = 1, berkayu = true, lembap = 1, kasar = 1): T {
  terdaftar.add(bahan);
  bahan.addEventListener('dispose', () => terdaftar.delete(bahan));
  bahan.customProgramCacheKey = () => `permukaan:${tingkat}:${kerapatan}:${berkayu}:${lembap}:${kasar}`;
  bahan.onBeforeCompile = (s) => {
    // Bagian keempat warna bukan tembus pandang.
    const warna = '#include <color_fragment>\ndiffuseColor.a = opacity;';
    // Di atas satu berarti menyala sendiri.
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * max(vColor.a - 1.0, 0.0);');
    if (!tingkat) {
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', warna);
      return;
    }
    const [tepi, rinci] = [tingkat > 1, tingkat > 2];
    const skala = (0.42 * kerapatan).toFixed(3);
    const isi = (g: string) => g.replaceAll('SKALA', skala).replace('KASAR', kasar.toFixed(2)).replace('KAYU', berkayu ? 'smoothstep(0.4, 0.52, jenuh) * smoothstep(0.52, 0.42, maks) * smoothstep(0.36, 0.42, vColor.g / max(vColor.r, 1e-4)) * step(vColor.b, vColor.g) * step(vColor.g, vColor.r)' : '0.0');
    s.uniforms.petaPermukaan = { value: teksturUntuk(tingkat) };
    if (rinci) s.uniforms.petaMiring = { value: (miringBersama ??= buatMiring(teksturUntuk(tingkat))) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vTempat;${tepi ? ' attribute vec4 tepi; varying vec4 vTepi;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTempat = position;${tepi ? ' vTepi = tepi;' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `${PEMBUKA}${tepi ? '\nvarying vec4 vTepi;' : ''}${rinci ? '\nuniform sampler2D petaMiring; vec2 miringPermukaan; vec2 uvPermukaan;' : ''}`)
      .replace('#include <color_fragment>', `${warna}${isi(TEKSTUR)}${tepi ? TEPI.replaceAll('LEMBAP', lembap.toFixed(2)) : ''}${rinci ? isi(RINCI) : ''}
  tinggiPermukaan = isi;
  diffuseColor.rgb *= mix(1.0, (0.42 + 1.12 * isi) * (0.74 + 0.52 * besar), jauh) * (1.0 - 0.55 * logamPermukaan);
}`);
    if (!tepi) return;
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', `${CAHAYA_KILAU}${BELOK}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float lebarTepi = min(0.05, 0.2 * min(vTepi.z, vTepi.w)) * 0.9;
  vec2 dalam = min(vTepi.xy, vTepi.zw - vTepi.xy);
  if (vTepi.z > 0.0 && min(dalam.x, dalam.y) < lebarTepi) {
    vec2 arah = step(vTepi.zw * 0.5, vTepi.xy) * 2.0 - 1.0;
    vec2 k = 1.0 - clamp(dalam / lebarTepi, 0.0, 1.0);
    normal = belokkan(normal, vTepi.xy, -arah * k * k * 0.95 * exp(-max(vViewPosition.z, 0.0) * 0.05));
  }
  ${rinci ? 'normal = belokkan(normal, uvPermukaan, miringPermukaan);' : `vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  vec2 beda = vec2(dFdx(tinggiPermukaan), dFdy(tinggiPermukaan)) * 0.03 * exp(-max(vViewPosition.z, 0.0) * 0.16) * (1.0 - logamPermukaan);
  normal = normalize(abs(det) * normal - sign(det) * (beda.x * r1 + beda.y * r2));`}
}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
{
  // Pantulan langit dan tanah wilayahnya, paling kuat di logam dan di permukaan basah yang dilihat miring.
  vec3 pantul = (vec4(reflect(-geometryViewDir, geometryNormal), 0.0) * viewMatrix).xyz;
  vec3 sekitar = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, smoothstep(-0.35, 0.75, pantul.y));
  float miring = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 4.0);
  reflectedLight.indirectDiffuse += sekitar * warnaKilap * RECIPROCAL_PI * (logamPermukaan * 1.15 + min(kilap, 1.0) * (0.04 + 0.5 * miring));
}
#endif`);
  };
  return bahan;
}

/** Berlaku untuk semua bahan yang terdaftar, tanpa memuat ulang tempatnya. */
export function aturPermukaan(n: number): void {
  if (n === tingkat) return;
  tingkat = n;
  for (const b of terdaftar) b.needsUpdate = true;
}
