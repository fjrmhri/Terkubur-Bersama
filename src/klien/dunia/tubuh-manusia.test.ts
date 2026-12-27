import { Box3, BufferAttribute, Color, Matrix4, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { ID_KOSTUM } from '../../data/hadiah';
import { BADAN } from '../../data/gerak';
import { GANTUNG, lenteraJauh, rangka } from './lentera';
import { BAHU, buatPakaian, LEHER } from './pakaian';
import { betis, GENGGAMAN, KAKI, lenganBawah, paha, pindah, tangan, telapakKaki, wajah } from './tubuh-manusia';

const kotak = (g: BufferGeometry[]) => g.reduce((k, b) => k.union(new Box3().setFromBufferAttribute(b.getAttribute('position') as BufferAttribute)), new Box3());
const ukuran = (g: BufferGeometry[]) => kotak(g).getSize(new Vector3());
const segitiga = (g: BufferGeometry[]) => g.reduce((n, b) => n + b.getAttribute('position').count / 3, 0);
/** Isi benda. Nilainya negatif kalau sisinya menghadap ke dalam. */
const isi = (g: BufferGeometry) => {
  const p = g.getAttribute('position') as BufferAttribute;
  const t = (i: number) => new Vector3().fromBufferAttribute(p, i);
  let n = 0;
  for (let i = 0; i < p.count; i += 3) n += t(i).dot(t(i + 1).cross(t(i + 2))) / 6;
  return n;
};

describe('ukuran tubuh', () => {
  it('tangan terbuka sepanjang dan selebar tangan orang dewasa', () => {
    const u = ukuran(tangan('sangga', 2));
    expect(u.z).toBeGreaterThan(0.17);
    expect(u.z).toBeLessThan(0.235);
    const telapak = ukuran([tangan('kepal', 2)[0]!]);
    expect(telapak.y).toBeGreaterThan(0.07);
    expect(telapak.y).toBeLessThan(0.095);
  });

  it('jari yang mengepal mengelilingi gagang', () => {
    for (const jari of tangan('kepal', 1).slice(2)) {
      const p = jari.getAttribute('position') as BufferAttribute;
      const sudut = Array.from({ length: p.count }, (_, i) => Math.atan2(p.getZ(i) - GENGGAMAN.z, p.getX(i) - GENGGAMAN.x));
      // Dari punggung tangan, lewat depan, sampai kembali ke sisi telapak.
      expect(Math.min(...sudut)).toBeLessThan(-1.5);
      expect(Math.max(...sudut)).toBeGreaterThan(1.5);
    }
  });

  it('kepala, bahu, dan kaki cocok dengan tinggi badan di aturan gerak', () => {
    const kepala = kotak(wajah(1));
    expect(LEHER + kepala.max.y).toBeGreaterThan(BADAN.mataBerdiri);
    expect(LEHER + kepala.max.y).toBeLessThan(BADAN.tinggiBerdiri);
    expect(LEHER + 0.193).toBeCloseTo(BADAN.mataBerdiri, 1);
    expect(KAKI.paha + KAKI.betis + KAKI.tumit).toBeCloseTo(KAKI.pinggul, 5);
    expect(-kotak(telapakKaki(1)).min.y).toBeCloseTo(KAKI.tumit, 2);
    expect(ukuran(telapakKaki(1)).z).toBeGreaterThan(0.24);
    expect(ukuran(telapakKaki(1)).z).toBeLessThan(0.31);
  });

  it('lentera setinggi lentera asli, dan gagangnya pas di kepalan', () => {
    const u = ukuran(rangka(true));
    expect(u.y).toBeGreaterThan(0.33);
    expect(u.y).toBeLessThan(0.4);
    expect(u.x).toBeLessThan(0.2);
    expect(kotak(rangka(true)).max.y).toBeCloseTo(GANTUNG, 1);
  });

  it('sisi semua bagian menghadap ke luar, termasuk tangan kiri yang dicerminkan', () => {
    for (const sikap of ['kepal', 'sangga', 'lemas'] as const) for (const tingkat of [0, 1, 2] as const) {
      for (const g of tangan(sikap, tingkat)) expect(isi(g)).toBeGreaterThan(0);
      for (const g of tangan(sikap, tingkat)) expect(isi(pindah(g, new Matrix4().makeScale(-1, 1, 1)))).toBeGreaterThan(0);
    }
    for (const g of [...telapakKaki(1), ...telapakKaki(0)]) expect(isi(g)).toBeGreaterThan(0);
  });

  it('bentuk jauh memakai kurang dari separuh segitiga bentuk dekat', () => {
    const [bahu, siku] = [new Vector3(), new Vector3(0, -0.26, 0)];
    const orang = (t: 0 | 1) => {
      const p = buatPakaian(null, new Color(1, 1, 1), t);
      const kaki = [...paha(t), ...betis(t), ...telapakKaki(t)];
      return segitiga([...p.badan, ...p.mantel, ...p.tudung, ...wajah(t), ...kaki, ...kaki, ...tangan('kepal', t), ...lenganBawah(siku, bahu, [1, 0, 0], t)]);
    };
    expect(orang(0)).toBeLessThan(orang(1) * 0.5);
    expect(segitiga(lenteraJauh())).toBeLessThan(segitiga(rangka(false)) * 0.5);
  });

  it('semua kostum punya bentuk dekat dan jauh tanpa angka rusak', () => {
    for (const id of [null, ...ID_KOSTUM]) for (const t of [0, 1] as const) {
      const p = buatPakaian(id, new Color(0.4, 0.5, 0.6), t);
      for (const g of [...p.badan, ...p.mantel, ...p.tudung]) for (const a of Object.values(g.attributes)) expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
      expect(kotak(p.mantel).min.y + BAHU).toBeGreaterThan(0.1);
    }
  });
});
