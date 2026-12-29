import { ShaderChunk, ShaderLib } from 'three';
import { PETA_BAYANG_RINGAN } from '../../data/tampilan';

/**
 * Satu titik yang nilainya tak hingga atau bukan angka akan menyebar menjadi batang cahaya di efek pendar, jadi diganti gelap.
 * Dibaca dari bitnya, karena kartu grafis boleh menganggap `isnan` selalu salah.
 */
const BERSIHKAN = 'vec3 bersihkan(vec3 c) { return any(equal(floatBitsToUint(c) & 0x7f800000u, uvec3(0x7f800000u))) ? vec3(0.0) : clamp(c, 0.0, 64.0); }';

ShaderChunk.common += `\n${BERSIHKAN}\n`;
ShaderChunk.opaque_fragment = `outgoingLight = bersihkan(outgoingLight);\n${ShaderChunk.opaque_fragment}`;

/**
 * Dengan penghalus tepi, jarak ke mata dihitung di tengah titik gambar walau titik itu di luar bendanya.
 * Di sisi benda yang terlihat menyamping hasilnya bisa negatif atau tak hingga. `centroid` mengambilnya dari dalam benda.
 */
const JARAK = /(?<!centroid )varying vec3 vViewPosition;/g;
const diDalam = (s: string) => s.replace(JARAK, 'centroid varying vec3 vViewPosition;');
for (const n of ['lights_lambert_pars_fragment', 'lights_phong_pars_fragment'] as const) ShaderChunk[n] = diDalam(ShaderChunk[n]);
for (const n of ['lambert', 'phong'] as const) ShaderLib[n].vertexShader = diDalam(ShaderLib[n].vertexShader);

/**
 * Bayangan bulan di peta kecil cukup dibaca sekali, karena kartu grafis sudah menghaluskannya di antara empat titik terdekat.
 * Ukuran petanya sama untuk satu gambar penuh, jadi memilihnya tidak menambah shader.
 */
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogel/,
  (asal) => `if ( shadowMapSize.x <= ${PETA_BAYANG_RINGAN.toFixed(1)} ) shadow = texture( shadowMap, shadowCoord.xyz );\nelse ${asal}`,
);
