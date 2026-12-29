import { describe, expect, it } from 'vitest';
import { BADAN } from '../data/gerak';
import { BAHAN, type Hasil } from '../data/bahan';
import { bosAsli } from '../data/bos';
import type { TingkatKutukan } from '../data/kutukan';
import { LOKASI } from '../data/lokasi';
import { POTONGAN } from '../data/potongan';
import type { NomorWilayah } from '../data/wilayah';
import { SEL, susunDungeon } from './dungeon';
import { Kisi } from './navigasi';
import { buatPeta, maksAnomali, type Peta, type Simpul } from './peta';
import { diDalam } from './ruangan';

const WILAYAH_ADA = Object.keys(POTONGAN).map(Number) as NomorWilayah[];
const isiWilayah = (w: NomorWilayah) => [...POTONGAN[w].umum, ...(POTONGAN[w].panen ?? []), POTONGAN[w].altar, POTONGAN[w].pedagang, POTONGAN[w].bos].filter((p) => !!p);
const semuaSimpul = (p: Peta) => p.lapis.flat();

describe('peta bercabang', () => {
  it('Tingkat Kutukan mengembalikan bos asli beserta Jantung utuh, menambah bahan, dan menambah batas anomali', () => {
    for (const w of WILAYAH_ADA) for (let seed = 1; seed <= 12; seed++) {
      const biasa = buatPeta(w, seed);
      const terkutuk = buatPeta(w, seed, { ulang: true, kutukan: 3 });
      const akhir = terkutuk.lapis.at(-1)![0]!;
      expect(akhir.bos).toBe(bosAsli(w));
      expect(akhir.hasil.jantung).toBe(1);
      expect(akhir.hasil.serpihan).toBeUndefined();
      const [a, b] = [biasa, terkutuk].map((p) => p.lapis[0]![0]!.hasil);
      expect(b!.bijih).toBe(Math.round(a!.bijih! * 1.6));
    }
    const terbanyak = (kutukan: TingkatKutukan) => Math.max(...Array.from({ length: 80 }, (_, i) => buatPeta(4, i, { kutukan })).flatMap(semuaSimpul).map((s) => s.anomali.length));
    expect([0, 1, 2, 4].map((k) => terbanyak(k as TingkatKutukan))).toEqual([2, 2, 3, 4]);
    expect(maksAnomali(1, 5)).toBe(3);
  });

  it('sama untuk seed yang sama dan berbeda untuk seed lain', () => {
    expect(buatPeta(1, 99)).toEqual(buatPeta(1, 99));
    expect(buatPeta(1, 99)).not.toEqual(buatPeta(1, 100));
  });

  it('1.000 peta: tidak ada cabang buntu, dan altar selalu tersedia dalam dua lapis', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const { lapis } = buatPeta(((seed % 4) + 1) as NomorWilayah, seed);
      expect(lapis).toHaveLength(6);
      expect(lapis[5]!.map((s) => s.jenis)).toEqual(['bos']);
      const terjangkau = new Set(['0:0']);
      lapis.forEach((baris, l) => {
        for (const s of baris) {
          expect(terjangkau.has(`${l}:${s.nomor}`)).toBe(true);
          if (l < 5) expect(s.ke.length).toBeGreaterThanOrEqual(l === 4 ? 1 : 2);
          for (const k of s.ke) {
            expect(lapis[l + 1]![k]).toBeDefined();
            terjangkau.add(`${l + 1}:${k}`);
          }
          // Dari mana pun tim berada, altar bisa dicapai dalam satu atau dua pilihan.
          if (l <= 2) {
            const satu = s.ke.map((k) => lapis[l + 1]![k]!);
            const dua = satu.flatMap((t) => t.ke.map((k) => lapis[l + 2]![k]!));
            expect([...satu, ...dua].some((t) => t.jenis === 'altar')).toBe(true);
          }
        }
        expect(new Set(baris.map((s) => s.jenis)).size).toBe(baris.length);
      });
      expect(lapis[0]![0]!.jenis).toBe('tempur');
      expect(lapis[0]![0]!.senjata.some((j) => ['perisai', 'buku', 'lonceng'].includes(j))).toBe(true);
    }
  });

  it('Takhta Kosong: tiga dungeon tanpa cabang, lalu Raja yang Dikubur', () => {
    for (let seed = 0; seed < 50; seed++) {
      const { lapis } = buatPeta(5, seed);
      expect(lapis.map((b) => b.map((s) => s.jenis))).toEqual([['tempur'], ['tempur'], ['tempur'], ['bos']]);
      expect(lapis[3]![0]!.bos).toBe('rajaTerkubur');
      expect(lapis[3]![0]!.hasil.jantung).toBe(1);
      expect(lapis[3]![0]!.anomali).toHaveLength(1);
      expect(buatPeta(5, seed, { ulang: true }).lapis[3]![0]!.hasil).toMatchObject({ serpihan: 5 });
    }
  });

  it('ketujuh jenis lokasi muncul', () => {
    const ada = new Set(Array.from({ length: 50 }, (_, i) => buatPeta(1, i)).flatMap(semuaSimpul).map((s) => s.jenis));
    expect(ada).toEqual(new Set(Object.keys(LOKASI)));
  });
});

describe('potongan ruangan', () => {
  const semua = WILAYAH_ADA.flatMap((w) => {
    return isiWilayah(w).map((potongan) => ({ w, potongan }));
  });

  it('setiap wilayah punya 13 potongan yang berbeda, dan Takhta Kosong 9', () => {
    for (const w of WILAYAH_ADA) {
      expect([POTONGAN[w].umum.length, POTONGAN[w].panen?.length ?? 0]).toEqual([8, w === 5 ? 0 : 2]);
      expect(new Set(isiWilayah(w).map((k) => k.nama)).size).toBe(w === 5 ? 9 : 13);
    }
  });

  it.each(semua)('$potongan.nama: ukuran sesuai dan semua titiknya terhubung ke keempat sisi', ({ potongan }) => {
    const { peta } = potongan;
    const [l, d] = [peta[0]!.length, peta.length];
    expect(peta.every((b) => b.length === l)).toBe(true);
    expect(Math.min(l, d) * SEL).toBeGreaterThanOrEqual(16);
    expect(Math.max(l, d) * SEL).toBeLessThanOrEqual(28);
    const tutup = new Set(['#', '=', '!', '-', '|', 'P', 'p', 'T', 'n', 'b', 'S', 's', 'x', 'A', 'D']);
    const buka = (x: number, z: number) => x >= 0 && z >= 0 && x < l && z < d && !tutup.has(peta[z]![x]!);
    const dekatTengah = (n: number) => (n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]);
    const sisi = [
      dekatTengah(l).map((x) => [x, 0]), dekatTengah(l).map((x) => [x, d - 1]),
      dekatTengah(d).map((z) => [0, z]), dekatTengah(d).map((z) => [l - 1, z]),
    ] as [number, number][][];
    const jangkau = (tolak: ReadonlySet<string>, [ax, az]: [number, number]) => {
      const lihat = new Map<string, string | null>([[`${ax},${az}`, null]]);
      const antre: [number, number][] = [[ax, az]];
      for (const [x, z] of antre) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const k = `${x + dx},${z + dz}`;
          if (lihat.has(k) || tolak.has(k) || !buka(x + dx, z + dz)) continue;
          lihat.set(k, `${x},${z}`);
          antre.push([x + dx, z + dz]);
        }
      }
      return lihat;
    };
    for (const s of sisi) for (const [x, z] of s) expect(buka(x, z), `pintu ${x},${z}`).toBe(true);
    const dari = jangkau(new Set(), sisi[0]![0]!);
    for (const s of sisi) for (const [x, z] of s) expect(dari.has(`${x},${z}`)).toBe(true);
    peta.forEach((b, z) => [...b].forEach((h, x) => {
      // Tidak ada tempat kosong yang tertutup, karena pemain bisa menyelip ke sana sedangkan monster tidak.
      if (buka(x, z)) expect(dari.has(`${x},${z}`), `${h} di ${x},${z}`).toBe(true);
      if ('xAD'.includes(h)) expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => dari.has(`${x + dx!},${z + dz!}`))).toBe(true);
    }));
    if (potongan.memutar) {
      // Ada jalan kedua yang tidak memakai satu pun sel dari jalan pertama.
      for (const [a, b] of [[0, 1], [2, 3]] as const) {
        const [tujuan] = sisi[b]!;
        const lihat = jangkau(new Set(), sisi[a]![0]!);
        const jalan = new Set<string>();
        for (let k = lihat.get(tujuan!.join()); k && k !== sisi[a]![0]!.join(); k = lihat.get(k) ?? null) jalan.add(k);
        expect(jangkau(jalan, sisi[a]![1] ?? sisi[a]![0]!).has((sisi[b]![1] ?? tujuan!).join())).toBe(true);
      }
    }
  });
});

describe('susunan dungeon', () => {
  const contoh = WILAYAH_ADA.flatMap((w) => Array.from({ length: 24 }, (_, i) => buatPeta(w, i * 7 + 1)).flatMap((p) => semuaSimpul(p).map((s) => ({ w, s }))));

  it('sama untuk seed yang sama', () => {
    for (const { w, s } of contoh.slice(0, 30)) expect(susunDungeon(s, w)).toEqual(susunDungeon(structuredClone(s) as Simpul, w));
  });

  it('isi dungeon persis sama dengan yang tertulis di peta', () => {
    for (const { w, s } of contoh) {
      if (s.jenis === 'bos') continue;
      const total: Hasil = {};
      const r = susunDungeon(s, w);
      for (const o of r.objek) for (const b of BAHAN) if (o.isi?.[b]) total[b] = (total[b] ?? 0) + o.isi[b]!;
      expect(total).toEqual(s.hasil);
      expect(r.objek.some((o) => o.jenis === 'altar')).toBe(s.jenis === 'altar');
      expect(r.objek.some((o) => o.jenis === 'pedagang')).toBe(s.jenis === 'pedagang');
      expect(r.penghuni.length > 0).toBe(s.jenis !== 'pedagang');
      expect(r.penghuni.length).toBeLessThanOrEqual(24);
      const banyak = r.bagian.length - 1;
      const [min, maks] = LOKASI[s.jenis].ruangan;
      expect(banyak).toBeGreaterThanOrEqual(min);
      expect(banyak).toBeLessThanOrEqual(maks);
    }
  });

  it('gerbang keluar tidak berebut tombol E dengan benda lain', () => {
    const dekat: string[] = [];
    for (const w of WILAYAH_ADA) for (let seed = 1; seed <= 60; seed++) for (const s of semuaSimpul(buatPeta(w, seed))) {
      const { objek } = susunDungeon(s, w);
      const g = objek.find((o) => o.jenis === 'gerbang')!;
      for (const o of objek) if (o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 2.5) dekat.push(`${w} ${s.jenis} ${o.jenis}`);
    }
    expect([...new Set(dekat)]).toEqual([]);
  });

  it('celah antara pohon dan tembok luar cukup lebar untuk dilewati pemain', () => {
    let pohon = 0;
    for (const w of WILAYAH_ADA) for (let seed = 200; seed < 210; seed++) for (const s of semuaSimpul(buatPeta(w, seed))) {
      const r = susunDungeon(s, w);
      for (const b of r.benda) {
        if (b.jenis !== 'pohon') continue;
        const { x, z, lebar, dalam } = r.bagian.find((q) => diDalam(q, b))!;
        pohon++;
        expect(Math.min(lebar / 2 - Math.abs(b.x - x), dalam / 2 - Math.abs(b.z - z)) - b.lebar / 2).toBeGreaterThan(BADAN.jariJari * 2 + 0.1);
      }
    }
    expect(pohon).toBeGreaterThan(100);
  });

  it('setiap peti punya tempat berdiri di depannya', () => {
    for (const { w, s } of contoh) {
      const r = susunDungeon(s, w);
      for (const o of r.objek.filter((b) => b.jenis === 'peti')) {
        const [x, z] = [o.x + Math.sin(o.putar) * 1.5, o.z + Math.cos(o.putar) * 1.5];
        const halang = r.benda.find((b) => Math.abs(x - b.x) < b.lebar / 2 + 0.35 && Math.abs(z - b.z) < b.dalam / 2 + 0.35);
        expect(halang, `peti di ${s.jenis} seed ${s.seed}`).toBeUndefined();
      }
    }
  });

  it('ruangan tidak saling menimpa, dan semua yang penting bisa dicapai dari Ruang Persenjataan', () => {
    for (const { w, s } of contoh.filter((_, i) => i % 5 === 0)) {
      const r = susunDungeon(s, w);
      r.bagian.forEach((a, i) => r.bagian.forEach((b, j) => {
        if (i < j) expect(Math.abs(a.x - b.x) < (a.lebar + b.lebar) / 2 && Math.abs(a.z - b.z) < (a.dalam + b.dalam) / 2).toBe(false);
      }));
      const kisi = new Kisi(r, 0.6, 2);
      const awal = r.munculPemain[0]!;
      const jalan = (ke: { x: number; z: number }) => {
        const jalur = kisi.cari(awal, ke);
        const akhir = jalur.at(-1);
        return !!akhir && Math.hypot(akhir.x - ke.x, akhir.z - ke.z) < 2.2;
      };
      for (const o of r.objek) if (o.jenis !== 'pintu') expect(jalan(o), `${o.jenis} di ${s.jenis} seed ${s.seed}`).toBe(true);
      for (const p of r.penghuni) {
        for (const t of p.patroli) expect(jalan(t)).toBe(true);
        const b = r.bagian[p.bagian]!;
        expect(diDalam(b, p.patroli[0]!)).toBe(true);
      }
    }
  }, 20_000);
});
