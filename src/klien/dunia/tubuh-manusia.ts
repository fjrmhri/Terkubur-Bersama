import { BoxGeometry, BufferAttribute, BufferGeometry, IcosahedronGeometry, Matrix4, MeshLambertMaterial, TorusGeometry, Vector3 } from 'three';
import type { JenisSenjata } from '../../data/senjata';
import { olah, warnaiTitik, type Olahan } from './bentuk';
import { beriPermukaan } from './permukaan';

/** Kulit, kain, dan sarung kulit di badan pemain. Sisinya halus, tidak seperti batu dan kayu. */
export const BAHAN_TUBUH = beriPermukaan(new MeshLambertMaterial({ vertexColors: true }), 3.4, false, 0, 0.22);

export const WARNA_TUBUH = { kulit: 0xa88568, kuku: 0xc9ab90, baju: 0x4a4036, mantel: 0x322c27, celana: 0x2f2a26, sabuk: 0x4e3826, bot: 0x3a2b1f, logam: 0x8b7a55 };

/** 0 untuk yang jauh, 1 untuk teman di dekat, dan 2 untuk tangan sendiri. */
export type Rinci = 0 | 1 | 2;

/** Irisan melintang: letak tengahnya, setengah lebar, dan setengah tebal, dalam meter. */
export type Irisan = readonly [x: number, y: number, z: number, lebar: number, tebal?: number];

interface Bentuk {
  sisi: number;
  /** Arah lebarnya. */
  acuan?: readonly [number, number, number];
  tutup?: 'awal' | 'ujung' | 'dua';
  /** Pengali jari-jari, untuk lipatan kain. */
  lipat?: (irisan: number, sudut: number) => number;
  /** Di bawah satu membuat irisannya lebih persegi. */
  kotak?: number;
  /** Hanya sebagian keliling, dalam radian. */
  busur?: readonly [number, number];
  /** Terlihat dari dalam juga. */
  dalam?: boolean;
  /** Arah panjangnya, untuk irisan yang berbalik arah seperti lipatan tepi. */
  sumbu?: readonly [number, number, number];
}

/** Kulit yang membungkus deretan irisan. Lebarnya di sudut nol, dan tebalnya di sudut seperempat putaran. */
export function selongsong(irisan: readonly Irisan[], b: Bentuk): BufferGeometry {
  const pusat = irisan.map(([x, y, z]) => new Vector3(x, y, z));
  const acuan = new Vector3(...(b.acuan ?? [1, 0, 0]));
  const banyak = b.sisi + (b.busur ? 1 : 0);
  const pangkat = (n: number) => Math.sign(n) * Math.abs(n) ** (b.kotak ?? 1);
  const cincin = irisan.map(([, , , lebar, tebal = lebar], i) => {
    const arah = (b.sumbu ? new Vector3(...b.sumbu) : pusat[Math.min(i + 1, pusat.length - 1)]!.clone().sub(pusat[Math.max(i - 1, 0)]!)).normalize();
    const u = acuan.clone().addScaledVector(arah, -acuan.dot(arah)).normalize();
    const v = arah.clone().cross(u);
    return Array.from({ length: banyak }, (_, j) => {
      const s = b.busur ? b.busur[0] + ((b.busur[1] - b.busur[0]) * j) / b.sisi : (j / b.sisi) * Math.PI * 2;
      const r = b.lipat?.(i, s) ?? 1;
      return pusat[i]!.clone().addScaledVector(u, pangkat(Math.cos(s)) * lebar * r).addScaledVector(v, pangkat(Math.sin(s)) * tebal * r);
    });
  });
  const titik: Vector3[] = [];
  for (let i = 1; i < cincin.length; i++) for (let j = 0; j < b.sisi; j++) {
    const k = b.busur ? j + 1 : (j + 1) % b.sisi;
    const [p, q, r, s] = [cincin[i - 1]![j]!, cincin[i - 1]![k]!, cincin[i]![j]!, cincin[i]![k]!];
    titik.push(p, q, r, q, s, r);
  }
  const tutup = (c: Vector3[], p: Vector3, balik: boolean) => c.forEach((t, j) => titik.push(...(balik ? [c[(j + 1) % c.length]!, t, p] : [t, c[(j + 1) % c.length]!, p])));
  if (b.tutup === 'awal' || b.tutup === 'dua') tutup(cincin[0]!, pusat[0]!, true);
  if (b.tutup === 'ujung' || b.tutup === 'dua') tutup(cincin.at(-1)!, pusat.at(-1)!, false);
  if (b.dalam) titik.push(...[...titik].reverse());
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(titik.flatMap((t) => t.toArray())), 3));
  return g;
}

/** Meratakan arah hadap di sisi yang landai. Sudut yang lebih tajam dari `batas` tetap terlihat. */
export function haluskan(g: BufferGeometry, batas = 0.95): BufferGeometry {
  const [p, n] = [g.getAttribute('position') as BufferAttribute, g.getAttribute('normal') as BufferAttribute];
  const kunci = (i: number) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const temu = new Map<string, Vector3[]>();
  for (let i = 0; i < p.count; i++) {
    const daftar = temu.get(kunci(i)) ?? [];
    daftar.push(new Vector3().fromBufferAttribute(n, i));
    temu.set(kunci(i), daftar);
  }
  const [hasil, sini, jumlah] = [new Float32Array(p.count * 3), new Vector3(), new Vector3()];
  for (let i = 0; i < p.count; i++) {
    sini.fromBufferAttribute(n, i);
    jumlah.set(0, 0, 0);
    for (const m of temu.get(kunci(i))!) if (m.dot(sini) > Math.cos(batas)) jumlah.add(m);
    (jumlah.lengthSq() > 1e-8 ? jumlah.normalize() : sini).toArray(hasil, i * 3);
  }
  g.setAttribute('normal', new BufferAttribute(hasil, 3));
  return g;
}

export const halus = (g: BufferGeometry, o: Olahan, batas?: number): BufferGeometry => haluskan(olah(g, { ragam: 0.07, menyatu: true, ...o }), batas);

/** Memindahkan bentuk jadi. Pencerminan membalik urutan titiknya supaya sisinya tetap menghadap keluar. */
export function pindah(g: BufferGeometry, m: Matrix4): BufferGeometry {
  g.applyMatrix4(m);
  if (m.determinant() > 0) return g;
  for (const a of Object.values(g.attributes)) {
    const isi = a.array as Float32Array;
    const n = a.itemSize;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) [isi[i * n + k], isi[(i + 1) * n + k]] = [isi[(i + 1) * n + k]!, isi[i * n + k]!];
  }
  return g;
}

/** Hanya irisan yang menentukan siluetnya, untuk bentuk yang jauh. */
export const pilih = (irisan: readonly Irisan[], ...ke: number[]): Irisan[] => ke.map((i) => irisan[i]!);

/** `kepal` menggenggam gagang, `sangga` menahan buku dari belakang, dan `lemas` tergantung kosong. */
export type SikapTangan = 'kepal' | 'sangga' | 'lemas';

/** Tekukan tiga ruas jari dalam radian, lalu jalur ibu jari. */
const SIKAP_TANGAN: Record<SikapTangan, { tekuk: readonly [number, number, number]; jempol: readonly Irisan[] }> = {
  kepal: { tekuk: [1, 1.42, 0.85], jempol: [[-0.006, 0.02, -0.018, 0.016], [-0.02, 0.041, -0.048, 0.0135], [-0.049, 0.045, -0.076, 0.0118], [-0.067, 0.031, -0.095, 0.0102], [-0.071, 0.021, -0.104, 0.0055]] },
  sangga: { tekuk: [0.08, 0.16, 0.1], jempol: [[-0.006, 0.02, -0.018, 0.016], [-0.036, 0.04, -0.045, 0.0135], [-0.073, 0.036, -0.078, 0.0118], [-0.088, 0.026, -0.108, 0.0102], [-0.088, 0.022, -0.119, 0.0055]] },
  lemas: { tekuk: [0.5, 0.62, 0.4], jempol: [[-0.006, 0.02, -0.018, 0.016], [-0.016, 0.042, -0.046, 0.0135], [-0.032, 0.05, -0.078, 0.0115], [-0.042, 0.049, -0.102, 0.0095], [-0.045, 0.047, -0.11, 0.005]] },
};
/** Pangkal jari, panjang ketiga ruasnya, dan tebalnya: telunjuk, tengah, manis, kelingking. */
const JARI = [
  { y: 0.03, z: -0.09, ruas: [0.044, 0.026, 0.022], tebal: 0.0098 },
  { y: 0.0102, z: -0.095, ruas: [0.049, 0.03, 0.023], tebal: 0.0101 },
  { y: -0.0098, z: -0.091, ruas: [0.045, 0.028, 0.022], tebal: 0.0096 },
  { y: -0.0285, z: -0.082, ruas: [0.035, 0.021, 0.019], tebal: 0.0086 },
] as const;

/** Titik tengah gagang di dalam kepalan, dihitung dari pergelangan. */
export const GENGGAMAN = new Vector3(-0.031, 0.001, -0.086);

/** Letak titik nol senjata dari tengah kepalan. Anak panah lewat di atas kepalannya, bukan menembusnya. */
export const TITIK_SENJATA: Partial<Record<JenisSenjata, Vector3>> = { busur: new Vector3(0, 0.052, 0.028) };

/**
 * Tangan kanan seukuran asli dengan pergelangan di titik nol. Jarinya menghadap -z,
 * ibu jarinya di +y, dan punggung tangannya di +x.
 */
export function tangan(sikap: SikapTangan, tingkat: Rinci): BufferGeometry[] {
  const rinci = tingkat === 2;
  const { tekuk, jempol } = SIKAP_TANGAN[sikap];
  const { kulit, kuku } = WARNA_TUBUH;
  const tegak = [0, 1, 0] as const;
  if (!tingkat) {
    const ujung: Irisan = sikap === 'kepal' ? [-0.034, 0, -0.122, 0.034, 0.016] : [sikap === 'lemas' ? -0.05 : -0.012, 0, -0.17, 0.026, 0.01];
    return [halus(selongsong([[0, 0, 0.02, 0.026, 0.02], [0.002, 0.004, -0.07, 0.043, sikap === 'kepal' ? 0.03 : 0.017], ujung], { sisi: 5, acuan: tegak, tutup: 'ujung' }), { warna: kulit })];
  }
  const g = [
    halus(selongsong([[0, 0, 0.03, 0.026, 0.02], [0, 0, 0, 0.0265, 0.0185], [0.002, 0, -0.03, 0.034, 0.0185], [0.003, 0.001, -0.066, 0.0405, 0.0165], [0, 0.001, -0.092, 0.0395, 0.0125]], { sisi: rinci ? 9 : 7, acuan: tegak, kotak: 0.8, tutup: 'ujung' }), { warna: kulit }),
    halus(selongsong(rinci ? jempol : [jempol[0]!, jempol[2]!, jempol[4]!], { sisi: rinci ? 6 : 4, acuan: tegak, tutup: 'ujung' }), { warna: kulit }),
  ];
  for (const { y, z, ruas, tebal } of JARI) {
    const irisan: Irisan[] = [];
    let [x, dalam, sudut] = [0.001, z as number, 0];
    const maju = (jarak: number) => {
      x -= Math.sin(sudut) * jarak;
      dalam -= Math.cos(sudut) * jarak;
    };
    // Jari yang menekuk saling merapat ke tengah.
    const rapat = (n: number) => y * (1 - n * 0.05 * tekuk[0]);
    irisan.push([x + 0.001, y, dalam + 0.006, tebal * 1.06, tebal * 1.1]);
    tekuk.forEach((t, i) => {
      sudut += t;
      if (rinci) {
        maju(ruas[i]! * 0.5);
        irisan.push([x, rapat(i + 0.5), dalam, tebal * (0.95 - i * 0.07), tebal * (0.9 - i * 0.08)]);
        maju(ruas[i]! * (i === 2 ? 0.36 : 0.5));
      } else maju(ruas[i]!);
      if (i < 2) irisan.push([x, rapat(i + 1), dalam, tebal * (1.04 - i * 0.1), tebal * (1.02 - i * 0.12)]);
    });
    if (rinci) {
      irisan.push([x, rapat(3), dalam, tebal * 0.72, tebal * 0.62]);
      maju(ruas[2] * 0.14);
    }
    irisan.push([x, rapat(3), dalam, tebal * 0.4, tebal * 0.32]);
    g.push(halus(selongsong(irisan, { sisi: rinci ? 6 : 4, acuan: tegak, tutup: 'ujung' }), { warna: kulit }));
    if (rinci) {
      const [cs, sn] = [Math.cos(sudut), Math.sin(sudut)];
      const mundur = ruas[2] * 0.36;
      const luar = tebal * 0.72;
      g.push(halus(new BoxGeometry(0.0022, tebal * 1.25, ruas[2] * 0.52), { warna: kuku, putar: [0, -sudut, 0], posisi: [x + sn * mundur + cs * luar, rapat(3), dalam + cs * mundur - sn * luar] }));
    }
  }
  // Bagian dalam kepalan dan sela jari tidak terkena cahaya. Buku jarinya sedikit kemerahan.
  return g.map((b) => warnaiTitik(b, (p, w) => {
    const terlindung = sikap === 'kepal' ? Math.max(0, 1 - Math.hypot(p.x + 0.031, p.z + 0.086) / 0.034) : 0;
    const buku = Math.max(0, 1 - Math.abs(p.z + 0.092) / 0.016) * (p.x > 0.004 ? 1 : 0);
    w.multiplyScalar(1 - 0.75 * terlindung);
    w.g *= 1 - 0.12 * buku;
    w.b *= 1 - 0.16 * buku;
  }));
}

/** Lengan bawah dari pergelangan ke siku: kulit, pelindung bertali, lalu lengan baju yang digulung. */
export function lenganBawah(dari: Vector3, ke: Vector3, acuan: readonly [number, number, number], tingkat: Rinci, kain = WARNA_TUBUH.baju): BufferGeometry[] {
  const di = (t: number, lebar: number, tebal: number): Irisan => [dari.x + (ke.x - dari.x) * t, dari.y + (ke.y - dari.y) * t, dari.z + (ke.z - dari.z) * t, lebar, tebal];
  const { kulit, sabuk, logam } = WARNA_TUBUH;
  if (!tingkat) return [halus(selongsong([di(-0.05, 0.03, 0.025), di(0.44, 0.046, 0.042)], { sisi: 5, acuan }), { warna: sabuk }), halus(selongsong([di(0.44, 0.058, 0.055), di(1, 0.066, 0.066)], { sisi: 5, acuan }), { warna: kain })];
  const sisi = tingkat === 2 ? 9 : 7;
  const kerut = (i: number, s: number) => 1 + Math.sin(s * 3 + i * 2.1) * 0.05 + (i % 2 ? 0.05 : -0.02);
  const g = [
    halus(selongsong([di(-0.08, 0.026, 0.019), di(0.2, 0.029, 0.024)], { sisi, acuan }), { warna: kulit }),
    halus(selongsong([di(0.115, 0.031, 0.026), di(0.12, 0.037, 0.032), di(0.4, 0.043, 0.039), di(0.56, 0.047, 0.043)], { sisi, acuan }), { warna: sabuk }, 0.7),
    halus(selongsong([di(0.44, 0.045, 0.041), di(0.45, 0.06, 0.056), di(0.52, 0.063, 0.059), di(0.57, 0.056, 0.053), di(0.7, 0.062, 0.06), di(0.84, 0.06, 0.06), di(1, 0.066, 0.066)], { sisi, acuan, lipat: kerut }), { warna: kain, ragam: 0.12 }, 1.1),
  ];
  if (tingkat < 2) return g;
  for (const t of [0.2, 0.32]) {
    const r = 0.034 + t * 0.022;
    g.push(halus(selongsong([di(t, r + 0.0045, r), di(t + 0.036, r + 0.0055, r + 0.001)], { sisi, acuan }), { warna: 0x2c2018 }));
    // Gesper di punggung lengan.
    const arah = ke.clone().sub(dari).normalize();
    const u = new Vector3(...acuan).addScaledVector(arah, -arah.dot(new Vector3(...acuan))).normalize();
    const v = arah.clone().cross(u);
    const [x, y, z] = di(t + 0.02, 0, 0);
    g.push(pindah(halus(new TorusGeometry(0.011, 0.0028, 3, 4).rotateZ(Math.PI / 4), { warna: logam }), new Matrix4().makeBasis(u, arah, v.clone().negate()).setPosition(new Vector3(x, y, z).addScaledVector(v, -(r + 0.004)))));
  }
  return g;
}

/** Lengan atas berlengan baju longgar, dari siku di titik nol ke bahu di (0, 0, 1). Panjangnya diatur lewat skala z. */
export function lenganAtas(): BufferGeometry[] {
  const kerut = (i: number, s: number) => 1 + Math.sin(s * 3 + i * 1.7) * 0.045;
  return [halus(selongsong([[0, 0, -0.16, 0.034], [0, 0, -0.1, 0.058], [0, 0, 0, 0.069], [0, 0, 0.16, 0.066], [0, 0, 0.36, 0.075], [0, 0, 0.66, 0.079], [0, 0, 1, 0.092]], { sisi: 9, tutup: 'awal', lipat: kerut }), { warna: WARNA_TUBUH.baju }, 1.1)];
}

/** Kepala dan leher, menghadap -z, dengan pangkal leher di titik nol. */
export function wajah(tingkat: Rinci): BufferGeometry[] {
  const { kulit } = WARNA_TUBUH;
  const irisan: Irisan[] = [
    [0, -0.03, 0.012, 0.056, 0.058], [0, 0.055, 0.004, 0.05, 0.054], [0, 0.066, -0.026, 0.045, 0.056], [0, 0.088, -0.022, 0.054, 0.073],
    [0, 0.125, -0.012, 0.066, 0.084], [0, 0.165, -0.006, 0.073, 0.089], [0, 0.2, -0.002, 0.0725, 0.085], [0, 0.222, 0, 0.0745, 0.094], [0, 0.265, 0.004, 0.068, 0.084], [0, 0.3, 0.006, 0.035, 0.045],
  ];
  const kepala = halus(selongsong(tingkat ? irisan : pilih(irisan, 1, 3, 5, 7), { sisi: tingkat ? 12 : 8, tutup: 'ujung' }), { warna: kulit }, 1.1);
  const g = [
    warnaiTitik(kepala, (p, w) => {
      const depan = p.z < -0.02 ? 1 : 0;
      // Lekuk mata, janggut tipis, dan leher di balik tudung lebih gelap.
      const mata = depan * Math.max(0, 1 - Math.hypot((Math.abs(p.x) - 0.034) / 0.026, (p.y - 0.2) / 0.02));
      const janggut = depan * Math.max(0, Math.min(1, (0.135 - p.y) / 0.03));
      w.multiplyScalar((1 - 0.6 * mata) * (1 - 0.42 * janggut) * (p.y < 0.05 ? 0.55 : 1));
    }),
  ];
  if (!tingkat) return g;
  g.push(
    // Batang hidung melebar ke cupingnya.
    halus(selongsong([[0, 0.212, -0.084, 0.009, 0.01], [0, 0.18, -0.094, 0.011, 0.014], [0, 0.156, -0.099, 0.0165, 0.018], [0, 0.147, -0.09, 0.012, 0.012]], { sisi: 5, tutup: 'ujung' }), { warna: kulit }),
    halus(selongsong([[-0.024, 0.122, -0.087, 0.004, 0.004], [0, 0.124, -0.0975, 0.008, 0.005], [0.024, 0.122, -0.087, 0.004, 0.004]], { sisi: 4, acuan: [0, 1, 0] }), { warna: 0x7c4f40 }),
  );
  for (const s of [-1, 1]) {
    g.push(
      halus(new IcosahedronGeometry(0.0125, 0), { warna: 0x8d8371, posisi: [s * 0.031, 0.193, -0.0765] }),
      halus(new IcosahedronGeometry(0.0064, 0), { warna: 0x14100c, posisi: [s * 0.031, 0.1925, -0.0848] }),
      halus(selongsong([[s * 0.012, 0.208, -0.0925, 0.0055, 0.005], [s * 0.032, 0.211, -0.0885, 0.0075, 0.007], [s * 0.054, 0.206, -0.071, 0.0045, 0.004]], { sisi: 4, acuan: [0, 1, 0] }), { warna: 0x3a2a1e }),
    );
  }
  return g;
}

/** Lebih pendek dari `PINGGUL` supaya lututnya selalu sedikit menekuk. */
export const KAKI = { pinggul: 0.9, paha: 0.42, betis: 0.41, tumit: 0.07, jarak: 0.095 };

/** Paha, dengan pangkalnya di titik nol dan lututnya di bawah. */
export function paha(tingkat: Rinci): BufferGeometry[] {
  const irisan: Irisan[] = [[0, 0.05, 0, 0.09, 0.095], [0, -0.12, -0.004, 0.083, 0.09], [0, -0.3, -0.008, 0.066, 0.072], [0, -KAKI.paha, -0.004, 0.058, 0.064], [0, -KAKI.paha - 0.04, 0.002, 0.045, 0.05]];
  return [halus(selongsong(tingkat ? irisan : pilih(irisan, 1, 3), { sisi: tingkat ? 8 : 5, tutup: tingkat ? 'ujung' : undefined }), { warna: WARNA_TUBUH.celana, ragam: 0.12 })];
}

/** Betis dengan bot setinggi betis. Lututnya di titik nol dan pergelangannya di bawah. */
export function betis(tingkat: Rinci): BufferGeometry[] {
  const { celana, bot } = WARNA_TUBUH;
  const y = -KAKI.betis;
  if (!tingkat) return [halus(selongsong([[0, 0.02, 0, 0.056, 0.06], [0, -0.1, 0.012, 0.068, 0.074], [0, y - 0.005, 0, 0.044, 0.05]], { sisi: 5 }), { warna: bot })];
  return [
    halus(selongsong([[0, 0.03, 0, 0.05, 0.052], [0, -0.1, 0.012, 0.056, 0.062]], { sisi: 8 }), { warna: celana, ragam: 0.12 }),
    halus(selongsong([[0, -0.085, 0.01, 0.056, 0.062], [0, -0.075, 0.01, 0.07, 0.076], [0, -0.122, 0.012, 0.069, 0.075], [0, -0.128, 0.012, 0.06, 0.067], [0, -0.27, 0.012, 0.051, 0.057], [0, y - 0.005, 0, 0.044, 0.05]], { sisi: 8, sumbu: [0, -1, 0] }), { warna: bot }, 0.8),
  ];
}

/** Sepatu dan solnya, dengan pergelangan di titik nol dan ujungnya di -z. */
export function telapakKaki(tingkat: Rinci): BufferGeometry[] {
  const sepatu: Irisan[] = [[0, -0.024, 0.07, 0.03, 0.03], [0, -0.008, 0.044, 0.043, 0.05], [0, -0.006, -0.012, 0.0455, 0.054], [0, -0.028, -0.09, 0.049, 0.036], [0, -0.037, -0.155, 0.042, 0.027], [0, -0.045, -0.19, 0.022, 0.016]];
  const atas = halus(selongsong(tingkat ? sepatu : pilih(sepatu, 1, 3, 5), { sisi: tingkat ? 8 : 5, kotak: 0.8, tutup: 'dua' }), { warna: WARNA_TUBUH.bot }, 0.9);
  if (!tingkat) return [atas];
  return [atas, halus(selongsong([[0, -0.061, 0.076, 0.034, 0.009], [0, -0.061, 0.02, 0.045, 0.009], [0, -0.061, -0.1, 0.053, 0.009], [0, -0.061, -0.194, 0.022, 0.009]], { sisi: 6, kotak: 0.6, tutup: 'dua' }), { warna: 0x1a1410 })];
}
