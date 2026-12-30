import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, PlaneGeometry, TorusGeometry } from 'three';
import type { Benda, Titik } from '../../bersama/ruangan';
import { olah, warnaiTitik } from './bentuk';
import { antara, letakkan, type Acak, type Perabot, type Persegi } from './perabot';
import type { Tema } from './tema';

const BESI = 0x474c51;
const KARAT = 0x59412f;
const TEMBAGA = 0x8a6238;
const ES_PUTIH = 0xbfdfea;
const ES_BIRU = 0x6d9fb8;

/** Langit-langit gua: tinggi di tengah dan turun di dekat dinding. */
export function tinggiAtap(l: Persegi, x: number, z: number): number {
  const lorong = Math.min(l.lebar, l.dalam) < 6;
  const puncak = lorong ? 3.9 : 5.4 + Math.min(l.lebar, l.dalam) * 0.085;
  const tepi = Math.max(0, Math.min(l.lebar / 2 - Math.abs(x - l.x), l.dalam / 2 - Math.abs(z - l.z)));
  const turun = lorong ? 0.7 * Math.max(0, 1 - tepi / 1.2) : 1.5 * Math.max(0, 1 - tepi / 4.5) ** 1.6;
  return puncak - turun + (Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 0.7) + Math.sin(x * 0.37 - z * 0.53)) * (lorong ? 0.08 : 0.28);
}

export function atapGua(l: Persegi, t: Tema): BufferGeometry {
  const rapat = Math.min(l.lebar, l.dalam) < 6 ? 0.8 : 1.4;
  const [n, m] = [l.lebar, l.dalam].map((p) => Math.max(2, Math.round(p / rapat))) as [number, number];
  const g = new PlaneGeometry(l.lebar + 0.4, l.dalam + 0.4, n, m).rotateX(Math.PI / 2).translate(l.x, 0, l.z);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, tinggiAtap(l, p.getX(i), p.getZ(i)));
  const es = new Color(t.tumbuh);
  return warnaiTitik(olah(g, { warna: t.batuGelap, goyang: 0.18, ragam: 0.4 }), (q, w) => Math.sin(q.x * 0.8) * Math.cos(q.z * 0.63 + 1) > 0.45 && w.lerp(es, 0.4));
}

/** Dinding batu kasar yang dipahat, dengan urat bijih dan es di sela-selanya. */
export function dindingGua(b: Benda, a: Acak, t: Tema): BufferGeometry[] {
  const mendatar = b.lebar >= b.dalam;
  const [panjang, tebal] = mendatar ? [b.lebar, b.dalam] : [b.dalam, b.lebar];
  const baris = Math.max(1, Math.round(b.tinggi / 1.15));
  const h = b.tinggi / baris;
  const hasil: BufferGeometry[] = [];
  const pasang = (g: BufferGeometry, s: number, y: number, keluar: number, warna: number | Color, goyang: number) => {
    if (!mendatar) g.rotateY(Math.PI / 2);
    hasil.push(olah(g, { warna, goyang, ragam: 0.32, posisi: mendatar ? [b.x + s, y, b.z + keluar] : [b.x + keluar, y, b.z + s] }));
  };
  for (let i = 0; i < baris; i++) {
    let s = -panjang / 2;
    while (s < panjang / 2 - 0.05) {
      const akhir = panjang / 2 - s < 2.6 ? panjang / 2 : s + antara(a, 1.2, 2.2);
      const tengah = (s + akhir) / 2;
      // Setiap bongkah sedikit lebih besar dari tempatnya supaya tidak ada celah.
      const warna = new Color(a() < 0.14 ? t.tumbuh : a() < 0.45 ? t.batuGelap : t.batu).multiplyScalar(antara(a, 0.7, 1.05));
      pasang(new BoxGeometry(akhir - s + 0.1, h + 0.16, tebal + antara(a, 0, 0.12), 2, 1, 1), tengah, (i + 0.5) * h, 0, warna, b.rendah ? 0.07 : 0.12);
      s = akhir;
    }
  }
  const depan = tebal / 2 + 0.02;
  for (let i = 0; i < panjang / 2.4; i++) {
    const s = antara(a, -0.46, 0.46) * panjang;
    const sisi = a() < 0.5 ? -1 : 1;
    const y = antara(a, 0.3, 0.85) * b.tinggi;
    if (a() < 0.55) pasang(new DodecahedronGeometry(antara(a, 0.09, 0.2), 0), s, y, sisi * depan, a() < 0.5 ? TEMBAGA : ES_BIRU, 0.03);
    else pasang(new ConeGeometry(antara(a, 0.06, 0.12), antara(a, 0.4, 0.9), 5).rotateX(Math.PI), s, y, sisi * depan, ES_PUTIH, 0.02);
  }
  return hasil;
}

/** Tiang batu alam yang menyangga langit-langit. */
export function pilarGua(b: Benda, a: Acak, t: Tema): BufferGeometry[] {
  const tinggi = b.tinggi < 4 ? b.tinggi : 7.4;
  const hasil: BufferGeometry[] = [];
  let y = 0;
  while (y < tinggi) {
    const h = antara(a, 0.7, 1.1);
    const s = Math.min(1, y / tinggi);
    // Melebar di atas supaya menyatu dengan atap.
    const r = b.lebar * (0.6 - 0.16 * Math.sin(Math.min(1, s * 1.6) * Math.PI) + Math.max(0, s - 0.5) * 1.5);
    hasil.push(olah(new CylinderGeometry(r * 1.04, r, h + 0.12, 8, 1), { warna: a() < 0.3 ? t.batuGelap : t.batu, goyang: 0.09, ragam: 0.35, putar: [0, a() * 3, 0], posisi: [b.x, y + h / 2, b.z] }));
    y += h;
  }
  for (let i = 0; i < 4; i++) {
    const s = a() * 6.3;
    hasil.push(olah(new ConeGeometry(0.1, antara(a, 0.4, 0.8), 5).translate(0, 0.2, 0), { warna: i % 2 ? ES_BIRU : ES_PUTIH, goyang: 0.02, posisi: [b.x + Math.cos(s) * 0.42, antara(a, 0, 1.3), b.z + Math.sin(s) * 0.42], putar: [Math.sin(s) * 0.7, 0, -Math.cos(s) * 0.7] }));
  }
  return hasil;
}

/** Tiang kayu dengan palang dan penopang miring. Sebagian digantungi lampu. */
export function penyangga(b: Benda, a: Acak, t: Tema): Perabot {
  const putar = Math.round(a() * 2) * (Math.PI / 2) + antara(a, -0.12, 0.12);
  const kayu = (l: number, h: number, d: number, x: number, y: number, z: number, miring = 0) =>
    olah(new BoxGeometry(l, h, d, 1, Math.max(1, Math.round(h)), 1), { warna: a() < 0.3 ? 0x2f271e : t.kayu, goyang: 0.03, ragam: 0.35, posisi: [x, y, z], putar: [0, 0, miring] });
  const tinggi = 5.6;
  const lampu = a() < 0.6;
  const potongan = [
    kayu(0.44, tinggi, 0.42, 0, tinggi / 2, 0),
    kayu(2.9, 0.34, 0.36, 0, 4.35, 0.02, antara(a, -0.05, 0.05)),
    kayu(0.2, 1.5, 0.2, -0.62, 3.72, 0, 0.78), kayu(0.2, 1.5, 0.2, 0.62, 3.72, 0, -0.78),
    olah(new BoxGeometry(0.62, 0.22, 0.62), { warna: t.batuGelap, goyang: 0.04, posisi: [0, 0.1, 0] }),
    ...[1.1, 2.4].map((y) => olah(new BoxGeometry(0.48, 0.09, 0.46), { warna: KARAT, posisi: [0, y, 0] })),
    ...Array.from({ length: 5 }, (_, i) => olah(new ConeGeometry(0.045, antara(a, 0.2, 0.6), 4).rotateX(Math.PI), { warna: ES_PUTIH, posisi: [-1.2 + i * 0.6 + antara(a, -0.2, 0.2), 4.02, 0.02] })),
  ];
  if (lampu) potongan.push(
    olah(new CylinderGeometry(0.012, 0.012, 0.7, 4), { warna: BESI, posisi: [1.05, 3.83, 0] }),
    olah(new ConeGeometry(0.13, 0.1, 6), { warna: BESI, posisi: [1.05, 3.46, 0] }),
    olah(new CylinderGeometry(0.1, 0.11, 0.04, 6), { warna: BESI, posisi: [1.05, 3.18, 0] }),
  );
  return { potongan: letakkan(potongan, b.x, b.z, putar), api: lampu ? [[b.x + Math.cos(putar) * 1.05, 3.24, b.z - Math.sin(putar) * 1.05]] : [] };
}

/** Rel pendek memanjang ke +x dari titik nol. */
const rel = (panjang: number, a: Acak, t: Tema): BufferGeometry[] => [
  ...[-0.34, 0.34].map((z) => olah(new BoxGeometry(panjang, 0.07, 0.06, Math.ceil(panjang), 1, 1), { warna: KARAT, goyang: 0.012, ragam: 0.35, posisi: [0, 0.09, z] })),
  ...Array.from({ length: Math.round(panjang / 0.62) }, (_, i, d = Math.round(panjang / 0.62)) =>
    olah(new BoxGeometry(0.17, 0.07, 1.05), { warna: t.kayu, goyang: 0.02, ragam: 0.35, posisi: [((i + 0.5) / d - 0.5) * panjang, 0.035, antara(a, -0.05, 0.05)], putar: [0, antara(a, -0.08, 0.08), 0] })),
];

/** Gerobak bijih di atas sepotong rel. */
export function gerobakBijih(b: Benda, a: Acak, t: Tema): Perabot {
  const { lebar: l, dalam: d, tinggi } = b;
  const bak = new CylinderGeometry(0.72, 0.52, tinggi * 0.58, 4).rotateY(Math.PI / 4);
  const potongan = [
    ...rel(l + 1, a, t),
    olah(bak, { warna: BESI, goyang: 0.03, ragam: 0.35, skala: [l, 1, d], posisi: [0, tinggi * 0.62, 0] }),
    olah(new BoxGeometry(l * 1.06, 0.08, d * 1.08), { warna: KARAT, goyang: 0.015, posisi: [0, tinggi * 0.88, 0] }),
    olah(new BoxGeometry(l * 0.8, 0.12, d * 0.5), { warna: 0x23272b, posisi: [0, 0.3, 0] }),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => olah(new CylinderGeometry(0.17, 0.17, 0.07, 9).rotateX(Math.PI / 2), { warna: KARAT, posisi: [x * l * 0.27, 0.25, z * 0.34] }))),
    ...Array.from({ length: 7 }, () => olah(new DodecahedronGeometry(antara(a, 0.13, 0.24), 0), { warna: [t.batu, t.batuGelap, TEMBAGA, ES_BIRU][Math.floor(a() * 4)]!, goyang: 0.03, posisi: [antara(a, -0.36, 0.36) * l, tinggi * 0.92, antara(a, -0.3, 0.3) * d], putar: [a() * 3, a() * 3, 0] })),
  ];
  return { potongan: letakkan(potongan, b.x, b.z, b.putar ?? 0), api: [] };
}

/** Bongkah es yang membekukan sesuatu di dalamnya. */
export function bongkahEs(b: Benda, a: Acak, t: Tema): BufferGeometry[] {
  const hasil = [
    olah(new DodecahedronGeometry(0.62, 0), { warna: ES_BIRU, goyang: 0.07, ragam: 0.3, skala: [b.lebar, b.tinggi * 1.35, b.dalam], posisi: [b.x, b.tinggi * 0.42, b.z], putar: [0, b.putar ?? 0, 0] }),
  ];
  for (let i = 0; i < 5; i++) {
    const s = a() * 6.3;
    const m = antara(a, 0.2, 0.6);
    hasil.push(olah(new ConeGeometry(antara(a, 0.12, 0.2), antara(a, 0.6, 1.2), 5).translate(0, 0.35, 0), { warna: i % 2 ? ES_PUTIH : t.tumbuh, goyang: 0.03, posisi: [b.x + Math.cos(s) * 0.3, b.tinggi * 0.35, b.z + Math.sin(s) * 0.3], putar: [Math.sin(s) * m, 0, -Math.cos(s) * m] }));
  }
  return hasil;
}

/** Tombak es dari langit-langit, lampu gantung, bongkahan bijih, dan alat yang ditinggalkan. */
export function hiasTambang(b: Persegi, a: Acak, kosong: (x: number, z: number) => boolean, t: Tema): Perabot {
  const hasil: Perabot = { potongan: [], api: [] };
  const { potongan, api } = hasil;
  const acakTitik = (s = 0.47): [number, number] => [b.x + antara(a, -s, s) * b.lebar, b.z + antara(a, -s, s) * b.dalam];
  const luas = b.lebar * b.dalam;
  for (let i = 0; i < luas / 11; i++) {
    const [x, z] = acakTitik();
    const atap = tinggiAtap(b, x, z);
    const n = 1 + Math.floor(a() * 3);
    for (let j = 0; j < n; j++) {
      const p = antara(a, 0.35, 1.5) * (j ? 0.6 : 1);
      potongan.push(olah(new ConeGeometry(antara(a, 0.06, 0.15), p, 5).rotateX(Math.PI), { warna: a() < 0.35 ? t.batu : a() < 0.6 ? ES_BIRU : ES_PUTIH, goyang: 0.02, ragam: 0.25, posisi: [x + antara(a, -0.3, 0.3), atap - p / 2 + 0.1, z + antara(a, -0.3, 0.3)] }));
    }
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = acakTitik(0.36);
    if (!kosong(x, z)) continue;
    const [atap, y] = [tinggiAtap(b, x, z), antara(a, 2.7, 3.3)];
    potongan.push(
      olah(new CylinderGeometry(0.012, 0.012, atap - y, 4), { warna: BESI, posisi: [x, (atap + y) / 2, z] }),
      olah(new ConeGeometry(0.15, 0.11, 6), { warna: BESI, posisi: [x, y, z] }),
      olah(new CylinderGeometry(0.11, 0.12, 0.04, 6), { warna: BESI, posisi: [x, y - 0.29, z] }),
    );
    api.push([x, y - 0.24, z]);
  }
  for (let i = 0; i < 22; i++) {
    const [x, z] = acakTitik();
    if (!kosong(x, z)) continue;
    const jenis = a();
    if (jenis < 0.62) potongan.push(olah(new DodecahedronGeometry(antara(a, 0.08, 0.26), 0), { warna: [t.batu, t.batuGelap, t.batu, TEMBAGA, ES_BIRU][Math.floor(a() * 5)]!, goyang: 0.04, ragam: 0.35, posisi: [x, 0.07, z], putar: [a() * 3, a() * 3, 0] }));
    else if (jenis < 0.78) potongan.push(
      olah(new CylinderGeometry(0.025, 0.03, 0.95, 5), { warna: t.kayu, posisi: [x, 0.05, z], putar: [Math.PI / 2, a() * 6, 0] }),
      olah(new BoxGeometry(0.62, 0.06, 0.07), { warna: BESI, goyang: 0.012, posisi: [x + 0.1, 0.06, z + 0.1], putar: [0, a() * 6, 0] }),
    );
    else if (jenis < 0.88) potongan.push(
      olah(new CylinderGeometry(0.18, 0.14, 0.3, 9, 1, true), { warna: BESI, goyang: 0.012, posisi: [x, 0.15, z] }),
      olah(new TorusGeometry(0.17, 0.014, 4, 12), { warna: KARAT, posisi: [x, 0.33, z] }),
    );
    else potongan.push(olah(new IcosahedronGeometry(antara(a, 0.5, 1.1), 1), { warna: ES_BIRU, goyang: 0.03, ragam: 0.15, skala: [1, 0.035, 1], posisi: [x, 0.015, z] }));
  }
  // Sebaris rel dari tengah ruangan menuju salah satu ujungnya.
  const panjang = Math.floor((b.lebar > b.dalam ? b.lebar : b.dalam) / 2);
  const mendatar = b.lebar > b.dalam;
  const geser = antara(a, -0.12, 0.12) * (mendatar ? b.dalam : b.lebar);
  const arah = a() < 0.5 ? -1 : 1;
  const [rx, rz] = mendatar ? [b.x + arah * panjang * 0.5, b.z + geser] : [b.x + geser, b.z + arah * panjang * 0.5];
  if (kosong(rx, rz)) potongan.push(...letakkan(rel(panjang * 0.9, a, t), rx, rz, mendatar ? 0 : Math.PI / 2));
  return hasil;
}

/** Rel sepanjang lorong dan rangka kayu yang menahan atapnya. */
export function lorongTambang(l: Persegi, a: Acak, t: Tema): BufferGeometry[] {
  const mendatar = l.lebar > l.dalam;
  const panjang = mendatar ? l.lebar : l.dalam;
  const putar = mendatar ? 0 : Math.PI / 2;
  const hasil = letakkan(rel(panjang + 1.2, a, t), l.x, l.z, putar);
  const n = Math.max(1, Math.round(panjang / 2.4));
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n - 0.5) * panjang;
    const di: Titik = mendatar ? { x: l.x + s, z: l.z } : { x: l.x, z: l.z + s };
    const kayu = (h: number, d: number, y: number, z: number) => olah(new BoxGeometry(0.26, h, d, 1, Math.max(1, Math.round(h)), Math.max(1, Math.round(d))), { warna: a() < 0.3 ? 0x2f271e : t.kayu, goyang: 0.03, ragam: 0.35, posisi: [0, y, z] });
    hasil.push(...letakkan([kayu(3.3, 0.24, 1.65, -1.42), kayu(3.3, 0.24, 1.65, 1.42), kayu(0.3, 3.1, 3.3, 0)], di.x, di.z, putar + antara(a, -0.04, 0.04)));
  }
  return hasil;
}
