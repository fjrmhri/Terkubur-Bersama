import { ShaderChunk, ShaderLib } from 'three';
import { describe, expect, it } from 'vitest';
import './shader-aman';

// Yang diubah adalah teks shader milik three.js, jadi versi barunya bisa membuat perubahan ini diam-diam tidak berlaku.
describe('shader yang aman dari nilai tak hingga', () => {
  it.each(['lambert', 'phong'] as const)('jarak di bahan %s diambil dari dalam bendanya', (n) => {
    const fragmen = ShaderChunk[`lights_${n}_pars_fragment`];
    for (const s of [ShaderLib[n].vertexShader, fragmen]) {
      expect(s).toContain('centroid varying vec3 vViewPosition;');
      expect(s.replaceAll('centroid varying vec3 vViewPosition;', '')).not.toContain('varying vec3 vViewPosition;');
    }
  });

  it('semua bahan membersihkan warnanya sebelum ditulis', () => {
    expect(ShaderChunk.common).toContain('vec3 bersihkan(vec3 c)');
    expect(ShaderChunk.opaque_fragment.indexOf('outgoingLight = bersihkan(outgoingLight)')).toBeLessThan(ShaderChunk.opaque_fragment.indexOf('gl_FragColor'));
    for (const n of ['basic', 'lambert', 'phong', 'sprite', 'points'] as const) for (const c of ['#include <common>', '#include <opaque_fragment>']) expect(ShaderLib[n].fragmentShader).toContain(c);
  });

  it('peta bayangan kecil dibaca sekali', () => {
    expect(ShaderChunk.shadowmap_pars_fragment.match(/if \( shadowMapSize\.x <= 1024\.0 \) shadow = texture\( shadowMap, shadowCoord\.xyz \);\nelse shadow = \(/g)).toHaveLength(1);
  });
});
