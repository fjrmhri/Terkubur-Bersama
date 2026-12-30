import { buatAcak } from '../../bersama/acak';

/** Kuas untuk cerita masa lalu: siluet di atas perkamen yang diterangi api. Satuan gambarnya 1600 x 900. */
export type Kuas = CanvasRenderingContext2D;

export const LEBAR = 1600;
export const TINGGI = 900;
/** Garis tanah di sebagian besar babak. */
export const TANAH = 690;
const TINTA = '#170d07';
/** Goresan di dalam siluet: lipatan kain, serat kayu, dan batu. */
const UKIR = '#38220f';

export const jepit = (n: number, a = 0, b = 1): number => Math.min(b, Math.max(a, n));
/** Kemajuan halus dari 0 ke 1 di antara dua waktu. */
export const antara = (t: number, dari: number, sampai: number): number => {
  const n = jepit((t - dari) / (sampai - dari));
  return n * n * (3 - 2 * n);
};

let perkamen: HTMLCanvasElement | null = null;
/** Terang gelap serat perkamen: guratan, noda, dan bekas lipatan. Dihitung sekali. */
export function lembar(): HTMLCanvasElement {
  if (perkamen) return perkamen;
  perkamen = document.createElement('canvas');
  perkamen.width = 1024;
  perkamen.height = 576;
  const c = perkamen.getContext('2d')!;
  c.scale(1024 / LEBAR, 576 / TINGGI);
  c.fillStyle = '#8c8c8c';
  c.fillRect(0, 0, LEBAR, TINGGI);
  const acak = buatAcak(77);
  for (let i = 0; i < 60; i++) {
    const [x, y, r] = [acak() * LEBAR, acak() * TINGGI, 40 + acak() * 190];
    const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
    const terang = acak() < 0.45;
    g.addColorStop(0, terang ? `rgba(255,255,255,${0.05 + acak() * 0.1})` : `rgba(0,0,0,${0.08 + acak() * 0.14})`);
    g.addColorStop(1, terang ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 2_600; i++) {
    const [x, y] = [acak() * LEBAR, acak() * TINGGI];
    c.strokeStyle = acak() < 0.55 ? `rgba(0,0,0,${0.05 + acak() * 0.13})` : `rgba(255,255,255,${0.04 + acak() * 0.1})`;
    c.lineWidth = 0.7 + acak() * 1.7;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 40 * acak(), y + 16 * (acak() - 0.5), x + 24 + 80 * acak(), y + 12 * (acak() - 0.5));
    c.stroke();
  }
  for (const f of [0.26, 0.51, 0.77]) {
    c.fillStyle = 'rgba(0,0,0,0.22)';
    c.fillRect(LEBAR * f, 0, 3, TINGGI);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(LEBAR * f + 3, 0, 4, TINGGI);
  }
  return perkamen;
}

export type JenisBingkai = 'kosong' | 'dahan' | 'lengkung' | 'gua' | 'kota' | 'tirai' | 'akar';
const lembarBingkai = new Map<JenisBingkai, HTMLCanvasElement>();
/** Benda gelap di dekat mata, di tepi gambar. Hanya bentuknya yang dipakai, karena digambar kabur. */
export function bingkai(jenis: JenisBingkai): HTMLCanvasElement {
  const ada = lembarBingkai.get(jenis);
  if (ada) return ada;
  const kanvas = document.createElement('canvas');
  kanvas.width = LEBAR / 2;
  kanvas.height = TINGGI / 2;
  const c = kanvas.getContext('2d')!;
  c.scale(0.5, 0.5);
  c.fillStyle = c.strokeStyle = TINTA;
  const acak = buatAcak(jenis.length * 91 + 7);
  if (jenis === 'dahan') {
    for (const s of [0, 1]) {
      const x = s ? LEBAR + 30 : -40;
      pohon(c, x, TINGGI + 260, 1_250, 500 + s * 13);
      for (let i = 0; i < 5; i++) akar(c, x, 30 + i * 60, s ? Math.PI - 0.1 - i * 0.12 : 0.1 + i * 0.12, 420 - i * 50, 510 + i + s * 9, 1, 20);
    }
  } else if (jenis === 'akar') {
    for (let i = 0; i < 16; i++) akar(c, (i / 15) * LEBAR, -20, Math.PI / 2 + (acak() - 0.5) * 0.7, 130 + Math.abs(i - 7.5) * 46, 530 + i, 1, 22);
    for (const x of [-30, LEBAR + 30]) for (let i = 0; i < 4; i++) akar(c, x, 300 + i * 170, x < 0 ? 0 : Math.PI, 260, 560 + i, 1, 24);
  } else if (jenis === 'lengkung') {
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : LEBAR;
      c.beginPath();
      c.moveTo(x, -10);
      c.lineTo(x - s * 430, -10);
      c.quadraticCurveTo(x - s * 175, 90, x - s * 128, 330);
      c.lineTo(x - s * 128, 700);
      c.lineTo(x - s * 172, 742);
      c.lineTo(x - s * 172, TINGGI + 10);
      c.lineTo(x, TINGGI + 10);
      c.fill();
    }
  } else if (jenis === 'gua') {
    for (const y of [0, TINGGI]) {
      c.beginPath();
      c.moveTo(-10, y);
      for (let x = -10; x <= LEBAR + 40; x += 46) {
        const tepi = Math.abs(x / LEBAR - 0.5) * 2;
        const h = (30 + tepi ** 3 * 230) * (0.65 + acak() * 0.7);
        c.lineTo(x, y ? y - h * 0.8 : h);
      }
      c.lineTo(LEBAR + 40, y);
      c.fill();
    }
  } else if (jenis === 'kota') {
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : LEBAR;
      c.beginPath();
      c.moveTo(x, -10);
      [[90, -10], [120, 130], [84, 190], [150, 320], [118, 430], [196, 560], [170, 690], [260, 800], [300, TINGGI + 10], [0, TINGGI + 10]].forEach(([a, b]) => c.lineTo(x - s * a!, b!));
      c.fill();
      c.lineWidth = 34;
      c.beginPath();
      c.moveTo(x, 40);
      c.lineTo(x - s * 390, 128);
      c.stroke();
    }
  } else if (jenis === 'tirai') {
    for (const s of [-1, 1]) {
      const x = s < 0 ? 0 : LEBAR;
      c.beginPath();
      c.moveTo(x, -10);
      c.lineTo(x - s * 520, -10);
      c.quadraticCurveTo(x - s * 380, 210, x - s * 130, 430);
      c.quadraticCurveTo(x - s * 200, 640, x - s * 170, TINGGI + 10);
      c.lineTo(x, TINGGI + 10);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.ellipse(((i + 0.5) / 9) * LEBAR, -12, 104, 84 + (i % 2) * 14, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  lembarBingkai.set(jenis, kanvas);
  return kanvas;
}

/** Seberapa terang babak ini, 0 sampai 1. */
export const latar = (p: { terang: number }, terang = 1): void => {
  p.terang = terang;
};

/** Menggambar bentuk di koordinatnya sendiri: kaki di titik nol dan tinggi satu satuan ke atas. */
export function di(c: Kuas, x: number, y: number, skala: number, gambar: () => void, balik = false, putar = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(putar);
  c.scale(balik ? -skala : skala, skala);
  c.fillStyle = c.strokeStyle = TINTA;
  c.lineCap = c.lineJoin = 'round';
  gambar();
  c.restore();
}

function garis(c: Kuas, tebal: number, ...titik: [number, number][]): void {
  c.lineWidth = tebal;
  c.beginPath();
  titik.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

function lengkung(c: Kuas, tebal: number, [a, b]: [number, number], [x, y]: [number, number], [e, f]: [number, number]): void {
  c.lineWidth = tebal;
  c.beginPath();
  c.moveTo(a, b);
  c.quadraticCurveTo(x, y, e, f);
  c.stroke();
}

export type SikapOrang = 'berdiri' | 'menggali' | 'berlutut' | 'mengangkat' | 'rebah';

/** Orang berjubah. `gerak` 0 sampai 1 untuk satu ayunan sekop. */
export function orang(c: Kuas, x: number, y: number, tinggi: number, sikap: SikapOrang, warna: string | null = null, gerak = 0, balik = false): void {
  const condong = sikap === 'menggali' ? 0.12 + 0.3 * Math.sin(gerak * Math.PI) : sikap === 'rebah' ? -Math.PI / 2 : 0;
  di(c, x, y, tinggi, () => {
    const k = sikap === 'berlutut' ? 0.68 : 1;
    const lebar = (1 - k) * 0.2;
    // Kaki dan bot terlihat di bawah ujung jubah.
    if (k === 1) for (const s of [-1, 1]) {
      garis(c, 0.07, [s * 0.07, -0.2], [s * 0.075, -0.03]);
      garis(c, 0.05, [s * 0.07, -0.022], [s * 0.075 + 0.05, -0.022]);
    }
    c.beginPath();
    c.moveTo(-0.2 - lebar, -0.06 * k);
    c.bezierCurveTo(-0.19, -0.3 * k, -0.13, -0.42 * k, -0.155, -0.66 * k);
    c.quadraticCurveTo(-0.13, -0.79 * k, -0.055, -0.8 * k);
    // Tudung yang meruncing ke belakang.
    c.bezierCurveTo(-0.13, -0.86 * k, -0.125, -0.97 * k, -0.045, -1.01 * k);
    c.bezierCurveTo(0.02, -1.04 * k, 0.09, -0.99 * k, 0.1, -0.9 * k);
    c.quadraticCurveTo(0.1, -0.83 * k, 0.062, -0.8 * k);
    c.quadraticCurveTo(0.14, -0.78 * k, 0.155, -0.66 * k);
    c.bezierCurveTo(0.13, -0.42 * k, 0.17, -0.3 * k, 0.2 + lebar, -0.06 * k);
    // Tepi jubah yang compang-camping.
    for (let i = 1; i < 8; i++) c.lineTo((0.2 + lebar) * (1 - i / 4), (i % 2 ? -0.015 : -0.075) * k);
    c.closePath();
    c.fill();
    c.strokeStyle = UKIR;
    for (const f of [-0.1, -0.035, 0.04, 0.11]) lengkung(c, 0.009, [f * 0.75, -0.6 * k], [f * 0.6, -0.35 * k], [f * 1.35, -0.09 * k]);
    lengkung(c, 0.011, [-0.13, -0.71 * k], [0, -0.63 * k], [0.13, -0.71 * k]);
    lengkung(c, 0.01, [0.045, -0.83 * k], [-0.02, -0.9 * k], [0.05, -0.98 * k]);
    c.strokeStyle = TINTA;
    if (warna) {
      // Diredupkan supaya tidak dianggap menyala.
      const dulu = c.globalAlpha;
      c.globalAlpha = dulu * 0.46;
      c.strokeStyle = warna;
      garis(c, 0.045, [-0.145, -0.47 * k], [0.145, -0.5 * k]);
      garis(c, 0.034, [0.09, -0.49 * k], [0.12, -0.3 * k]);
      c.globalAlpha = dulu;
      c.strokeStyle = TINTA;
    }
    if (sikap === 'menggali') {
      const s = Math.sin(gerak * Math.PI);
      const [gx, gy] = [0.52 + s * 0.12, -0.06 - s * 0.42];
      garis(c, 0.062, [0.06, -0.68], [0.19, -0.5 - s * 0.05], [0.3, -0.44 - s * 0.1]);
      garis(c, 0.058, [0.02, -0.64], [0.12, -0.56], [0.17, -0.64]);
      garis(c, 0.024, [0.05, -0.76], [gx, gy]);
      c.save();
      c.translate(gx + 0.035, gy + 0.03);
      c.rotate(0.85 - s * 1.3);
      c.beginPath();
      c.moveTo(-0.035, -0.055);
      c.lineTo(0.06, -0.05);
      c.quadraticCurveTo(0.13, 0, 0.06, 0.05);
      c.lineTo(-0.035, 0.055);
      c.fill();
      c.restore();
    } else if (sikap === 'mengangkat') for (const s of [-1, 1]) {
      const [ux, uy] = [s * 0.2, -1.18 - s * gerak * 0.06];
      garis(c, 0.058, [s * 0.09, -0.7], [s * 0.245, -0.92], [ux, uy]);
      // Lengan jubah yang melorot, lalu jari-jarinya.
      c.beginPath();
      c.moveTo(s * 0.1, -0.74);
      c.lineTo(s * 0.27, -0.95);
      c.lineTo(s * 0.31, -0.8);
      c.lineTo(s * 0.14, -0.58);
      c.fill();
      for (const j of [-0.035, 0, 0.035]) garis(c, 0.014, [ux, uy], [ux + j + s * 0.01, uy - 0.07]);
    } else if (sikap === 'berlutut') {
      garis(c, 0.055, [0.06, -0.46], [0.22, -0.4], [0.25, -0.5]);
      garis(c, 0.045, [0.02, -0.44], [0.18, -0.38], [0.24, -0.5]);
    } else garis(c, 0.052, [0.12, -0.68], [0.175, -0.5], [0.15, -0.36]);
  }, balik, balik ? -condong : condong);
}

/** Raja bermahkota. `lengan` 0 sampai 1 mengangkat kedua tangannya. */
export function raja(c: Kuas, x: number, y: number, tinggi: number, lengan = 0, duduk = false): void {
  di(c, x, y, tinggi, () => {
    if (duduk) {
      // Takhta runcing dengan ukiran dan undakan.
      c.beginPath();
      c.moveTo(-0.44, 0);
      [[-0.4, -0.95], [-0.43, -1.3], [-0.34, -1.2], [-0.27, -1.36], [-0.17, -1.2], [-0.08, -1.42], [0, -1.62], [0.08, -1.42], [0.17, -1.2], [0.27, -1.36], [0.34, -1.2], [0.43, -1.3], [0.4, -0.95], [0.44, 0]].forEach(([a, b]) => c.lineTo(a!, b!));
      c.fill();
      c.fillRect(-0.62, -0.06, 1.24, 0.08);
      c.fillStyle = UKIR;
      c.beginPath();
      c.moveTo(-0.25, 0);
      c.lineTo(-0.25, -0.9);
      c.quadraticCurveTo(-0.22, -1.14, 0, -1.26);
      c.quadraticCurveTo(0.22, -1.14, 0.25, -0.9);
      c.lineTo(0.25, 0);
      c.fill();
      c.strokeStyle = UKIR;
      for (const s of [-1, 1]) garis(c, 0.014, [s * 0.33, -0.1], [s * 0.33, -1.06], [s * 0.27, -1.22]);
      c.fillStyle = c.strokeStyle = TINTA;
      for (const s of [-1, 1]) {
        garis(c, 0.09, [s * 0.4, -0.02], [s * 0.4, -0.5], [s * 0.2, -0.52]);
        c.beginPath();
        c.arc(s * 0.2, -0.53, 0.06, 0, Math.PI * 2);
        c.fill();
      }
    }
    const t = duduk ? 0.86 : 1;
    // Jubah yang menjuntai lebar ke lantai.
    c.beginPath();
    c.moveTo(-0.34, 0);
    c.bezierCurveTo(-0.24, -0.16, -0.22, -0.5 * t, -0.19, -0.66 * t);
    c.quadraticCurveTo(-0.17, -0.76 * t, -0.07, -0.775 * t);
    c.bezierCurveTo(-0.11, -0.84 * t, -0.1, -0.95 * t, 0, -0.96 * t);
    c.bezierCurveTo(0.1, -0.95 * t, 0.11, -0.84 * t, 0.07, -0.775 * t);
    c.quadraticCurveTo(0.17, -0.76 * t, 0.19, -0.66 * t);
    c.bezierCurveTo(0.22, -0.5 * t, 0.24, -0.16, 0.34, 0);
    c.fill();
    // Mahkota tulang yang runcing.
    c.beginPath();
    c.moveTo(-0.095, -0.9 * t);
    [[-0.145, -1.13], [-0.085, -1.02], [-0.06, -1.17], [-0.025, -1.03], [0, -1.25], [0.025, -1.03], [0.06, -1.17], [0.085, -1.02], [0.145, -1.13], [0.095, -0.9]].forEach(([a, b]) => c.lineTo(a!, b! * t));
    c.fill();
    c.strokeStyle = UKIR;
    garis(c, 0.013, [-0.09, -0.925 * t], [0.09, -0.925 * t]);
    for (const f of [-0.15, -0.075, 0.075, 0.15]) lengkung(c, 0.009, [f * 0.7, -0.64 * t], [f * 0.8, -0.35 * t], [f * 1.7, -0.03]);
    lengkung(c, 0.02, [-0.15, -0.7 * t], [0, -0.5 * t], [0.15, -0.7 * t]);
    garis(c, 0.012, [0, -0.6 * t], [0, -0.03]);
    // Janggut panjang.
    for (const f of [-0.04, 0, 0.04]) lengkung(c, 0.012, [f, -0.82 * t], [f * 1.3, -0.72 * t], [f * 0.4, -0.6 * t]);
    c.strokeStyle = TINTA;
    for (const s of [-1, 1]) {
      const [sx, sy] = [s * (0.27 + 0.04 * lengan), -0.45 * t - 0.42 * lengan];
      const [ux, uy] = [s * (0.24 - 0.05 * lengan), -0.3 * t - 0.92 * lengan];
      garis(c, 0.072, [s * 0.13, -0.68 * t], [sx, sy], [ux, uy]);
      // Lengan jubah tergantung dari sikunya.
      c.beginPath();
      c.moveTo(s * 0.12, -0.71 * t);
      c.lineTo(sx + s * 0.03, sy - 0.03);
      c.quadraticCurveTo(sx + s * 0.05, sy + 0.14, sx - s * 0.02, sy + 0.24);
      c.lineTo(s * 0.13, -0.5 * t);
      c.fill();
      if (lengan > 0.4) for (const j of [-0.055, -0.02, 0.02, 0.055]) garis(c, 0.016, [ux, uy], [ux + j * 0.8, uy - 0.06], [ux + j * 1.3, uy - 0.12]);
    }
  });
}

/** Pohon meranggas. `tumbuh` 0 sampai 1. */
export function pohon(c: Kuas, x: number, y: number, tinggi: number, biji: number, tumbuh = 1, daun = 0): void {
  if (tumbuh <= 0) return;
  const acak = buatAcak(biji);
  di(c, x, y, tinggi, () => {
    const dahan = (px: number, py: number, arah: number, panjang: number, tebal: number, sisa: number): void => {
      const [ux, uy] = [px + Math.sin(arah) * panjang * tumbuh, py - Math.cos(arah) * panjang * tumbuh];
      const [mx, my] = [(px + ux) / 2 + (acak() - 0.5) * 0.09 * panjang * 4, (py + uy) / 2];
      lengkung(c, tebal * tumbuh, [px, py], [mx, my], [ux, uy]);
      lengkung(c, tebal * tumbuh * 1.25, [px, py], [(px + mx) / 2, (py + my) / 2], [mx * 0.7 + px * 0.3, my * 0.7 + py * 0.3]);
      if (sisa === 4) {
        c.strokeStyle = UKIR;
        for (const f of [-0.28, 0.05, 0.3]) lengkung(c, 0.006, [px + f * tebal, py - 0.02], [mx + f * tebal, my], [ux + f * tebal * 0.6, uy]);
        c.strokeStyle = TINTA;
        for (const s of [-1, 1]) lengkung(c, tebal * 0.55, [0, -0.05], [s * 0.05, -0.01], [s * 0.13, 0.015]);
      }
      if (sisa) for (let i = 0; i < (sisa > 2 ? 3 : 2); i++) dahan(ux, uy, arah + (acak() - 0.5) * 1.7, panjang * (0.55 + acak() * 0.25), tebal * 0.6, sisa - 1);
      else if (daun > 0) {
        // Rumpun daun kecil di setiap ujung ranting.
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const [s, r, p] = [acak() * 6.3, acak() * 0.03 * daun, 0.011 * daun * (0.6 + acak())];
          c.moveTo(ux + Math.cos(s) * r + p, uy + Math.sin(s) * r);
          c.ellipse(ux + Math.cos(s) * r, uy + Math.sin(s) * r, p, p * 0.6, s, 0, Math.PI * 2);
        }
        c.fill();
      }
    };
    dahan(0, 0, (acak() - 0.5) * 0.12, 0.38, 0.055, 4);
  });
}

/** Akar menjalar dari satu titik. */
export function akar(c: Kuas, x: number, y: number, arah: number, panjang: number, biji: number, tumbuh: number, tebal = 12, warna = TINTA): void {
  const acak = buatAcak(biji);
  c.save();
  c.strokeStyle = warna;
  c.lineCap = 'round';
  const ruas = 14;
  let [px, py, a] = [x, y, arah];
  for (let i = 0; i < ruas * tumbuh; i++) {
    a += (acak() - 0.5) * 0.7 + (arah - a) * 0.25;
    const p = panjang / ruas;
    const [ux, uy] = [px + Math.cos(a) * p, py + Math.sin(a) * p];
    garis(c, tebal * (1 - i / ruas) + 1.5, [px, py], [ux, uy]);
    if (acak() < 0.4) garis(c, (tebal * (1 - i / ruas)) / 2.6 + 1, [ux, uy], [ux + Math.cos(a + 0.9) * p * 0.8, uy + Math.sin(a + 0.9) * p * 0.8]);
    [px, py] = [ux, uy];
  }
  c.restore();
}

/** Tanah bergelombang sampai tepi bawah. `lubang` memotong liang di tengahnya. */
export function tanah(c: Kuas, y: number, biji: number, lubang?: { x: number; lebar: number; dalam: number; isi: number }): void {
  const acak = buatAcak(biji);
  c.fillStyle = TINTA;
  c.beginPath();
  c.moveTo(-10, TINGGI + 10);
  c.lineTo(-10, y);
  let digali = false;
  for (let x = 0; x <= LEBAR; x += 40) {
    const naik = (acak() - 0.5) * 16;
    if (lubang && Math.abs(x - lubang.x) < lubang.lebar / 2) {
      if (digali) continue;
      digali = true;
      const [kiri, kanan] = [lubang.x - lubang.lebar / 2, lubang.x + lubang.lebar / 2];
      const dasar = y + lubang.dalam * (1 - lubang.isi);
      c.lineTo(kiri, y - 10);
      c.lineTo(kiri + 14, dasar);
      c.quadraticCurveTo(lubang.x, dasar - 40 * lubang.isi, kanan - 14, dasar);
      c.lineTo(kanan, y - 10);
    } else c.lineTo(x, y + naik);
  }
  c.lineTo(LEBAR + 10, y);
  c.lineTo(LEBAR + 10, TINGGI + 10);
  c.fill();
  // Rumput kering di permukaannya, lalu batu, tulang, dan akar di dalam tanahnya.
  const hias = buatAcak(biji + 700);
  const diLubang = (x: number, tepi = 0) => !!lubang && Math.abs(x - lubang.x) < lubang.lebar / 2 + tepi;
  for (let i = 0; i < 150; i++) {
    const [x, h, m] = [hias() * LEBAR, 8 + hias() * 22, (hias() - 0.5) * 20];
    if (diLubang(x, 12)) continue;
    c.beginPath();
    c.moveTo(x - 3, y + 8);
    c.quadraticCurveTo(x + m * 0.3, y - h * 0.5, x + m, y - h);
    c.quadraticCurveTo(x + m * 0.4 + 2, y - h * 0.4, x + 3, y + 8);
    c.fill();
  }
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const [x, d, r] = [hias() * LEBAR, y + 26 + hias() * (TINGGI - y), 4 + hias() * 15];
    const bentuk = hias();
    if (diLubang(x, 20) && d < y + lubang!.dalam + 20) continue;
    c.fillStyle = c.strokeStyle = bentuk < 0.16 ? '#4a3520' : UKIR;
    if (bentuk < 0.16) garis(c, 4, [x, d], [x + r * 1.8, d + r * 0.6]);
    else if (bentuk < 0.7) {
      c.beginPath();
      c.ellipse(x, d, r * 1.3, r * 0.8, bentuk * 6, 0, Math.PI * 2);
      c.fill();
    } else lengkung(c, 2.5, [x, d - r], [x + r * 2, d], [x + r * (bentuk * 4 - 2), d + r * 2.6]);
  }
  c.restore();
}

/** Air bergelombang sampai tepi bawah. */
export function air(c: Kuas, y: number, t: number, warna = 'rgba(23,13,7,0.72)'): void {
  c.fillStyle = warna;
  c.beginPath();
  c.moveTo(-10, TINGGI + 10);
  for (let x = -10; x <= LEBAR + 20; x += 20) c.lineTo(x, y + Math.sin(x * 0.012 + t * 1.6) * 7 + Math.sin(x * 0.031 - t * 2.3) * 4);
  c.lineTo(LEBAR + 10, TINGGI + 10);
  c.fill();
  c.strokeStyle = 'rgba(232,184,110,0.5)';
  c.lineWidth = 2.5;
  c.beginPath();
  for (let x = -10; x <= LEBAR + 20; x += 20) c.lineTo(x, y + Math.sin(x * 0.012 + t * 1.6) * 7 + Math.sin(x * 0.031 - t * 2.3) * 4);
  c.stroke();
}

/** Deretan tiang dan lengkung runcing sebuah biara. */
export function biara(c: Kuas, y: number, tinggi: number, banyak: number): void {
  const l = LEBAR / banyak;
  c.fillStyle = TINTA;
  c.beginPath();
  c.rect(-10, -10, LEBAR + 20, y + 10);
  for (let i = 0; i < banyak; i++) {
    const [kiri, kanan, tengah] = [i * l + l * 0.1, (i + 1) * l - l * 0.1, (i + 0.5) * l];
    c.moveTo(kiri, y);
    c.lineTo(kiri, y - tinggi * 0.55);
    c.quadraticCurveTo(kiri, y - tinggi * 0.86, tengah, y - tinggi);
    c.quadraticCurveTo(kanan, y - tinggi * 0.86, kanan, y - tinggi * 0.55);
    c.lineTo(kanan, y);
    c.closePath();
  }
  c.fill('evenodd');
}

/** Lilin menyala. `nyala` 0 sampai 1. */
export function lilin(c: Kuas, x: number, y: number, tinggi: number, nyala: number, t: number): void {
  c.fillStyle = TINTA;
  c.fillRect(x - tinggi * 0.09, y - tinggi, tinggi * 0.18, tinggi);
  c.fillRect(x - tinggi * 0.2, y - tinggi * 0.08, tinggi * 0.4, tinggi * 0.1);
  if (nyala <= 0) return;
  const r = tinggi * 1.7 * nyala * (0.92 + 0.08 * Math.sin(t * 11 + x));
  const g = c.createRadialGradient(x, y - tinggi * 1.15, 1, x, y - tinggi * 1.15, r);
  g.addColorStop(0, 'rgba(255,238,180,0.95)');
  g.addColorStop(0.2, 'rgba(255,196,100,0.55)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - tinggi * 1.15 - r, r * 2, r * 2);
}

/** Tangan raksasa yang menjulur dari bawah. `naik` 0 sampai 1. */
export function tanganBawah(c: Kuas, x: number, y: number, tinggi: number, naik: number, balik = false): void {
  di(c, x, y + tinggi * (1 - naik), tinggi, () => {
    garis(c, 0.2, [0, 0.3], [0.02, -0.42]);
    c.beginPath();
    c.ellipse(0.02, -0.52, 0.15, 0.17, 0, 0, Math.PI * 2);
    c.fill();
    ([[-0.13, -0.58, -0.24, -0.78, -0.15, -0.95], [-0.05, -0.64, -0.09, -0.9, 0, -1.08], [0.05, -0.65, 0.07, -0.92, 0.14, -1.08], [0.13, -0.6, 0.2, -0.82, 0.25, -0.98], [0.14, -0.46, 0.3, -0.52, 0.36, -0.68]] as const)
      .forEach(([a, b, d, e, f, g]) => garis(c, 0.052, [a, b], [d, e], [f, g]));
  }, balik);
}

export function nisan(c: Kuas, x: number, y: number, tinggi: number): void {
  di(c, x, y, tinggi, () => {
    c.beginPath();
    c.moveTo(-0.42, 0.02);
    c.lineTo(-0.42, -0.12);
    c.lineTo(-0.33, -0.12);
    c.lineTo(-0.31, -0.68);
    c.quadraticCurveTo(-0.27, -0.98, 0, -1);
    c.quadraticCurveTo(0.27, -0.98, 0.31, -0.68);
    c.lineTo(0.33, -0.12);
    c.lineTo(0.42, -0.12);
    c.lineTo(0.42, 0.02);
    c.fill();
    c.strokeStyle = UKIR;
    garis(c, 0.035, [0, -0.84], [0, -0.46]);
    garis(c, 0.035, [-0.11, -0.72], [0.11, -0.72]);
    for (const b of [-0.36, -0.29, -0.22]) garis(c, 0.02, [-0.16, b], [0.16, b]);
    garis(c, 0.014, [0.27, -0.76], [0.17, -0.6], [0.22, -0.48]);
  });
}

/** Segel bundar dengan tanda di tengahnya. `retak` 0 sampai 1 membelahnya. */
export function segel(c: Kuas, x: number, y: number, r: number, t: number, retak = 0, nyala = 0): void {
  c.save();
  c.translate(x, y);
  if (nyala > 0) {
    const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.6);
    g.addColorStop(0, `rgba(255,214,130,${0.42 * nyala})`);
    g.addColorStop(1, 'rgba(255,170,70,0)');
    c.fillStyle = g;
    c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
  }
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * retak * r * 0.55, retak * r * 0.12 * s);
    c.rotate(s * retak * 0.25);
    c.beginPath();
    c.arc(0, 0, r, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5);
    c.lineTo(r * 0.09, r * 0.5);
    c.lineTo(-r * 0.08, r * 0.12);
    c.lineTo(r * 0.1, -r * 0.3);
    c.closePath();
    c.fillStyle = TINTA;
    c.fill();
    c.strokeStyle = '#a06a2c';
    c.lineWidth = r * 0.05;
    c.beginPath();
    c.arc(0, 0, r * 0.76, s > 0 ? -1.3 : Math.PI - 1.3, s > 0 ? 1.3 : Math.PI + 1.3);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (s > 0 ? -1 : Math.PI - 1) + i * 0.66 + Math.sin(t * 0.4) * 0.02;
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
      c.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}

/** Gumpalan tanah yang dilempar dari `dari` ke `ke`, berulang menurut waktu. */
export function lemparan(c: Kuas, dari: [number, number], ke: [number, number], fase: number, biji: number): void {
  if (fase <= 0 || fase >= 1) return;
  const acak = buatAcak(biji);
  c.fillStyle = TINTA;
  for (let i = 0; i < 12; i++) {
    const f = jepit(fase + (acak() - 0.5) * 0.16);
    const x = dari[0] + (ke[0] - dari[0]) * f + (acak() - 0.5) * 50 * f;
    const y = dari[1] + (ke[1] - dari[1]) * f - Math.sin(f * Math.PI) * (120 + acak() * 60);
    c.beginPath();
    c.arc(x, y, 3 + acak() * 9, 0, Math.PI * 2);
    c.fill();
  }
}

/** Tanah menutup layar dari atas dan bawah. Latarnya dibiarkan tembus pandang. */
export function tutupTanah(c: Kuas, t: number, tutup: number): void {
  const acak = buatAcak(5);
  c.fillStyle = '#0d0704';
  for (const s of [-1, 1]) {
    const y = s < 0 ? -40 + tutup * (TINGGI / 2 + 90) : TINGGI + 40 - tutup * (TINGGI / 2 + 90);
    c.beginPath();
    c.moveTo(-20, s < 0 ? -20 : TINGGI + 20);
    for (let x = -20; x <= LEBAR + 20; x += 32) c.lineTo(x, y + (acak() - 0.5) * 90);
    c.lineTo(LEBAR + 20, s < 0 ? -20 : TINGGI + 20);
    c.fill();
  }
  for (let i = 0; i < 90; i++) {
    const mulai = acak() * 1.6;
    const jatuh = (t - mulai) * (0.7 + acak() * 0.6);
    const x = acak() * LEBAR;
    const r = 4 + acak() * 18;
    if (jatuh <= 0) continue;
    c.beginPath();
    c.arc(x, Math.min(TINGGI, jatuh * jatuh * 700 - 20), r, 0, Math.PI * 2);
    c.fill();
  }
}

/** Langit-langit gua dengan tiang penyangga kayu. Bagian tengahnya kosong. */
export function gua(c: Kuas, y: number, tinggi: number, biji: number): void {
  const acak = buatAcak(biji);
  c.fillStyle = TINTA;
  c.beginPath();
  c.moveTo(-10, -10);
  for (let x = -10; x <= LEBAR + 30; x += 34) {
    const tepi = Math.abs(x / LEBAR - 0.5) * 2;
    c.lineTo(x, y - tinggi * (1 - tepi ** 4 * 0.62) + (acak() - 0.3) * 62);
  }
  c.lineTo(LEBAR + 30, -10);
  c.fill();
  for (const s of [0.13, 0.36, 0.64, 0.87]) {
    const x = LEBAR * s;
    c.fillRect(x - 11, y - tinggi - 60, 22, tinggi + 70);
    c.fillRect(x - 85, y - tinggi * 0.83, 170, 18);
  }
}

/** Es yang menyelimuti seseorang. `beku` 0 sampai 1. */
export function kristal(c: Kuas, x: number, y: number, tinggi: number, beku: number, biji: number): void {
  if (beku <= 0) return;
  const acak = buatAcak(biji);
  c.fillStyle = 'rgba(214,232,232,0.5)';
  c.strokeStyle = 'rgba(244,250,246,0.85)';
  c.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const [px, h, m] = [x + (i - 3) * tinggi * 0.1, tinggi * (0.55 + acak() * 0.75) * beku, (i - 3) * 0.08 + (acak() - 0.5) * 0.15];
    c.beginPath();
    c.moveTo(px - tinggi * 0.09, y);
    c.lineTo(px + Math.sin(m) * h, y - Math.cos(m) * h);
    c.lineTo(px + tinggi * 0.09, y);
    c.fill();
    c.stroke();
  }
}

/** Jantung yang berdetak dan berpendar. */
export function jantung(c: Kuas, x: number, y: number, r: number, t: number, nyala = 1): void {
  const denyut = 1 + 0.16 * Math.max(0, Math.sin(t * 4.4)) ** 5 + 0.08 * Math.max(0, Math.sin(t * 4.4 - 0.9)) ** 5;
  if (nyala > 0) {
    const g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 5 * denyut);
    g.addColorStop(0, `rgba(255,120,60,${0.9 * nyala})`);
    g.addColorStop(0.3, `rgba(214,60,30,${0.4 * nyala})`);
    g.addColorStop(1, 'rgba(180,40,20,0)');
    c.fillStyle = g;
    c.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
  }
  di(c, x, y, r * denyut, () => {
    c.fillStyle = nyala > 0 ? '#5a140c' : TINTA;
    c.beginPath();
    c.moveTo(0.1, 1.1);
    c.bezierCurveTo(-0.9, 0.5, -1.05, -0.5, -0.45, -0.72);
    c.bezierCurveTo(-0.1, -0.85, 0.1, -0.7, 0.2, -0.5);
    c.bezierCurveTo(0.45, -0.9, 1, -0.6, 0.92, -0.05);
    c.bezierCurveTo(0.85, 0.5, 0.45, 0.8, 0.1, 1.1);
    c.fill();
    c.strokeStyle = c.fillStyle;
    garis(c, 0.26, [-0.25, -0.6], [-0.3, -1.1], [-0.05, -1.3]);
    garis(c, 0.2, [0.15, -0.6], [0.2, -1.05]);
  });
}

/** Deretan rumah kota. `nyala(i)` 0 sampai 1 untuk jendela rumah ke-i, dan `runtuh` 0 sampai 1 merobohkan atapnya. */
export function rumah(c: Kuas, y: number, biji: number, nyala: (i: number) => number, runtuh = 0, warna = '#4a2d16'): { x: number; atas: number; lebar: number }[] {
  const acak = buatAcak(biji);
  const letak: { x: number; atas: number; lebar: number }[] = [];
  let x = -30;
  for (let i = 0; x < LEBAR + 30; i++) {
    const lebar = 150 + acak() * 90;
    const tinggi = (190 + acak() * 170) * (1 - runtuh * (0.25 + acak() * 0.4));
    const puncak = (70 + acak() * 80) * (1 - runtuh);
    const [atas, patah] = [y - tinggi, acak()];
    c.fillStyle = warna;
    c.beginPath();
    c.moveTo(x, y + 20);
    c.lineTo(x, atas + runtuh * 60 * patah);
    if (runtuh < 1) c.lineTo(x - 12 * (1 - runtuh), atas + runtuh * 60 * patah);
    c.lineTo(x + lebar * 0.5, atas - puncak);
    c.lineTo(x + lebar * 0.7, atas - puncak * 0.55 + runtuh * 70 * (1 - patah));
    c.lineTo(x + lebar + 12 * (1 - runtuh), atas + runtuh * 90 * (1 - patah));
    c.lineTo(x + lebar, y + 20);
    c.fill();
    if (acak() < 0.6) c.fillRect(x + lebar * 0.72, atas - puncak - 26, 24, y - atas + puncak);
    const terang = nyala(i);
    for (let j = 0; j < 4; j++) {
      const [jx, jy] = [x + lebar * (j % 2 ? 0.62 : 0.2), atas + 34 + Math.floor(j / 2) * 82];
      if (jy > y - 60) continue;
      c.fillStyle = terang > 0.02 ? `rgba(255,206,120,${0.95 * terang})` : 'rgba(23,13,7,0.75)';
      c.fillRect(jx, jy, lebar * 0.17, 42);
    }
    letak.push({ x: x + lebar / 2, atas, lebar });
    x += lebar + 14;
  }
  return letak;
}

/** Lidah api setinggi `tinggi`. */
export function kobaran(c: Kuas, x: number, y: number, lebar: number, tinggi: number, t: number): void {
  if (tinggi < 4) return;
  for (const [k, warna] of [[1, 'rgba(196,62,18,0.85)'], [0.68, 'rgba(255,140,44,0.9)'], [0.36, 'rgba(255,226,150,0.95)']] as const) {
    c.fillStyle = warna;
    c.beginPath();
    c.moveTo(x - (lebar / 2) * k, y);
    for (let i = 0; i <= 6; i++) {
      const px = x + ((i / 6 - 0.5) * lebar * k);
      const h = tinggi * k * (i % 2 ? 1 : 0.45) * (0.8 + 0.2 * Math.sin(t * (7 + i) + i * 2.1 + x)) * (1 - Math.abs(i / 6 - 0.5) * 0.7);
      c.quadraticCurveTo(px - lebar * 0.05 * k, y - h * 0.4, px + Math.sin(t * 5 + i + x) * 8, y - h);
    }
    c.quadraticCurveTo(x + (lebar / 2) * k, y - tinggi * 0.2 * k, x + (lebar / 2) * k, y);
    c.fill();
  }
}

/** Ratu berkerudung panjang. `obor` 0 sampai 1 mengangkat apinya. */
export function ratu(c: Kuas, x: number, y: number, tinggi: number, obor: number, t: number): void {
  const [tx, ty] = [0.3, -0.5 - 0.5 * obor];
  di(c, x, y, tinggi, () => {
    c.beginPath();
    c.moveTo(-0.42, 0);
    c.quadraticCurveTo(-0.2, -0.3, -0.12, -0.58);
    c.lineTo(-0.13, -0.74);
    c.quadraticCurveTo(-0.1, -1.02, 0.01, -1.02);
    c.quadraticCurveTo(0.12, -1.0, 0.11, -0.74);
    c.lineTo(0.12, -0.58);
    c.quadraticCurveTo(0.2, -0.3, 0.42, 0);
    c.fill();
    // Kerudung yang jatuh di belakangnya.
    c.beginPath();
    c.moveTo(0, -1.03);
    c.quadraticCurveTo(-0.2, -0.95, -0.2, -0.6);
    c.quadraticCurveTo(-0.28, -0.2, -0.7, 0);
    c.lineTo(-0.2, 0);
    c.fill();
    for (const s of [-0.08, -0.04, 0, 0.04, 0.08]) garis(c, 0.018, [s, -0.97], [s * 1.6, -1.13 + Math.abs(s) * 0.5]);
    c.strokeStyle = UKIR;
    for (const f of [-0.24, -0.13, 0.13, 0.24]) lengkung(c, 0.008, [f * 0.3, -0.56], [f * 0.6, -0.3], [f * 1.45, -0.02]);
    lengkung(c, 0.012, [-0.1, -0.7], [0, -0.6], [0.1, -0.7]);
    lengkung(c, 0.01, [-0.05, -0.76], [-0.17, -0.5], [-0.42, -0.04]);
    lengkung(c, 0.009, [0.05, -0.8], [-0.01, -0.88], [0.04, -0.97]);
    c.strokeStyle = TINTA;
    garis(c, 0.05, [0.08, -0.68], [0.22, -0.52 - 0.18 * obor], [tx, ty]);
    garis(c, 0.03, [tx, ty + 0.1], [tx + 0.02, ty - 0.16]);
  });
  kobaran(c, x + (tx + 0.02) * tinggi, y + (ty - 0.14) * tinggi, 46, 90, t);
}

/** Napas yang ditarik dari satu tempat ke tempat lain. */
export function napas(c: Kuas, dari: readonly [number, number], ke: readonly [number, number], maju: number, t: number, biji: number): void {
  if (maju <= 0) return;
  c.lineCap = 'round';
  for (let j = 0; j < 3; j++) {
    c.strokeStyle = `rgba(255,236,196,${0.5 - j * 0.12})`;
    c.lineWidth = 7 - j * 2;
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = (i / 24) * maju;
      const x = dari[0] + (ke[0] - dari[0]) * u;
      const y = dari[1] + (ke[1] - dari[1]) * u - Math.sin(u * Math.PI) * 120 + Math.sin(u * 13 + t * 2.4 + biji + j) * 16 * (1 - u);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
}
