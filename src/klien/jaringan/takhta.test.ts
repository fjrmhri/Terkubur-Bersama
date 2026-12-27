import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import { simpulKini } from '../../bersama/tempat';
import { dataBos } from '../../data/bos';
import { KUTUKAN } from '../../data/kutukan';
import { keBos, lewati, Markas3d } from './markas-uji';

beforeAll(() => Fisika.siapkan());

function hadapRaja() {
  const t = keBos(['Ana', 'Budi'], 5);
  const { sim } = t;
  lewati(t);
  for (const p of sim.pemain.values()) Object.assign(p.sifat, { nyawaMaks: 1e6 }) && Object.assign(p, { nyawa: 1e6 });
  const raja = sim.bos.bos!;
  const anomali = () => [...sim.tim.ekspedisi!.anomali];
  const lukaiSampai = (bagian: number) => {
    raja.nyawa = raja.nyawaMaks * bagian;
    t.jalan(0.1);
  };
  return { t, sim, raja, anomali, lukaiSampai };
}
const { fase } = dataBos('rajaTerkubur');

describe('Raja yang Dikubur', () => {
  it('anomali arenanya sudah terlihat di peta', () => {
    const { sim, raja, anomali } = hadapRaja();
    expect(raja.jenis).toBe('rajaTerkubur');
    expect(anomali()).toEqual(simpulKini(sim.tim)!.anomali);
    expect(fase[0]!.anomali).toContain(anomali()[0]);
  });

  it('setiap kehilangan seperempat nyawa, anomalinya berganti dan tidak berulang', () => {
    const { t, raja, anomali, lukaiSampai } = hadapRaja();
    const urut = anomali();
    for (const [i, bagian] of [0.74, 0.49, 0.24].entries()) {
      lukaiSampai(bagian);
      expect(raja.fase).toBe(i + 2);
      expect(anomali()).toHaveLength(1);
      expect(fase[i + 1]!.anomali).toContain(anomali()[0]);
      urut.push(...anomali());
      t.jalan(2);
      expect(anomali()[0]).toBe(urut.at(-1));
    }
    expect(new Set(urut).size).toBe(4);
    expect(t.kejadian.filter((k) => k.j === 'anomali')).toHaveLength(3);
  });

  it('host baru melanjutkan fase dan anomali yang sama', () => {
    const { t, sim, anomali, lukaiSampai } = hadapRaja();
    lukaiSampai(0.4);
    const lama = anomali();
    sim.bos.kosongkan();
    t.jalan(0.5);
    expect(anomali()).toEqual(lama);
    expect(sim.bos.bos!.fase).toBe(3);
  });

  it('kemenangan pertama memberi Jantung Bos dan memutar cutscene penutup', () => {
    const { t, sim, raja } = hadapRaja();
    sim.tempur.hancurkan(raja);
    sim.bos.mati(raja);
    t.jalan(0.1);
    t.selesaikan();
    expect(sim.tim.ekspedisi!.akhir).toBe('tamat');
    expect(sim.tim.adegan?.jenis).toBe('penutup');
    expect([sim.tim.markas!.tamat, sim.tim.markas!.wilayah]).toEqual([5, 5]);
    expect(sim.tim.markas!.bahan.jantung).toBe(1);
  });

  it('Tingkat Kutukan hanya terbuka setelah tamat, menguatkan monster, dan tidak mengulang cutscene penutup', () => {
    const belum = new Markas3d(['Raka'], (m) => Object.assign(m, { tamat: 4, wilayah: 5 }));
    belum.aksi(1, { a: 'kutukan', tingkat: 3 });
    expect(belum.sim.tim.kutukan).toBe(0);

    const siap = new Markas3d(['Raka', 'Sinta'], (m) => Object.assign(m, { tamat: 5, wilayah: 5 }));
    siap.aksi(2, { a: 'kutukan', tingkat: 3 });
    expect(siap.sim.tim.kutukan).toBe(0);
    siap.aksi(1, { a: 'kutukan', tingkat: 3 });
    expect(siap.sim.tim.kutukan).toBe(3);

    const [biasa, terkutuk] = ([0, 5] as const).map((kutukan) => keBos(['Raka'], 5, 5, kutukan));
    lewati(terkutuk!);
    lewati(biasa!);
    const [a, b] = [biasa!, terkutuk!].map((t) => t.sim.bos.bos!);
    expect(b!.nyawaMaks / a!.nyawaMaks).toBeCloseTo(1 + KUTUKAN.nyawa * 5);
    expect(terkutuk!.sim.kaliDamage(1, b!) / biasa!.sim.kaliDamage(1, a!)).toBeCloseTo(1 + KUTUKAN.damage * 5);

    const { sim } = terkutuk!;
    const jantung = sim.tim.markas!.bahan.jantung;
    sim.tempur.hancurkan(b!);
    sim.bos.mati(b!);
    terkutuk!.jalan(0.1);
    terkutuk!.selesaikan();
    expect(sim.tim.babak).toBe('hasil');
    expect(sim.tim.adegan).toBeNull();
    expect(sim.tim.markas!.bahan.jantung).toBe(jantung + 1);
  });
});
