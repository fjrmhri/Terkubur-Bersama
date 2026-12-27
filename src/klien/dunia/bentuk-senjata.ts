import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { IdSenjata, JenisSenjata } from '../../data/senjata';
import { warnaiTitik, type Olahan } from './bentuk';
import { bola, halus, keping, logam, pipa, putaran, rantai, type Titik } from './bentuk-halus';
import { haluskan, selongsong, type Irisan } from './tubuh-manusia';

export interface Corak {
  logam: number;
  gagang: number;
  hias: number;
}

export const CORAK: Record<IdSenjata, Corak> = {
  taringGerhana: { logam: 0x5f5d68, gagang: 0x3a2018, hias: 0xa8281c },
  janjiAlgojo: { logam: 0x9a978c, gagang: 0x3d2e22, hias: 0x5a5148 },
  duaSumpah: { logam: 0xb4b6b0, gagang: 0x4a3420, hias: 0xc79a42 },
  uratBangkai: { logam: 0x7a6048, gagang: 0x5a2a20, hias: 0xb04a38 },
  mataPemburu: { logam: 0x6a4c2e, gagang: 0x3a2818, hias: 0xd2a848 },
  busurSunyi: { logam: 0x40424e, gagang: 0x26272e, hias: 0x9a9caa },
  tongkatBara: { logam: 0x4a3222, gagang: 0x3a2417, hias: 0xff5a16 },
  tongkatBadai: { logam: 0x59626e, gagang: 0x343b45, hias: 0x9ad4ff },
  tongkatNaskah: { logam: 0xa8803c, gagang: 0x4a3322, hias: 0xe2d2a4 },
  tongkatPerjanjian: { logam: 0xa89a74, gagang: 0x40362a, hias: 0x8fd8a8 },
  gerbangBesi: { logam: 0x6e7074, gagang: 0x3a2c20, hias: 0x44464a },
  penyesalan: { logam: 0x7d5a38, gagang: 0x40301f, hias: 0xa8803c },
  dindingDuri: { logam: 0x565a58, gagang: 0x35281d, hias: 0xb0a282 },
  kitabLuka: { logam: 0x7a2a20, gagang: 0x3a1812, hias: 0xc23a24 },
  kitabLilin: { logam: 0x6a5228, gagang: 0x33281a, hias: 0xf0ce6a },
  kitabRatapan: { logam: 0x363c56, gagang: 0x20222e, hias: 0xa4a0c8 },
  pohonDuka: { logam: 0xb08030, gagang: 0x43301f, hias: 0xc79440 },
  pohonFajar: { logam: 0xd0ac54, gagang: 0x523e24, hias: 0xf0d888 },
  pohonBisu: { logam: 0x55545a, gagang: 0x2f2a26, hias: 0x7a746e },
};

const PERKAMEN = 0xcbb98c;
const LILIN = 0xe0d0a0;
const TULANG = 0xc8bc9c;
const BESI = 0x4a4b50;
const EMAS = 0xc79a42;

/** Menyambung potongan melintang berbentuk bebas dengan jumlah titik yang sama. */
function kulitProfil(stasiun: readonly { y: number; x?: number; bentuk: readonly (readonly [number, number])[] }[]): BufferGeometry {
  const cincin = stasiun.map(({ y, x = 0, bentuk }) => bentuk.map(([a, b]) => new Vector3(a + x, y, b)));
  const titik: Vector3[] = [];
  const n = cincin[0]!.length;
  for (let i = 1; i < cincin.length; i++) for (let j = 0; j < n; j++) {
    const [p, q, r, s] = [cincin[i - 1]![j]!, cincin[i - 1]![(j + 1) % n]!, cincin[i]![j]!, cincin[i]![(j + 1) % n]!];
    titik.push(p, r, q, q, r, s);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(titik.flatMap((t) => t.toArray())), 3));
  return g;
}

/** Penampang bilah: mata tajam di kedua sisi, punggung datar, dan alur di tengahnya. */
const penampang = (l: number, t: number, alur: number, satuSisi = false): (readonly [number, number])[] => {
  const tajam = satuSisi ? 0.94 : 0.58;
  const kanan = [[l, 0], [l * 0.6, t], [l * 0.26, t], [l * 0.13, t * (1 - alur)]] as const;
  const kiri = [[-l * 0.13, t * (1 - alur)], [-l * 0.26, t], [-l * tajam, t * (satuSisi ? 0.9 : 1)], [-l, satuSisi ? t * 0.35 : 0]] as const;
  return [...kanan, ...kiri, ...[...kiri].reverse().slice(satuSisi ? 0 : 1).map(([x, z]) => [x, -z] as const), ...[...kanan].reverse().slice(0, 3).map(([x, z]) => [x, -z] as const)];
};

/** Bilah menurut `lebar` di sepanjang tingginya. Matanya diasah lebih terang, dan alurnya diberi warna `isi`. */
function bilah(dari: number, sampai: number, lebar: (t: number) => number, tebal: number, warna: number, o: { alur?: number; isi?: number; lengkung?: number; satuSisi?: boolean; ruas?: number; tumpul?: boolean; geser?: number } = {}): BufferGeometry {
  const ruas = o.ruas ?? 9;
  const stasiun = Array.from({ length: ruas + 1 }, (_, i) => {
    const t = i / ruas;
    const l = Math.max(0.0015, lebar(t));
    return { y: dari + (sampai - dari) * t, x: (o.geser ?? 0) + (o.lengkung ?? 0) * t * t, bentuk: penampang(l, tebal * (o.tumpul ? 1 : 1 - 0.72 * t ** 3), t > 0.82 ? 0 : (o.alur ?? 0.6), o.satuSisi) };
  });
  const asah = new Map(stasiun.map((s, i) => [Math.round(s.y * 1e3), { l: Math.max(0.0015, lebar(i / ruas)), x: s.x }]));
  return warnaiTitik(logam(kulitProfil(stasiun), warna, { ragam: 0.05 }, 0.42), (p, w) => {
    const s = asah.get(Math.round(p.y * 1e3));
    if (!s) return;
    const x = Math.abs(p.x - s.x) / s.l;
    if (x > 0.9) w.multiplyScalar(1.7);
    else if (x < 0.2 && o.isi !== undefined && p.y < dari + (sampai - dari) * 0.8) w.set(o.isi);
    else if (x < 0.2) w.multiplyScalar(0.55);
  });
}

/** Gagang berlilit kulit, dari `bawah` ke `atas`. */
function lilitan(bawah: number, atas: number, r: number, warna: number, putar = 13): BufferGeometry {
  const irisan = Array.from({ length: putar * 2 + 1 }, (_, i): Irisan => {
    const t = i / (putar * 2);
    const gembung = 1 + 0.12 * Math.sin(t * Math.PI);
    return [0, bawah + (atas - bawah) * t, 0, r * gembung * (i % 2 ? 1.1 : 0.96), r * gembung * 0.84 * (i % 2 ? 1.1 : 0.96)];
  });
  return halus(selongsong(irisan, { sisi: 8 }), { warna, ragam: 0.12 }, 1);
}

/** Paku keling berbaris. */
const paku = (letak: readonly Titik[], r: number, warna: number) => letak.map((p) => logam(new IcosahedronGeometry(r, 0), warna, { posisi: [...p], skala: [1, 1, 0.7] }));

function pedang(c: Corak, id: IdSenjata): BufferGeometry[] {
  if (id === 'janjiAlgojo') {
    // Pedang algojo: bilah lebar berujung tumpul, dengan lubang dan ukiran salib.
    return [
      bilah(0.13, 0.93, (t) => 0.082 - t * 0.008, 0.011, c.logam, { alur: 0.7, tumpul: true, ruas: 8 }),
      logam(new BoxGeometry(0.15, 0.012, 0.018), c.logam, { posisi: [0, 0.932, 0] }),
      logam(new BoxGeometry(0.018, 0.2, 0.0265), c.hias, { posisi: [0, 0.32, 0] }), logam(new BoxGeometry(0.084, 0.018, 0.0265), c.hias, { posisi: [0, 0.362, 0] }),
      ...[-1, 1].map((s) => logam(new TorusGeometry(0.0135, 0.0035, 5, 10), c.hias, { posisi: [s * 0.046, 0.86, 0], skala: [1, 1, 3.4] })),
      logam(selongsong([[-0.17, 0.112, 0, 0.022, 0.022], [-0.155, 0.112, 0, 0.026, 0.026], [-0.13, 0.112, 0, 0.014, 0.017], [0, 0.112, 0, 0.018, 0.027], [0.13, 0.112, 0, 0.014, 0.017], [0.155, 0.112, 0, 0.026, 0.026], [0.17, 0.112, 0, 0.022, 0.022]], { sisi: 8, acuan: [0, 1, 0], tutup: 'dua' }), c.hias, {}, 0.8),
      lilitan(-0.14, 0.095, 0.02, c.gagang, 14),
      logam(putaran([[0, -0.2], [0.026, -0.194], [0.036, -0.172], [0.03, -0.15], [0.019, -0.138]], 10), c.hias, {}, 0.8),
      ...rantai([0.03, -0.19, 0], 4, 0.014, BESI),
    ];
  }
  if (id === 'duaSumpah') {
    // Dua bilah ramping yang disatukan gelang emas, lalu bertemu di ujungnya.
    const sisi = [-1, 1].map((s) => bilah(0.14, 1.12, (t) => (t < 0.86 ? 0.017 : 0.017 * (1 - (t - 0.86) / 0.14)), 0.0075, c.logam, { geser: s * 0.023, lengkung: -s * 0.021, alur: 0.35, ruas: 10 }));
    return [
      ...sisi,
      ...[0.2, 0.46, 0.72].map((y, i) => logam(selongsong([[0, y - 0.016, 0, 0.052 - i * 0.004, 0.013], [0, y - 0.01, 0, 0.056 - i * 0.004, 0.017], [0, y + 0.01, 0, 0.055 - i * 0.004, 0.017], [0, y + 0.016, 0, 0.05 - i * 0.004, 0.013]], { sisi: 10, tutup: 'dua' }), c.hias, {}, 0.8)),
      // Pelindung tangan berbentuk sepasang sayap.
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => logam(selongsong([[s * 0.012, 0.118 + i * 0.006, 0, 0.012, 0.014], [s * (0.07 + i * 0.012), 0.13 + i * 0.022, 0, 0.011 - i * 0.002, 0.009], [s * (0.115 + i * 0.012), 0.165 + i * 0.03, 0, 0.0035, 0.004]], { sisi: 6, acuan: [0, 1, 0], tutup: 'ujung' }), c.hias, {}, 0.9))),
      logam(putaran([[0, 0.096], [0.026, 0.1], [0.03, 0.118], [0.024, 0.136], [0, 0.14]], 10), c.hias, { skala: [1, 1, 0.75] }, 0.8),
      bola(0.0115, [0, 0.118, 0.022], 0xb03a2c), bola(0.0115, [0, 0.118, -0.022], 0x3a6ab0),
      lilitan(-0.095, 0.098, 0.0175, c.gagang, 12),
      logam(putaran([[0, -0.142], [0.014, -0.138], [0.026, -0.122], [0.022, -0.104], [0.014, -0.094]], 10), c.hias, {}, 0.8),
    ];
  }
  // Taring Gerhana: bilah gelap melengkung dengan taring di punggungnya dan gerhana di gagangnya.
  const y = (t: number) => 0.135 + 0.98 * t;
  return [
    bilah(0.135, 1.115, (t) => (t < 0.72 ? 0.042 - 0.006 * t : 0.0377 * (1 - (t - 0.72) / 0.28) ** 0.8), 0.0095, c.logam, { alur: 0.75, isi: c.hias, lengkung: 0.075, satuSisi: true, ruas: 13 }),
    ...[0.13, 0.27, 0.41, 0.55, 0.69].map((t, i) => {
      const [x, k] = [0.075 * t * t, 1 - i * 0.09];
      return logam(keping(([[-0.028, 0.04], [-0.046, 0.034], [-0.088, 0.078], [-0.074, 0.02], [-0.044, -0.026], [-0.028, -0.034]] as const).map(([a, b]) => [x + a * (a < -0.04 ? k : 1), y(t) + b * k] as const).reverse(), 0.0075), c.hias, { logam: 0.6 }, 0.3);
    }),
    // Pelindung tangan berbentuk bulan sabit.
    logam(selongsong([[-0.125, 0.185, 0, 0.002, 0.003], [-0.1, 0.142, 0, 0.012, 0.011], [-0.05, 0.116, 0, 0.018, 0.017], [0, 0.11, 0, 0.022, 0.024], [0.05, 0.116, 0, 0.018, 0.017], [0.1, 0.142, 0, 0.012, 0.011], [0.125, 0.185, 0, 0.002, 0.003]], { sisi: 8, acuan: [0, 0, 1] }), 0x6e4a3a, {}, 0.9),
    bola(0.017, [0, 0.114, 0.021], c.hias, { skala: [1, 1, 0.6] }), bola(0.017, [0, 0.114, -0.021], c.hias, { skala: [1, 1, 0.6] }),
    lilitan(-0.095, 0.092, 0.0185, c.gagang, 13),
    logam(new TorusGeometry(0.026, 0.0065, 7, 16), 0x6e4a3a, { posisi: [0, -0.125, 0] }, 0.9), bola(0.0185, [0, -0.125, 0], 0x0c0809, { logam: 0.6 }),
  ];
}

/** Dahan busur dari genggaman ke ujungnya. Penampangnya pipih dan makin ramping. */
const LENGKUNG_BUSUR = [[0, -0.03], [0.08, -0.042], [0.18, -0.044], [0.3, -0.018], [0.42, 0.03], [0.52, 0.085], [0.585, 0.132], [0.62, 0.17]] as const;
const dahanBusur = (warna: number, lebar: number, o: Partial<Olahan> = {}, tebal = 0.62) => [-1, 1].map((s) =>
  halus(selongsong(LENGKUNG_BUSUR.map(([y, z], i): Irisan => [0, s * y, z, lebar * (1.05 - i * 0.085), lebar * tebal * (1 - i * 0.075)]), { sisi: 8, tutup: 'ujung' }), { warna, ragam: 0.1, ...o }, 0.9));
const diDahan = (t: number): [number, number] => {
  const n = t * (LENGKUNG_BUSUR.length - 1);
  const [a, b] = [LENGKUNG_BUSUR[Math.floor(n)]!, LENGKUNG_BUSUR[Math.min(LENGKUNG_BUSUR.length - 1, Math.floor(n) + 1)]!];
  const f = n - Math.floor(n);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};
const lilitDahan = (t: number, r: number, tinggi: number, warna: number, o: Partial<Olahan> = {}) => [-1, 1].map((s) => {
  const [y, z] = diDahan(t);
  return halus(selongsong([-1, -0.5, 0.5, 1].map((k): Irisan => [0, s * (y + k * tinggi), z + k * tinggi * (t > 0.4 ? 0.7 : 0.05), r * (Math.abs(k) === 1 ? 0.9 : 1.08), r * 0.72 * (Math.abs(k) === 1 ? 0.9 : 1.08)]), { sisi: 8 }), { warna, ...o }, 0.9);
});

/** Busur tegak: tali di sisi +z, anak panah menghadap -z. */
function busur(c: Corak, id: IdSenjata): BufferGeometry[] {
  const pegangan = lilitan(-0.105, 0.0, 0.021, c.gagang, 9).translate(0, 0, -0.034);
  if (id === 'mataPemburu') {
    // Tanduk rusa di kedua ujung, dan mata yang mengawasi di atas genggaman.
    return [
      ...dahanBusur(c.logam, 0.025), pegangan,
      ...[-1, 1].flatMap((s) => [[0.36, 0.09, -0.05], [0.5, 0.11, -0.02], [0.6, 0.1, 0.05]].map(([y, p, z]) => {
        const [, z0] = diDahan(Math.min(1, y! / 0.62));
        return halus(selongsong([[0, s * y!, z0, 0.0125, 0.0125], [0, s * (y! + p! * 0.55), z0 + z! * 0.4, 0.008, 0.008], [0, s * (y! + p! * 1.1), z0 + z! + 0.02, 0.0015, 0.0015]], { sisi: 6, tutup: 'ujung' }), { warna: TULANG }, 0.9);
      })),
      ...lilitDahan(0.3, 0.026, 0.014, c.hias, { logam: 0.9 }), ...lilitDahan(0.56, 0.021, 0.01, c.hias, { logam: 0.9 }),
      logam(putaran([[0.021, 0.0], [0.034, 0.01], [0.038, 0.05], [0.034, 0.09], [0.021, 0.1]], 10), c.hias, { skala: [1, 1, 0.72], posisi: [0, 0.03, -0.045] }, 0.9),
      bola(0.0255, [0, 0.082, -0.064], 0xd8ccae), bola(0.0135, [0, 0.082, -0.0815], 0xc27a1c), bola(0.0068, [0, 0.082, -0.0915], 0x080605),
      logam(new TorusGeometry(0.0285, 0.0045, 6, 16), c.hias, { skala: [1, 0.72, 1], posisi: [0, 0.082, -0.068] }),
    ];
  }
  if (id === 'busurSunyi') {
    // Kayu hitam ramping berujung bulan sabit perak, dengan kain yang menjuntai.
    return [
      ...dahanBusur(c.logam, 0.019, { logam: 0.25 }, 0.8), pegangan,
      ...[-1, 1].map((s) => logam(selongsong([[0, s * 0.565, 0.075, 0.0015, 0.0015], [0, s * 0.6, 0.12, 0.0075, 0.0085], [0, s * 0.628, 0.172, 0.0105, 0.0125], [0, s * 0.612, 0.222, 0.007, 0.0075], [0, s * 0.57, 0.252, 0.0012, 0.0012]], { sisi: 7 }), c.hias, {}, 0.9)),
      ...lilitDahan(0.26, 0.021, 0.024, 0x17171b), ...lilitDahan(0.5, 0.0175, 0.018, 0x17171b),
      ...lilitDahan(0.33, 0.021, 0.0035, c.hias, { logam: 0.9 }),
      ...[-1, 1].map((s) => halus(selongsong([[s * 0.012, -0.2, -0.045, 0.0125, 0.0025], [s * 0.019, -0.29, -0.035, 0.0145, 0.002], [s * 0.012, -0.37, -0.05, 0.009, 0.0015]], { sisi: 4, tutup: 'ujung' }), { warna: 0x202027 }, 0.5)),
      logam(putaran([[0, 0], [0.012, 0.004], [0.015, 0.014], [0, 0.02]], 10), c.hias, { putar: [-Math.PI / 2, 0, 0], posisi: [0, 0.03, -0.05] }),
    ];
  }
  // Urat Bangkai: kayu lapuk berlilit urat merah dan ujung tulang.
  const urat = [-1, 1].flatMap((s) => [0, 1].map((k) => {
    const titik = Array.from({ length: 13 }, (_, i): Titik => {
      const t = 0.14 + (i / 12) * 0.72;
      const [y, z] = diDahan(t);
      const a = i * 1.05 + k * Math.PI;
      const r = 0.023 * (1.1 - t * 0.5);
      return [Math.cos(a) * r, s * y, z + Math.sin(a) * r * 0.75];
    });
    return halus(pipa(titik, 0.0038, 26, 4), { warna: k ? c.hias : 0x7a2a22, ragam: 0.15 }, 1.2);
  }));
  return [
    ...dahanBusur(c.logam, 0.026, { ragam: 0.18 }), pegangan, ...urat,
    ...[-1, 1].map((s) => halus(selongsong([[0, s * 0.575, 0.12, 0.012, 0.012], [0, s * 0.63, 0.182, 0.0115, 0.0115], [0, s * 0.665, 0.19, 0.0065, 0.0065], [0, s * 0.69, 0.165, 0.0012, 0.0012]], { sisi: 7, tutup: 'ujung' }), { warna: TULANG }, 0.9)),
    ...lilitDahan(0.14, 0.027, 0.01, 0x7a2a22), ...lilitDahan(0.88, 0.0165, 0.016, 0x7a2a22),
    ...[0.05, 0.075].map((y) => halus(new TorusGeometry(0.0235, 0.0055, 5, 12).rotateX(Math.PI / 2), { warna: 0x7a2a22, skala: [1, 1, 0.8], posisi: [0, y, -0.036] })),
  ];
}

/** Batang kayu berbuku-buku untuk tongkat. */
const batangTongkat = (warna: number, r: number, bengkok: number, o: Partial<Olahan> = {}) => {
  const irisan = Array.from({ length: 15 }, (_, i): Irisan => {
    const t = i / 14;
    const buku = 1 + 0.16 * Math.max(0, Math.sin(t * 21)) ** 3;
    return [Math.sin(t * 7.3) * bengkok, -0.76 + 1.42 * t, Math.cos(t * 5.1) * bengkok * 0.7, r * buku * (0.86 + 0.22 * t), r * buku * (0.86 + 0.22 * t)];
  });
  return halus(selongsong(irisan, { sisi: 8, tutup: 'dua' }), { warna, ragam: 0.14, ...o }, 0.9);
};
const gelang = (y: number, r: number, t: number, warna: number) => logam(putaran([[r * 0.86, y - t], [r * 1.12, y - t * 0.7], [r * 1.12, y + t * 0.7], [r * 0.86, y + t]], 10), warna, {}, 0.7);

function tongkat(c: Corak, id: IdSenjata): BufferGeometry[] {
  const alas = logam(putaran([[0, -0.815], [0.009, -0.8], [0.02, -0.765], [0.022, -0.735], [0.0195, -0.728]], 9), c.logam === 0x4a3222 ? BESI : c.logam, {}, 0.8);
  const pegangan = lilitan(-0.085, 0.085, 0.0215, c.gagang, 10);
  if (id === 'tongkatBara') {
    // Akar hangus yang mencengkeram bara. Retakannya masih menyala.
    const jari = Array.from({ length: 5 }, (_, i) => {
      const s = (i / 5) * Math.PI * 2;
      const di = (r: number, y: number): [number, number, number] => [Math.cos(s) * r, y, Math.sin(s) * r];
      return halus(selongsong([[...di(0.012, 0.6), 0.013, 0.013], [...di(0.05, 0.66), 0.0125, 0.0125], [...di(0.078, 0.74), 0.0095, 0.0095], [...di(0.066, 0.83), 0.006, 0.006], [...di(0.034, 0.9), 0.0012, 0.0012]] as Irisan[], { sisi: 6, tutup: 'ujung' }), { warna: c.logam, ragam: 0.2 }, 0.9);
    });
    const retak = [0, 1, 2].map((k) => halus(pipa(Array.from({ length: 6 }, (_, i): Titik => [Math.cos(i * 0.9 + k * 2.1) * 0.0225, 0.18 + k * 0.03 + i * 0.075, Math.sin(i * 0.9 + k * 2.1) * 0.0225]), 0.0032, 12, 4), { warna: c.hias, pijar: 0.9 }));
    return [batangTongkat(c.logam, 0.0215, 0.011, { ragam: 0.24 }), alas, pegangan, ...jari, ...retak,
      halus(new IcosahedronGeometry(0.052, 1), { warna: c.hias, goyang: 0.008, ragam: 0.5, pijar: 0.8, posisi: [0, 0.755, 0] }, 0.4), ...[0, 1, 2, 3].map((i) => halus(new IcosahedronGeometry(0.012, 0), { warna: 0x2a1a12, goyang: 0.003, posisi: [Math.cos(i * 1.7) * 0.047, 0.74 + (i % 3) * 0.02, Math.sin(i * 1.7) * 0.047] })),
      gelang(0.59, 0.026, 0.012, BESI), gelang(-0.11, 0.0235, 0.008, BESI), gelang(0.11, 0.0235, 0.008, BESI)];
  }
  if (id === 'tongkatBadai') {
    // Batang baja berlilit kawat tembaga, dengan tiga cakar yang mengurung kristal petir.
    const cakar = [0, 1, 2].map((i) => {
      const s = (i / 3) * Math.PI * 2 + 0.5;
      const di = (r: number, y: number): [number, number, number] => [Math.cos(s) * r, y, Math.sin(s) * r];
      return logam(selongsong([[...di(0.02, 0.6), 0.0115, 0.0115], [...di(0.062, 0.66), 0.011, 0.0085], [...di(0.082, 0.76), 0.0085, 0.0065], [...di(0.062, 0.88), 0.005, 0.0045], [...di(0.034, 0.975), 0.001, 0.001]] as Irisan[], { sisi: 6, tutup: 'ujung' }), c.logam, {}, 0.8);
    });
    const kawat = pipa(Array.from({ length: 49 }, (_, i): Titik => [Math.cos(i * 0.785) * 0.0245, 0.3 + i * 0.0053, Math.sin(i * 0.785) * 0.0245]), 0.0033, 96, 4);
    return [batangTongkat(c.gagang, 0.019, 0.001, { logam: 0.75, ragam: 0.05 }), alas, pegangan, ...cakar, logam(kawat, 0xb0683a, {}, 1.2),
      halus(new OctahedronGeometry(0.046, 0), { warna: c.hias, ragam: 0.3, pijar: 0.55, skala: [0.78, 1.65, 0.78], posisi: [0, 0.775, 0] }, 0.2), ...[0, 1, 2].map((i) => halus(new OctahedronGeometry(0.014, 0), { warna: c.hias, pijar: 0.5, skala: [0.7, 1.5, 0.7], posisi: [Math.cos(i * 2.1 + 1.5) * 0.052, 0.69 + i * 0.02, Math.sin(i * 2.1 + 1.5) * 0.052] }, 0.2)),
      logam(putaran([[0.018, 0.555], [0.034, 0.565], [0.03, 0.59], [0.036, 0.61], [0.016, 0.625]], 12), c.logam, {}, 0.7), gelang(0.285, 0.023, 0.009, 0xb0683a), gelang(-0.11, 0.0225, 0.007, c.logam), gelang(0.11, 0.0225, 0.007, c.logam)];
  }
  if (id === 'tongkatNaskah') {
    // Gulungan perkamen di puncak, lembar bersegel lilin merah, dan pena bulu.
    const lembar = [[-0.082, 0.24, 0.05], [0.085, 0.19, -0.04], [0.02, 0.28, 0.02]].map(([x, p, z], i) => halus(selongsong([[x!, 0.665, z!, 0.03, 0.0014], [x! + 0.006, 0.665 - p! * 0.5, z! + 0.012, 0.031, 0.0014], [x! - 0.004, 0.665 - p!, z! - 0.006 + i * 0.006, 0.027, 0.0014]], { sisi: 4, tutup: 'ujung' }), { warna: PERKAMEN, ragam: 0.1 }, 0.5));
    return [batangTongkat(c.gagang, 0.02, 0.006), alas, pegangan,
      halus(new CylinderGeometry(0.03, 0.03, 0.24, 12), { warna: c.hias, putar: [0, 0, Math.PI / 2], posisi: [0, 0.7, 0] }, 0.6), halus(new TorusGeometry(0.018, 0.007, 5, 12, 5.2), { warna: 0xb8a070, putar: [0, Math.PI / 2, 0], posisi: [0.122, 0.7, 0] }),
      ...[-1, 1].flatMap((s) => [logam(putaran([[0, 0], [0.012, 0.004], [0.014, 0.02], [0.034, 0.026], [0.036, 0.038], [0.02, 0.042]], 12), c.logam, { putar: [0, 0, s * Math.PI / 2], posisi: [s * 0.166, 0.7, 0] }, 0.7), logam(new TorusGeometry(0.031, 0.0035, 5, 14).rotateY(Math.PI / 2), c.logam, { posisi: [s * 0.066, 0.7, 0] })]),
      ...lembar, ...[[-0.084, 0.455, 0.05], [0.084, 0.505, -0.04]].map(([x, y, z]) => halus(putaran([[0, 0], [0.017, 0.001], [0.0155, 0.006], [0, 0.007]], 9), { warna: 0x9a2418, goyang: 0.0015, putar: [Math.PI / 2, 0, 0], posisi: [x!, y!, z!] })),
      logam(putaran([[0.018, 0.6], [0.028, 0.61], [0.026, 0.64], [0.034, 0.665], [0, 0.672]], 12), c.logam, {}, 0.7), logam(putaran([[0.02, 0.735], [0.024, 0.745], [0.012, 0.765], [0.016, 0.785], [0, 0.81]], 10), c.logam, {}, 0.8),
      halus(selongsong([[0.03, 0.72, 0.03, 0.003, 0.002], [0.055, 0.8, 0.045, 0.017, 0.002], [0.09, 0.9, 0.055, 0.013, 0.0018], [0.115, 0.96, 0.058, 0.001, 0.001]], { sisi: 6, tutup: 'ujung' }), { warna: 0xe6e0d0 }, 0.6), gelang(-0.11, 0.0225, 0.007, c.logam), gelang(0.11, 0.0225, 0.007, c.logam)];
  }
  // Tongkat Perjanjian: dua cincin yang saling mengunci di sekitar batu janji.
  return [batangTongkat(c.gagang, 0.02, 0.005), alas, pegangan,
    logam(new TorusGeometry(0.115, 0.0115, 8, 30), c.logam, { posisi: [0, 0.77, 0] }, 1.2), logam(new TorusGeometry(0.082, 0.0085, 7, 26), c.logam, { putar: [0.35, 1.05, 0], posisi: [0, 0.77, 0] }, 1.2),
    ...Array.from({ length: 12 }, (_, i) => logam(new BoxGeometry(0.0035, 0.013, 0.026), 0x6a5f44, { putar: [0, 0, (i / 12) * Math.PI * 2 - Math.PI / 2], posisi: [Math.cos((i / 12) * Math.PI * 2) * 0.115, 0.77 + Math.sin((i / 12) * Math.PI * 2) * 0.115, 0] })),
    halus(new IcosahedronGeometry(0.034, 0), { warna: c.hias, ragam: 0.3, pijar: 0.4, skala: [0.85, 1.25, 0.85], posisi: [0, 0.77, 0] }, 0.2),
    logam(putaran([[0.018, 0.59], [0.03, 0.6], [0.026, 0.63], [0.013, 0.652]], 12), c.logam, {}, 0.7),
    ...[-1, 1].flatMap((s) => [...rantai([s * 0.108, 0.725, 0], 3, 0.0085, c.logam), halus(new OctahedronGeometry(0.0125, 0), { warna: c.hias, skala: [0.7, 1.6, 0.7], posisi: [s * 0.108, 0.665, 0] }, 0.2)]), gelang(-0.11, 0.0225, 0.007, c.logam), gelang(0.11, 0.0225, 0.007, c.logam)];
}

function palu(c: Corak, id: IdSenjata): BufferGeometry[] {
  const besi = id === 'penyesalan' ? 0x7a7468 : c.logam;
  const g = [
    halus(selongsong([[0, -0.17, 0, 0.019, 0.022], [0, 0.1, 0, 0.0175, 0.0205], [0, 0.44, 0, 0.0185, 0.022], [0, 0.66, 0, 0.018, 0.021]], { sisi: 8 }), { warna: c.gagang, ragam: 0.14 }), lilitan(-0.1, 0.1, 0.0215, 0x4a3222, 12),
    logam(putaran([[0, -0.205], [0.016, -0.2], [0.027, -0.182], [0.025, -0.165], [0.018, -0.158]], 9), besi, {}, 0.8), logam(selongsong([[0, 0.4, 0, 0.022, 0.026], [0, 0.41, 0, 0.026, 0.031], [0, 0.49, 0, 0.027, 0.032], [0, 0.5, 0, 0.022, 0.026]], { sisi: 8 }), besi, {}, 0.7),
    // Kepala palu: muka pukul bersudut, pinggang ramping, dan pelat pengikat.
    logam(selongsong([[0, 0.58, -0.165, 0.062, 0.068], [0, 0.58, -0.155, 0.071, 0.078], [0, 0.58, -0.105, 0.071, 0.078], [0, 0.58, -0.085, 0.05, 0.056], [0, 0.58, 0.06, 0.046, 0.052]], { sisi: 8, kotak: 0.55, tutup: 'dua' }), besi, { ragam: 0.1 }, 0.6),
    logam(new BoxGeometry(0.108, 0.13, 0.075), besi, { posisi: [0, 0.58, -0.005] }), ...paku([-1, 1].flatMap((s) => [-0.04, 0.04].map((y): Titik => [s * 0.055, 0.58 + y, -0.005])), 0.0095, c.hias), logam(new BoxGeometry(0.03, 0.03, 0.05), c.hias, { posisi: [0, 0.665, -0.005] }),
  ];
  if (id === 'dindingDuri') g.push(...[-0.038, 0, 0.038].map((x, i) => logam(new ConeGeometry(0.02, 0.13 + (i % 2) * 0.05, 6), c.hias, { logam: 0.5, putar: [Math.PI / 2, 0, 0], posisi: [x, 0.58 + (i - 1) * 0.022, 0.12 + (i % 2) * 0.025] }, 1)));
  else if (id === 'penyesalan') g.push(logam(selongsong([[0, 0.58, 0.05, 0.045, 0.05], [0, 0.6, 0.12, 0.03, 0.034], [0, 0.565, 0.2, 0.013, 0.015], [0, 0.515, 0.255, 0.0015, 0.0015]], { sisi: 7, tutup: 'ujung' }), besi, {}, 0.8), ...rantai([0.045, 0.5, 0], 5, 0.0125, BESI));
  else g.push(logam(selongsong([[0, 0.58, 0.05, 0.05, 0.056], [0, 0.58, 0.085, 0.071, 0.078], [0, 0.58, 0.135, 0.071, 0.078], [0, 0.58, 0.145, 0.062, 0.068]], { sisi: 8, kotak: 0.55, tutup: 'ujung' }), besi, { ragam: 0.1 }, 0.6));
  return g;
}

/** Bidang perisai yang melengkung. `tepi(t)` memberi setengah lebarnya dari bawah ke atas. Hanya satu mukanya yang dibuat, karena yang lain tertutup. */
function bidangPerisai(bawah: number, atas: number, tepi: (t: number) => number, cembung: number, tebal: number, sisi: 'depan' | 'belakang'): BufferGeometry {
  const [baris, kolom] = [10, 8];
  const muka = (i: number, j: number, belakang: boolean): Vector3 => {
    const t = i / baris;
    const l = Math.max(0.004, tepi(t));
    const u = (j / kolom) * 2 - 1;
    return new Vector3(u * l, bawah + (atas - bawah) * t, -cembung * (1 - u * u * (l / 0.3) ** 2) - (belakang ? 0 : tebal));
  };
  const titik: Vector3[] = [];
  const petak = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => titik.push(a, b, c, b, d, c);
  for (let i = 0; i < baris; i++) {
    for (let j = 0; j < kolom; j++) {
      if (sisi === 'depan') petak(muka(i, j + 1, false), muka(i, j, false), muka(i + 1, j + 1, false), muka(i + 1, j, false));
      else petak(muka(i, j, true), muka(i, j + 1, true), muka(i + 1, j, true), muka(i + 1, j + 1, true));
    }
    petak(muka(i, 0, false), muka(i, 0, true), muka(i + 1, 0, false), muka(i + 1, 0, true));
    petak(muka(i, kolom, true), muka(i, kolom, false), muka(i + 1, kolom, true), muka(i + 1, kolom, false));
  }
  for (let j = 0; j < kolom; j++) petak(muka(baris, j + 1, false), muka(baris, j, false), muka(baris, j + 1, true), muka(baris, j, true));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(titik.flatMap((v) => v.toArray())), 3));
  return g;
}
const TEPI_LAYANG = (t: number) => (t < 0.45 ? 0.27 * Math.sin((t / 0.45) * Math.PI / 2) ** 0.8 : 0.27 + 0.012 * Math.sin(((t - 0.45) / 0.55) * Math.PI));

/** Perisai menghadap -z. */
export function perisai(c: Corak, id: IdSenjata): BufferGeometry[] {
  const [bawah, atas, cembung] = [-0.56, 0.37, 0.07];
  const z = (x: number) => -cembung * (1 - (x / 0.3) ** 2) - 0.018;
  /** Bingkai yang mengikuti tepi perisai. */
  const bingkai = (warna: number, r: number) => {
    const sisi = Array.from({ length: 11 }, (_, i) => i / 10);
    const titik = [...sisi.map((t): Titik => [-TEPI_LAYANG(t), bawah + (atas - bawah) * t, z(TEPI_LAYANG(t)) + 0.008]), ...[...sisi].reverse().map((t): Titik => [TEPI_LAYANG(t), bawah + (atas - bawah) * t, z(TEPI_LAYANG(t)) + 0.008])];
    return logam(new TubeGeometry(new CatmullRomCurve3(titik.map((p) => new Vector3(...p)), true, 'catmullrom', 0.15), 38, r, 5, true), warna, {}, 1);
  };
  const pegangan = [halus(bidangPerisai(bawah + 0.012, atas - 0.01, (t) => TEPI_LAYANG(t) * 0.965, cembung, 0.004, 'belakang').translate(0, 0, 0.0055), { warna: 0x4a3422, ragam: 0.16 }, 0.4), ...[0.2, -0.24].map((y) => halus(pipa([-0.23, -0.12, 0, 0.12, 0.23].map((x): Titik => [x, y, z(x) + 0.03]), 0.013, 10, 5), { warna: 0x35251a })),
    // Sela papan, bantalan kulit di balik kepalan, dan besi penguatnya.
    ...[-0.17, -0.085, 0.085, 0.17].map((x) => halus(new BoxGeometry(0.0045, 0.74 - Math.abs(x) * 0.8, 0.004), { warna: 0x1c120b, posisi: [x, -0.02 + Math.abs(x) * 0.35, z(x) + 0.0275] })),
    halus(selongsong([[-0.02, -0.13, z(0) + 0.03, 0.07, 0.008], [-0.02, -0.11, z(0) + 0.034, 0.095, 0.014], [-0.02, 0.13, z(0) + 0.034, 0.095, 0.014], [-0.02, 0.15, z(0) + 0.03, 0.07, 0.008]], { sisi: 10, kotak: 0.6, tutup: 'dua' }), { warna: 0x7a4428, ragam: 0.08 }, 1),
    ...[-0.225, 0.225].flatMap((x) => [logam(new BoxGeometry(0.026, 0.62, 0.007), 0x55524e, { posisi: [x, 0.04, z(x) + 0.029] }), ...[-0.22, -0.03, 0.16, 0.31].map((y) => logam(new IcosahedronGeometry(0.0095, 0), EMAS, { posisi: [x, y, z(x) + 0.034], skala: [1, 1, 0.6] }))]),
    halus(pipa([[-0.02, 0.09, 0.005], [-0.02, 0.07, 0.05], [-0.02, -0.05, 0.05], [-0.02, -0.07, 0.005]], 0.013, 10, 6), { warna: 0x7a4a2c })];
  if (id === 'gerbangBesi') {
    // Gerbang benteng: pelat baja, jeruji, dan gembok di tengahnya.
    return [logam(bidangPerisai(bawah, atas, TEPI_LAYANG, cembung, 0.018, 'depan'), c.logam, { ragam: 0.08 }, 0.5), bingkai(c.hias, 0.0165), ...pegangan,
      ...[-0.18, -0.09, 0, 0.09, 0.18].map((x) => logam(selongsong([[x, x ? -0.28 + Math.abs(x) : -0.46, z(x) - 0.006, 0.0115, 0.0115], [x, 0.3, z(x) - 0.006, 0.0115, 0.0115], [x, 0.335, z(x) - 0.006, 0.002, 0.002]], { sisi: 6 }), c.hias, {}, 0.9)),
      ...[-0.16, 0.16].map((y) => logam(pipa([-0.25, -0.12, 0, 0.12, 0.25].map((x): Titik => [x, y, z(x) - 0.016]), 0.011, 12, 6), c.hias)), ...paku([-0.16, 0.16].flatMap((y) => [-0.18, -0.09, 0.09, 0.18].map((x): Titik => [x, y, z(x) - 0.028])), 0.0125, 0x8a8c90),
      logam(new BoxGeometry(0.1, 0.105, 0.035), 0x7a6236, { posisi: [0, -0.01, z(0) - 0.024] }), logam(new TorusGeometry(0.034, 0.0085, 6, 14, Math.PI), 0x8a8c90, { posisi: [0, 0.042, z(0) - 0.024] }), halus(new CylinderGeometry(0.0095, 0.0095, 0.006, 8), { warna: 0x0a0806, putar: [Math.PI / 2, 0, 0], posisi: [0, -0.002, z(0) - 0.043] }), halus(new BoxGeometry(0.008, 0.026, 0.006), { warna: 0x0a0806, posisi: [0, -0.02, z(0) - 0.043] })];
  }
  if (id === 'penyesalan') {
    // Papan kayu tua dengan wajah logam yang menangis.
    const wajah = z(0) - 0.012;
    return [halus(bidangPerisai(bawah, atas, TEPI_LAYANG, cembung, 0.018, 'depan'), { warna: c.logam, ragam: 0.22 }, 0.4), bingkai(c.hias, 0.014), ...pegangan,
      ...[-0.17, -0.06, 0.06, 0.17].map((x) => halus(new BoxGeometry(0.004, 0.66, 0.005), { warna: 0x24170d, posisi: [x, 0, z(x) - 0.001] })), ...paku([-1, 1].flatMap((s) => [-0.28, -0.08, 0.12, 0.3].map((y): Titik => [s * 0.225, y, z(0.225) - 0.01])), 0.012, c.hias),
      logam(selongsong([[0, -0.13, wajah, 0.03, 0.02], [0, -0.09, wajah - 0.012, 0.062, 0.034], [0, 0, wajah - 0.014, 0.09, 0.046], [0, 0.09, wajah - 0.012, 0.088, 0.042], [0, 0.145, wajah, 0.05, 0.022]], { sisi: 12, tutup: 'dua' }), c.hias, {}, 1.1),
      logam(selongsong([[0, 0.055, wajah - 0.05, 0.008, 0.008], [0, 0.01, wajah - 0.063, 0.0125, 0.012], [0, -0.012, wajah - 0.056, 0.0135, 0.008]], { sisi: 6, tutup: 'dua' }), c.hias), logam(pipa([[-0.03, -0.055, wajah - 0.05], [0, -0.046, wajah - 0.056], [0.03, -0.055, wajah - 0.05]], 0.005, 8, 5), 0x5a4018),
      ...[-1, 1].flatMap((s) => [halus(new SphereGeometry(0.0165, 8, 6), { warna: 0x0a0705, skala: [1.25, 0.62, 0.6], posisi: [s * 0.037, 0.034, wajah - 0.047] }), logam(pipa([[s * 0.016, 0.052, wajah - 0.055], [s * 0.038, 0.062, wajah - 0.054], [s * 0.066, 0.045, wajah - 0.044]], 0.0052, 8, 5), c.hias),
        logam(selongsong([[s * 0.037, 0.026, wajah - 0.049, 0.003, 0.003], [s * 0.039, -0.06, wajah - 0.045, 0.0042, 0.004], [s * 0.041, -0.15, z(0.04) - 0.012, 0.0085, 0.007], [s * 0.041, -0.165, z(0.04) - 0.01, 0.002, 0.002]], { sisi: 5 }), 0x9ab0c0)])];
  }
  // Dinding Duri: baja gelap yang ditumbuhi duri tulang dan sulur besi.
  const duri = [[0, 0.02, 0.15], [-0.15, 0.2, 0.1], [0.15, 0.2, 0.1], [-0.13, -0.15, 0.1], [0.13, -0.15, 0.1], [0, 0.25, 0.085], [0, -0.32, 0.11], [-0.2, 0.03, 0.08], [0.2, 0.03, 0.08]] as const;
  return [logam(bidangPerisai(bawah, atas, TEPI_LAYANG, cembung, 0.018, 'depan'), c.logam, { ragam: 0.12 }, 0.5), bingkai(0x3a3630, 0.0155), ...pegangan,
    ...duri.flatMap(([x, y, p]) => [halus(selongsong([[x, y, z(x) + 0.004, 0.0225, 0.0225], [x, y, z(x) - p * 0.35, 0.014, 0.014], [x, y + p * 0.06, z(x) - p, 0.0012, 0.0012]], { sisi: 7, acuan: [0, 1, 0], tutup: 'ujung' }), { warna: c.hias }, 0.9), logam(new TorusGeometry(0.0245, 0.0062, 4, 9), 0x3a3630, { posisi: [x, y, z(x) - 0.004] })]),
    ...[0, 1].map((k) => logam(pipa(Array.from({ length: 9 }, (_, i): Titik => { const t = i / 8; const x = (k ? 1 : -1) * Math.sin(t * 6.2) * 0.17; return [x, -0.42 + t * 0.72, z(x) - 0.007]; }), 0.0062, 28, 5), 0x3a3630, {}, 1.2)), ...[-1, 1].flatMap((s) => [-0.1, 0.12, 0.3].map((y) => logam(new ConeGeometry(0.0115, 0.075, 5), 0x3a3630, { putar: [0, 0, -s * 1.35], posisi: [s * 0.3, y, z(0.27)] })))];
}

/** Buku terbuka menghadap pemegangnya di +z. */
function buku(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g: BufferGeometry[] = [halus(new CylinderGeometry(0.017, 0.017, 0.305, 8, 1, false, 0, Math.PI * 2), { warna: c.gagang, skala: [1.5, 1, 0.7], posisi: [0, 0, 0.008] })];
  /** Lengkung halaman dari punggung ke tepi luar. */
  const lengkung = (u: number, lapis: number) => 0.024 + lapis * (0.026 * Math.sin(Math.min(1, u * 1.35) * Math.PI) * (1 - u * 0.35) + 0.012) - u * 0.004;
  for (const s of [-1, 1]) {
    // Sampul kulit bertepi logam.
    g.push(halus(new BoxGeometry(0.222, 0.312, 0.01, 4, 4, 1), { warna: c.logam, ragam: 0.1, posisi: [s * 0.117, 0, 0.012] }));
    const irisan = Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      return { y: 0.006 + u * 0.2, bentuk: [[-0.143, 0.018], [-0.143, lengkung(u, 1)], [-0.05, lengkung(u, 1)], [0.05, lengkung(u, 1)], [0.143, lengkung(u, 1)], [0.143, 0.018]] as const };
    });
    const halaman = halus(kulitProfil(irisan), { warna: PERKAMEN, ragam: 0.05 }, 0.8);
    // Profilnya dibuat tegak, lalu direbahkan ke samping. Garis lembarannya terlihat di tepi luar.
    const p = halaman.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, s * p.getY(i), p.getX(i) * (s > 0 ? -1 : 1), p.getZ(i));
    halaman.computeVertexNormals();
    g.push(warnaiTitik(haluskan(halaman, 0.8), (t, w) => {
      if (Math.abs(t.x) > 0.2 || Math.abs(t.y) > 0.142) w.multiplyScalar(0.62 + 0.3 * Math.abs(Math.sin(t.z * 900)));
      else if (Math.abs(t.x) < 0.03) w.multiplyScalar(0.62);
    }));
    g.push(halus(new BoxGeometry(0.004, 0.286, 0.016), { warna: 0xa8946a, posisi: [s * 0.207, 0, 0.026] }));
    const tinta = id === 'kitabLuka' ? c.hias : id === 'kitabRatapan' ? 0x3a3a6a : 0x4a3a28;
    const di = (u: number) => lengkung(u, 1) + 0.0012;
    for (let i = 0; i < 9; i++) {
      const y = 0.1 - i * 0.0245;
      if (s < 0 && i > 2 && i < 7) continue;
      const [a, b] = [0.26, 0.86 - ((i * 7) % 4) * 0.06];
      g.push(halus(new BoxGeometry((b - a) * 0.2, 0.0062, 0.0012), { warna: tinta, putar: [0, 0, 0], posisi: [s * (0.006 + ((a + b) / 2) * 0.2), y, di((a + b) / 2) + 0.0005] }));
    }
    // Gambar di halaman kiri dan huruf besar di halaman kanan.
    if (s < 0) g.push(halus(new TorusGeometry(0.026, 0.0024, 4, 20), { warna: tinta, posisi: [-0.118, -0.028, di(0.56) + 0.001] }), halus(new OctahedronGeometry(0.0125, 0), { warna: c.hias, skala: [1, 1.5, 0.12], posisi: [-0.118, -0.028, di(0.56) + 0.001] }));
    else g.push(halus(new BoxGeometry(0.021, 0.026, 0.0014), { warna: c.hias, posisi: [0.041, 0.106, di(0.18) + 0.0012] }));
    for (const y of [-1, 1]) g.push(logam(new BoxGeometry(0.036, 0.036, 0.017), id === 'kitabRatapan' ? 0xa4a8b4 : EMAS, { posisi: [s * 0.213, y * 0.141, 0.013] }));
    g.push(logam(new BoxGeometry(0.016, 0.05, 0.015), id === 'kitabRatapan' ? 0xa4a8b4 : EMAS, { posisi: [s * 0.228, 0, 0.013] }));
  }
  // Pita pembatas yang menjuntai.
  g.push(halus(selongsong([[0.012, 0.145, 0.045, 0.006, 0.0008], [0.018, 0, 0.049, 0.006, 0.0008], [0.02, -0.15, 0.046, 0.006, 0.0008], [0.028, -0.23, 0.03, 0.006, 0.0008], [0.024, -0.26, 0.026, 0.0005, 0.0005]], { sisi: 4 }), { warna: id === 'kitabLuka' ? 0x4a0f0a : 0x8f2f24 }));
  if (id === 'kitabLuka') for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.push(halus(new CylinderGeometry(0.0028, 0.0028, 0.034, 5), { warna: 0x1a0c08, putar: [0, 0, 1.25 * s], posisi: [s * 0.03, -0.12 + i * 0.04, 0.0045] }));
  if (id === 'kitabLilin') g.push(halus(putaran([[0, 0.31], [0.0125, 0.305], [0.014, 0.25], [0.016, 0.19], [0.024, 0.168], [0.021, 0.152], [0, 0.15]], 9), { warna: LILIN, goyang: 0.0012, posisi: [0, 0, 0.012] }, 0.9), halus(putaran([[0, 0.315], [0.0055, 0.323], [0.0072, 0.337], [0.0035, 0.357], [0, 0.375]], 8), { warna: 0xffc860, pijar: 2, posisi: [0, 0, 0.012] }), ...[0, 1, 2].map((i) => halus(new CylinderGeometry(0.0028, 0.004, 0.035 + i * 0.012, 5), { warna: 0xf0e4c0, posisi: [Math.cos(i * 2.2) * 0.0145, 0.25 - i * 0.008, 0.012 + Math.sin(i * 2.2) * 0.0145] })));
  if (id === 'kitabRatapan') g.push(...[-1, 1].flatMap((s) => [bola(0.0085, [s * 0.225, -0.175, 0.012], c.hias, { skala: [0.8, 1.7, 0.8], logam: 0.3 }), ...rantai([s * 0.225, -0.15, 0.012], 2, 0.006, 0xa4a8b4)]));
  return g;
}

/** Bell tree: tongkat dengan deretan genta yang makin kecil ke atas. */
function lonceng(c: Corak, id: IdSenjata): BufferGeometry[] {
  const g = [
    halus(selongsong([[0, -0.225, 0, 0.0185, 0.0185], [0, 0, 0, 0.0165, 0.0165], [0, 0.4, 0, 0.0135, 0.0135], [0, 0.735, 0, 0.0095, 0.0095]], { sisi: 8 }), { warna: c.gagang, ragam: 0.14 }), lilitan(-0.095, 0.09, 0.0195, c.gagang, 11),
    logam(putaran([[0, -0.27], [0.012, -0.262], [0.024, -0.24], [0.02, -0.22], [0.0165, -0.214]], 9), c.logam, {}, 0.8),
  ];
  const bisu = id === 'pohonBisu';
  for (let i = 0; i < 7; i++) {
    const r = 0.079 - i * 0.0075;
    const y = 0.135 + i * 0.083;
    const t = r * 1.02;
    // Genta: bahu membulat, pinggang, lalu bibir yang melebar.
    g.push(logam(putaran([[0.014, y + t], [r * 0.4, y + t * 0.96], [r * 0.56, y + t * 0.78], [r * 0.62, y + t * 0.42], [r * 0.78, y + t * 0.14], [r * 1.02, y], [r * 0.98, y - 0.005], [r * 0.56, y + t * 0.36], [r * 0.4, y + t * 0.8]], 11), i % 2 ? c.hias : c.logam, { ragam: 0.05 }, 0.7),
      logam(new TorusGeometry(r * 0.71, 0.0026, 3, 11).rotateX(Math.PI / 2), i % 2 ? c.logam : c.hias, { posisi: [0, y + t * 0.24, 0] }), logam(new IcosahedronGeometry(r * 0.17, 1), 0x6a6258, { posisi: [r * 0.3, y - 0.004, 0] }));
    if (bisu && i % 2 === 0) g.push(halus(selongsong([-0.02, -0.006, 0.006, 0.02].map((k, n): Irisan => [0, y + t * 0.5 + k, 0, r * (0.68 + (n % 2) * 0.05), r * (0.68 + (n % 2) * 0.05)]), { sisi: 10 }), { warna: 0x4a4038, ragam: 0.2 }, 0.9), halus(selongsong([[r * 0.68, y + t * 0.5, 0, 0.011, 0.002], [r * 0.86, y + t * 0.1, 0.01, 0.012, 0.0018], [r * 0.8, y - 0.07, 0.004, 0.006, 0.001]], { sisi: 4 }), { warna: 0x4a4038 }));
  }
  if (id === 'pohonFajar') g.push(logam(putaran([[0, -0.007], [0.034, -0.005], [0.036, 0], [0.034, 0.005], [0, 0.007]], 18), c.hias, { putar: [Math.PI / 2, 0, 0], posisi: [0, 0.79, 0] }), ...Array.from({ length: 12 }, (_, i) => { const s = (i / 12) * Math.PI * 2; const p = i % 2 ? 0.05 : 0.076; return logam(new ConeGeometry(0.0078, p, 4), c.logam, { skala: [1, 1, 0.5], putar: [0, 0, s - Math.PI / 2], posisi: [Math.cos(s) * (0.036 + p / 2), 0.79 + Math.sin(s) * (0.036 + p / 2), 0] }); }));
  else if (bisu) g.push(logam(new TorusGeometry(0.038, 0.0082, 7, 20), c.logam, { posisi: [0, 0.775, 0] }), halus(new BoxGeometry(0.085, 0.012, 0.02), { warna: 0x4a4038, putar: [0, 0, 0.7], posisi: [0, 0.775, 0] }), halus(new BoxGeometry(0.085, 0.012, 0.02), { warna: 0x4a4038, putar: [0, 0, -0.7], posisi: [0, 0.775, 0] }));
  else g.push(logam(new TorusGeometry(0.036, 0.006, 6, 20), c.logam, { posisi: [0, 0.775, 0] }), bola(0.016, [0, 0.775, 0], 0x6a8ab0, { logam: 0.3, skala: [0.8, 1.35, 0.8] }), ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => logam(selongsong([[s * 0.03, 0.75 + i * 0.024, 0, 0.0035, 0.0035], [s * (0.072 + i * 0.008), 0.768 + i * 0.03, 0, 0.0145, 0.0025], [s * (0.115 + i * 0.004), 0.728 + i * 0.03, 0, 0.0008, 0.0008]], { sisi: 6, acuan: [0, 1, 0], tutup: 'ujung' }), c.hias, {}, 0.8))));
  return g;
}

export const BENTUK_SENJATA: Record<JenisSenjata, (c: Corak, id: IdSenjata) => BufferGeometry[]> = {
  pedang, busur, mage: tongkat, scholar: tongkat, perisai: palu, buku, lonceng,
};

/** Anak panah menghadap -z dengan titik tengah di nol. */
export function anakPanah(): BufferGeometry[] {
  return [
    halus(new CylinderGeometry(0.0052, 0.0052, 0.7, 7).rotateX(Math.PI / 2), { warna: 0x7a6242 }),
    logam(selongsong([[0, 0, -0.345, 0.007, 0.007], [0, 0, -0.352, 0.0185, 0.0035], [0, 0, -0.39, 0.0115, 0.003], [0, 0, -0.43, 0.0006, 0.0006]], { sisi: 6, tutup: 'dua' }), 0xa8a89e, {}, 0.5),
    halus(selongsong([[0, 0, -0.32, 0.0068, 0.0068], [0, 0, -0.345, 0.0076, 0.0076]], { sisi: 6 }), { warna: 0x5a2a20 }),
    ...[0, 1, 2].map((i) => halus(new BoxGeometry(0.0225, 0.0016, 0.095, 1, 1, 3), { warna: i ? 0xb8ad94 : 0x8f2f24, posisi: [0.0145, 0, 0.275] }).rotateZ((i / 3) * Math.PI * 2 + Math.PI / 2)),
  ];
}
