import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { TANDA, TANDA_JENIS } from '../../data/tanda';
import type { JenisSenjata } from '../../data/senjata';
import { letupkan, PancaranTanda, PitaJejak } from './efek-tanda';
import { KumpulanPendar } from './pendar';

const hidup = (p: KumpulanPendar) => p.grup.children.reduce((n, m) => n + (m as unknown as { geometry: { instanceCount: number } }).geometry.instanceCount, 0);

describe('titik cahaya', () => {
  it('tidak pernah melebihi batasnya, dan habis menurut umurnya', () => {
    const p = new KumpulanPendar(300);
    p.atur(60);
    for (let i = 0; i < 500; i++) p.pancar({ x: 0, y: 0, z: 0, lama: 0.5, besar: 0.1, warna: 0xffffff, kuat: 1, asap: i % 2 === 0 });
    p.gerak(0.01);
    expect(hidup(p)).toBe(80);
    for (let i = 0; i < 6; i++) p.gerak(0.1);
    expect(hidup(p)).toBe(0);
  });

  it('setiap tanda memancar dari setiap senjata yang boleh memakainya, juga setelah layar tersendat', () => {
    for (const [jenis, tanda] of Object.entries(TANDA_JENIS) as [JenisSenjata, (typeof TANDA)[number][]][]) for (const t of tanda) {
      const p = new KumpulanPendar(400);
      const pancaran = new PancaranTanda(t, jenis, 2);
      for (let i = 0; i < 60; i++) {
        pancaran.gerak(1 / 60, p, (v) => v);
        p.gerak(1 / 60);
      }
      expect(hidup(p), `${jenis} ${t}`).toBeGreaterThan(0);
      p.kosongkan();
      pancaran.gerak(5, p, (v) => v);
      p.gerak(0.001);
      expect(hidup(p), `${jenis} ${t}`).toBeLessThanOrEqual(10);
    }
  });

  it('benturan setiap tanda terlihat lalu selesai dalam dua detik', () => {
    for (const t of TANDA) {
      const p = new KumpulanPendar(400);
      letupkan(p, t, 0, 1, 0, true);
      p.gerak(0.02);
      expect(hidup(p), t).toBeGreaterThan(3);
      for (let i = 0; i < 20; i++) p.gerak(0.1);
      expect(hidup(p), t).toBe(0);
    }
  });

  it('pita jejak hanya ada selama bilahnya bergerak', () => {
    const pita = new PitaJejak('api', 'pedang');
    for (let i = 0; i < 40; i++) {
      pita.catat((v: Vector3) => v.applyAxisAngle(new Vector3(0, 0, 1), i * 0.05));
      pita.gerak(0.01);
    }
    expect(pita.mesh.visible).toBe(true);
    pita.gerak(0.5);
    expect(pita.mesh.visible).toBe(false);
  });
});
