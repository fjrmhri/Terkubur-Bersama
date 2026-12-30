import { BufferAttribute, BufferGeometry, CatmullRomCurve3, LatheGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { olah, type Olahan } from './bentuk';
import { haluskan } from './tubuh-manusia';

export type Titik = readonly [number, number, number];
export const halus = (g: BufferGeometry, o: Olahan, batas = 0.7) => haluskan(olah(g, { ragam: 0.06, menyatu: true, ...o }), batas);
export const logam = (g: BufferGeometry, warna: number, o: Partial<Olahan> = {}, batas?: number) => halus(g, { warna, logam: 0.9, ...o }, batas);
export const putaran = (titik: readonly (readonly [number, number])[], sisi = 14) => new LatheGeometry(titik.map(([r, y]) => new Vector2(r, y)), sisi);
export const pipa = (titik: readonly Titik[], r: number, ruas = 14, sisi = 6) => new TubeGeometry(new CatmullRomCurve3(titik.map((t) => new Vector3(...t))), ruas, r, sisi);
export const bola = (r: number, posisi: Titik, warna: number, o: Partial<Olahan> = {}) => halus(new SphereGeometry(r, 10, 8), { warna, posisi: [...posisi], ...o }, 1.2);

/** Kepingan pipih bersudut tajam di tepinya, dari garis luar yang dilihat dari depan. */
export function keping(garis: readonly (readonly [number, number])[], tebal: number): BufferGeometry {
  const [x, y] = [0, 1].map((k) => garis.reduce((n, t) => n + t[k]!, 0) / garis.length) as [number, number];
  const titik: number[] = [];
  garis.forEach(([ax, ay], i) => {
    const [bx, by] = garis[(i + 1) % garis.length]!;
    titik.push(ax, ay, 0, bx, by, 0, x, y, tebal, bx, by, 0, ax, ay, 0, x, y, -tebal);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(titik), 3));
  return g;
}

/** Mata rantai yang menjuntai. */
export const rantai = (awal: Titik, banyak: number, r: number, warna: number) =>
  Array.from({ length: banyak }, (_, i) => logam(new TorusGeometry(r, r * 0.3, 4, 8), warna, { skala: [0.72, 1.15, 1], putar: [0, i % 2 ? Math.PI / 2 : 0, 0], posisi: [awal[0], awal[1] - i * r * 1.7, awal[2]] }));
