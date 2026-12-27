import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, PlaneGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Benda, Titik } from '../../bersama/ruangan';
import { olah } from './bentuk';
import { antara, letakkan, tanpaPunggung, type Acak, type Perabot, type Persegi } from './perabot';
import { akarLancip } from './rupa-dasar';
import type { Tema } from './tema';

const ARANG = 0x1c1715;
const ARANG_TERANG = 0x342923;
const PLESTER = 0x6f665e;
const BATA = 0x5f3f35;
const BATA_GELAP = 0x3a2722;
const BESI = 0x2e2d2f;
const HITAM = 0x070606;
/** Warna kaca yang di baliknya masih ada nyala. */
const KACA_MENYALA = [0xffa24a, 0xff8a34, 0xffbe6e] as const;
const BARA = [0xff7a2a, 0xe04a18, 0xffa040] as const;

type Muka = { potongan: BufferGeometry[]; menyala: BufferGeometry[] };
/** Perabot kota selalu punya bagian yang menyala. */
type PerabotKota = Perabot & { menyala: BufferGeometry[]; tempelan: BufferGeometry[] };
const kosongkan = (): PerabotKota => ({ potongan: [], tempelan: [], api: [], menyala: [], cahaya: [] });

/** Satu jendela di titik nol, menghadap +z. Sebagian gelap, dan sesekali ada yang berdiri di baliknya. */
function jendela(a: Acak, m: Muka, x: number, y: number, l: number, h: number, t: Tema): void {
  const nyala = a() < 0.68;
  const kayu = (lebar: number, tinggi: number, px: number, py: number, dalam = 0.12, miring = 0) =>
    m.potongan.push(olah(new BoxGeometry(lebar, tinggi, dalam), { warna: a() < 0.4 ? ARANG : t.kayu, goyang: 0.012, ragam: 0.3, posisi: [px, py, 0.05], putar: [0, 0, miring] }));
  const kaca = olah(new PlaneGeometry(l, h), { warna: nyala ? KACA_MENYALA[Math.floor(a() * 3)]! : HITAM, ragam: nyala ? 0.12 : 0, posisi: [x, y, 0.045] });
  (nyala ? m.menyala : m.potongan).push(kaca);
  kayu(l + 0.24, 0.13, x, y + h / 2 + 0.05);
  kayu(l + 0.34, 0.12, x, y - h / 2 - 0.05, 0.22);
  for (const s of [-1, 1]) kayu(0.11, h + 0.1, x + s * (l / 2 + 0.05), y);
  kayu(0.05, h, x, y, 0.07);
  kayu(l, 0.05, x, y + h * 0.12, 0.07);
  if (nyala && a() < 0.22) {
    // Bayangan orang yang berdiri diam di dalam rumah.
    const dx = x + antara(a, -0.12, 0.12) * l;
    m.potongan.push(
      olah(new SphereGeometry(0.13, 7, 6), { warna: HITAM, ragam: 0, skala: [0.9, 1.15, 0.12], posisi: [dx, y + h * 0.12, 0.06] }),
      olah(new CylinderGeometry(0.12, 0.27, h * 0.52, 7), { warna: HITAM, ragam: 0, skala: [1, 1, 0.08], posisi: [dx, y - h * 0.24, 0.06] }),
    );
  }
  for (const s of [-1, 1]) {
    if (a() < 0.45) continue;
    // Daun jendela yang tinggal menggantung.
    m.potongan.push(olah(new BoxGeometry(l * 0.5, h, 0.045, 1, 3, 1), { warna: ARANG_TERANG, goyang: 0.018, ragam: 0.4, posisi: [x + s * (l * 0.78 + 0.1), y - (a() < 0.3 ? 0.14 : 0), 0.08], putar: [0, s * -antara(a, 0.1, 0.5), a() < 0.3 ? s * 0.16 : 0] }));
  }
}

/** Muka rumah: bata di bawah, plester retak dan rangka kayu hangus di atas. Dibuat menghadap +z dengan dasar di titik nol. */
function mukaRumah(panjang: number, tinggi: number, a: Acak, t: Tema): Muka {
  const m: Muka = { potongan: [], menyala: [] };
  const bawah = Math.min(tinggi, 1.5);
  const bata = (x: number, y: number, l: number, h: number, warna: number) =>
    m.potongan.push(olah(new BoxGeometry(l, h, 0.12), { warna: new Color(warna).multiplyScalar(antara(a, 0.7, 1.1)), goyang: 0.014, ragam: 0.3, posisi: [x, y, 0.01] }));
  for (let y = 0, i = 0; y < bawah - 0.1; y += 0.3, i++) {
    for (let s = -panjang / 2 - (i % 2 ? 0.35 : 0); s < panjang / 2 - 0.05; ) {
      const awal = Math.max(-panjang / 2, s);
      const akhir = Math.min(panjang / 2, s + antara(a, 0.6, 0.85));
      s = akhir;
      if (akhir - awal > 0.1 && a() > 0.09) bata((awal + akhir) / 2, y + 0.15, akhir - awal - 0.03, 0.27, a() < 0.25 ? t.batuGelap : a() < 0.4 ? BATA_GELAP : BATA);
    }
  }
  if (tinggi < 2.6) return m;
  // Plester yang mengelupas di atas batanya.
  for (let i = 0; i < panjang * 1.1; i++) {
    const l = antara(a, 0.7, 1.5);
    const x = antara(a, -0.5, 0.5) * (panjang - l);
    m.potongan.push(olah(new BoxGeometry(l, antara(a, 0.5, 1.1), 0.05, 2, 2, 1), { warna: new Color(PLESTER).multiplyScalar(antara(a, 0.5, 0.95)), goyang: 0.025, ragam: 0.22, posisi: [x, antara(a, bawah + 0.3, tinggi - 0.4), -0.03] }));
  }
  const balok = (x: number, y: number, l: number, h: number, miring = 0) =>
    m.potongan.push(olah(new BoxGeometry(l, h, 0.16, Math.max(1, Math.round(l)), Math.max(1, Math.round(h)), 1), { warna: a() < 0.3 ? 0x2d231d : ARANG, goyang: 0.022, ragam: 0.4, posisi: [x, y, 0.03], putar: [0, 0, miring] }));
  balok(0, bawah + 0.08, panjang + 0.05, 0.2);
  balok(0, tinggi - 0.14, panjang + 0.05, 0.2);
  const petak = Math.max(1, Math.round(panjang / 2.5));
  const lebar = panjang / petak;
  for (let i = 0; i <= petak; i++) balok(-panjang / 2 + i * lebar, (bawah + tinggi) / 2, 0.17, tinggi - bawah);
  for (let i = 0; i < petak; i++) {
    const x = -panjang / 2 + (i + 0.5) * lebar;
    if (lebar > 1.7 && a() < 0.62) jendela(a, m, x, (bawah + tinggi) / 2 + 0.04, antara(a, 0.75, 1.05), antara(a, 1.15, 1.5), t);
    else balok(x, (bawah + tinggi) / 2, Math.hypot(lebar, tinggi - bawah) * 0.92, 0.15, (a() < 0.5 ? 1 : -1) * Math.atan2(tinggi - bawah, lebar));
    if (lebar > 1.7 && a() < 0.2) {
      // Pintu yang dipaku dari luar.
      m.potongan.push(olah(new BoxGeometry(1.05, 1.95, 0.06, 1, 3, 1), { warna: ARANG_TERANG, goyang: 0.02, ragam: 0.35, posisi: [x, 0.97, 0.07] }));
      for (const [y, putar] of [[0.55, 0.22], [1.15, -0.16], [1.6, 0.1]] as const) m.potongan.push(olah(new BoxGeometry(1.4, 0.17, 0.05), { warna: t.kayu, goyang: 0.015, posisi: [x, y, 0.13], putar: [0, 0, putar + antara(a, -0.05, 0.05)] }));
    }
  }
  return m;
}

/** Rangka atap yang tersisa: kuda-kuda hangus, sebagian patah. */
function atapHangus(panjang: number, dalam: number, tinggi: number, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const puncak = Math.min(2.6, 0.9 + dalam * 0.35);
  const n = Math.max(2, Math.round(panjang / 1.5));
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (panjang - 0.3);
    for (const s of [-1, 1]) {
      const sisa = a() < 0.25 ? antara(a, 0.35, 0.7) : 1;
      const p = Math.hypot(dalam / 2, puncak);
      const sudut = Math.atan2(puncak, dalam / 2);
      const g = new BoxGeometry(0.13, 0.13, p * sisa, 1, 1, 3).translate(0, 0, (-p * sisa) / 2);
      hasil.push(olah(g, { warna: ARANG, goyang: 0.025, ragam: 0.4, putar: [sudut * -1, s > 0 ? 0 : Math.PI, 0], posisi: [x, tinggi, (s * dalam) / 2] }));
    }
  }
  if (a() < 0.75) hasil.push(olah(new BoxGeometry(panjang * antara(a, 0.5, 1), 0.15, 0.15, 5, 1, 1), { warna: ARANG, goyang: 0.03, posisi: [0, tinggi + puncak, 0] }));
  return hasil;
}

/** Tembok kota: deretan muka rumah. Blok yang tebal menjadi rumah utuh dengan rangka atap. */
export function dindingKota(b: Benda, a: Acak, t: Tema): PerabotKota {
  const hasil = kosongkan();
  const inti = (g: BoxGeometry, x: number, y: number, z: number, warna: number, goyang = 0.04) => hasil.potongan.push(olah(g, { warna, goyang, ragam: 0.35, posisi: [b.x + x, y, b.z + z] }));
  if (b.rendah) {
    // Sisa tembok setinggi pinggang.
    const mendatar = b.lebar >= b.dalam;
    const [panjang, tebal] = mendatar ? [b.lebar, b.dalam] : [b.dalam, b.lebar];
    const baris = Math.max(2, Math.round(b.tinggi / 0.3));
    for (let i = 0; i < baris; i++) for (let s = -panjang / 2 - (i % 2 ? 0.35 : 0); s < panjang / 2 - 0.05; ) {
      const awal = Math.max(-panjang / 2, s);
      const akhir = Math.min(panjang / 2, s + antara(a, 0.55, 0.85));
      s = akhir;
      if (akhir - awal < 0.1 || (i === baris - 1 && a() < 0.4)) continue;
      const [p, x] = [akhir - awal - 0.03, (awal + akhir) / 2];
      const h = b.tinggi / baris;
      hasil.potongan.push(olah(new BoxGeometry(mendatar ? p : tebal, h - 0.03, mendatar ? tebal : p), { warna: new Color(a() < 0.3 ? BATA_GELAP : BATA).multiplyScalar(antara(a, 0.65, 1.05)), goyang: 0.018, ragam: 0.3, posisi: mendatar ? [b.x + x, (i + 0.5) * h, b.z] : [b.x, (i + 0.5) * h, b.z + x] }));
    }
    return hasil;
  }
  const tipis = Math.min(b.lebar, b.dalam) < 1.5;
  inti(new BoxGeometry(b.lebar - 0.08, b.tinggi - 0.04, b.dalam - 0.08, Math.ceil(b.lebar / 2), 3, Math.ceil(b.dalam / 2)), 0, b.tinggi / 2, 0, t.batuGelap, 0.02);
  const sisi = [
    { p: b.lebar, putar: 0, x: 0, z: b.dalam / 2 }, { p: b.lebar, putar: Math.PI, x: 0, z: -b.dalam / 2 },
    { p: b.dalam, putar: Math.PI / 2, x: b.lebar / 2, z: 0 }, { p: b.dalam, putar: -Math.PI / 2, x: -b.lebar / 2, z: 0 },
  ];
  for (const s of sisi) {
    if (s.p < 1.5) continue;
    const muka = mukaRumah(s.p, b.tinggi, a, t);
    hasil.tempelan.push(...letakkan(muka.potongan.map(tanpaPunggung), b.x + s.x, b.z + s.z, s.putar));
    hasil.menyala.push(...letakkan(muka.menyala, b.x + s.x, b.z + s.z, s.putar));
  }
  const mendatar = b.lebar >= b.dalam;
  const [panjang, dalam] = mendatar ? [b.lebar, b.dalam] : [b.dalam, b.lebar];
  const putar = mendatar ? 0 : Math.PI / 2;
  if (!tipis) hasil.potongan.push(...letakkan(atapHangus(panjang, dalam, b.tinggi, a), b.x, b.z, putar));
  else {
    // Puncak rumah di belakang tembok, supaya garis langitnya bergerigi.
    for (let s = -panjang / 2 + 1.4; s < panjang / 2 - 1; s += antara(a, 2.6, 4.4)) {
      const [l, h] = [antara(a, 1.6, 2.6), antara(a, 0.7, 1.6)];
      const puncak = [
        olah(new CylinderGeometry(0.02, l / 2, h, 4, 2).rotateY(Math.PI / 4).scale(1.35, 1, 0.3), { warna: a() < 0.5 ? BATA_GELAP : t.batuGelap, goyang: 0.06, ragam: 0.35, posisi: [s, b.tinggi + h / 2 - 0.1, 0] }),
        ...(a() < 0.45 ? [olah(new BoxGeometry(0.5, antara(a, 1.2, 2.4), 0.5, 1, 3, 1), { warna: BATA_GELAP, goyang: 0.035, ragam: 0.35, posisi: [s + l * 0.62, b.tinggi + 0.6, 0] })] : []),
      ];
      hasil.potongan.push(...letakkan(puncak, b.x, b.z, putar));
    }
  }
  return hasil;
}

/** Cerobong yang masih berdiri setelah rumahnya habis. Perapiannya belum padam. */
export function cerobong(b: Benda, a: Acak, t: Tema): PerabotKota {
  const hasil = kosongkan();
  const utuh = b.tinggi >= 4;
  const putar = Math.floor(a() * 4) * (Math.PI / 2);
  const l = b.lebar;
  const tinggi = utuh ? 6.4 : b.tinggi;
  const potongan: BufferGeometry[] = [];
  for (let y = 0, i = 0; y < tinggi; i++) {
    const h = 0.34;
    const s = y < 1.5 ? 1.12 : Math.max(0.62, 1.12 - (y - 1.5) * 0.24);
    const goyang = !utuh && y + h * 2 > tinggi ? 0.1 : 0.025;
    potongan.push(olah(new BoxGeometry(l * s, h - 0.03, l * s, 2, 1, 2), { warna: new Color(i % 3 === 0 ? BATA_GELAP : BATA).multiplyScalar(antara(a, 0.6, 1.05)), goyang, ragam: 0.35, posisi: [antara(a, -0.02, 0.02), y + h / 2, 0] }));
    y += h;
  }
  if (utuh) potongan.push(olah(new BoxGeometry(l * 0.85, 0.2, l * 0.85), { warna: t.batuGelap, goyang: 0.03, posisi: [0, tinggi + 0.05, 0] }));
  const depan = l * 0.56 + 0.02;
  const nyala = a() < 0.75;
  potongan.push(
    olah(new PlaneGeometry(l * 0.62, 0.72), { warna: HITAM, ragam: 0, posisi: [0, 0.48, depan] }),
    olah(new BoxGeometry(l * 0.95, 0.15, 0.2), { warna: t.batuGelap, goyang: 0.02, posisi: [0, 0.93, depan] }),
  );
  if (nyala) {
    const menyala = Array.from({ length: 9 }, (_, i) => olah(new IcosahedronGeometry(antara(a, 0.04, 0.08), 0), { warna: BARA[i % 3]!, ragam: 0.2, posisi: [antara(a, -0.26, 0.26) * l, 0.15 + a() * 0.1, depan + a() * 0.1] }));
    hasil.menyala.push(...letakkan(menyala, b.x, b.z, putar));
    const [dx, dz] = [Math.sin(putar) * depan, Math.cos(putar) * depan];
    for (let i = 0; i < 4; i++) hasil.api.push([b.x + dx * 1.06 + Math.cos(putar) * (i - 1.5) * 0.13, 0.22 + (i % 2) * 0.05, b.z + dz * 1.06 - Math.sin(putar) * (i - 1.5) * 0.13]);
    hasil.cahaya!.push([b.x + dx * 1.7, 0.7, b.z + dz * 1.7, 5]);
  }
  hasil.potongan.push(...letakkan(potongan, b.x, b.z, putar));
  return hasil;
}

/** Tiang lampu jalan, atau pohon taman yang tinggal arang. */
export function tiangKota(b: Benda, a: Acak, t: Tema): PerabotKota {
  const hasil = kosongkan();
  const putar = a() * Math.PI * 2;
  if (a() < 0.42) {
    const dahan = Array.from({ length: 6 }, (_, i) => {
      const s = i * 1.05 + a();
      const y = antara(a, 1.9, 3.2);
      const p = antara(a, 1, 1.9);
      return olah(akarLancip([[0, y, 0], [Math.cos(s) * p * 0.5, y + p * 0.55, Math.sin(s) * p * 0.5], [Math.cos(s) * p, y + p * 0.8, Math.sin(s) * p]], 0.11, 0.015, 7, 5), { warna: ARANG, goyang: 0.02, ragam: 0.4 });
    });
    hasil.potongan.push(...letakkan([
      olah(akarLancip([[0, -0.1, 0], [0.12, 1.4, 0.05], [-0.05, 2.7, 0.1], [0.15, 4.1, -0.05]], b.lebar * 0.34, 0.06, 10, 7), { warna: ARANG, goyang: 0.045, ragam: 0.45 }),
      ...dahan,
    ], b.x, b.z, putar));
    hasil.menyala.push(...letakkan(Array.from({ length: 7 }, () => {
      const s = a() * 6.3;
      return olah(new BoxGeometry(0.025, antara(a, 0.1, 0.3), 0.03), { warna: BARA[Math.floor(a() * 3)]!, posisi: [Math.cos(s) * b.lebar * 0.29, antara(a, 0.3, 1.8), Math.sin(s) * b.lebar * 0.29], putar: [0, -s, antara(a, -0.4, 0.4)] });
    }), b.x, b.z, putar));
    return hasil;
  }
  const nyala = a() < 0.7;
  const miring = a() < 0.35 ? antara(a, -0.12, 0.12) : 0;
  const r = [
    olah(new CylinderGeometry(0.3, 0.38, 0.32, 8), { warna: t.batuGelap, goyang: 0.025, posisi: [0, 0.16, 0] }),
    olah(new CylinderGeometry(0.055, 0.085, 3.1, 8, 3), { warna: BESI, goyang: 0.01, posisi: [0, 1.8, 0] }),
    ...[0.6, 1.9, 3.1].map((y) => olah(new TorusGeometry(0.085, 0.024, 5, 10).rotateX(Math.PI / 2), { warna: BESI, posisi: [0, y, 0] })),
    olah(new BoxGeometry(0.8, 0.045, 0.045), { warna: BESI, posisi: [0, 3.05, 0] }),
    olah(new CylinderGeometry(0.16, 0.11, 0.05, 6), { warna: BESI, posisi: [0, 3.38, 0] }),
    ...Array.from({ length: 6 }, (_, i) => olah(new BoxGeometry(0.018, 0.44, 0.018), { warna: BESI, posisi: [Math.cos(i * 1.047) * 0.15, 3.61, Math.sin(i * 1.047) * 0.15] })),
    olah(new ConeGeometry(0.24, 0.22, 6), { warna: BESI, goyang: 0.008, posisi: [0, 3.93, 0] }),
  ];
  hasil.potongan.push(...letakkan(r.map((g) => g.rotateZ(miring)), b.x, b.z, putar));
  if (nyala) {
    const [dx, dz] = [-Math.sin(miring) * 3.5 * Math.cos(putar), Math.sin(miring) * 3.5 * Math.sin(putar)];
    for (let i = 0; i < 3; i++) hasil.api.push([b.x + dx + (i - 1) * 0.04, 3.45 + (i % 2) * 0.05, b.z + dz]);
    hasil.cahaya!.push([b.x + dx, 3.2, b.z + dz, 9]);
  }
  return hasil;
}

/** Gerobak pasar yang ditinggal saat semua orang lari, atau tumpukan tong dan peti. */
export function gerobakKota(b: Benda, a: Acak, t: Tema): PerabotKota {
  const { lebar: l, dalam: d, tinggi } = b;
  const hasil = kosongkan();
  const kayu = (g: BufferGeometry, x: number, y: number, z: number, putar: [number, number, number] = [0, 0, 0]) => olah(g, { warna: a() < 0.35 ? ARANG : a() < 0.6 ? ARANG_TERANG : t.kayu, goyang: 0.018, ragam: 0.4, posisi: [x, y, z], putar });
  let potongan: BufferGeometry[];
  if (a() < 0.6) {
    const roda = (z: number) => [
      olah(new TorusGeometry(0.36, 0.045, 5, 14), { warna: ARANG_TERANG, goyang: 0.012, posisi: [0.1, 0.38, z] }),
      ...[0, 1, 2, 3].map((i) => kayu(new BoxGeometry(0.7, 0.045, 0.045), 0.1, 0.38, z, [0, 0, i * 0.785])),
    ];
    potongan = [
      kayu(new BoxGeometry(l, 0.07, d * 0.86, 4, 1, 2), 0, tinggi * 0.52, 0),
      ...[-1, 1].map((s) => kayu(new BoxGeometry(l, 0.26, 0.05, 4, 1, 1), 0, tinggi * 0.68, s * d * 0.43, [s * -0.12, 0, 0])),
      kayu(new BoxGeometry(0.05, 0.26, d * 0.8), l * 0.48, tinggi * 0.68, 0),
      ...[-1, 1].map((s) => kayu(new BoxGeometry(0.9, 0.055, 0.055), -l * 0.5 - 0.3, tinggi * 0.5, s * d * 0.3, [0, 0, 0.12])),
      ...roda(-d * 0.52), ...roda(d * 0.52),
      ...Array.from({ length: 4 }, (_, i) => olah(new IcosahedronGeometry(antara(a, 0.15, 0.23), 1), { warna: i % 2 ? 0x5a4a38 : 0x453a30, goyang: 0.03, skala: [1.2, 0.85, 1], posisi: [(i - 1.5) * l * 0.21, tinggi * 0.72, antara(a, -0.15, 0.15)] })),
    ];
  } else {
    potongan = [-0.32, 0.32].flatMap((x, i) => [
      olah(new CylinderGeometry(0.29, 0.27, tinggi * 0.86, 10, 3), { warna: i ? ARANG_TERANG : t.kayu, goyang: 0.02, ragam: 0.4, posisi: [x * l, tinggi * 0.43, antara(a, -0.08, 0.08)] }),
      ...[0.18, 0.66].map((y) => olah(new TorusGeometry(0.29, 0.018, 4, 12).rotateX(Math.PI / 2), { warna: BESI, posisi: [x * l, tinggi * y, 0] })),
    ]);
    potongan.push(kayu(new BoxGeometry(0.5, 0.42, 0.5), 0, 0.21, 0.02, [0, 0.3, 0]), kayu(new BoxGeometry(0.42, 0.36, 0.42), 0.04, 0.6, 0, [0, -0.25, 0]));
  }
  hasil.potongan.push(...letakkan(potongan, b.x, b.z, b.putar ?? 0));
  return hasil;
}

/** Tumpukan puing dengan bara yang masih hidup di dalamnya. */
export function puing(b: Benda, a: Acak, t: Tema): PerabotKota {
  const hasil = kosongkan();
  const r = Math.max(b.lebar, b.dalam) / 2;
  const potongan: BufferGeometry[] = [olah(new DodecahedronGeometry(r * 1.05, 1), { warna: t.batuGelap, goyang: 0.1, ragam: 0.35, skala: [1, (b.tinggi / r) * 0.72, 0.95], posisi: [0, b.tinggi * 0.12, 0] })];
  for (let i = 0; i < 16; i++) {
    const s = a() * 6.3;
    const j = Math.sqrt(a()) * r * 1.25;
    const y = Math.max(0.06, b.tinggi * 0.85 * (1 - (j / r / 1.3) ** 2));
    potongan.push(olah(new BoxGeometry(0.34, 0.15, 0.18), { warna: new Color(i % 3 ? BATA : t.batu).multiplyScalar(antara(a, 0.6, 1.05)), goyang: 0.018, posisi: [Math.cos(s) * j, y, Math.sin(s) * j], putar: [a() * 3, a() * 6, a() * 0.8] }));
  }
  for (let i = 0; i < 2; i++) potongan.push(olah(new BoxGeometry(0.14, 0.14, antara(a, 1.3, 2.1), 1, 1, 4), { warna: ARANG, goyang: 0.03, ragam: 0.4, posisi: [antara(a, -0.3, 0.3), b.tinggi * 0.72, antara(a, -0.2, 0.2)], putar: [antara(a, -0.5, 0.5), a() * 6, 0] }));
  const menyala = Array.from({ length: 8 }, () => {
    const s = a() * 6.3;
    const j = antara(a, 0.7, 1.15) * r;
    return olah(new IcosahedronGeometry(antara(a, 0.025, 0.055), 0), { warna: BARA[Math.floor(a() * 3)]!, posisi: [Math.cos(s) * j, antara(a, 0.05, b.tinggi * 0.4), Math.sin(s) * j] });
  });
  hasil.potongan.push(...letakkan(potongan, b.x, b.z, b.putar ?? 0));
  hasil.menyala.push(...letakkan(menyala, b.x, b.z, b.putar ?? 0));
  return hasil;
}

/** Abu yang menggunung di sudut, balok jatuh, bata lepas, dan jejak bara di jalan. */
export function hiasKota(b: Persegi, a: Acak, kosong: (x: number, z: number) => boolean, t: Tema): PerabotKota {
  const hasil = kosongkan();
  const { potongan, menyala } = hasil;
  const titik = (s = 0.47): [number, number] => [b.x + antara(a, -s, s) * b.lebar, b.z + antara(a, -s, s) * b.dalam];
  const luas = b.lebar * b.dalam;
  // Batu jalan yang masih terlihat di sela abu.
  for (let i = 0; i < luas / 4.2; i++) {
    const [x, z] = titik(0.48);
    potongan.push(olah(new CylinderGeometry(antara(a, 0.2, 0.36), 0.38, 0.05, 6), { warna: new Color(t.batu).multiplyScalar(antara(a, 0.55, 0.85)), goyang: 0.02, posisi: [x, 0.012, z], putar: [0, a() * 3, 0] }));
  }
  for (let i = 0; i < 30; i++) {
    const [x, z] = titik();
    if (!kosong(x, z)) continue;
    const jenis = a();
    if (jenis < 0.3) potongan.push(olah(new IcosahedronGeometry(antara(a, 0.35, 0.9), 1), { warna: new Color(0x6b6562).multiplyScalar(antara(a, 0.7, 1)), goyang: 0.05, ragam: 0.16, skala: [1, 0.22, 0.85], posisi: [x, 0, z], putar: [0, a() * 6, 0] }));
    else if (jenis < 0.6) potongan.push(olah(new BoxGeometry(0.3, 0.13, 0.16), { warna: a() < 0.4 ? BATA_GELAP : BATA, goyang: 0.015, posisi: [x, 0.06, z], putar: [0, a() * 6, antara(a, -0.2, 0.2)] }));
    else if (jenis < 0.72) {
      potongan.push(olah(new BoxGeometry(0.15, 0.13, antara(a, 1.2, 2.4), 1, 1, 4), { warna: ARANG, goyang: 0.03, ragam: 0.4, posisi: [x, 0.08, z], putar: [0, a() * 6, 0] }));
      for (let j = 0; j < 3; j++) menyala.push(olah(new IcosahedronGeometry(antara(a, 0.02, 0.04), 0), { warna: BARA[j % 3]!, posisi: [x + antara(a, -0.3, 0.3), 0.05, z + antara(a, -0.3, 0.3)] }));
    } else if (jenis < 0.84) for (let j = 0; j < 5; j++) menyala.push(olah(new IcosahedronGeometry(antara(a, 0.015, 0.035), 0), { warna: BARA[j % 3]!, posisi: [x + antara(a, -0.4, 0.4), 0.02, z + antara(a, -0.4, 0.4)] }));
    else potongan.push(
      // Sepatu kecil dan boneka yang tertinggal.
      olah(new BoxGeometry(0.09, 0.07, 0.2), { warna: 0x3a2a20, goyang: 0.012, posisi: [x, 0.035, z], putar: [0, a() * 6, 0] }),
      olah(new BoxGeometry(0.09, 0.07, 0.2), { warna: 0x3a2a20, goyang: 0.012, posisi: [x + 0.2, 0.035, z + 0.12], putar: [0, a() * 6, 0] }),
    );
  }
  return hasil;
}

/** Balok hangus melintang di atas gang, dengan tali jemuran yang kainnya tinggal sobekan. */
export function lorongKota(l: Persegi, a: Acak, t: Tema): BufferGeometry[] {
  const mendatar = l.lebar > l.dalam;
  const [panjang, bentang] = mendatar ? [l.lebar, l.dalam] : [l.dalam, l.lebar];
  const hasil: BufferGeometry[] = [];
  const n = Math.max(1, Math.round(panjang / 2.6));
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n - 0.5) * panjang;
    const di: Titik = mendatar ? { x: l.x + s, z: l.z } : { x: l.x, z: l.z + s };
    const y = antara(a, 3.1, 3.7);
    const isi = i % 2
      ? [
          olah(new BoxGeometry(0.02, 0.02, bentang + 0.4, 1, 1, 6), { warna: 0x4a4038, goyang: 0.03, posisi: [0, y, 0] }),
          ...Array.from({ length: 4 }, (_, j) => olah(new BoxGeometry(0.03, antara(a, 0.35, 0.85), antara(a, 0.28, 0.5), 1, 3, 2), { warna: [0x4c4540, 0x3a2a28, 0x5a5048, 0x2d2826][j]!, goyang: 0.035, ragam: 0.3, posisi: [0, y - 0.35, (j - 1.5) * bentang * 0.24] })),
        ]
      : [olah(new BoxGeometry(0.26, 0.28, bentang + 0.6, 1, 1, 4), { warna: ARANG, goyang: 0.04, ragam: 0.4, posisi: [0, y, 0], putar: [antara(a, -0.1, 0.1), 0, 0] }), olah(new BoxGeometry(0.16, 1.2, 0.16), { warna: t.kayu, goyang: 0.03, posisi: [0, y - 0.5, bentang * 0.42], putar: [0.6, 0, 0] })];
    hasil.push(...letakkan(isi, di.x, di.z, mendatar ? 0 : Math.PI / 2));
  }
  return hasil;
}
