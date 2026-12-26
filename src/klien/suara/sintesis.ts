import { buatAcak } from '../../bersama/acak';

/** Cuplikan per detik. Bunyi permainan tidak butuh nada di atas 16 kHz. */
export const LAJU = 32_000;
export type Gelombang = Float32Array<ArrayBuffer>;
type Berubah = number | ((t: number) => number);

const nilai = (b: Berubah, t: number) => (typeof b === 'number' ? b : b(t));
const jepit = (n: number, min: number, maks: number) => Math.min(maks, Math.max(min, n));

export const buat = (lama: number, isi: (t: number, i: number) => number): Gelombang => {
  const x = new Float32Array(Math.round(lama * LAJU));
  for (let i = 0; i < x.length; i++) x[i] = isi(i / LAJU, i);
  return x;
};

export function derau(lama: number, seed: number): Gelombang {
  const acak = buatAcak(seed);
  return buat(lama, () => acak() * 2 - 1);
}

type JenisSaring = 'bawah' | 'atas' | 'pita';

/** Filter dua kutub. Frekuensinya boleh berubah menurut waktu. */
export function saring(x: Gelombang, jenis: JenisSaring, f: Berubah, q = 0.7): Gelombang {
  const y = new Float32Array(x.length);
  let [b0, b1, b2, a1, a2] = [0, 0, 0, 0, 0];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (typeof f === 'function' && i % 32 === 0)) {
      const w = (2 * Math.PI * jepit(nilai(f, i / LAJU), 15, LAJU * 0.47)) / LAJU;
      const c = Math.cos(w);
      const alfa = Math.sin(w) / (2 * q);
      const a0 = 1 + alfa;
      if (jenis === 'pita') [b0, b1, b2] = [alfa / a0, 0, -alfa / a0];
      else {
        const s = jenis === 'bawah' ? 1 - c : 1 + c;
        [b0, b1, b2] = [s / 2 / a0, (jenis === 'bawah' ? s : -s) / a0, s / 2 / a0];
      }
      a1 = (-2 * c) / a0;
      a2 = (1 - alfa) / a0;
    }
    const n = x[i]!;
    const o = b0 * n + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, n, y1, o];
    y[i] = o;
  }
  return y;
}

/** Jumlah beberapa resonansi: [frekuensi, ketajaman, kuat]. Dipakai untuk badan alat musik dan rongga mulut. */
export function rongga(x: Gelombang, daftar: readonly (readonly [Berubah, number, number])[]): Gelombang {
  return campur(x.length / LAJU, ...daftar.map(([f, q, k]) => [saring(x, 'pita', f, q), 0, k] as const));
}

/** Amplop dari titik [detik, kuat] yang disambung garis lurus. */
export function amplop(x: Gelombang, ...titik: (readonly [number, number])[]): Gelombang {
  let n = 0;
  return x.map((v, i) => {
    const t = i / LAJU;
    while (n < titik.length - 1 && titik[n + 1]![0] <= t) n++;
    const [t0, k0] = titik[n]!;
    const [t1, k1] = titik[n + 1] ?? [t0 + 1, k0];
    return v * (t <= t0 ? k0 : k0 + ((k1 - k0) * (t - t0)) / (t1 - t0));
  });
}

/** Mulai cepat lalu memudar seperti benda yang dipukul, dan selalu habis di ujungnya. */
export const pudar = (x: Gelombang, mulai: number, paruh: number): Gelombang =>
  x.map((v, i) => {
    const t = i / LAJU;
    return v * Math.min(1, t / Math.max(mulai, 1e-4), ((x.length - i) / x.length) * 4) * Math.exp((-t / paruh) * 0.693);
  });

/** Menjumlahkan bunyi pada waktunya masing-masing: [bunyi, mulai, kuat]. */
export function campur(lama: number, ...isi: (readonly [Gelombang, number, number])[]): Gelombang {
  const y = new Float32Array(Math.round(lama * LAJU));
  for (const [x, mulai, kuat] of isi) {
    const geser = Math.round(mulai * LAJU);
    for (let i = Math.max(0, -geser); i < x.length && i + geser < y.length; i++) y[i + geser]! += x[i]! * kuat;
  }
  return y;
}

/** Menebalkan bunyi dengan membulatkan puncaknya. */
export const jenuh = (x: Gelombang, kuat: number): Gelombang => x.map((v) => Math.tanh(v * kuat));

/** Keras bagian terkerasnya bagi telinga. Nada sangat rendah hampir tidak dihitung, karena pengeras suara laptop tidak memutarnya. */
export function kerasTerdengar(x: Gelombang): number {
  const y = saring(saring(x, 'atas', 130), 'atas', 130);
  const jendela = Math.min(y.length, Math.round(0.12 * LAJU));
  let jumlah = 0;
  let maks = 0;
  for (let i = 0; i < y.length; i++) {
    jumlah += y[i]! ** 2 - (i >= jendela ? y[i - jendela]! ** 2 : 0);
    maks = Math.max(maks, jumlah);
  }
  return Math.sqrt(maks / jendela);
}

/** Menyamakan kerasnya semua bunyi dan melunakkan kedua ujungnya supaya tidak meletik. */
export function rapikan(x: Gelombang, keras = 0.2): Gelombang {
  const kali = keras / Math.max(1e-5, kerasTerdengar(x));
  const ujung = Math.min(160, x.length >> 2);
  // Puncak di atas 0,6 dilengkungkan sampai paling tinggi 0,95.
  const lengkung = (v: number) => (Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((Math.abs(v) - 0.6) / 0.35)));
  return x.map((v, i) => lengkung(v * kali) * Math.min(1, i / 24, (x.length - 1 - i) / ujung));
}

/** Nada dari deret harmonik. `harmonik(n)` memberi kuat harmonik ke-n, mulai dari 1. */
export function nada(f: Berubah, lama: number, harmonik: (n: number) => number, banyak = 1): Gelombang {
  const ukuran = 2048;
  const tabel = new Float32Array(ukuran + 1);
  const dasar = typeof f === 'number' ? f : Math.max(f(0), f(lama / 2), f(lama));
  const batas = Math.min(banyak, Math.floor((LAJU * 0.45) / dasar));
  for (let n = 1; n <= batas; n++) {
    const k = harmonik(n);
    if (k) for (let i = 0; i <= ukuran; i++) tabel[i]! += k * Math.sin((2 * Math.PI * n * i) / ukuran);
  }
  let fase = 0;
  return buat(lama, (t) => {
    fase = (fase + nilai(f, t) / LAJU) % 1;
    const p = fase * ukuran;
    const i = Math.floor(p);
    return tabel[i]! + (tabel[i + 1]! - tabel[i]!) * (p - i);
  });
}

export const sinus = (f: Berubah, lama: number): Gelombang => nada(f, lama, () => 1);
export const gergaji = (f: Berubah, lama: number): Gelombang => nada(f, lama, (n) => 1 / n, 60);

/** Benda logam, kaca, atau kayu: beberapa nada yang tidak selaras, masing-masing [kali, kuat, paruh]. */
export const denting = (f: number, lama: number, bagian: readonly (readonly [number, number, number])[]): Gelombang =>
  campur(lama, ...bagian.filter(([k]) => f * k < LAJU * 0.45).map(([k, kuat, paruh]) => [pudar(sinus(f * k, lama), 0.001, paruh), 0, kuat] as const));

/** Dawai yang dipetik. `cerah` antara 0 dan 1. */
export function petik(f: number, lama: number, cerah: number, seed: number): Gelombang {
  const n = Math.max(2, Math.round(LAJU / f));
  const putaran = saring(derau(n / LAJU, seed), 'bawah', 600 + 9_000 * cerah);
  const lepas = 0.5 ** (1 / (f * lama * 0.35));
  return buat(lama, (_, i) => {
    const p = i % n;
    const v = putaran[p]!;
    putaran[p] = (v * (0.5 + cerah * 0.45) + putaran[(p + 1) % n]! * (0.5 - cerah * 0.45)) * lepas;
    return v;
  });
}

/** Letupan pendek yang muncul acak, untuk gesekan, derak, dan percikan. */
export function derak(lama: number, rapat: Berubah, paruh: number, seed: number): Gelombang {
  const acak = buatAcak(seed);
  let sisa = 0;
  return buat(lama, (t) => {
    if (acak() < nilai(rapat, t) / LAJU) sisa = 0.3 + acak() * 0.7;
    sisa *= Math.exp(-0.693 / (paruh * LAJU));
    return sisa * (acak() * 2 - 1);
  });
}

/** Getaran lambat acak antara -1 dan 1, supaya bunyi panjang tidak kaku. */
export function goyah(laju: number, seed: number): (t: number) => number {
  const acak = buatAcak(seed);
  const titik = Array.from({ length: 64 }, () => acak() * 2 - 1);
  return (t) => {
    const p = t * laju;
    const i = Math.floor(p);
    const u = p - i;
    const h = u * u * (3 - 2 * u);
    return titik[i % 64]! * (1 - h) + titik[(i + 1) % 64]! * h;
  };
}

/** Menyambung ujung akhir ke awal, supaya bunyi latar bisa diulang tanpa terputus. */
export function ulangi(x: Gelombang, silang = 0.8): Gelombang {
  const s = Math.round(silang * LAJU);
  const y = x.slice(0, x.length - s);
  for (let i = 0; i < s; i++) {
    const u = i / s;
    y[i] = x[i]! * Math.sqrt(u) + x[x.length - s + i]! * Math.sqrt(1 - u);
  }
  return y;
}
