import { BoxGeometry, type BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import type { Benda, Titik } from '../../bersama/ruangan';
import { TINGGI_TEMBOK } from '../../bersama/dungeon';
import { buangSisi, olah, warnaiTitik } from './bentuk';
import type { Tema } from './tema';

export type Acak = () => number;
export type Persegi = Titik & { lebar: number; dalam: number };
export const antara = (a: Acak, min: number, maks: number) => min + (maks - min) * a();

export interface Perabot {
  potongan: BufferGeometry[];
  /** Hiasan yang menempel di tembok. Bayangannya tidak terlihat, jadi tidak dihitung. */
  tempelan?: BufferGeometry[];
  /** Letak nyala lilin di perabot ini. */
  api: [number, number, number][];
  /** Bagian yang terang sendiri, misalnya kaca jendela dan bara. */
  menyala?: BufferGeometry[];
  /** Cahaya yang menerangi sekitarnya: letak dan terangnya. */
  cahaya?: [x: number, y: number, z: number, terang: number][];
}

/** Memutar lalu meletakkan potongan yang dibuat di titik nol. */
export const letakkan = (potongan: BufferGeometry[], x: number, z: number, putar: number, skala = 1): BufferGeometry[] =>
  potongan.map((g) => g.scale(skala, skala, skala).rotateY(putar).translate(x, 0, z));

/** Membuang sisi yang menghadap tembok dari hiasan yang dibuat menghadap +z. */
export const tanpaPunggung = (g: BufferGeometry): BufferGeometry => buangSisi(g, (n) => n.z < -0.7);

/** Patung biarawan bertudung di atas alas. Sebagian memegang lilin, sebagian sudah kehilangan kepala. */
export function patung(b: Benda, a: Acak, t: Tema): Perabot {
  const putar = Math.round(a() * 4) * (Math.PI / 2) + antara(a, -0.25, 0.25);
  const kepala = a() > 0.25;
  const lilin = a() > 0.4;
  const lumut = new Color(t.tumbuh);
  const badan = olah(new LatheGeometry([[0.44, 0.72], [0.4, 1.0], [0.29, 1.6], [0.31, 2.1], [0.25, 2.42], [0.08, 2.52]].map(([r, y]) => new Vector2(r!, y!)), 9), { warna: t.batu, goyang: 0.03, ragam: 0.25 });
  warnaiTitik(badan, (p, w) => Math.sin(p.y * 7 + p.x * 9) > 0.55 && w.lerp(lumut, 0.6));
  const potongan = [
    olah(new BoxGeometry(1.05, 0.5, 1.05, 2, 1, 2), { warna: t.batuGelap, goyang: 0.03, posisi: [0, 0.25, 0] }),
    olah(new BoxGeometry(0.85, 0.24, 0.85), { warna: t.batu, goyang: 0.025, posisi: [0, 0.61, 0] }),
    badan,
    ...[-1, 1].map((s) => olah(new TubeGeometry(new CatmullRomCurve3([new Vector3(s * 0.27, 2.25, 0), new Vector3(s * 0.36, 1.9, -0.12), new Vector3(s * 0.05, 1.85, -0.42)]), 6, 0.085, 6), { warna: t.batu, goyang: 0.012 })),
  ];
  if (kepala) potongan.push(
    olah(new SphereGeometry(0.24, 8, 7), { warna: t.batu, goyang: 0.02, skala: [0.95, 1.15, 1.05], posisi: [0, 2.68, -0.02] }),
    olah(new IcosahedronGeometry(0.17, 1), { warna: 0x0b0d0c, ragam: 0, skala: [0.8, 1.1, 0.6], posisi: [0, 2.65, -0.18] }),
  );
  else potongan.push(olah(new IcosahedronGeometry(0.2, 1), { warna: t.batu, goyang: 0.03, posisi: [0.75, 0.16, 0.5] }));
  if (lilin) potongan.push(olah(new CylinderGeometry(0.035, 0.045, 0.24, 6), { warna: 0xd8c9a0, goyang: 0.006, posisi: [0, 2.02, -0.45] }));
  const skala = 1.18;
  const [ax, az] = [-Math.sin(putar) * 0.45 * skala, -Math.cos(putar) * 0.45 * skala];
  return { potongan: letakkan(potongan, b.x, b.z, putar, skala), api: lilin ? [[b.x + ax, 2.16 * skala, b.z + az]] : [] };
}

/** Bangku gereja dari kayu yang lapuk. */
export function bangku(b: Benda, a: Acak, t: Tema): Perabot {
  const l = b.lebar;
  const kayu = (g: BufferGeometry, x: number, y: number, z: number, putar: [number, number, number] = [0, 0, 0]) => olah(g, { warna: t.kayu, goyang: 0.015, ragam: 0.4, posisi: [x, y, z], putar });
  const patah = a() < 0.3;
  const potongan = [
    kayu(new BoxGeometry(patah ? l * 0.6 : l, 0.06, 0.42, 5, 1, 1), patah ? -l * 0.18 : 0, 0.5, -0.02, [0, 0, patah ? 0.08 : 0]),
    kayu(new BoxGeometry(l, 0.36, 0.05, 6, 1, 1), 0, 0.88, 0.22, [0.14, 0, patah ? -0.05 : 0]),
    ...[-1, 1].flatMap((s) => [
      kayu(new BoxGeometry(0.08, 1.05, 0.5, 1, 2, 1), s * (l / 2 - 0.05), 0.52, 0.02),
      kayu(new BoxGeometry(0.1, 0.09, 0.56), s * (l / 2 - 0.05), 1.07, 0.02),
    ]),
  ];
  return { potongan: letakkan(potongan, b.x, b.z, b.putar ?? 0), api: [] };
}

/** Lengkungan batu yang membentang di atas lorong. */
export function lengkungLorong(l: Persegi, a: Acak, t: Tema): BufferGeometry[] {
  const mendatar = l.lebar > l.dalam;
  const [panjang, bentang] = mendatar ? [l.lebar, l.dalam] : [l.dalam, l.lebar];
  const hasil: BufferGeometry[] = [];
  const n = Math.max(1, Math.round(panjang / 3.2));
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n - 0.5;
    const r = bentang / 2;
    const titik = [[-r, 2.7], [-r * 0.9, 3.5], [-r * 0.5, 4.3], [0, 4.85], [r * 0.5, 4.3], [r * 0.9, 3.5], [r, 2.7]];
    // Sebagian lengkungan sudah runtuh di tengahnya.
    const utuh = a() > 0.25;
    for (const bagian of utuh ? [titik] : [titik.slice(0, 3), titik.slice(4)]) {
      const g = new TubeGeometry(new CatmullRomCurve3(bagian.map(([x, y]) => new Vector3(x, y, 0))), bagian.length * 2, 0.2, 5);
      if (mendatar) g.rotateY(Math.PI / 2);
      hasil.push(olah(g, { warna: t.batuGelap, goyang: 0.05, ragam: 0.25, posisi: mendatar ? [l.x + s * panjang, 0, l.z] : [l.x, 0, l.z + s * panjang] }));
    }
  }
  return hasil;
}

/** Rusuk langit-langit yang runtuh, melengkung ke dalam dari puncak tembok. */
function rusukRuangan(b: Persegi, a: Acak, t: Tema, pintu: (x: number, z: number) => boolean): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  for (const [sx, sz, panjang] of [[0, -1, b.lebar], [0, 1, b.lebar], [-1, 0, b.dalam], [1, 0, b.dalam]] as const) {
    const n = Math.floor(panjang / 4.5);
    for (let i = 0; i < n; i++) {
      if (a() < 0.2) continue;
      const s = ((i + 0.5) / n - 0.5) * panjang;
      const [x, z] = [b.x + sx * (b.lebar / 2) + (sz ? s : 0), b.z + sz * (b.dalam / 2) + (sx ? s : 0)];
      if (pintu(x, z)) continue;
      const jauh = antara(a, 1.6, 4.4);
      const naik = 1.1 + jauh * 0.42;
      const g = new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 2.2, 0.1), new Vector3(0.25, TINGGI_TEMBOK, 0), new Vector3(jauh * 0.5, TINGGI_TEMBOK + naik * 0.68, 0), new Vector3(jauh, TINGGI_TEMBOK + naik, 0)]), 8, 0.19, 5);
      // Rusuk dibuat ke arah +x, lalu diputar supaya mengarah ke tengah ruangan.
      g.rotateY(Math.atan2(sz, -sx));
      hasil.push(olah(g, { warna: a() < 0.4 ? t.batuGelap : t.batu, goyang: 0.05, ragam: 0.25, posisi: [x, 0, z] }));
    }
  }
  return hasil;
}

/** Lilin kecil yang mengapung di permukaan air. */
function lilinApung(b: Persegi, a: Acak, kosong: (x: number, z: number) => boolean, tinggi: number): Perabot {
  const hasil: Perabot = { potongan: [], api: [] };
  for (let i = 0; i < 9; i++) {
    const [x, z] = [b.x + antara(a, -0.45, 0.45) * b.lebar, b.z + antara(a, -0.45, 0.45) * b.dalam];
    if (!kosong(x, z)) continue;
    const t = antara(a, 0.06, 0.13);
    hasil.potongan.push(
      olah(new CylinderGeometry(0.11, 0.07, 0.035, 8), { warna: 0x3b3127, goyang: 0.006, posisi: [x, tinggi + 0.01, z] }),
      olah(new CylinderGeometry(0.035, 0.04, t, 6), { warna: 0xd8c9a0, goyang: 0.005, posisi: [x, tinggi + 0.02 + t / 2, z] }),
    );
    hasil.api.push([x, tinggi + 0.03 + t, z]);
  }
  return hasil;
}

/** Reruntuhan yang menonjol dari air: pecahan tembok, buku, dan tiang yang tumbang. */
function puingBiara(b: Persegi, a: Acak, kosong: (x: number, z: number) => boolean, t: Tema): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const [x, z] = [b.x + antara(a, -0.47, 0.47) * b.lebar, b.z + antara(a, -0.47, 0.47) * b.dalam];
    if (!kosong(x, z)) continue;
    const jenis = a();
    if (jenis < 0.6) hasil.push(olah(new BoxGeometry(antara(a, 0.2, 0.55), antara(a, 0.12, 0.3), antara(a, 0.2, 0.45)), { warna: a() < 0.4 ? t.tumbuh : t.batu, goyang: 0.05, posisi: [x, 0.06, z], putar: [antara(a, -0.4, 0.4), a() * 6, antara(a, -0.4, 0.4)] }));
    else if (jenis < 0.85) hasil.push(olah(new BoxGeometry(0.24, 0.05, 0.32), { warna: [0x4d2a22, 0x2c3a35, 0x4a4030][i % 3]!, goyang: 0.01, posisi: [x, 0.13, z], putar: [0.05, a() * 6, 0.05] }));
    else hasil.push(olah(new ConeGeometry(0.05, 0.6, 5), { warna: t.kayu, goyang: 0.02, posisi: [x, 0.12, z], putar: [1.4, a() * 6, 0] }));
  }
  return hasil;
}

/** Hiasan khas biara untuk satu ruangan. */
export function hiasBiara(b: Persegi, a: Acak, kosong: (x: number, z: number) => boolean, t: Tema, pintu: (x: number, z: number) => boolean): Perabot {
  const apung = lilinApung(b, a, kosong, t.air?.tinggi ?? 0);
  return { potongan: [...rusukRuangan(b, a, t, pintu), ...puingBiara(b, a, kosong, t), ...apung.potongan], api: apung.api };
}
