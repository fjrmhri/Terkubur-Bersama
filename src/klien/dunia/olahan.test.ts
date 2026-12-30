import { describe, expect, it } from 'vitest';
import type { Potongan } from '../../bersama/bangun';
import { dataBekal, ID_BEKAL } from '../../data/bekal';
import { WARNA_BEKAL } from '../../data/tampilan';
import { adalahTempatOlah, Olahan } from './olahan';
import { KumpulanPendar } from './pendar';

const DI: Potongan = { n: 1, jenis: 'dapur', x: 4, y: 0, z: -3, putar: 6, isi: 99 };

describe('olahan', () => {
  it('menjatuhkan bahan setiap resep lalu membersihkannya', () => {
    for (const b of ID_BEKAL) {
      const { buat, resep } = dataBekal(b);
      if (!adalahTempatOlah(buat.di)) throw new Error(`${buat.di} tidak punya tempat olah`);
      const o = new Olahan(buat.di, { ...DI, jenis: buat.di });
      const pendar = new KumpulanPendar(200);
      const awal = o.grup.children.length;
      o.terima({ jenis: 'buat', resep, warna: WARNA_BEKAL[b] });
      if (buat.di !== 'bengkel') expect(o.grup.children.length).toBeGreaterThan(awal);
      for (let i = 0; i < 90; i++) o.gerak(1 / 30, pendar);
      expect(o.grup.children.length).toBe(awal);
    }
  });

  it('tidak menumpuk bahan saat tombolnya ditekan berkali-kali', () => {
    const o = new Olahan('dapur', DI);
    for (let i = 0; i < 30; i++) o.terima({ jenis: 'buat', resep: { makanan: 5, kulit: 1 }, warna: WARNA_BEKAL.supTulang });
    expect(o.grup.children.length).toBeLessThan(25);
  });
});
