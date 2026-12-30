import { beforeAll, describe, expect, it } from 'vitest';
import { buatAcak } from '../../bersama/acak';
import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import { bacaMasukan, bacaPotret, tulisMasukan, tulisPotret } from './paket';
import { Penyangga } from './penyangga';
import { Prediksi } from './prediksi';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

describe('prediksi pemain', () => {
  it('sama dengan host walau paket terlambat 100 ms dan 10 persen hilang', () => {
    const ruangan = { ...RUANGAN_UJI, penghuni: [] };
    const fisika = new Fisika(ruangan);
    const sim = new Simulasi(ruangan, fisika);
    const awal = { x: 0, y: 0, z: 12 };
    sim.tambah(1, awal);
    const pred = new Prediksi(fisika, awal);
    const acak = buatAcak(5);
    const keHost: { t: number; p: ArrayBuffer }[] = [];
    const keKlien: { t: number; p: ArrayBuffer }[] = [];
    let nomor = 0;
    let melompat = 0;
    let lalu = pred.posisi(1, 0);
    // Satuan waktu 1/60 detik: masukan setiap 2, simulasi setiap 3, potret setiap 4.
    for (let t = 1; t <= 60 * 12; t++) {
      if (t % 2 === 0) {
        const m: Masukan = {
          ...MASUKAN_DIAM, nomor: ++nomor, maju: t < 600 ? 1 : 0, samping: 0, lari: t % 200 < 100, jongkok: false,
          lompat: t < 600 && t % 90 === 0, hindar: t < 600 && t % 130 === 0, putar: Math.fround(t * 0.02), angguk: 0, volume: 0,
        };
        const paket = tulisMasukan(pred.langkah(m));
        if (acak() > 0.1) keHost.push({ t: t + 6, p: paket });
      }
      for (const k of keHost.splice(0, keHost.filter((k) => k.t <= t).length)) sim.terima(1, bacaMasukan(k.p)!);
      if (t % 3 === 0) sim.langkah();
      if (t % 4 === 0 && acak() > 0.1) keKlien.push({ t: t + 6, p: tulisPotret(sim.potret()) });
      for (const k of keKlien.splice(0, keKlien.filter((k) => k.t <= t).length)) pred.cocokkan(bacaPotret(k.p)!.pemain[0]!);
      const p = pred.posisi((t % 2) / 2, 1 / 60);
      melompat = Math.max(melompat, Math.hypot(p.x - lalu.x, p.z - lalu.z));
      lalu = p;
    }
    const h = sim.potret().pemain[0]!;
    expect(Math.hypot(h.x - pred.kini.x, h.y - pred.kini.y, h.z - pred.kini.z)).toBeLessThan(0.02);
    // Laju menghindar 13,3 m/detik adalah gerak tercepat, yaitu 0,22 meter per bingkai 60 Hz.
    expect(melompat).toBeLessThan(0.6);
  });
});

describe('kerataan gerak di layar', () => {
  /** Menjalankan satu detik lebih seperti di `Sesi`: masukan 30, simulasi 20, dan potret 15 kali per detik, dengan bingkai 60 kali per detik. */
  const rekam = (siapa: 'sendiri' | 'teman') => {
    const ruangan = { ...RUANGAN_UJI, penghuni: [] };
    const fisika = new Fisika(ruangan);
    const sim = new Simulasi(ruangan, fisika);
    const awal = { x: 0, y: 0, z: 14 };
    sim.tambah(1, awal);
    const [pred, penyangga] = [new Prediksi(fisika, awal), new Penyangga()];
    const letak: number[] = [];
    let sisaPotret = 0;
    for (let b = 1; b <= 150; b++) {
      const kini = (b * 1000) / 60;
      if (b % 2 === 0) sim.terima(1, pred.langkah({ ...MASUKAN_DIAM, nomor: b / 2, maju: 1 }));
      sisaPotret += 1000 / 60;
      if (b % 3 === 0) {
        sim.langkah();
        if (sisaPotret >= 1000 / 15) {
          sisaPotret %= 1000 / 15;
          const potret = sim.potret();
          penyangga.tambah(potret, kini);
          pred.cocokkan(potret.pemain[0]!);
        }
      }
      letak.push(siapa === 'sendiri' ? pred.posisi((b % 2) / 2, 1 / 60).z : (penyangga.ambil(kini)?.pemain[0]!.z ?? awal.z));
    }
    // Setelah lajunya tetap, setiap bingkai harus menempuh jarak yang sama.
    const jarak = letak.slice(1).map((z, i) => letak[i]! - z).slice(40);
    const rata = jarak.reduce((a, b) => a + b, 0) / jarak.length;
    return Math.max(...jarak.map((j) => Math.abs(j / rata - 1)));
  };

  it('kamera sendiri tidak meloncat saat hasil host datang', () => expect(rekam('sendiri')).toBeLessThan(0.02));
  it('teman bergerak rata walau satu langkah simulasi memakai satu atau dua masukan', () => expect(rekam('teman')).toBeLessThan(0.1));
});

describe('penyangga potret', () => {
  const potret = (waktu: number, x: number) => ({
    waktu,
    tempat: 0,
    monster: [{ id: 1, jenis: 'siTelinga' as const, keadaan: 'patroli' as const, x, z: 0, arah: 0, laju: 0, ancang: 0, gerakan: 0, nyawa: 1, nyawaMaks: 1, efek: 0, bagian: 0, lapis: 0, terkait: 0 }],
    pemain: [],
  });

  it('menampilkan posisi 100 milidetik yang lalu secara halus', () => {
    const p = new Penyangga();
    for (let i = 0; i <= 10; i++) p.tambah(potret(i * 50, i), 1_000 + i * 50);
    expect(p.ambil(1_500)!.monster[0]!.x).toBeCloseTo(8);
    expect(p.ambil(1_525)!.monster[0]!.x).toBeCloseTo(8.5);
  });

  it('membuang potret yang datang terbalik', () => {
    const p = new Penyangga();
    expect(p.tambah(potret(100, 1), 0)).toBe(true);
    expect(p.tambah(potret(50, 0), 5)).toBe(false);
    expect(p.terakhir!.waktu).toBe(100);
  });
});
