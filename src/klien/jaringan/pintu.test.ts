import { beforeAll, describe, expect, it } from 'vitest';
import { susunDungeon } from '../../bersama/dungeon';
import { Fisika, MASUKAN_DIAM } from '../../bersama/gerak';
import { buatPeta, lapisBersenjata, type Simpul } from '../../bersama/peta';
import { diDalam, type Objek } from '../../bersama/ruangan';
import { bangunTempat, cabangBerikut, simpulKini } from '../../bersama/tempat';
import { PENJAGA_AKHIR, PETA, SENJATA_PENDUKUNG } from '../../data/lokasi';
import type { NomorWilayah } from '../../data/wilayah';
import { Markas3d } from './markas-uji';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const cari = (w: NomorWilayah, jenis: Simpul['jenis'], dari = 1): Simpul => {
  for (let seed = dari; ; seed++) {
    const s = buatPeta(w, seed).lapis.flat().find((s) => s.jenis === jenis);
    if (s) return s;
  }
};
const buka = (s: Simpul, w: NomorWilayah) => {
  const r = susunDungeon(s, w);
  const sim = new Simulasi(r, new Fisika(r));
  sim.idHost = 1;
  sim.tambah(1);
  return { r, sim, p: sim.pemain.get(1)! };
};

describe('pintu tertutup', () => {
  it('tidak ditembus monster dari keempat wilayah, walau pemain berisik tepat di baliknya', () => {
    for (const w of [1, 2, 3, 4] as const) for (const dari of [1, 20]) {
      const { r, sim, p } = buka(cari(w, 'elite', dari), w);
      const pintu = r.objek.find((o) => o.kunci === 'penjaga')!;
      const b = r.bagian[pintu.bagian]!;
      sim.tim.objek[pintu.id] = 1;
      sim.perbaruiPintu();
      for (const m of [...sim.monster.values()]) if (m.bagian !== pintu.bagian) sim.monster.delete(m.id);
      const keluar = pintu.putar ? { x: Math.sign(b.masuk.x - b.x), z: 0 } : { x: 0, z: Math.sign(b.masuk.z - b.z) };
      const awal = new Set(sim.monster.keys());
      for (let i = 0; i < 20 * 25; i++) {
        Object.assign(p.gerak, { x: pintu.x + keluar.x * 1.6, y: 0, z: pintu.z + keluar.z * 1.6 });
        sim.terima(1, [{ ...MASUKAN_DIAM, nomor: i + 1, volume: 1 }]);
        sim.langkah();
      }
      for (const m of sim.monster.values()) if (awal.has(m.id)) expect(diDalam(b, m, 0.5), `${m.jenis} di wilayah ${w}`).toBe(true);
      expect(sim.ambilKejadian().filter((k) => k.j === 'luka')).toEqual([]);
    }
  });
});

describe('jalan ke ruangan berikutnya', () => {
  it('setiap ruangan bermonster menutup jalan keluarnya, dan gerbang ikut terkunci', () => {
    for (const w of [1, 2, 3, 4] as const) for (const jenis of ['tempur', 'zirah', 'elite', 'panen', 'altar'] as const) {
      const r = susunDungeon(cari(w, jenis), w);
      const dijaga = [...new Set(r.penghuni.map((p) => p.bagian))];
      for (const i of dijaga) {
        const penutup = r.objek.some((o) => (o.kunci === 'bersih' && o.bagian === i) || (o.kunci === 'penjaga' && o.bagian === i + 1) || (o.jenis === 'gerbang' && o.bagian === i));
        expect(penutup, `${jenis} wilayah ${w} ruangan ${i}`).toBe(true);
      }
      for (const o of r.objek) if (o.kunci === 'bersih') expect(dijaga).toContain(o.bagian);
    }
  });

  const mulai = () => {
    const t = new Markas3d(['Sari']);
    t.berangkat();
    return t;
  };
  const tertutup = (t: Markas3d, o: Objek) => !!t.sim.tim.objek[o.id];

  it('baru terbuka setelah monster di ruangannya habis, dan tidak menutup lagi', () => {
    const t = mulai();
    const { sim } = t;
    const pintu = sim.ruangan.objek.find((o) => o.kunci === 'bersih' && o.bagian === 1)!;
    const gerbang = sim.ruangan.objek.find((o) => o.jenis === 'gerbang')!;
    t.jalan(0.2);
    expect([tertutup(t, pintu), tertutup(t, gerbang)]).toEqual([true, true]);
    t.aksi(1, { a: 'pakai', id: pintu.id });
    expect(tertutup(t, pintu)).toBe(true);
    for (const m of [...sim.monster.values()]) if (m.bagian === 1) sim.monster.delete(m.id);
    t.jalan(0.1);
    expect([tertutup(t, pintu), tertutup(t, gerbang)]).toEqual([false, true]);
    expect(t.kabar).toContain('Ruangan bersih. Pintu terbuka.');

    // Berdiri di gerbang yang terkunci tidak mengakhiri dungeon.
    Object.assign(sim.pemain.get(1)!.gerak, { x: gerbang.x, z: gerbang.z });
    t.aksi(1, { a: 'pakai', id: gerbang.id });
    expect(sim.tim.babak).toBe('dungeon');
    sim.bersihkanMonster();
    t.jalan(0.1);
    t.aksi(1, { a: 'pakai', id: gerbang.id });
    expect(sim.tim.babak).toBe('kartu');
  });

  it('mengabarkan sekali saat monster di ruangannya tinggal sedikit', () => {
    const t = mulai();
    const { sim } = t;
    t.jalan(0.1);
    const isi = [...sim.monster.values()].filter((m) => m.bagian === 1);
    expect(isi.length).toBeGreaterThan(PENJAGA_AKHIR.banyak);
    const sisakan = (n: number) => {
      for (const m of isi.splice(n)) sim.monster.delete(m.id);
      t.jalan(0.1);
    };
    const kabar = () => t.kabar.split('\n').filter((k) => k.startsWith('Tersisa'));
    expect(kabar()).toEqual([]);
    sisakan(PENJAGA_AKHIR.banyak);
    expect(kabar()).toEqual([`Tersisa ${PENJAGA_AKHIR.banyak} monster di ruangan ini.`]);
    sisakan(1);
    expect(kabar()).toHaveLength(1);
  });

  it('monster terakhir yang bersembunyi mendatangi pemain', () => {
    const { r, sim, p } = buka(cari(3, 'tempur'), 3);
    const penggali = [...sim.monster.values()].find((m) => m.data.terkubur && m.bagian === 1);
    if (!penggali) throw new Error('Tidak ada penggali di ruangan pertama');
    for (const m of [...sim.monster.values()]) if (m !== penggali) sim.monster.delete(m.id);
    const b = r.bagian[1]!;
    Object.assign(p.gerak, { x: b.masuk.x, z: b.masuk.z });
    const jarak = () => Math.hypot(penggali.x - p.gerak.x, penggali.z - p.gerak.z);
    const jaga = sim.ekspedisi as unknown as { panggilSisa(dt: number): void };
    jaga.panggilSisa(PENJAGA_AKHIR.jeda + 1);
    const awal = jarak();
    for (let i = 0; i < 20 * 4; i++) sim.langkah();
    expect(jarak()).toBeLessThan(awal);
  });
});

describe('meja senjata', () => {
  it('muncul di lapis 1, 3, dan 5, dan selalu berisi minimal satu penyerang', () => {
    expect([1, 2, 3, 4, 5, 6].map(lapisBersenjata)).toEqual([true, false, true, false, true, false]);
    for (const w of [1, 2, 3, 4] as const) for (let seed = 1; seed <= 60; seed++) for (const s of buatPeta(w, seed).lapis.flat()) {
      if (!lapisBersenjata(s.lapis)) expect(s.senjata).toEqual([]);
      else if (s.jenis !== 'bos') expect(s.senjata.some((j) => !SENJATA_PENDUKUNG.includes(j as never)), `wilayah ${w} seed ${seed}`).toBe(true);
    }
  });

  it('senjata terbawa ke dungeon berikutnya, dan yang datang tanpa senjata mendapat pinjaman', () => {
    const t = new Markas3d(['Sari']);
    t.berangkat();
    const { sim } = t;
    const senjata = sim.tim.pemain[1]!.senjata!;
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    expect(simpulKini(sim.tim)!.lapis % PETA.jedaSenjata).toBe(0);
    expect(sim.tim.pemain[1]!.senjata).toEqual(senjata);
    expect(sim.tim.meja.every((b) => 'sisa' in b)).toBe(true);
    expect(bangunTempat(sim.tim).objek.some((o) => o.jenis === 'meja')).toBe(simpulKini(sim.tim)!.armor);
    sim.tambah(2);
    expect(sim.tim.pemain[2]!.senjata).not.toBeNull();
  });
});
