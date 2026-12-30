import { describe, expect, it } from 'vitest';
import { SENJATA, type IdSenjata } from '../../data/senjata';
import { BENTUK_SENJATA, CORAK, perisai } from './bentuk-senjata';

/** Senjata digambar bersama lapisan tandanya, jadi segitiganya terhitung dua kali. */
const SEGITIGA_MAKS = 4_000;
/** Panjang gagang ke bawah dan jangkauan ke atas, supaya tidak menembus lantai meja atau keluar layar. */
const TINGGI = { bawah: -0.85, atas: 1.2 };

describe('bentuk senjata', () => {
  for (const id of Object.keys(SENJATA) as IdSenjata[]) {
    it(`${SENJATA[id].nama}: utuh, seukuran genggaman, dan hemat segitiga`, () => {
      const { jenis } = SENJATA[id];
      const semua = [...BENTUK_SENJATA[jenis](CORAK[id], id), ...(jenis === 'perisai' ? perisai(CORAK[id], id) : [])];
      let segitiga = 0;
      for (const g of semua) {
        const p = g.getAttribute('position');
        segitiga += p.count / 3;
        // Semua potongan digabung menjadi satu, jadi atributnya harus sama.
        expect(g.index).toBeNull();
        expect(Object.keys(g.attributes).sort()).toEqual(expect.arrayContaining(['color', 'normal', 'position', 'tepi']));
        for (const a of Object.values(g.attributes)) expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
        g.computeBoundingBox();
        expect(g.boundingBox!.min.y).toBeGreaterThan(TINGGI.bawah);
        expect(g.boundingBox!.max.y).toBeLessThan(TINGGI.atas);
      }
      expect(segitiga).toBeLessThan(SEGITIGA_MAKS);
    });
  }

  it('setiap senjata punya bentuk sendiri', () => {
    const jumlah = new Set((Object.keys(SENJATA) as IdSenjata[]).map((id) => BENTUK_SENJATA[SENJATA[id].jenis](CORAK[id], id).map((g) => g.getAttribute('position').count).join()));
    expect(jumlah.size).toBe(Object.keys(SENJATA).length);
  });
});
