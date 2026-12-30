import { describe, expect, it } from 'vitest';
import { MONSTER } from '../data/monster';
import { RUANGAN_UJI } from '../data/ruangan-uji';
import { Kisi } from './navigasi';

const kisi = new Kisi(RUANGAN_UJI, MONSTER.siTelinga.jariJari, MONSTER.siTelinga.tinggi);

describe('kisi jalan monster', () => {
  it('semua titik patroli dan titik muncul bebas dan saling terhubung', () => {
    for (const p of RUANGAN_UJI.penghuni) {
      const { jariJari, tinggi } = MONSTER[p.jenis];
      const milik = new Kisi(RUANGAN_UJI, jariJari, tinggi);
      const titik = [...p.patroli, ...RUANGAN_UJI.munculPemain];
      for (const t of titik) expect(milik.bebas(t), `${p.jenis} di ${t.x}, ${t.z}`).toBe(true);
      for (const t of titik.slice(1)) expect(milik.cari(titik[0]!, t).at(-1)).toEqual(t);
    }
  });

  it('memutar mengelilingi dinding', () => {
    const dari = { x: -6.5, z: -8 };
    const ke = { x: -6.5, z: -3.5 };
    const jalur = kisi.cari(dari, ke);
    expect(jalur.length).toBeGreaterThan(1);
    let sini = dari;
    let panjang = 0;
    for (const t of jalur) {
      const n = 40;
      for (let i = 0; i <= n; i++) {
        expect(kisi.bebas({ x: sini.x + ((t.x - sini.x) * i) / n, z: sini.z + ((t.z - sini.z) * i) / n })).toBe(true);
      }
      panjang += Math.hypot(t.x - sini.x, t.z - sini.z);
      sini = t;
    }
    expect(panjang).toBeGreaterThan(6);
  });

  it('tujuan di dalam benda diganti titik bebas terdekat', () => {
    const akhir = kisi.cari({ x: 0, z: 8 }, { x: 0, z: 0 }).at(-1)!;
    expect(kisi.bebas(akhir)).toBe(true);
    expect(Math.hypot(akhir.x, akhir.z)).toBeLessThan(2.5);
  });
});
