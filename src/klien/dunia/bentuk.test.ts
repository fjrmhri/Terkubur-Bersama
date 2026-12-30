import { BoxGeometry, CylinderGeometry, PlaneGeometry, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { gelapkanKaki, olah } from './bentuk';

const merah = (g: BufferGeometry, i: number) => g.getAttribute('color').getX(i);

describe('olah', () => {
  it('mewarnai kedua segitiga di satu sisi balok sama', () => {
    const g = olah(new BoxGeometry(1, 1, 1), { warna: 0x808080, ragam: 0.4 });
    for (let i = 0; i < g.getAttribute('position').count; i += 6) for (let j = 1; j < 6; j++) expect(merah(g, i + j)).toBe(merah(g, i));
  });

  it('mewarnai titik yang bertemu sama, supaya lantai dan tabung tidak berpetak', () => {
    for (const asal of [new PlaneGeometry(4, 4, 4, 4), new CylinderGeometry(0.5, 0.5, 1, 8)]) {
      const g = olah(asal, { warna: 0x808080, ragam: 0.4, goyang: 0.03 });
      const p = g.getAttribute('position');
      const temu = new Map<string, number>();
      for (let i = 0; i < p.count; i++) {
        const kunci = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(4)).join();
        expect(merah(g, i)).toBeCloseTo(temu.get(kunci) ?? merah(g, i), 5);
        temu.set(kunci, merah(g, i));
      }
    }
  });
});

describe('gelapkanKaki', () => {
  it('menggelapkan yang dekat lantai saja, dan membiarkan yang menyala', () => {
    const buat = (y: number, pijar = 0) => olah(new BoxGeometry(1, 0.1, 1), { warna: 0x808080, ragam: 0, pijar, posisi: [0, y, 0] });
    const [bawah, atas, bara] = [buat(0.05), buat(3), buat(0.05, 1)];
    const awal = merah(atas, 0);
    for (const g of [bawah, atas, bara]) gelapkanKaki(g, 1.3, 0.5);
    expect(merah(bawah, 0)).toBeLessThan(awal * 0.7);
    expect(merah(atas, 0)).toBe(awal);
    expect(merah(bara, 0)).toBe(awal);
  });
});
