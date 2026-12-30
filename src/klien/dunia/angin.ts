import { BufferAttribute, type BufferGeometry, type Material } from 'three';

/** Jam bersama semua yang tertiup angin. */
const WAKTU = { value: 0 };
export const majukanAngin = (waktu: number): void => {
  WAKTU.value = waktu % 3_600;
};

const GERAK = {
  /** Ujung helainya paling banyak bergerak. Fasenya mengikuti letak rumpunnya. */
  rumput: `vec2 akarnya = instanceMatrix[3].xz; float tiup = sin(waktuAngin * 1.6 + akarnya.x * 0.55 + akarnya.y * 0.4) + 0.4 * sin(waktuAngin * 3.7 + akarnya.x * 1.9);
transformed.x += tiup * 0.17 * position.y; transformed.z += tiup * 0.1 * position.y;`,
  /** Batang bawah diam, dan dahan di atas berayun pelan. */
  dahan: `float naik = max(0.0, position.y - 1.6); float tiup = sin(waktuAngin * 0.8 + position.x * 0.35 + position.z * 0.3) + 0.35 * sin(waktuAngin * 2.3 + position.x * 1.1);
transformed.x += tiup * naik * 0.017; transformed.z += tiup * naik * 0.011;`,
  /** Kain diam di gantungannya dan bergelombang ke bawah. */
  kain: `float gelombang = sin(waktuAngin * 1.9 - ayun * 4.2 + position.x * 1.3 + position.z * 1.3) + 0.4 * sin(waktuAngin * 3.3 - ayun * 7.0);
transformed += normal * gelombang * ayun * 0.085;`,
  /** Pangkal lidah api diam di sumbunya, dan ujungnya menari. */
  api: `vec2 sumbunya = instanceMatrix[3].xz * 3.1; float ujung = position.y * position.y * 13.0;
transformed.x += (sin(waktuAngin * 7.3 + sumbunya.x + sumbunya.y) + 0.6 * sin(waktuAngin * 17.0 + sumbunya.y * 2.0)) * ujung * 0.11;
transformed.z += (cos(waktuAngin * 6.1 + sumbunya.y) + 0.6 * sin(waktuAngin * 13.0 + sumbunya.x * 2.0)) * ujung * 0.09;`,
} as const;

/** Menggerakkan bahan di kartu grafis. Dipasang di atas pengubah shader yang sudah ada. */
export function beriAngin<T extends Material>(bahan: T, jenis: keyof typeof GERAK): T {
  const dulu = bahan.onBeforeCompile;
  const kunciDulu = bahan.customProgramCacheKey;
  bahan.customProgramCacheKey = () => `angin:${jenis}:${kunciDulu.call(bahan)}`;
  bahan.onBeforeCompile = (s, p) => {
    dulu.call(bahan, s, p);
    s.uniforms.waktuAngin = WAKTU;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float waktuAngin;${jenis === 'kain' ? '\nattribute float ayun;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${GERAK[jenis]}`);
  };
  return bahan;
}

/** Menandai kain yang tergantung dari titik tertingginya. */
export function jadikanKain(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position');
  let [atas, bawah] = [-Infinity, Infinity];
  for (let i = 0; i < p.count; i++) [atas, bawah] = [Math.max(atas, p.getY(i)), Math.min(bawah, p.getY(i))];
  g.setAttribute('ayun', new BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (atas - p.getY(i)) / Math.max(0.01, atas - bawah)), 1));
  g.userData.kain = true;
  return g;
}
