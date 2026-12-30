import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Kosong } from './hiasan';
import type { Titik } from '../../bersama/ruangan';
import { bongkah, olah } from './bentuk';
import { antara, letakkan, type Acak, type Perabot, type Persegi } from './perabot';
import type { Tema } from './tema';

const EMAS = 0x8a6a2c;
const TULANG = 0xa89c80;
const LILIN = 0xd8c9a0;
type Pos = [number, number, number];

/** Satu benda kecil yang dibuat di titik nol. Api, nyala, dan cahayanya ikut diputar dan dipindahkan. */
interface Kecil {
  potongan: BufferGeometry[];
  api?: Pos[];
  menyala?: BufferGeometry[];
  cahaya?: [...Pos, number][];
}
type Pembuat = (a: Acak, t: Tema) => Kecil;

const kotak = (l: number, t: number, d: number, warna: number, posisi: Pos, putar: Pos = [0, 0, 0], goyang = 0.012) => olah(new BoxGeometry(l, t, d), { warna, posisi, putar, goyang, ragam: 0.3 });
const tabung = (r1: number, r2: number, t: number, warna: number, posisi: Pos, putar: Pos = [0, 0, 0], sisi = 7) => olah(new CylinderGeometry(r1, r2, t, sisi), { warna, posisi, putar, goyang: 0.008, ragam: 0.3 });

/** Jamur pucat yang bersinar redup di akar busuk. */
const jamur: Pembuat = (a) => {
  const potongan: BufferGeometry[] = [];
  const menyala: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const [s, j, h] = [a() * 6.28, 0.06 + a() * 0.28, 0.08 + a() * 0.16];
    const [x, z] = [Math.cos(s) * j, Math.sin(s) * j];
    potongan.push(tabung(0.012, 0.018, h, 0x9a9a7c, [x, h / 2, z], [0, 0, 0], 5));
    menyala.push(olah(new ConeGeometry(0.045 + a() * 0.03, 0.05, 7), { warna: 0x5f8f5a, ragam: 0.3, posisi: [x, h + 0.015, z] }));
  }
  return { potongan, menyala };
};
/** Tunggul bekas ditebang, dengan kapak yang masih menancap. */
const tunggul: Pembuat = (a, t) => ({
  potongan: [
    tabung(0.27, 0.36, 0.46, t.kayu, [0, 0.23, 0], [0, 0, 0], 9), tabung(0.25, 0.25, 0.02, 0x6a573c, [0, 0.465, 0], [0, 0, 0], 9),
    ...(a() < 0.6 ? [tabung(0.017, 0.02, 0.62, 0x54422c, [0.12, 0.72, 0], [0, 0, 0.75], 5), kotak(0.16, 0.11, 0.025, 0x77736a, [-0.06, 0.52, 0], [0, 0, 0.75])] : []),
  ],
});
/** Kuburan dangkal bersalib kayu. */
const gundukan: Pembuat = (a, t) => ({
  potongan: [
    olah(new IcosahedronGeometry(0.62, 1), { warna: t.tanah, goyang: 0.07, skala: [0.7, 0.3, 1.25], posisi: [0, 0.02, 0] }),
    kotak(0.06, 0.78, 0.05, t.kayu, [0, 0.4, -0.72], [0, 0, antara(a, -0.18, 0.18)]), kotak(0.4, 0.055, 0.05, t.kayu, [0, 0.58, -0.72], [0, 0, antara(a, -0.1, 0.3)]),
  ],
});
/** Sangkar besi tergantung di tiang, dengan penghuninya yang tinggal tulang. */
const sangkar: Pembuat = (_, t) => ({
  potongan: [
    kotak(0.12, 3, 0.12, t.kayu, [0, 1.5, 0]), kotak(0.95, 0.1, 0.1, t.kayu, [0.42, 2.92, 0]), kotak(0.55, 0.07, 0.07, t.kayu, [0.22, 2.68, 0], [0, 0, 0.8]),
    tabung(0.01, 0.01, 0.5, 0x2c2622, [0.8, 2.64, 0], [0, 0, 0], 4),
    ...[1.35, 1.85, 2.35].map((y) => olah(new TorusGeometry(0.25, 0.013, 4, 10).rotateX(Math.PI / 2), { warna: 0x2c2622, posisi: [0.8, y, 0] })),
    ...Array.from({ length: 7 }, (_u, i) => tabung(0.011, 0.011, 1, 0x2c2622, [0.8 + Math.cos((i / 7) * 6.28) * 0.25, 1.85, Math.sin((i / 7) * 6.28) * 0.25], [0, 0, 0], 4)),
    olah(new IcosahedronGeometry(0.1, 1), { warna: TULANG, goyang: 0.01, posisi: [0.76, 1.53, 0.05] }), tabung(0.02, 0.025, 0.4, TULANG, [0.84, 1.46, -0.04], [1.2, 0, 0.4], 5), tabung(0.02, 0.02, 0.36, TULANG, [0.77, 1.44, 0.08], [0.3, 0.4, 1.3], 5),
  ],
});
/** Tempat lilin berdiri bercabang tiga. */
const kandil = (besi: number): Pembuat => () => {
  const lengan = [-0.24, 0, 0.24];
  return {
    potongan: [
      tabung(0.05, 0.2, 0.07, besi, [0, 0.035, 0], [0, 0, 0], 8), tabung(0.02, 0.028, 1.3, besi, [0, 0.7, 0], [0, 0, 0], 6), olah(new SphereGeometry(0.05, 6, 5), { warna: besi, posisi: [0, 0.9, 0] }),
      kotak(0.52, 0.03, 0.03, besi, [0, 1.28, 0]), ...lengan.map((x) => tabung(0.045, 0.02, 0.05, besi, [x, 1.34 + (x ? 0 : 0.06), 0], [0, 0, 0], 7)),
      ...lengan.map((x) => tabung(0.02, 0.024, 0.16, LILIN, [x, 1.44 + (x ? 0 : 0.06), 0], [0, 0, 0], 6)),
    ],
    api: lengan.map((x) => [x, 1.54 + (x ? 0 : 0.06), 0]),
    cahaya: [[0, 1.7, 0, 4]],
  };
};
/** Tumpukan kitab yang lembap, dan satu yang terbuka di atasnya. */
const kitab = (sampul: readonly number[]): Pembuat => (a) => ({
  potongan: [
    ...Array.from({ length: 5 }, (_, i) => [kotak(0.34, 0.06, 0.26, sampul[i % sampul.length]!, [antara(a, -0.04, 0.04), 0.035 + i * 0.07, antara(a, -0.04, 0.04)], [0, antara(a, -0.6, 0.6), 0]), kotak(0.32, 0.045, 0.24, 0xb8a882, [0.005, 0.035 + i * 0.07, 0], [0, antara(a, -0.6, 0.6), 0], 0.004)]).flat(),
    kotak(0.2, 0.02, 0.26, 0xb8a882, [-0.1, 0.4, 0], [0, 0, 0.12]), kotak(0.2, 0.02, 0.26, 0xb8a882, [0.1, 0.4, 0], [0, 0, -0.12]),
  ],
});
/** Peti jenazah yang tutupnya bergeser. */
const petiMati: Pembuat = (a, t) => ({
  potongan: [
    kotak(0.62, 0.36, 1.8, t.kayu, [0, 0.2, 0], [0, 0, 0], 0.02), kotak(0.5, 0.05, 1.66, 0x0b0908, [0, 0.37, 0]),
    kotak(0.68, 0.06, 1.86, t.kayu, [0.3, 0.42, 0.08], [0, antara(a, 0.12, 0.35), -0.13], 0.02), ...[-0.6, 0, 0.6].map((z) => kotak(0.7, 0.05, 0.06, 0x2f2a26, [0.3, 0.46, z], [0, 0.2, -0.13])),
  ],
});
/** Daun lebar dan bunga pucat yang mengapung. */
const teratai: Pembuat = (a, t) => {
  const y = (t.air?.tinggi ?? 0) + 0.012;
  const daun = Array.from({ length: 5 }, () => {
    const [s, j] = [a() * 6.28, 0.1 + a() * 0.55];
    return olah(new CylinderGeometry(0.1 + a() * 0.12, 0.09, 0.012, 9, 1, false, 0.3, 5.6), { warna: 0x35503a, ragam: 0.4, posisi: [Math.cos(s) * j, y, Math.sin(s) * j], putar: [0, a() * 6, 0] });
  });
  return { potongan: daun, menyala: [olah(new ConeGeometry(0.07, 0.09, 6, 1, true), { warna: 0x9ab8b4, ragam: 0.3, posisi: [0.08, y + 0.05, 0.05], putar: [Math.PI, 0, 0] })] };
};
/** Kristal yang menyimpan cahaya dingin. */
const kristal: Pembuat = (a) => {
  const menyala = Array.from({ length: 6 }, () => {
    const [s, j, h] = [a() * 6.28, a() * 0.2, 0.2 + a() * 0.42];
    return olah(new OctahedronGeometry(1, 0), { warna: 0x3f7f9c, ragam: 0.5, skala: [0.055 + a() * 0.03, h / 2, 0.055], putar: [Math.sin(s) * 0.5, 0, -Math.cos(s) * 0.5], posisi: [Math.cos(s) * j, h * 0.4, Math.sin(s) * j] });
  });
  return { potongan: [olah(new IcosahedronGeometry(0.26, 1), { warna: 0x3a4148, goyang: 0.05, skala: [1, 0.35, 1] })], menyala };
};
/** Tong mesiu, helm penyok, dan tali. */
const tongTambang: Pembuat = (a, t) => ({
  potongan: [
    tabung(0.23, 0.23, 0.62, t.kayu, [0, 0.31, 0], [0, 0, 0], 10), ...[0.12, 0.5].map((y) => tabung(0.243, 0.243, 0.045, 0x3a3632, [0, y, 0], [0, 0, 0], 10)),
    tabung(0.2, 0.2, 0.5, t.kayu, [0.52, 0.2, 0.1], [Math.PI / 2, antara(a, 0, 2), 0], 10),
    olah(new SphereGeometry(0.13, 8, 5, 0, 6.29, 0, 1.6), { warna: 0x8a6a34, goyang: 0.012, posisi: [0.02, 0.63, 0.02] }), olah(new TorusGeometry(0.15, 0.035, 4, 12).rotateX(Math.PI / 2), { warna: 0x7a6a4a, posisi: [-0.4, 0.04, 0.18] }),
  ],
});
/** Lentera tambang di tiang pendek. */
const lenteraTiang = (besi: number, miring: number): Pembuat => (_, t) => ({
  potongan: [
    kotak(0.09, 1.9, 0.09, t.kayu, [0, 0.95, 0], [0, 0, miring]), kotak(0.36, 0.06, 0.06, t.kayu, [0.16 - miring * 1.8, 1.84, 0]),
    tabung(0.07, 0.08, 0.03, besi, [0.3 - miring * 1.8, 1.42, 0], [0, 0, 0], 6), olah(new ConeGeometry(0.09, 0.08, 6), { warna: besi, posisi: [0.3 - miring * 1.8, 1.7, 0] }), tabung(0.007, 0.007, 0.12, besi, [0.3 - miring * 1.8, 1.77, 0], [0, 0, 0], 4),
    ...[0, 1, 2, 3].map((i) => kotak(0.01, 0.24, 0.01, besi, [0.3 - miring * 1.8 + Math.cos(i * 1.57) * 0.065, 1.55, Math.sin(i * 1.57) * 0.065])),
  ],
  api: [[0.3 - miring * 1.8, 1.45, 0]],
  cahaya: [[0.3 - miring * 1.8, 1.5, 0.12, 4.5]],
});
/** Kereta bayi yang ditinggalkan. */
const keretaBayi: Pembuat = () => ({
  potongan: [
    kotak(0.42, 0.26, 0.7, 0x2a2526, [0, 0.58, 0], [0.05, 0, 0], 0.02), olah(new SphereGeometry(0.3, 8, 5, 0, Math.PI, 0, Math.PI / 2), { warna: 0x1f1b1d, goyang: 0.015, skala: [0.75, 1, 1.05], putar: [0, Math.PI / 2, 0], posisi: [0, 0.68, -0.14] }),
    ...([[-0.22, 0.26], [0.22, 0.26], [-0.22, -0.26], [0.22, -0.26]] as const).map(([x, z]) => olah(new TorusGeometry(0.15, 0.014, 4, 12).rotateY(Math.PI / 2), { warna: 0x4a4440, posisi: [x, 0.16, z] })),
    ...[-0.2, 0.2].map((x) => tabung(0.012, 0.012, 0.62, 0x4a4440, [x, 0.82, 0.52], [0.9, 0, 0], 5)), tabung(0.016, 0.016, 0.42, 0x54422c, [0, 1.01, 0.76], [0, 0, Math.PI / 2], 6),
  ],
});
/** Kursi makan yang rebah. */
const kursi: Pembuat = (_, t) => ({
  potongan: [kotak(0.42, 0.045, 0.42, t.kayu, [0, 0.24, 0.1], [1.35, 0, 0]), kotak(0.42, 0.045, 0.6, t.kayu, [0, 0.06, -0.24]), ...([[-0.18, 0.42], [0.18, 0.42], [-0.18, 0.08], [0.18, 0.08]] as const).map(([x, y]) => kotak(0.045, 0.045, 0.44, t.kayu, [x, y, 0.36], [-0.2, 0, 0]))],
});
/** Papan nama toko yang jatuh dari gantungannya. */
const papanToko: Pembuat = (a) => ({
  potongan: [kotak(1.05, 0.5, 0.05, 0x3d2f24, [0, 0.33, 0], [-0.35, 0, antara(a, -0.2, 0.2)]), kotak(0.92, 0.06, 0.06, 0x8a6a3a, [0, 0.44, -0.02], [-0.35, 0, 0.05]), kotak(0.6, 0.05, 0.06, 0x8a6a3a, [-0.1, 0.27, 0.05], [-0.35, 0, 0.05]), ...[-0.42, 0.42].map((x) => tabung(0.012, 0.012, 0.3, 0x3a3632, [x, 0.66, -0.12], [0.3, 0, x], 4))],
});
/** Guci besar yang sebagian sudah pecah. */
const guci: Pembuat = (a) => ({
  potongan: [
    tabung(0.12, 0.2, 0.3, 0x5a3a2c, [0, 0.58, 0], [0, 0, 0], 9), tabung(0.24, 0.13, 0.44, 0x5a3a2c, [0, 0.22, 0], [0, 0, 0], 9), tabung(0.15, 0.11, 0.07, EMAS, [0, 0.76, 0], [0, 0, 0], 9), olah(new TorusGeometry(0.235, 0.014, 4, 12).rotateX(Math.PI / 2), { warna: EMAS, posisi: [0, 0.44, 0] }),
    ...Array.from({ length: 4 }, () => kotak(0.13, 0.02, 0.1, 0x5a3a2c, [antara(a, -0.55, 0.55), 0.02, antara(a, 0.28, 0.6)], [antara(a, -0.3, 0.3), a() * 3, 0])),
  ],
});
/** Mahkota yang tertinggal di lantai, dikelilingi koin. */
const mahkota: Pembuat = (a) => ({
  potongan: [
    olah(new CylinderGeometry(0.14, 0.13, 0.09, 10, 1, true), { warna: EMAS, goyang: 0.006, putar: [0.35, 0, 0.2], posisi: [0, 0.08, 0] }),
    ...Array.from({ length: 5 }, (_, i) => olah(new ConeGeometry(0.03, 0.1, 4), { warna: EMAS, posisi: [Math.cos(i * 1.257) * 0.13, 0.16, Math.sin(i * 1.257) * 0.13], putar: [0.35, 0, 0.2] })),
    ...Array.from({ length: 9 }, () => tabung(0.03, 0.03, 0.008, EMAS, [antara(a, -0.4, 0.4), 0.008, antara(a, -0.4, 0.4)], [antara(a, -0.1, 0.1), 0, 0], 8)),
  ],
});

/** Yang boleh di mana saja karena pendek, dan yang harus menempel di tepi ruangan karena bisa menghalangi pandangan. */
const ISI: Record<Tema['hiasan'], { tengah: readonly Pembuat[]; tepi: readonly Pembuat[] }> = {
  hutan: { tengah: [jamur, jamur, gundukan], tepi: [tunggul, sangkar, gundukan, jamur] },
  biara: { tengah: [teratai, teratai], tepi: [kandil(0x3a3632), kitab([0x3a2a24, 0x24323a, 0x4a3a22]), petiMati, kandil(0x3a3632)] },
  tambang: { tengah: [kristal], tepi: [tongTambang, lenteraTiang(0x3a3632, 0.05), kristal, tongTambang] },
  kota: { tengah: [kursi], tepi: [keretaBayi, papanToko, lenteraTiang(0x2c2622, 0.16), kitab([0x1f1a18, 0x2c2320]), kursi] },
  takhta: { tengah: [mahkota], tepi: [kandil(EMAS), guci, kitab([0x4a1518, 0x2a1f3a]), guci] },
};
/** Potongan sependek ini tidak menjatuhkan bayangan, karena bayangannya tidak terlihat. */
const KECIL = 0.7;
const besar = (g: BufferGeometry): boolean => {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  return max.distanceTo(min) > KECIL;
};
/** Banyaknya di setiap ruangan. Balairung sudah penuh perabot. */
const BANYAK = { tengah: 3, tepi: 5 };
const BANYAK_TAKHTA = { tengah: 1, tepi: 3 };

/** Lempeng batu yang setengah tenggelam di tanah: jalan setapak dari `dari` ke `ke`, dan kerikil di sekitarnya. Lantai yang sudah berubin tidak memakainya. */
export function lantaiBatu(r: Persegi, a: Acak, kosong: Kosong, t: Tema, jalan: readonly (readonly [dari: Titik, ke: Titik])[]): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const di = (x: number, z: number) => Math.abs(x - r.x) < r.lebar / 2 - 0.5 && Math.abs(z - r.z) < r.dalam / 2 - 0.5 && kosong(x, z);
  const lumut = new Color(t.tumbuh);
  const lempeng = (x: number, z: number, l: number, d: number, putar: number) => hasil.push(olah(new BoxGeometry(l, 0.14, d, 2, 1, 2), {
    warna: new Color(a() < 0.4 ? t.batuGelap : t.batu).lerp(lumut, a() * 0.35).multiplyScalar(antara(a, 0.75, 1)), goyang: 0.014, ragam: 0.06,
    putar: [antara(a, -0.03, 0.03), putar, antara(a, -0.03, 0.03)], posisi: [x, antara(a, -0.05, -0.03), z],
  }));
  if (t.hiasan !== 'takhta' && t.hiasan !== 'tambang') for (const [dari, ke] of jalan) {
    const jauh = Math.hypot(ke.x - dari.x, ke.z - dari.z);
    const [ux, uz] = [(ke.x - dari.x) / jauh, (ke.z - dari.z) / jauh];
    for (let s = 0.4; s < jauh; s += 0.62) for (const g of [-0.62, 0, 0.62]) {
      // Makin ke pinggir makin banyak yang hilang.
      if (a() < 0.16 + Math.abs(g) * 0.5) continue;
      const [x, z] = [dari.x + ux * s - uz * (g + antara(a, -0.09, 0.09)), dari.z + uz * s + ux * (g + antara(a, -0.09, 0.09))];
      if (di(x, z)) lempeng(x, z, antara(a, 0.42, 0.58), antara(a, 0.4, 0.56), Math.atan2(ux, uz) + antara(a, -0.16, 0.16));
    }
  }
  const banyak = Math.min(46, Math.round(r.lebar * r.dalam * 0.13));
  for (let i = 0; i < banyak; i++) {
    const [x, z, b] = [r.x + antara(a, -0.48, 0.48) * r.lebar, r.z + antara(a, -0.48, 0.48) * r.dalam, antara(a, 0.05, 0.17) * (a() < 0.12 ? 1.9 : 1)];
    if (kosong(x, z)) hasil.push(olah(bongkah(b * 2, b * 1.3, b * 1.7, 0.6, 2), { warna: a() < 0.5 ? t.batu : t.batuGelap, goyang: b * 0.14, ragam: 0.06, putar: [a() * 3, a() * 6, 0], posisi: [x, b * 0.25, z] }));
  }
  return hasil;
}

/** Perkemahan penggali yang ditinggalkan, untuk ruangan awal yang tidak punya meja senjata. */
export const perkemahan: Pembuat = (a, t) => {
  const potongan: BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const s = (i / 9) * 6.283;
    potongan.push(olah(bongkah(0.24, 0.2, 0.2, 0.6, 2), { warna: i % 2 ? t.batu : t.batuGelap, goyang: 0.018, putar: [0, s, 0], posisi: [Math.cos(s) * 0.43, 0.07, Math.sin(s) * 0.43] }));
  }
  for (let i = 0; i < 5; i++) potongan.push(tabung(0.04, 0.05, 0.62, 0x2a1d14, [Math.cos(i * 1.26) * 0.13, 0.16, Math.sin(i * 1.26) * 0.13], [Math.sin(i * 1.26) * 0.95, 0, -Math.cos(i * 1.26) * 0.95], 7));
  // Tiga tongkat penyangga periuk.
  for (let i = 0; i < 3; i++) potongan.push(tabung(0.018, 0.024, 1.35, t.kayu, [Math.cos(i * 2.094) * 0.31, 0.6, Math.sin(i * 2.094) * 0.31], [Math.sin(i * 2.094) * -0.48, 0, Math.cos(i * 2.094) * 0.48], 6));
  potongan.push(tabung(0.004, 0.004, 0.5, 0x4e4a46, [0, 0.95, 0], [0, 0, 0], 4), olah(new SphereGeometry(0.17, 14, 8, 0, 6.2832, 1.35), { warna: 0x3e3a38, logam: 0.7, posisi: [0, 0.72, 0] }), olah(new TorusGeometry(0.168, 0.014, 5, 18).rotateX(Math.PI / 2), { warna: 0x3e3a38, logam: 0.8, posisi: [0, 0.76, 0] }));
  // Tikar tidur, ransel, dan peti kosong.
  for (const [s, w] of [[0.9, 0x5a3a34], [2.5, 0x3a4a52]] as const) {
    const [x, z] = [Math.cos(s) * 1.5, Math.sin(s) * 1.5];
    potongan.push(olah(new BoxGeometry(0.72, 0.07, 1.7, 3, 1, 6), { warna: w, goyang: 0.02, putar: [0, -s, 0], posisi: [x, 0.04, z] }), tabung(0.12, 0.12, 0.66, 0x7a6848, [x + Math.sin(s) * 0.72, 0.14, z - Math.cos(s) * 0.72], [0, -s, Math.PI / 2], 10));
  }
  const [px, pz] = [Math.cos(4.3) * 1.5, Math.sin(4.3) * 1.5];
  potongan.push(kotak(0.62, 0.42, 0.46, t.kayu, [px, 0.21, pz], [0, 0.6, 0]), kotak(0.66, 0.05, 0.5, t.kayu, [px + 0.24, 0.27, pz + 0.3], [0.9, 0.6, 0]), olah(bongkah(0.34, 0.42, 0.26, 0.55, 3), { warna: 0x5a4430, goyang: 0.02, putar: [0, 1.2 + a(), 0], posisi: [px + 0.72, 0.2, pz + 0.16] }));
  return { potongan, api: [[0, 0.16, 0], [0.09, 0.12, 0.04], [-0.07, 0.12, -0.05], [0.02, 0.13, -0.1]], menyala: [olah(bongkah(0.34, 0.08, 0.34, 0.8, 2), { warna: 0xff6a20, goyang: 0.02, ragam: 0.6, posisi: [0, 0.05, 0] })], cahaya: [[0, 0.75, 0, 7]] };
};

/** Perabot kecil tanpa tabrakan yang mengisi ruangan. */
export function isiTambahan(r: Persegi, a: Acak, kosong: Kosong, t: Tema, pintu: Kosong, tambahan: readonly (readonly [Pembuat, Titik])[] = []): Perabot {
  const hasil: Required<Perabot> = { potongan: [], tempelan: [], api: [], menyala: [], cahaya: [] };
  const taruh = (buat: Pembuat, x: number, z: number, putar: number) => {
    const k = buat(a, t);
    const [c, s] = [Math.cos(putar), Math.sin(putar)];
    const pindah = ([px, py, pz]: readonly number[]): Pos => [x + px! * c + pz! * s, py!, z - px! * s + pz! * c];
    for (const g of letakkan(k.potongan, x, z, putar)) (besar(g) ? hasil.potongan : hasil.tempelan).push(g);
    hasil.menyala.push(...letakkan(k.menyala ?? [], x, z, putar));
    hasil.api.push(...(k.api ?? []).map(pindah));
    hasil.cahaya.push(...(k.cahaya ?? []).map((l): [...Pos, number] => [...pindah(l), l[3]]));
  };
  for (const [buat, p] of tambahan) taruh(buat, p.x, p.z, a() * 6.28);
  const { tengah, tepi } = ISI[t.hiasan];
  const banyak = t.hiasan === 'takhta' ? BANYAK_TAKHTA : BANYAK;
  const pilih = (isi: readonly Pembuat[]) => isi[Math.floor(a() * isi.length)]!;
  for (let i = 0; i < banyak.tengah; i++) {
    const [x, z] = [r.x + antara(a, -0.38, 0.38) * r.lebar, r.z + antara(a, -0.38, 0.38) * r.dalam];
    const buat = pilih(tengah);
    if (kosong(x, z) && !pintu(x, z)) taruh(buat, x, z, a() * 6.28);
  }
  for (let i = 0; i < banyak.tepi; i++) {
    const sisi = Math.floor(a() * 4);
    const geser = antara(a, -0.42, 0.42);
    const jauh = 0.85;
    const [x, z, putar] = ([
      [r.x + geser * r.lebar, r.z - r.dalam / 2 + jauh, 0], [r.x + geser * r.lebar, r.z + r.dalam / 2 - jauh, Math.PI], [r.x - r.lebar / 2 + jauh, r.z + geser * r.dalam, Math.PI / 2], [r.x + r.lebar / 2 - jauh, r.z + geser * r.dalam, -Math.PI / 2],
    ] as const)[sisi]!;
    const buat = pilih(tepi);
    if (kosong(x, z) && !pintu(x, z)) taruh(buat, x, z, putar + antara(a, -0.3, 0.3));
  }
  return hasil;
}
