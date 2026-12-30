import { buatAcak } from '../../bersama/acak';
import type { NomorWilayah } from '../../data/wilayah';
import { akar, air, di, kristal, pohon, raja, rumah, tanah, type Kuas } from './siluet';

export const UKURAN_PETA = { lebar: 1720, tinggi: 1000 } as const;
/** Letak setiap wilayah di lembar peta, dalam persen. Nol adalah markas. */
export const LETAK_WILAYAH: Record<NomorWilayah | 0, readonly [x: number, y: number]> = { 0: [49, 82], 1: [16, 30], 2: [36, 50], 3: [49, 19], 4: [68, 42], 5: [86, 21] };
const TINTA = '#2a170b';
/** Ukuran satu sketsa di peta. Digambar di bidang 1600 × 900 lalu dikecilkan. */
const SKETSA = { lebar: 430, tinggi: 242 };
const SAPUAN: Record<NomorWilayah, string> = { 1: '86,104,46', 2: '46,104,108', 3: '78,118,156', 4: '168,74,30', 5: '104,58,128' };

function menara(c: Kuas, x: number, y: number, tinggi: number): void {
  di(c, x, y, tinggi, () => {
    c.fillRect(-0.16, -0.74, 0.32, 0.74);
    c.beginPath();
    c.moveTo(-0.21, -0.74);
    c.lineTo(0, -1.1);
    c.lineTo(0.21, -0.74);
    c.fill();
    c.fillRect(-0.012, -1.26, 0.024, 0.2);
    c.fillRect(-0.06, -1.21, 0.12, 0.024);
    c.fillRect(0.16, -0.4, 0.62, 0.4);
    c.beginPath();
    c.moveTo(0.12, -0.4);
    c.lineTo(0.3, -0.56);
    c.lineTo(0.72, -0.56);
    c.lineTo(0.84, -0.4);
    c.fill();
    c.fillStyle = '#d9b06a';
    for (const [jx, jy] of [[0, -0.52], [0.32, -0.16], [0.5, -0.16], [0.68, -0.16]] as const) {
      c.beginPath();
      c.arc(jx, jy, 0.045, Math.PI, 0);
      c.rect(jx - 0.045, jy, 0.09, 0.1);
      c.fill();
    }
  });
}

function gunung(c: Kuas, y: number): void {
  for (const [x, l, t] of [[430, 420, 380], [1160, 460, 430], [800, 560, 600]] as const) {
    c.fillStyle = TINTA;
    c.beginPath();
    c.moveTo(x - l, y);
    c.lineTo(x - l * 0.34, y - t * 0.62);
    c.lineTo(x, y - t);
    c.lineTo(x + l * 0.4, y - t * 0.52);
    c.lineTo(x + l, y);
    c.fill();
    c.fillStyle = 'rgba(226,232,226,0.8)';
    c.beginPath();
    c.moveTo(x - l * 0.2, y - t * 0.77);
    c.lineTo(x, y - t);
    c.lineTo(x + l * 0.2, y - t * 0.76);
    c.lineTo(x + l * 0.08, y - t * 0.7);
    c.lineTo(x, y - t * 0.79);
    c.lineTo(x - l * 0.1, y - t * 0.68);
    c.fill();
  }
  // Mulut tambang yang disangga kayu.
  c.fillStyle = '#c9a062';
  c.fillRect(700, y - 170, 200, 170);
  c.fillStyle = TINTA;
  c.fillRect(722, y - 146, 156, 146);
}

const LUKIS: Record<NomorWilayah, (c: Kuas) => void> = {
  1: (c) => {
    for (const [x, t, b] of [[330, 480, 3], [620, 640, 9], [930, 560, 5], [1240, 500, 12]] as const) pohon(c, x, 720, t, b);
    for (const [x, a, b] of [[620, 0.3, 4], [620, 2.8, 6], [930, 0.5, 8]] as const) akar(c, x, 730, a, 330, b, 1, 15);
    tanah(c, 735, 5);
  },
  2: (c) => {
    menara(c, 640, 690, 520);
    air(c, 660, 0.7, 'rgba(38,70,70,0.86)');
    for (const y of [735, 790]) air(c, y, y, 'rgba(23,13,7,0.35)');
  },
  3: (c) => {
    gunung(c, 730);
    kristal(c, 1010, 735, 190, 1, 4);
    kristal(c, 520, 735, 150, 1, 9);
  },
  4: (c) => {
    rumah(c, 720, 8, (i) => (i % 3 ? 0.9 : 0), 0.32, TINTA);
    c.strokeStyle = 'rgba(42,23,11,0.45)';
    c.lineWidth = 26;
    c.lineCap = 'round';
    for (const x of [420, 860, 1180]) {
      c.beginPath();
      c.moveTo(x, 420);
      c.bezierCurveTo(x + 60, 330, x - 60, 260, x + 40, 150);
      c.stroke();
    }
  },
  5: (c) => {
    raja(c, 800, 760, 560, 0, true);
    for (const s of [-1, 1]) for (const i of [1, 2]) {
      c.fillStyle = TINTA;
      c.fillRect(800 + s * (240 + i * 130) - 22, 330 + i * 40, 44, 430 - i * 40);
      c.fillRect(800 + s * (240 + i * 130) - 38, 316 + i * 40, 76, 24);
    }
  },
};

function sketsa(n: NomorWilayah, terbuka: boolean): HTMLCanvasElement {
  const k = document.createElement('canvas');
  k.width = SKETSA.lebar;
  k.height = SKETSA.tinggi;
  const c = k.getContext('2d')!;
  c.scale(SKETSA.lebar / 1600, SKETSA.tinggi / 900);
  LUKIS[n](c);
  if (terbuka) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = `rgba(${SAPUAN[n]},0.34)`;
    c.fillRect(0, 0, 1600, 900);
  }
  // Tepinya memudar ke kertas.
  c.globalCompositeOperation = 'destination-in';
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.translate(SKETSA.lebar / 2, SKETSA.tinggi * 0.56);
  c.scale(1, SKETSA.tinggi / SKETSA.lebar);
  const g = c.createRadialGradient(0, 0, SKETSA.lebar * 0.2, 0, 0, SKETSA.lebar * 0.5);
  g.addColorStop(0, '#000');
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(-SKETSA.lebar, -SKETSA.lebar, SKETSA.lebar * 2, SKETSA.lebar * 2);
  return k;
}

/** Lembar kulit bertepi tidak rata dan hangus. */
function kulit(c: Kuas): void {
  const { lebar, tinggi } = UKURAN_PETA;
  const acak = buatAcak(31);
  const tepi = new Path2D();
  const titik: [number, number][] = [];
  const sisi = (n: number, buat: (t: number) => [number, number]) => {
    for (let i = 0; i < n; i++) titik.push(buat(i / n));
  };
  const naik = () => 12 + acak() * 22 + (acak() < 0.08 ? 26 : 0);
  sisi(46, (t) => [t * lebar, naik()]);
  sisi(28, (t) => [lebar - naik(), t * tinggi]);
  sisi(46, (t) => [lebar - t * lebar, tinggi - naik()]);
  sisi(28, (t) => [naik(), tinggi - t * tinggi]);
  titik.forEach(([x, y], i) => (i ? tepi.lineTo(x, y) : tepi.moveTo(x, y)));
  tepi.closePath();
  c.clip(tepi);
  const dasar = c.createRadialGradient(lebar * 0.48, tinggi * 0.45, 100, lebar * 0.5, tinggi * 0.5, lebar * 0.62);
  for (const [n, w] of [[0, '#cfa365'], [0.5, '#b98a4c'], [0.82, '#8f6331'], [1, '#4a2c12']] as const) dasar.addColorStop(n, w);
  c.fillStyle = dasar;
  c.fillRect(0, 0, lebar, tinggi);
  for (let i = 0; i < 1500; i++) {
    const [x, y] = [acak() * lebar, acak() * tinggi];
    c.strokeStyle = acak() < 0.5 ? `rgba(70,38,14,${0.05 + acak() * 0.08})` : `rgba(255,228,176,${0.04 + acak() * 0.05})`;
    c.lineWidth = 0.6 + acak() * 1.4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 30 * acak(), y + 14 * (acak() - 0.5), x + 20 + 70 * acak(), y + 12 * (acak() - 0.5));
    c.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const [x, y, r] = [acak() * lebar, acak() * tinggi, 40 + acak() * 130];
    const g = c.createRadialGradient(x, y, r * 0.3, x, y, r);
    g.addColorStop(0, `rgba(66,34,10,${0.05 + acak() * 0.12})`);
    g.addColorStop(0.85, `rgba(66,34,10,${0.06 + acak() * 0.1})`);
    g.addColorStop(1, 'rgba(66,34,10,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Bekas lipatan.
  for (const x of [1 / 3, 2 / 3]) {
    const g = c.createLinearGradient(lebar * x - 14, 0, lebar * x + 14, 0);
    for (const [n, w] of [[0, 'rgba(60,30,10,0)'], [0.46, 'rgba(60,30,10,0.2)'], [0.54, 'rgba(255,230,180,0.18)'], [1, 'rgba(255,230,180,0)']] as const) g.addColorStop(n, w);
    c.fillStyle = g;
    c.fillRect(lebar * x - 14, 0, 28, tinggi);
  }
  c.strokeStyle = 'rgba(24,10,3,0.85)';
  c.shadowColor = 'rgba(24,10,3,0.9)';
  c.shadowBlur = 34;
  c.lineWidth = 12;
  c.stroke(tepi);
  c.stroke(tepi);
  c.shadowBlur = 0;
}

/** Jalan putus-putus dari markas ke wilayah pertama, lalu ke wilayah berikutnya. */
function jalan(c: Kuas, tertinggi: number): void {
  const titik = ([0, 1, 2, 3, 4, 5] as const).map((n) => [(LETAK_WILAYAH[n][0] / 100) * UKURAN_PETA.lebar, (LETAK_WILAYAH[n][1] / 100) * UKURAN_PETA.tinggi + (n ? 70 : 0)] as const);
  c.lineCap = 'round';
  c.lineWidth = 7;
  c.setLineDash([3, 19]);
  for (let i = 1; i < titik.length; i++) {
    const [[ax, ay], [bx, by]] = [titik[i - 1]!, titik[i]!];
    c.strokeStyle = i <= tertinggi ? 'rgba(122,26,14,0.95)' : 'rgba(42,23,11,0.3)';
    c.beginPath();
    c.moveTo(ax, ay);
    const lengkung = i === 1 ? -150 : 90 * (i % 2 ? 1 : -1);
    c.quadraticCurveTo((ax + bx) / 2 + (i === 1 ? -120 : 0), (ay + by) / 2 + lengkung * (i === 1 ? -1 : 1), bx, by);
    c.stroke();
  }
  c.setLineDash([]);
}

/** Mawar angin di pojok kosong. */
function mawarAngin(c: Kuas, x: number, y: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.strokeStyle = c.fillStyle = 'rgba(42,23,11,0.62)';
  c.lineWidth = 2.5;
  for (const j of [0.62, 0.7]) {
    c.beginPath();
    c.arc(0, 0, r * j, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    c.save();
    c.rotate((i / 8) * Math.PI * 2);
    const p = i % 2 ? 0.6 : 1;
    c.beginPath();
    c.moveTo(0, -r * p);
    c.lineTo(r * 0.09, -r * 0.13);
    c.lineTo(0, 0);
    c.fill();
    c.beginPath();
    c.moveTo(0, -r * p);
    c.lineTo(-r * 0.09, -r * 0.13);
    c.lineTo(0, 0);
    c.stroke();
    c.restore();
  }
  c.font = `${r * 0.36}px "IM Fell English", serif`;
  c.textAlign = 'center';
  c.fillText('U', 0, -r * 1.08);
  c.restore();
}

/** Menggambar seluruh lembar peta. Wilayah di atas `tertinggi` masih berupa sketsa pudar. */
export function gambarPeta(kanvas: HTMLCanvasElement, tertinggi: number): void {
  kanvas.width = UKURAN_PETA.lebar;
  kanvas.height = UKURAN_PETA.tinggi;
  const c = kanvas.getContext('2d')!;
  c.save();
  kulit(c);
  jalan(c, tertinggi);
  for (const n of [1, 2, 3, 4, 5] as const) {
    const [x, y] = LETAK_WILAYAH[n];
    c.globalAlpha = n <= tertinggi ? 1 : 0.26;
    c.drawImage(sketsa(n, n <= tertinggi), (x / 100) * UKURAN_PETA.lebar - SKETSA.lebar / 2, (y / 100) * UKURAN_PETA.tinggi - SKETSA.tinggi / 2);
  }
  c.globalAlpha = 1;
  // Markas: api unggun di antara dua tenda.
  const [mx, my] = [(LETAK_WILAYAH[0][0] / 100) * UKURAN_PETA.lebar, (LETAK_WILAYAH[0][1] / 100) * UKURAN_PETA.tinggi];
  for (const s of [-1, 1]) di(c, mx + s * 88, my + 26, 86, () => {
    c.beginPath();
    c.moveTo(-0.62, 0);
    c.lineTo(0, -0.95);
    c.lineTo(0.62, 0);
    c.lineTo(0.16, 0);
    c.lineTo(0, -0.42);
    c.lineTo(-0.16, 0);
    c.fill();
  });
  mawarAngin(c, UKURAN_PETA.lebar * 0.665, UKURAN_PETA.tinggi * 0.8, 88);
  c.restore();
}
