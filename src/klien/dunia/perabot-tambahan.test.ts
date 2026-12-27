import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { buatAcak } from '../../bersama/acak';
import { isiTambahan } from './perabot-tambahan';
import { TEMA } from './tema';

const RUANG = { x: 10, z: -6, lebar: 20, dalam: 16 };
const letak = (g: BufferGeometry[]) => g.map((b) => Array.from(b.getAttribute('position').array as Float32Array));

describe('perabot tambahan', () => {
  for (const [nomor, tema] of Object.entries(TEMA)) {
    it(`wilayah ${nomor}: sama untuk seed yang sama, dan tetap di dalam ruangan`, () => {
      const isi = (seed: number) => isiTambahan(RUANG, buatAcak(seed), () => true, tema, () => false);
      const satu = isi(7);
      expect(letak(satu.potongan)).toEqual(letak(isi(7).potongan));
      expect(letak(satu.potongan)).not.toEqual(letak(isi(8).potongan));
      for (const g of [...satu.potongan, ...(satu.tempelan ?? []), ...(satu.menyala ?? [])]) {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox!;
        expect(min.x).toBeGreaterThan(RUANG.x - RUANG.lebar / 2 - 0.3);
        expect(max.x).toBeLessThan(RUANG.x + RUANG.lebar / 2 + 0.3);
        expect(min.z).toBeGreaterThan(RUANG.z - RUANG.dalam / 2 - 0.3);
        expect(max.z).toBeLessThan(RUANG.z + RUANG.dalam / 2 + 0.3);
      }
    });
  }

  it('tidak menaruh apa pun di depan pintu atau di atas benda lain', () => {
    expect(isiTambahan(RUANG, buatAcak(3), () => false, TEMA[1], () => false).potongan).toHaveLength(0);
    expect(isiTambahan(RUANG, buatAcak(3), () => true, TEMA[1], () => true).potongan).toHaveLength(0);
  });
});
