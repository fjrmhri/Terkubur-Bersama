import { buatAcak } from '../../bersama/acak';

/** Kuas untuk cerita masa lalu: siluet di atas perkamen yang diterangi api. Satuan gambarnya 1600 x 900. */
export type Kuas = CanvasRenderingContext2D;

export const LEBAR = 1600;
export const TINGGI = 900;
/** Garis tanah di sebagian besar babak. */
export const TANAH = 690;
const TINTA = '#170d07';

export const jepit = (n: number, a = 0, b = 1): number => Math.min(b, Math.max(a, n));
/** Kemajuan halus dari 0 ke 1 di antara dua waktu. */
export const antara = (t: number, dari: number, sampai: number): number => {
  const n = jepit((t - dari) / (sampai - dari));
  return n * n * (3 - 2 * n);
};

let perkamen: HTMLCanvasElement | null = null;
/** Lembar perkamen hangus. Dihitung sekali, lalu dipakai semua babak. */
function lembar(): HTMLCanvasElement {
  if (perkamen) return perkamen;
  perkamen = document.createElement('canvas');
  perkamen.width = LEBAR / 2;
  perkamen.height = TINGGI / 2;
  const c = perkamen.getContext('2d')!;
  c.scale(0.5, 0.5);
  const dasar = c.createRadialGradient(LEBAR / 2, TINGGI * 0.55, 60, LEBAR / 2, TINGGI * 0.5, LEBAR * 0.62);
  for (const [n, w] of [[0, '#d3a560'], [0.4, '#b3803f'], [0.72, '#6d4320'], [1, '#1d0f07']] as const) dasar.addColorStop(n, w);
  c.fillStyle = dasar;
  c.fillRect(0, 0, LEBAR, TINGGI);
  const acak = buatAcak(77);
  // Serat dan noda.
  for (let i = 0; i < 900; i++) {
    const [x, y] = [acak() * LEBAR, acak() * TINGGI];
    c.strokeStyle = acak() < 0.5 ? `rgba(60,32,12,${0.05 + acak() * 0.08})` : `rgba(255,226,170,${0.03 + acak() * 0.05})`;
    c.lineWidth = 0.6 + acak() * 1.6;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 40 * acak(), y + 14 * (acak() - 0.5), x + 30 + 90 * acak(), y + 10 * (acak() - 0.5));
    c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [acak() * LEBAR, acak() * TINGGI, 30 + acak() * 130];
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, `rgba(50,24,8,${0.06 + acak() * 0.12})`);
    g.addColorStop(1, 'rgba(50,24,8,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return perkamen;
}

/** Perkamen dengan cahaya api yang bergerak. `terang` 0 sampai 1. */
export function latar(c: Kuas, t: number, terang = 1): void {
  c.globalAlpha = 1;
  c.fillStyle = '#0a0503';
  c.fillRect(0, 0, LEBAR, TINGGI);
  c.globalAlpha = terang * (0.88 + 0.07 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1));
  c.drawImage(lembar(), 0, 0, LEBAR, TINGGI);
  c.globalAlpha = 1;
  const [x, y] = [LEBAR * (0.5 + 0.02 * Math.sin(t * 3.1)), TINGGI * (0.52 + 0.015 * Math.sin(t * 4.7))];
  const api = c.createRadialGradient(x, y, 40, x, y, 640);
  api.addColorStop(0, `rgba(255,190,96,${0.3 * terang})`);
  api.addColorStop(1, 'rgba(255,150,60,0)');
  c.fillStyle = api;
  c.fillRect(0, 0, LEBAR, TINGGI);
}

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

export type SikapOrang = 'berdiri' | 'menggali' | 'berlutut' | 'mengangkat' | 'rebah';

/** Orang berjubah. `gerak` 0 sampai 1 untuk satu ayunan sekop. */
export function orang(c: Kuas, x: number, y: number, tinggi: number, sikap: SikapOrang, warna: string | null = null, gerak = 0, balik = false): void {
  const condong = sikap === 'menggali' ? 0.12 + 0.3 * Math.sin(gerak * Math.PI) : sikap === 'rebah' ? -Math.PI / 2 : 0;
  di(c, x, y, tinggi, () => {
    const pendek = sikap === 'berlutut' ? 0.68 : 1;
    c.beginPath();
    c.moveTo(-0.2 - (1 - pendek) * 0.2, 0);
    c.quadraticCurveTo(-0.15, -0.45 * pendek, -0.15, -0.7 * pendek);
    c.quadraticCurveTo(-0.12, -0.78 * pendek, -0.055, -0.79 * pendek);
    c.quadraticCurveTo(-0.14, -0.97 * pendek, 0.02, -1.02 * pendek);
    c.quadraticCurveTo(0.14, -0.94 * pendek, 0.065, -0.79 * pendek);
    c.quadraticCurveTo(0.12, -0.78 * pendek, 0.15, -0.7 * pendek);
    c.quadraticCurveTo(0.15, -0.45 * pendek, 0.2 + (1 - pendek) * 0.2, 0);
    c.fill();
    if (warna) {
      c.strokeStyle = warna;
      garis(c, 0.045, [-0.15, -0.47 * pendek], [0.15, -0.5 * pendek]);
      c.strokeStyle = TINTA;
    }
    if (sikap === 'menggali') {
      const s = Math.sin(gerak * Math.PI);
      const [gx, gy] = [0.52 + s * 0.12, -0.06 - s * 0.42];
      garis(c, 0.06, [0.06, -0.66], [0.3, -0.44 - s * 0.1]);
      garis(c, 0.06, [0.02, -0.6], [0.16, -0.62]);
      garis(c, 0.025, [0.05, -0.74], [gx, gy]);
      c.beginPath();
      c.ellipse(gx + 0.05, gy + 0.03, 0.09, 0.055, 0.9 - s * 1.3, 0, Math.PI * 2);
      c.fill();
    } else if (sikap === 'mengangkat') {
      garis(c, 0.055, [-0.09, -0.68], [-0.24, -0.92], [-0.2, -1.18 - gerak * 0.06]);
      garis(c, 0.055, [0.09, -0.68], [0.25, -0.92], [0.2, -1.2 + gerak * 0.06]);
    } else if (sikap === 'berlutut') garis(c, 0.055, [0.06, -0.42], [0.24, -0.3], [0.33, -0.1]);
  }, balik, balik ? -condong : condong);
}

/** Raja bermahkota. `lengan` 0 sampai 1 mengangkat kedua tangannya. */
export function raja(c: Kuas, x: number, y: number, tinggi: number, lengan = 0, duduk = false): void {
  di(c, x, y, tinggi, () => {
    if (duduk) {
      c.beginPath();
      c.moveTo(-0.42, 0);
      c.lineTo(-0.36, -1.25);
      c.lineTo(-0.2, -1.12);
      c.lineTo(0, -1.42);
      c.lineTo(0.2, -1.12);
      c.lineTo(0.36, -1.25);
      c.lineTo(0.42, 0);
      c.fill();
      c.fillStyle = '#3a2210';
      c.fillRect(-0.24, -1.02, 0.48, 1.02);
      c.fillStyle = TINTA;
      for (const s of [-1, 1]) garis(c, 0.09, [s * 0.4, -0.02], [s * 0.4, -0.5], [s * 0.2, -0.52]);
    }
    const t = duduk ? 0.86 : 1;
    c.beginPath();
    c.moveTo(-0.26, 0);
    c.quadraticCurveTo(-0.24, -0.45 * t, -0.16, -0.72 * t);
    c.lineTo(-0.07, -0.76 * t);
    c.quadraticCurveTo(-0.12, -0.97 * t, 0, -0.98 * t);
    c.quadraticCurveTo(0.12, -0.97 * t, 0.07, -0.76 * t);
    c.lineTo(0.16, -0.72 * t);
    c.quadraticCurveTo(0.24, -0.45 * t, 0.26, 0);
    c.fill();
    c.beginPath();
    c.moveTo(-0.1, -0.93 * t);
    [[-0.13, -1.12], [-0.06, -1.03], [0, -1.17], [0.06, -1.03], [0.13, -1.12], [0.1, -0.93]].forEach(([a, b]) => c.lineTo(a!, b! * t));
    c.fill();
    for (const s of [-1, 1]) {
      const [sx, sy] = [s * (0.27 + 0.04 * lengan), -0.45 * t - 0.42 * lengan];
      const [ux, uy] = [s * (0.24 - 0.05 * lengan), -0.3 * t - 0.92 * lengan];
      garis(c, 0.07, [s * 0.13, -0.68 * t], [sx, sy], [ux, uy]);
      if (lengan > 0.4) for (const j of [-0.05, 0, 0.05]) garis(c, 0.02, [ux, uy], [ux + j, uy - 0.1]);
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
      garis(c, tebal * tumbuh, [px, py], [(px + ux) / 2 + (acak() - 0.5) * 0.04, (py + uy) / 2], [ux, uy]);
      if (sisa) for (let i = 0; i < (sisa > 2 ? 3 : 2); i++) dahan(ux, uy, arah + (acak() - 0.5) * 1.7, panjang * (0.55 + acak() * 0.25), tebal * 0.6, sisa - 1);
      else if (daun > 0) {
        c.beginPath();
        c.arc(ux, uy, 0.045 * daun * (0.6 + acak()), 0, Math.PI * 2);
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
    c.moveTo(-0.32, 0);
    c.lineTo(-0.3, -0.7);
    c.quadraticCurveTo(0, -1.15, 0.3, -0.7);
    c.lineTo(0.32, 0);
    c.fill();
  });
}

/** Segel bundar dengan tanda di tengahnya. `retak` 0 sampai 1 membelahnya. */
export function segel(c: Kuas, x: number, y: number, r: number, t: number, retak = 0, nyala = 0): void {
  c.save();
  c.translate(x, y);
  if (nyala > 0) {
    const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.6);
    g.addColorStop(0, `rgba(255,214,130,${0.85 * nyala})`);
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
