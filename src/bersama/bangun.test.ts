import { describe, expect, it } from 'vitest';
import { BANGUN, ID_BANGUNAN, ID_POTONGAN, TAPAK, dataPotongan, type IdPotongan } from '../data/markas';
import { AWAL_BERDIRI, Bangunan, bangunanAwal, isiPotongan, kebutuhan, kotakPotongan, kunciTempat, periksaPotongan, ringkaskan, SEPEREMPAT, tapak, tempelKisi, totalIsi, uraikan, wajar, type Potongan } from './bangun';
import { markasBaru } from './simpanan';

const di = (jenis: IdPotongan, x: number, z: number, lantai = 0, putar = 0): Potongan => ({ n: 0, jenis, isi: 0, ...tempelKisi(jenis, { x, z }, lantai, putar) });

describe('kisi', () => {
  it('petak menempel ke titik genap, dan dinding ke tepi petak', () => {
    expect(tempelKisi('fondasi', { x: 2.9, z: -4.8 }, 0, 3)).toEqual({ x: 2, y: 0, z: -4, putar: 6 });
    expect(tempelKisi('dinding', { x: 2.8, z: 0.1 }, 1, 0)).toEqual({ x: 3, y: 3, z: 0, putar: SEPEREMPAT });
    expect(tempelKisi('dinding', { x: 0.1, z: -0.7 }, 0, 9)).toEqual({ x: 0, y: 0, z: -1, putar: 0 });
  });

  it('semua potongan yang menempel ke kisi dianggap wajar dari sudut mana pun', () => {
    for (const jenis of ID_POTONGAN) {
      for (let i = 0; i < 40; i++) {
        const p = di(jenis, Math.sin(i * 7.1) * 18, Math.cos(i * 3.3) * 18, 0, i % BANGUN.putaran);
        expect(wajar(p), `${jenis} ${i}`).toBe(true);
        expect(uraikan(ringkaskan(p))).toEqual({ jenis: p.jenis, x: p.x, y: p.y, z: p.z, putar: p.putar, isi: 0 });
      }
    }
  });

  it('setiap petak tapak punya satu kunci, dan kotak tabrakan tidak keluar dari tapaknya', () => {
    expect(kunciTempat(di('kebun', 0, 0))).toHaveLength(9);
    expect(kunciTempat(di('papanKapak', 0, 0, 0, SEPEREMPAT))).toHaveLength(3);
    for (const jenis of ID_POTONGAN.filter((j) => j in TAPAK)) {
      const [l, d] = tapak({ jenis, putar: 0 });
      for (const k of kotakPotongan(jenis)) {
        expect(Math.abs(k.x) + k.lebar / 2, jenis).toBeLessThanOrEqual(l / 2 + 0.01);
        expect(Math.abs(k.z) + k.dalam / 2, jenis).toBeLessThanOrEqual(d / 2 + 0.01);
      }
    }
  });
});

describe('bahan rancangan', () => {
  it('diisi berurutan, dan yang sudah masuk kembali saat dibongkar', () => {
    expect(kebutuhan({ jenis: 'alkimia', isi: 55 }, 10)).toEqual({ kayu: 5, batu: 5 });
    expect(kebutuhan({ jenis: 'alkimia', isi: 85 }, 10)).toEqual({ batu: 5 });
    expect(isiPotongan({ jenis: 'alkimia', isi: 70 })).toEqual({ kayu: 60, batu: 10 });
    for (const jenis of ID_POTONGAN) expect(isiPotongan({ jenis, isi: totalIsi(jenis) })).toEqual(dataPotongan(jenis).biaya);
  });
});

describe('penempatan', () => {
  const m = markasBaru();

  it('menolak tumpang tindih, luar batas, dan daerah muncul', () => {
    const b = bangunanAwal();
    expect(b.tolak(di('alkimia', 10, -10), m)).toBeNull();
    expect(b.tolak(di('alkimia', 0, 0), m)).toMatch(/Sudah ada/);
    expect(b.tolak(di('dinding', 27.9, 40), m)).toMatch(/luar/);
    expect(b.tolak(di('kedai', 0, 16), m)).toMatch(/kosong/);
    expect(b.tolak(di('panji', 5, 5), m)).toMatch(/dimenangkan/);
    expect(b.tolak(di('panji', 5, 5), { hiasan: ['panji'] })).toBeNull();
    // Lantai boleh berada di bawah bangunan, dan bangunan lama boleh dipindahkan ke petak yang bersinggungan.
    expect(b.tolak(di('fondasi', 0, 0), m)).toBeNull();
    expect(b.tolak({ ...di('mejaPeta', 2, 0), n: b.cari('mejaPeta')!.n }, m)).toBeNull();
  });

  it('potongan di lantai atas harus menempel ke struktur di bawah atau di sampingnya', () => {
    const b = new Bangunan();
    expect(b.tolak(di('lantai', 0, 0, 1), m)).toMatch(/menempel/);
    b.pasang({ ...di('dinding', 0, 0.9), n: 1 });
    expect(b.tolak(di('lantai', 0, 0, 1), m)).toBeNull();
    b.pasang({ ...di('lantai', 0, 0, 1), n: 2 });
    expect(b.tolak(di('lantai', 2, 0, 1), m)).toBeNull();
    expect(b.tolak(di('lantai', 6, 0, 1), m)).toMatch(/menempel/);
  });

  it('dibatasi 1.500 potongan', () => {
    const b = bangunanAwal();
    let x = 0;
    while (b.semua.size < BANGUN.maksPotongan) b.pasang({ ...di('lilin', (x++ % 50) - 25, Math.floor(x / 50) - 20), n: undefined });
    expect(b.tolak(di('lilin', 1, 1), m)).toMatch(/1\.500/);
    expect(periksaPotongan(b.ringkas(), m)).toBeNull();
    b.pasang({ ...di('lilin', 1, 1), n: undefined });
    expect(periksaPotongan(b.ringkas(), m)).toBe('jumlah potongan');
  });
});

describe('pemeriksaan potongan', () => {
  it('markas baru wajar, dan bangunan harus cocok dengan data tim', () => {
    const b = bangunanAwal();
    expect(periksaPotongan(b.ringkas(), markasBaru())).toBeNull();
    expect(AWAL_BERDIRI.every((j) => b.berdiri(j))).toBe(true);
    const m = markasBaru();
    m.bangunan.kebun = 1;
    expect(periksaPotongan(b.ringkas(), m)).toBe('bangunan');
    b.pasang({ ...di('kebun', -14, -14), isi: totalIsi('kebun'), n: undefined });
    expect(periksaPotongan(b.ringkas(), m)).toBeNull();
    expect(ID_BANGUNAN.filter((id) => b.berdiri(id))).toHaveLength(4);
  });

  it.each<[string, unknown]>([
    ['jumlah potongan', 'x'],
    ['potongan', [[0, 0, 0]]],
    ['potongan', [[999, 0, 0, 0, 0, 0]]],
    ['potongan', [[0, 0.5, 0, 0, 0, 0]]],
    ['letak potongan', [[0, 100, 0, 0, 0, 0]]],
    ['letak potongan', [[0, 99_800, 0, 0, 0, 0]]],
    ['letak potongan', [[0, 0, 0, 0, 0, 999]]],
    ['potongan bertumpuk', [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 6, 0]]],
    ['hiasan', [[ID_POTONGAN.indexOf('panji'), 0, 0, 0, 0, 0]]],
  ])('menolak %s', (alasan, data) => expect(periksaPotongan(data, markasBaru())).toBe(alasan));
});
