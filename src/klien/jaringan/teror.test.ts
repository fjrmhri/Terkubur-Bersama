import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika, MASUKAN_DIAM } from '../../bersama/gerak';
import { adalahArmor, type Senjata } from '../../bersama/perlengkapan';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import { TEROR } from '../../data/teror';
import type { Kejadian } from './kejadian';
import { Simulasi } from './simulasi';

type Teror = Extract<Kejadian, { j: 'teror' }>;

beforeAll(() => Fisika.siapkan());

function dungeon(seed: number, orang = 1): Simulasi {
  const sim = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI));
  for (let id = 1; id <= orang; id++) sim.tambah(id);
  sim.mulaiEkspedisi(1, seed, orang);
  // Ruang Persenjataan dibuka. Sebelum itu dungeonnya masih tertidur.
  for (const id of sim.idPemain) sim.aturBawaan(id, { ...sim.tim.pemain[id]!, senjata: sim.tim.meja.find((b) => !adalahArmor(b)) as Senjata });
  const pintu = sim.ruangan.objek.find((o) => o.jenis === 'pintu')!;
  Object.assign(sim.pemain.get(1)!.gerak, { x: pintu.x, y: 0, z: pintu.z + 1.5 });
  sim.aksi(1, { a: 'pakai', id: pintu.id });
  return sim;
}
/** Pemain diam di tempat, dan semua monster diam seperti yang diatur pengujinya. */
function jalan(sim: Simulasi, detik: number, monsterDiam = true): Teror[] {
  if (monsterDiam) for (const m of sim.monster.values()) m.langkah = () => [];
  const hasil: Teror[] = [];
  for (let i = 0; i < detik * 20; i++) {
    for (const id of sim.idPemain) sim.terima(id, [{ ...MASUKAN_DIAM, nomor: i + 1 }]);
    sim.langkah();
    for (const k of sim.ambilKejadian()) if (k.j === 'teror') hasil.push(k);
  }
  return hasil;
}

describe('kejadian ganjil', () => {
  it('datang berjeda selama dungeon tenang, dan jenisnya tidak pernah berulang berturut-turut', () => {
    const k = jalan(dungeon(5), 240);
    expect(k.length).toBeGreaterThanOrEqual(4);
    expect(k.length).toBeLessThanOrEqual(240 / (TEROR.jeda[0] * TEROR.palingCepat));
    k.slice(1).forEach((x, i) => expect(x.jenis).not.toBe(k[i]!.jenis));
  });

  it('berhenti selama ada monster yang waspada', () => {
    const sim = dungeon(5);
    const [m] = sim.monster.values();
    m!.keadaan = 'curiga';
    expect(jalan(sim, 120)).toEqual([]);
  });

  it('tidak terjadi di luar dungeon yang sedang dijelajahi', () => {
    const sim = dungeon(5);
    sim.tim.babak = 'kartu';
    expect(jalan(sim, 120)).toEqual([]);
  });

  it('tidak mengubah jalannya permainan', () => {
    const akhir = (hidup: boolean) => {
      const sim = dungeon(8);
      if (!hidup) sim.teror.langkah = () => {};
      const banyak = jalan(sim, 90, false).length;
      return { banyak, potret: sim.potret() };
    };
    const [ada, tanpa] = [akhir(true), akhir(false)];
    expect(ada.banyak).toBeGreaterThan(0);
    expect(ada.potret).toEqual(tanpa.potret);
  });

  it('sosok berdiri di depan korbannya, terlihat, dan jauh dari monster', () => {
    let muncul = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const sim = dungeon(seed);
      jalan(sim, 0.1);
      sim.ambilKejadian();
      const p = sim.pemain.get(1)!;
      // Dari ruangan terluas, menghadap ke tengahnya.
      const b = [...sim.ruangan.bagian].sort((a, c) => c.lebar * c.dalam - a.lebar * a.dalam)[0]!;
      Object.assign(p.gerak, { x: b.x, z: b.z + b.dalam / 2 - 2 });
      p.terakhir = { ...p.terakhir, putar: 0 };
      sim.teror.pasang('sosok', p);
      const k = sim.ambilKejadian().find((x): x is Teror => x.j === 'teror')!;
      if (k.jenis === 'langkah') continue;
      muncul++;
      const [dx, dz] = [k.x - p.gerak.x, k.z - p.gerak.z];
      const jarak = Math.hypot(dx, dz);
      expect(jarak).toBeGreaterThanOrEqual(TEROR.sosok.jarak[0]);
      expect((-dx * Math.sin(p.terakhir.putar) - dz * Math.cos(p.terakhir.putar)) / jarak).toBeGreaterThan(Math.cos(TEROR.sosok.sudut) - 0.01);
      expect(sim.titikBebas(k)).toBe(true);
      for (const m of sim.monster.values()) expect(Math.hypot(m.x - k.x, m.z - k.z)).toBeGreaterThanOrEqual(TEROR.sosok.jauhMonster);
    }
    expect(muncul).toBeGreaterThan(3);
  });
});
