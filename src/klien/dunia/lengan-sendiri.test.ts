import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { buatAcak } from '../../bersama/acak';
import { LenganSendiri } from './lengan-sendiri';

describe('lengan sendiri', () => {
  it.each([-1, 1] as const)('sisi %i tersambung dari pergelangan sampai bahu di belakang mata', (sisi) => {
    const lengan = new LenganSendiri(sisi);
    const [bawah, atas] = lengan.grup.children as [typeof lengan.grup, typeof lengan.grup];
    const acak = buatAcak(9);
    const antara = (a: number, b: number) => a + acak() * (b - a);
    for (let i = 0; i < 200; i++) {
      const pergelangan = new Vector3(antara(-0.6, 0.6), antara(-0.6, 0.4), antara(-1, -0.4));
      // Ayunan senjata bisa memutar pergelangan ke arah mana pun.
      lengan.pasang(pergelangan.clone(), new Vector3(antara(-1, 1), antara(-1, 1), antara(-1, 1)), new Vector3(antara(-1, 1), 1, antara(-1, 1)));
      const ujung = (m: typeof bawah, z: number) => {
        m.updateMatrix();
        return new Vector3(0, 0, z).applyMatrix4(m.matrix);
      };
      expect(ujung(bawah, 0).distanceTo(pergelangan)).toBeLessThan(1e-6);
      expect(ujung(bawah, 0.37).distanceTo(ujung(atas, 0))).toBeLessThan(1e-6);
      expect(ujung(atas, 1).z).toBeGreaterThan(0.05);
      expect(ujung(atas, 0).y).toBeLessThan(pergelangan.y);
    }
  });
});
