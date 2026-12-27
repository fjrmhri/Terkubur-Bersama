import {
  BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Material,
} from 'three';
import { buatAcak } from '../../bersama/acak';
import { selesai, sudutPutar, type Potongan } from '../../bersama/bangun';
import type { KeadaanSantai } from '../../bersama/santai';
import type { Titik3 } from '../../bersama/suara';
import { KAPAK } from '../../data/hadiah';
import { HIASAN, KURSI, type IdBangunan, type IdKursi, type IdPotongan } from '../../data/markas';
import { kursiDi, type PerubahanBangunan } from '../jaringan/markas';
import { BAHAN_DASAR, buangSisi, gabung, olah } from './bentuk';
import { BIBIR_KUALI } from './olahan';
import { BAHAN_API, batangLilin, kedip, LIDAH_API, type SumberCahaya } from './rupa-ruangan';
import { kapakLempar } from './rupa-senjata';

const KAYU = 0x5e5241;
const KAYU_GELAP = 0x3b3429;
const JERAMI = 0x8a7440;
const BATU = 0x5c6168;
const BATU_GELAP = 0x42464c;
const BESI = 0x2c2622;
const KUNINGAN = 0x9a7636;
const KAIN = 0x6e2f26;
const PERKAMEN = 0xb8a882;
const TULANG = 0xc2b79c;
const DAUN = 0x55693c;

type Sudut = [number, number, number];
type Acak = () => number;

const kotak = (warna: number, l: number, t: number, d: number, x: number, bawah: number, z: number, o: { putar?: Sudut; goyang?: number } = {}): BufferGeometry =>
  olah(new BoxGeometry(l, t, d), { warna, goyang: o.goyang ?? 0.012, ragam: 0.24, putar: o.putar, posisi: [x, bawah + t / 2, z] });
const tiang = (warna: number, r: number, t: number, x: number, bawah: number, z: number, sisi = 7, atas = r): BufferGeometry =>
  olah(new CylinderGeometry(atas, r, t, sisi), { warna, goyang: r * 0.1, ragam: 0.24, posisi: [x, bawah + t / 2, z] });
/** Ring besi di luar papan tong yang berjari-jari `r`. Papannya tidak rata, jadi ringnya sedikit lebih besar. */
const ringTong = (r: number, x: number, bawah: number, z: number, sisi: number): BufferGeometry =>
  olah(new CylinderGeometry(r * 1.13, r * 1.13, 0.065, sisi), { warna: BESI, goyang: 0.004, ragam: 0.24, posisi: [x, bawah + 0.0325, z] });
const bongkah = (warna: number, r: number, x: number, y: number, z: number, skala: Sudut = [1, 1, 1]): BufferGeometry =>
  olah(new IcosahedronGeometry(r, 1), { warna, goyang: r * 0.12, skala, posisi: [x, y, z] });

/** Papan berjajar sepanjang x. */
function papan(warna: number, l: number, t: number, d: number, x: number, bawah: number, z: number, banyak: number): BufferGeometry[] {
  return Array.from({ length: banyak }, (_, i) => kotak(warna, l / banyak - 0.02, t, d, x - l / 2 + ((i + 0.5) * l) / banyak, bawah, z));
}

function mejaKayu(l: number, d: number, tinggi: number, z = 0): BufferGeometry[] {
  const kaki = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([x, s]) => kotak(KAYU_GELAP, 0.12, tinggi - 0.08, 0.12, x * (l / 2 - 0.12), 0, z + s * (d / 2 - 0.12)));
  return [...papan(KAYU, l, 0.08, d, 0, tinggi - 0.08, z, Math.max(3, Math.round(l / 0.35))), ...kaki];
}

function pagar(l: number, x: number, z: number, tegak: boolean): BufferGeometry[] {
  const g: BufferGeometry[] = [];
  const n = Math.round(l);
  for (let i = 0; i <= n; i++) g.push(kotak(KAYU_GELAP, 0.13, 1.15, 0.13, -l / 2 + (i * l) / n, 0, 0));
  for (const y of [0.4, 0.85]) g.push(kotak(KAYU, l, 0.1, 0.07, 0, y, 0));
  return g.map((p) => (tegak ? p.rotateY(Math.PI / 2) : p).translate(x, 0, z));
}

const atapJerami = (l: number, d: number, tinggi: number, z = 0): BufferGeometry[] => [-1, 1].flatMap((s) =>
  Array.from({ length: 4 }, (_, i) => olah(new BoxGeometry(l + 0.4, 0.12, d / 5.6), { warna: i % 2 ? JERAMI : 0x74602f, goyang: 0.035, ragam: 0.3, putar: [s * 0.55, 0, 0], posisi: [0, tinggi + 0.95 - i * 0.24, z + s * (0.2 + i * (d / 7))] })));

/** Sisi papan dan batu yang saling menempel, serta sisi bawahnya, tidak pernah terlihat. */
const rapat = (potongan: BufferGeometry[], bawah: number): BufferGeometry[] => potongan.map((g) => buangSisi(g, (n, t) =>
  (Math.abs(n.x) > 0.8 && Math.abs(t.x) < 0.9) || (Math.abs(n.z) > 0.8 && Math.abs(t.z) < 0.9 && t.y < 0.2) || (n.y < -0.8 && t.y < bawah)));

/** Bentuk satu potongan. Bangunan berubah menurut tingkatnya. Sisi depannya menghadap +z. */
export function bentuk(jenis: IdPotongan, tingkat: number): BufferGeometry[] {
  const a: Acak = buatAcak(jenis.length * 97 + tingkat);
  const n = (min: number, maks: number) => min + (maks - min) * a();
  switch (jenis) {
    case 'fondasi':
      return rapat(Array.from({ length: 9 }, (_, i) => kotak(i % 2 ? BATU : BATU_GELAP, 0.65, 0.2, 0.65, ((i % 3) - 1) * 0.667, 0, (Math.floor(i / 3) - 1) * 0.667, { goyang: 0.02 })), 0.1);
    case 'lantai':
      return rapat(papan(KAYU, 2, 0.2, 2, 0, 0, 0, 6), -1);
    case 'dinding':
      return [...rapat(papan(KAYU, 2, 3, 0.14, 0, 0, 0, 6), 0.1), kotak(KAYU_GELAP, 2, 0.16, 0.2, 0, 0.1, 0), kotak(KAYU_GELAP, 2, 0.16, 0.2, 0, 2.74, 0)];
    case 'pintu':
      return [
        kotak(KAYU, 0.38, 3, 0.14, -0.8, 0, 0), kotak(KAYU, 0.38, 3, 0.14, 0.8, 0, 0), kotak(KAYU, 1.24, 0.58, 0.14, 0, 2.42, 0),
        kotak(KAYU_GELAP, 0.1, 2.42, 0.2, -0.62, 0, 0), kotak(KAYU_GELAP, 0.1, 2.42, 0.2, 0.62, 0, 0), kotak(KAYU_GELAP, 1.34, 0.1, 0.2, 0, 2.38, 0),
        // Daun pintunya selalu terbuka.
        kotak(KAYU_GELAP, 0.08, 2.3, 1.1, -0.66, 0.04, -0.62), kotak(BESI, 0.1, 0.08, 1, -0.66, 0.5, -0.62), kotak(BESI, 0.1, 0.08, 1, -0.66, 1.8, -0.62),
      ];
    case 'jendela':
      return [
        ...papan(KAYU, 2, 1.1, 0.14, 0, 0, 0, 6), ...papan(KAYU, 2, 0.9, 0.14, 0, 2.1, 0, 6), kotak(KAYU, 0.38, 1, 0.14, -0.8, 1.1, 0), kotak(KAYU, 0.38, 1, 0.14, 0.8, 1.1, 0),
        kotak(KAYU_GELAP, 1.4, 0.1, 0.24, 0, 1.05, 0), kotak(KAYU_GELAP, 1.4, 0.1, 0.24, 0, 2.05, 0), kotak(KAYU_GELAP, 0.07, 1, 0.08, 0, 1.1, 0), kotak(KAYU_GELAP, 1.2, 0.07, 0.08, 0, 1.56, 0),
      ];
    case 'tangga':
      return Array.from({ length: 10 }, (_, i) => kotak(i % 2 ? KAYU : 0x524839, 2, 0.14, 0.44, 0, i * 0.32 + 0.18 - (i ? 0 : 0.02), 1.8 - i * 0.4)).concat([-0.94, 0.94].map((x) => olah(new BoxGeometry(0.1, 0.3, 4.8), { warna: KAYU_GELAP, goyang: 0.012, putar: [0.675, 0, 0], posisi: [x, 1.5, 0] })));
    case 'atap':
      return Array.from({ length: 4 }, (_, i) => olah(new BoxGeometry(2.04, 0.16, 0.66), { warna: i % 2 ? JERAMI : 0x74602f, goyang: 0.03, ragam: 0.3, putar: [0.42, 0, 0], posisi: [0, i * 0.3 + 0.2, 0.75 - i * 0.5] }));
    case 'pagar':
      return pagar(2, 0, 0, false);
    case 'mejaPeta': {
      const g = [
        ...mejaKayu(1.9, 1.3, 0.9),
        olah(new BoxGeometry(1.5, 0.02, 0.95, 5, 1, 4), { warna: PERKAMEN, goyang: 0.02, ragam: 0.12, posisi: [0, 0.915, 0], putar: [0, 0.06, 0] }),
        kotak(KAIN, 0.9, 0.012, 0.03, -0.1, 0.93, 0.1, { putar: [0, 0.5, 0] }), kotak(KAIN, 0.5, 0.012, 0.03, 0.35, 0.93, -0.15, { putar: [0, -0.6, 0] }),
        batangLilin(0.2, 0.05).translate(0.78, 0.9, -0.45), batangLilin(0.13, 0.05).translate(-0.8, 0.9, 0.46),
        bongkah(TULANG, 0.09, -0.75, 0.99, -0.42, [0.9, 1, 1.1]),
      ];
      for (let i = 0; i < 3; i++) g.push(tiang(KAIN, 0.045, 0.02, -0.45 + i * 0.42, 0.925, n(-0.25, 0.3), 9));
      if (tingkat > 1) g.push(tiang(KUNINGAN, 0.03, 0.5, 0.5, 0.9, 0.35, 6), olah(new TorusGeometry(0.17, 0.02, 5, 12), { warna: KUNINGAN, posisi: [0.5, 1.45, 0.35] }), bongkah(0x5a6b4a, 0.12, 0.5, 1.45, 0.35));
      if (tingkat > 2) g.push(kotak(KAYU_GELAP, 0.12, 2.5, 0.12, -0.9, 0, -0.75), kotak(KAYU_GELAP, 0.12, 2.5, 0.12, 0.9, 0, -0.75), kotak(PERKAMEN, 1.6, 1.1, 0.03, 0, 1.25, -0.75), kotak(KAIN, 1.1, 0.03, 0.04, 0, 1.75, -0.73, { putar: [0, 0, 0.3] }));
      return g;
    }
    case 'arsip': {
      const g = [
        ...papan(KAYU_GELAP, 1.8, 2.2, 0.06, 0, 0, -0.78, 5), kotak(KAYU, 0.08, 2.2, 0.5, -0.88, 0, -0.55), kotak(KAYU, 0.08, 2.2, 0.5, 0.88, 0, -0.55),
        ...[0.05, 0.6, 1.15, 1.7, 2.14].map((y) => kotak(KAYU, 1.76, 0.06, 0.48, 0, y, -0.55)),
        kotak(KAYU_GELAP, 0.16, 0.95, 0.16, 0, 0, 0.35), kotak(KAYU_GELAP, 0.5, 0.06, 0.4, 0, 0, 0.35),
        olah(new BoxGeometry(0.8, 0.06, 0.55), { warna: KAYU, goyang: 0.01, putar: [0.45, 0, 0], posisi: [0, 1, 0.35] }),
        olah(new BoxGeometry(0.33, 0.06, 0.44), { warna: PERKAMEN, putar: [0.45, 0, 0.08], posisi: [-0.17, 1.06, 0.35] }),
        olah(new BoxGeometry(0.33, 0.06, 0.44), { warna: PERKAMEN, putar: [0.45, 0, -0.08], posisi: [0.17, 1.06, 0.35] }),
        batangLilin(0.18, 0.045).translate(0.7, 2.2, -0.5),
      ];
      const buku = [0x5a2a20, 0x2f3b2c, 0x4d3b22, 0x33304a, 0x6a5a3a];
      for (let r = 0; r < 4; r++) {
        for (let x = -0.78; x < 0.75; ) {
          const l = n(0.07, 0.14);
          if (a() < 0.35 + tingkat * 0.2) g.push(kotak(buku[Math.floor(a() * buku.length)]!, l, n(0.3, 0.42), 0.32, x + l / 2, 0.11 + r * 0.55, -0.55, { putar: [0, 0, a() < 0.15 ? 0.18 : 0] }));
          x += l + 0.015;
        }
      }
      if (tingkat > 1) for (const x of [-0.98, 0.98]) g.push(tiang(KUNINGAN, 0.04, 1.6, x, 0.3, -0.3, 6), olah(new ConeGeometry(0.08, 0.24, 5), { warna: 0xa8b0b4, posisi: [x, 2.02, -0.3] }));
      if (tingkat > 2) g.push(bongkah(TULANG, 0.16, 0, 2.38, -0.5, [0.9, 1, 1.1]), olah(new TorusGeometry(0.17, 0.03, 5, 10), { warna: KUNINGAN, putar: [Math.PI / 2, 0, 0], posisi: [0, 2.5, -0.5] }));
      return g;
    }
    case 'dapur': {
      const g = [
        ...mejaKayu(1.8, 1.1, 0.9, -0.2),
        // Tungku batu dengan cerobong.
        kotak(BATU, 0.72, 0.5, 0.6, 0.5, 0.9, -0.42, { goyang: 0.015 }), kotak(BATU_GELAP, 0.78, 0.09, 0.66, 0.5, 1.4, -0.42),
        ...Array.from({ length: 4 }, (_, i) => kotak(i % 2 ? BATU : BATU_GELAP, 0.34, 0.24, 0.34, 0.5, 1.49 + i * 0.24, -0.5, { goyang: 0.008 })), kotak(BATU_GELAP, 0.42, 0.07, 0.42, 0.5, 2.45, -0.5),
        kotak(0x120d09, 0.36, 0.3, 0.03, 0.5, 0.95, -0.115),
        // Kuali bersama, dengan kuahnya sedikit di bawah bibir.
        tiang(BESI, 0.24, 0.27, -0.35, 0.9, -0.16, 14, 0.32), olah(BIBIR_KUALI(), { warna: BESI, posisi: [-0.35, 1.2, -0.16] }), olah(new CylinderGeometry(0.3, 0.3, 0.02, 16), { warna: 0x7a4a2c, goyang: 0, posisi: [-0.35, 1.18, -0.16] }),
        bongkah(0x9a6a3a, 0.11, 0.2, 0.96, 0.18, [1.3, 0.7, 0.9]), bongkah(0x9a6a3a, 0.09, -0.78, 0.95, 0.2, [1.2, 0.7, 1]),
      ];
      if (tingkat > 1) g.push(kotak(KAYU_GELAP, 1.8, 0.06, 0.06, 0, 2, 0.25), kotak(KAYU_GELAP, 0.08, 2.05, 0.08, -0.88, 0, 0.25), ...[-0.6, -0.3, 0].map((x, i) => (i % 2 ? bongkah(0x7a3a2c, 0.1, x, 1.8, 0.25, [0.7, 1.7, 0.7]) : olah(new ConeGeometry(0.09, 0.3, 6), { warna: DAUN, putar: [Math.PI, 0, 0], posisi: [x, 1.84, 0.25] }))));
      if (tingkat > 2) g.push(tiang(KAYU, 0.28, 0.75, -0.6, 0, 0.75, 9), ringTong(0.28, -0.6, 0.5, 0.75, 9), tiang(KAYU, 0.24, 0.6, 0.1, 0, 0.8, 9), kotak(KUNINGAN, 0.4, 0.05, 0.3, 0.35, 0.9, 0.2));
      return g;
    }
    case 'alkimia': {
      const g = [...mejaKayu(1.8, 1, 0.95, -0.1), tiang(BESI, 0.03, 0.5, -0.5, 0.95, -0.25, 5), olah(new TorusGeometry(0.15, 0.02, 5, 10), { warna: BESI, putar: [Math.PI / 2, 0, 0], posisi: [-0.5, 1.4, -0.1] }), bongkah(0x9fc3a0, 0.15, -0.5, 1.45, -0.1), tiang(0x9fc3a0, 0.04, 0.2, -0.5, 1.55, -0.1), batangLilin(0.12, 0.05).translate(-0.5, 0.95, -0.1), bongkah(BATU, 0.13, 0.05, 1.0, 0.15, [1, 0.7, 1])];
      const botol = [0xb5452f, 0x6f9a5a, 0x5a6fa8, 0xc79a45];
      for (let i = 0; i < 3 + tingkat * 2; i++) {
        const [x, z] = [0.2 + (i % 4) * 0.18, -0.35 + Math.floor(i / 4) * 0.22];
        g.push(bongkah(botol[i % 4]!, 0.07, x, 1.02, z), tiang(botol[i % 4]!, 0.025, 0.12, x, 1.06, z, 5));
      }
      if (tingkat > 1) g.push(kotak(KAYU, 1.7, 0.05, 0.25, 0, 1.65, -0.55), kotak(KAYU_GELAP, 0.08, 1.7, 0.1, -0.85, 0, -0.62), kotak(KAYU_GELAP, 0.08, 1.7, 0.1, 0.85, 0, -0.62), ...[-0.6, -0.3, 0, 0.3, 0.6].map((x, i) => tiang(botol[i % 4]!, 0.06, 0.2, x, 1.7, -0.55, 6)));
      if (tingkat > 2) g.push(olah(new TorusGeometry(0.2, 0.025, 5, 12, Math.PI), { warna: KUNINGAN, posisi: [-0.3, 1.62, -0.1] }), bongkah(KUNINGAN, 0.13, -0.1, 1.45, -0.1), bongkah(0x6a2a55, 0.12, 0.72, 1.06, 0.15));
      return g;
    }
    case 'bengkel': {
      const g = [
        ...mejaKayu(1.8, 1, 0.95, -0.1), ...papan(KAYU_GELAP, 1.8, 0.9, 0.08, 0, 0.95, -0.55, 6),
        kotak(BESI, 0.4, 0.14, 0.18, -0.45, 0.95, 0.05), kotak(BESI, 0.16, 0.1, 0.12, -0.45, 1.09, 0.05), kotak(BESI, 0.56, 0.09, 0.2, -0.45, 1.17, 0.05),
        kotak(KAYU, 0.04, 0.4, 0.04, 0.3, 1.2, -0.48), kotak(BESI, 0.2, 0.09, 0.08, 0.3, 1.56, -0.48),
        kotak(0x8a9094, 0.08, 0.4, 0.02, 0.55, 1.25, -0.48), kotak(KAYU, 0.06, 0.14, 0.04, 0.55, 1.13, -0.48),
      ];
      if (tingkat > 1) g.push(tiang(BATU, 0.3, 0.1, 0.5, 1.05, 0.05, 12).rotateZ(0), kotak(KAYU, 0.1, 0.12, 0.3, 0.5, 0.95, 0.05), olah(new TorusGeometry(0.13, 0.02, 5, 9), { warna: KUNINGAN, posisi: [-0.1, 1.5, -0.48] }), olah(new TorusGeometry(0.13, 0.02, 5, 9), { warna: KUNINGAN, posisi: [-0.1, 1.28, -0.47] }));
      if (tingkat > 2) g.push(kotak(BATU_GELAP, 0.6, 0.7, 0.5, 0.6, 0, 0.75), kotak(0xc05a20, 0.4, 0.04, 0.32, 0.6, 0.69, 0.75), bongkah(KAIN, 0.16, 0.1, 0.4, 0.8, [1, 0.7, 1.4]));
      return g;
    }
    case 'gudang': {
      const g = [...papan(KAYU, 1.8, 1.35, 0.1, 0, 0, -0.75, 6), kotak(KAYU, 0.1, 1.35, 1.5, -0.85, 0, 0), kotak(KAYU, 0.1, 1.35, 1.5, 0.85, 0, 0), kotak(KAYU_GELAP, 1.9, 0.12, 1.75, 0, 1.4, 0), kotak(KAYU, 0.7, 0.6, 0.6, -0.4, 0, 0.3), kotak(KAYU, 0.55, 0.45, 0.5, -0.4, 0.6, 0.25), tiang(KAYU, 0.28, 0.8, 0.42, 0, 0.35, 9), ringTong(0.28, 0.42, 0.2, 0.35, 9), ringTong(0.28, 0.42, 0.55, 0.35, 9)];
      if (tingkat > 1) g.push(kotak(KAYU, 0.8, 0.5, 0.7, -0.35, 1.52, -0.2, { putar: [0, 0.15, 0] }), bongkah(0x8a7a55, 0.32, 0.45, 1.75, 0.05, [1, 0.8, 0.9]));
      if (tingkat > 2) g.push(kotak(KUNINGAN, 0.62, 0.45, 0.45, 0.4, 1.52, -0.45), kotak(BESI, 0.66, 0.06, 0.49, 0.4, 1.7, -0.45), bongkah(0x8a7a55, 0.3, -0.35, 2.25, -0.2, [1.1, 0.8, 0.9]), tiang(KAYU, 0.22, 0.6, 0.42, 0.8, 0.35, 9));
      return g;
    }
    case 'altarJiwa': {
      const g = [kotak(BATU_GELAP, 1.8, 0.2, 1.4, 0, 0, 0, { goyang: 0.03 }), kotak(BATU, 1.1, 0.7, 0.7, 0, 0.2, 0, { goyang: 0.03 }), kotak(BATU_GELAP, 1.4, 0.18, 1, 0, 0.9, 0, { goyang: 0.03 }), tiang(KUNINGAN, 0.12, 0.14, 0, 1.08, 0, 9, 0.24)];
      for (let i = 0; i < 4 + tingkat * 2; i++) g.push(batangLilin(n(0.1, 0.24), 0.045).translate((i % 2 ? 1 : -1) * n(0.42, 0.6), 1.08, n(-0.38, 0.38)));
      if (tingkat > 1) for (const x of [-0.8, 0.8]) g.push(...Array.from({ length: 4 }, (_, i) => kotak(i % 2 ? BATU : BATU_GELAP, 0.26, 0.5, 0.26, x, i * 0.5, -0.5, { goyang: 0.025 })), bongkah(TULANG, 0.13, x, 2.13, -0.5, [0.9, 1, 1.1]));
      if (tingkat > 2) g.push(kotak(BATU, 1.9, 0.26, 0.32, 0, 2.3, -0.5, { goyang: 0.03 }), olah(new TorusGeometry(0.3, 0.035, 6, 14), { warna: KUNINGAN, posisi: [0, 1.75, -0.5] }));
      return g;
    }
    case 'kebun': {
      const g: BufferGeometry[] = [];
      for (const x of [-2, 0, 2]) {
        g.push(kotak(0x2b2015, 1.3, 0.32, 4.9, x, 0, 0, { goyang: 0.03 }), kotak(KAYU, 0.08, 0.36, 5, x - 0.68, 0, 0), kotak(KAYU, 0.08, 0.36, 5, x + 0.68, 0, 0), kotak(KAYU, 1.4, 0.36, 0.08, x, 0, -2.48), kotak(KAYU, 1.4, 0.36, 0.08, x, 0, 2.48));
        const banyak = 6 + tingkat * 4;
        for (let i = 0; i < banyak; i++) {
          const [px, pz, t] = [x + (i % 2 ? 0.3 : -0.3) + n(-0.08, 0.08), -2.15 + ((i + 0.5) * 4.3) / banyak, n(0.18, 0.3) + tingkat * 0.07];
          if (x === 0) g.push(bongkah(0x5f7a3c, 0.17 + tingkat * 0.02, px, 0.42, pz, [1, 0.8, 1]));
          else {
            g.push(olah(new ConeGeometry(0.1, t, 5), { warna: DAUN, goyang: 0.02, posisi: [px, 0.32 + t / 2, pz] }));
            g.push(bongkah(x < 0 ? 0xa9c4e8 : 0xb5562f, 0.06, px, 0.34 + t, pz));
          }
        }
      }
      if (tingkat > 1) g.push(tiang(KAYU_GELAP, 0.05, 1.9, 1, 0, 0, 5), kotak(KAYU_GELAP, 1.1, 0.07, 0.07, 1, 1.4, 0), kotak(KAIN, 0.6, 0.7, 0.2, 1, 0.85, 0, { goyang: 0.04 }), bongkah(JERAMI, 0.17, 1, 1.8, 0), olah(new ConeGeometry(0.28, 0.25, 8), { warna: JERAMI, goyang: 0.02, posisi: [1, 2, 0] }));
      if (tingkat > 2) for (const z of [-2.2, 2.2]) g.push(tiang(KAYU_GELAP, 0.05, 2.2, -1, 0, z, 5), kotak(KAYU_GELAP, 0.06, 0.06, 4.4, -1, 2.1, 0), bongkah(DAUN, 0.4, -1, 2.1, z * 0.6, [1, 0.6, 1.6]));
      return g;
    }
    case 'kandang': {
      const g = [
        ...pagar(6, 0, -2.9, false), ...pagar(6, -2.9, 0, true), ...pagar(6, 2.9, 0, true), ...pagar(2, -2, 2.9, false), ...pagar(2, 2, 2.9, false),
        ...papan(KAYU, 2.6, 1.6, 0.1, -1.4, 0, -2.65, 7), kotak(KAYU, 0.1, 1.6, 1.9, -2.65, 0, -1.7), kotak(KAYU, 0.1, 1.6, 1.9, -0.15, 0, -1.7), ...atapJerami(2.6, 2.4, 1.5, 0).map((p) => p.translate(-1.4, 0, -1.7)),
        kotak(KAYU_GELAP, 1.4, 0.4, 0.5, 1.9, 0, -2.4), kotak(JERAMI, 1.3, 0.12, 0.4, 1.9, 0.36, -2.4), bongkah(JERAMI, 0.45, -1.5, 0.15, -1.6, [1.6, 0.5, 1]),
      ];
      // Kambing yang diam merumput.
      const tempat: [number, number, number][] = [[1.1, 0.4, 0.5], [-1.2, 0.8, 2.4], [2, -1.1, 4], [-0.2, 1.8, 5.4], [0.5, -0.9, 1.6]];
      for (const [x, z, s] of tempat.slice(0, 1 + tingkat)) {
        const bulu = a() < 0.5 ? 0x9a9080 : 0x5a4a3a;
        const badan = [olah(new BoxGeometry(0.34, 0.36, 0.78), { warna: bulu, goyang: 0.04, posisi: [0, 0.58, 0] }), olah(new BoxGeometry(0.2, 0.22, 0.3), { warna: bulu, goyang: 0.02, putar: [0.5, 0, 0], posisi: [0, 0.62, 0.55] })];
        for (const [lx, lz] of [[-0.12, -0.3], [0.12, -0.3], [-0.12, 0.28], [0.12, 0.28]]) badan.push(kotak(0x2f271f, 0.07, 0.42, 0.07, lx!, 0, lz!));
        for (const lx of [-0.06, 0.06]) badan.push(olah(new ConeGeometry(0.03, 0.2, 4), { warna: TULANG, putar: [-0.7, 0, 0], posisi: [lx, 0.8, 0.46] }));
        g.push(...badan.map((p) => p.rotateY(s).translate(x, 0, z)));
      }
      return g;
    }
    case 'apiUnggun': {
      const g: BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) g.push(bongkah(i % 2 ? BATU : BATU_GELAP, 0.16, Math.cos((i / 9) * Math.PI * 2) * 0.52, 0.09, Math.sin((i / 9) * Math.PI * 2) * 0.52));
      for (let i = 0; i < 5; i++) g.push(olah(new CylinderGeometry(0.055, 0.07, 0.75, 6), { warna: i % 2 ? 0x2a1c12 : KAYU_GELAP, goyang: 0.01, putar: [0.95, (i / 5) * Math.PI * 2, 0], posisi: [Math.sin((i / 5) * Math.PI * 2) * 0.17, 0.24, Math.cos((i / 5) * Math.PI * 2) * 0.17] }));
      g.push(bongkah(0xc04a18, 0.24, 0, 0.05, 0, [1, 0.3, 1]));
      return g;
    }
    case 'arena': {
      const t = 6.9;
      const g = [...pagar(14, 0, -t, false), ...pagar(14, -t, 0, true), ...pagar(14, t, 0, true), ...pagar(6, -4, t, false), ...pagar(6, 4, t, false)];
      g.push(olah(new CylinderGeometry(6.4, 6.4, 0.03, 28), { warna: 0x6a5638, ragam: 0.12, posisi: [0, 0.015, 0] }), olah(new TorusGeometry(2.2, 0.06, 4, 30), { warna: PERKAMEN, putar: [Math.PI / 2, 0, 0], skala: [1, 1, 1], posisi: [0, 0.01, 0] }));
      for (const [x, z, w] of [[-6.6, -6.6, KAIN], [6.6, -6.6, KAIN], [-6.6, 6.6, 0x33445a], [6.6, 6.6, 0x33445a]] as const) g.push(tiang(KAYU_GELAP, 0.09, 3.1, x, 0, z), kotak(w, 0.7, 1.2, 0.05, x + (x < 0 ? 0.42 : -0.42), 1.7, z, { goyang: 0.04 }));
      return g;
    }
    case 'kedai': {
      const g = [
        ...([[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]] as const).map(([x, z]) => kotak(KAYU_GELAP, 0.22, 3, 0.22, x, 0, z)),
        ...atapJerami(6, 6, 3), kotak(KAYU_GELAP, 6, 0.16, 0.16, 0, 2.9, -2.8), kotak(KAYU_GELAP, 6, 0.16, 0.16, 0, 2.9, 2.8), kotak(KAYU_GELAP, 0.16, 0.16, 5.8, -2.8, 2.95, 0), kotak(KAYU_GELAP, 0.16, 0.16, 5.8, 2.8, 2.95, 0),
        ...papan(KAYU, 4.4, 1, 0.08, 0, 0, -2.2, 12), kotak(KAYU_GELAP, 4.5, 0.1, 0.75, 0, 1, -2.5),
        // Meja judi bundar dengan dadu dan kartu.
        tiang(KAYU_GELAP, 0.16, 0.7, 0, 0, 0, 7), tiang(KAYU, 0.85, 0.1, 0, 0.7, 0, 14), tiang(0x3f5a3a, 0.72, 0.012, 0, 0.8, 0, 14),
        kotak(TULANG, 0.08, 0.08, 0.08, 0.15, 0.812, 0.1, { goyang: 0 }), kotak(TULANG, 0.08, 0.08, 0.08, 0.28, 0.812, -0.02, { goyang: 0, putar: [0, 0.5, 0] }), kotak(PERKAMEN, 0.13, 0.03, 0.19, -0.2, 0.812, 0, { goyang: 0, putar: [0, 0.3, 0] }),
      ];
      for (let i = 0; i < 4; i++) g.push(tiang(KAYU, 0.24, 0.45, Math.cos(i * 1.57 + 0.78) * 1.25, 0, Math.sin(i * 1.57 + 0.78) * 1.25, 8));
      for (let i = 0; i < 6; i++) g.push(tiang(i % 2 ? 0x5a7a4a : 0x8a4a2c, 0.07, 0.26, -1.8 + i * 0.7, 1.1, -2.5, 6));
      g.push(tiang(KAYU, 0.35, 0.95, -2.3, 0, -1.5, 10), ringTong(0.35, -2.3, 0.65, -1.5, 10), batangLilin(0.18, 0.05).translate(0, 1.1, -2.5), batangLilin(0.12, 0.05).translate(-0.45, 0.8, -0.35));
      return g;
    }
    case 'papanKapak': {
      const g = [...papan(KAYU, 1.7, 2.6, 0.24, 0, 0, -2.79, 6), kotak(KAYU_GELAP, 1.8, 0.14, 0.3, 0, 2.55, -2.8), kotak(PERKAMEN, 1.7, 0.015, 0.09, 0, 0, KAPAK.sasaran.garis, { goyang: 0 })];
      [...KAPAK.cincin].reverse().forEach((c, i) => g.push(olah(new CylinderGeometry(c.r, c.r, 0.012, 26), { warna: [0x33261a, 0xb8a882, 0x33261a, 0xb5452f][i]!, ragam: 0.06, putar: [Math.PI / 2, 0, 0], posisi: [0, KAPAK.sasaran.y, KAPAK.sasaran.z - 0.012 + i * 0.006] })));
      g.push(tiang(KAYU, 0.22, 0.5, 0.75, 0, 1.6, 8), ...kapakLempar().map((p) => p.rotateX(-0.3).translate(0.75, 0.62, 1.6)));
      return g;
    }
    case 'kolam': {
      const g = [olah(new CylinderGeometry(2.25, 2.25, 0.1, 22), { warna: 0x1c3338, ragam: 0.1, posisi: [0, 0.12, 0] })];
      for (let i = 0; i < 22; i++) g.push(bongkah(i % 3 ? BATU : BATU_GELAP, n(0.24, 0.36), Math.cos((i / 22) * Math.PI * 2) * 2.35, 0.12, Math.sin((i / 22) * Math.PI * 2) * 2.35, [1, 0.7, 1]));
      for (let i = 0; i < 8; i++) g.push(tiang(0x6a7a4a, 0.02, n(0.7, 1.2), -1.7 + n(-0.4, 0.4), 0.1, -1.1 + n(-0.4, 0.4), 4), tiang(KAYU_GELAP, 0.045, 0.22, -1.7 + n(-0.4, 0.4), 0.9, -1.1 + n(-0.4, 0.4), 5));
      for (const [x, z, r] of [[0.8, -0.9, 0.24], [1.2, -0.4, 0.17], [-0.4, 1.3, 0.2]] as const) g.push(olah(new CylinderGeometry(r, r, 0.02, 9, 1, false, 0.3, 5.6), { warna: DAUN, posisi: [x, 0.185, z] }));
      g.push(...papan(KAYU, 1, 0.08, 1.6, 0, 0.24, 2.3, 4), kotak(KAYU_GELAP, 0.1, 0.24, 0.1, -0.4, 0, 1.7), kotak(KAYU_GELAP, 0.1, 0.24, 0.1, 0.4, 0, 1.7));
      return g;
    }
    case 'bangku':
      return [kotak(KAYU, 1.3, 0.08, 0.4, 0, 0.37, 0), kotak(KAYU_GELAP, 0.1, 0.37, 0.34, -0.5, 0, 0), kotak(KAYU_GELAP, 0.1, 0.37, 0.34, 0.5, 0, 0)];
    case 'meja':
      return [...mejaKayu(1.1, 0.7, 0.75), tiang(KUNINGAN, 0.05, 0.12, 0.25, 0.75, 0.1, 7), bongkah(0x9a6a3a, 0.09, -0.2, 0.8, 0, [1.3, 0.7, 1])];
    case 'tong':
      return [tiang(KAYU, 0.33, 0.95, 0, 0, 0, 11), ringTong(0.33, 0, 0.18, 0, 11), ringTong(0.33, 0, 0.7, 0, 11), tiang(KAYU_GELAP, 0.29, 0.02, 0, 0.945, 0, 11)];
    case 'peti':
      return [kotak(KAYU, 0.78, 0.58, 0.58, 0, 0, 0), ...[-0.34, 0.34].map((x) => kotak(KAYU_GELAP, 0.09, 0.6, 0.62, x, 0, 0)), kotak(KAYU_GELAP, 0.8, 0.07, 0.62, 0, 0.54, 0)];
    case 'obor':
      return [tiang(KAYU_GELAP, 0.05, 1.55, 0, 0, 0, 6), tiang(BESI, 0.07, 0.18, 0, 1.5, 0, 7, 0.12), bongkah(BATU_GELAP, 0.17, 0, 0.03, 0, [1, 0.5, 1])];
    case 'lilin':
      return [batangLilin(0.26, 0.05), batangLilin(0.16, 0.045).translate(0.13, 0, 0.06), batangLilin(0.11, 0.05).translate(-0.09, 0, 0.12)];
    case 'tikar':
      return [olah(new BoxGeometry(1.8, 0.025, 1.2, 8, 1, 5), { warna: KAIN, ragam: 0.12, posisi: [0, 0.013, 0] }), kotak(KUNINGAN, 1.84, 0.028, 0.08, 0, 0, -0.52, { goyang: 0 }), kotak(KUNINGAN, 1.84, 0.028, 0.08, 0, 0, 0.52, { goyang: 0 }), olah(new CylinderGeometry(0.28, 0.28, 0.03, 4), { warna: PERKAMEN, posisi: [0, 0.014, 0] })];
    case 'rak': {
      const g = [...papan(KAYU_GELAP, 1.2, 2, 0.05, 0, 0, -0.17, 4), kotak(KAYU, 0.07, 2, 0.4, -0.57, 0, 0), kotak(KAYU, 0.07, 2, 0.4, 0.57, 0, 0), ...[0.05, 0.6, 1.15, 1.7, 1.95].map((y) => kotak(KAYU, 1.14, 0.05, 0.38, 0, y, 0))];
      for (let r = 0; r < 3; r++) for (let x = -0.5; x < 0.48; x += 0.11) if (a() < 0.75) g.push(kotak([0x5a2a20, 0x2f3b2c, 0x4d3b22, 0x33304a][Math.floor(a() * 4)]!, 0.09, n(0.28, 0.42), 0.27, x + 0.05, 0.1 + r * 0.55, 0));
      return g;
    }
    case 'dipan':
      return [kotak(KAYU, 1, 0.12, 2, 0, 0.25, 0), ...([[-0.44, -0.94], [0.44, -0.94], [-0.44, 0.94], [0.44, 0.94]] as const).map(([x, z]) => kotak(KAYU_GELAP, 0.1, z < 0 ? 0.85 : 0.5, 0.1, x, 0, z)), kotak(PERKAMEN, 0.92, 0.13, 1.9, 0, 0.36, 0, { goyang: 0.02 }), kotak(0x4a5a4a, 0.96, 0.05, 1.2, 0, 0.47, 0.32, { goyang: 0.025 }), kotak(TULANG, 0.6, 0.12, 0.34, 0, 0.48, -0.7, { goyang: 0.03 })];
    case 'jemuran': {
      const g = [tiang(KAYU_GELAP, 0.05, 2, -0.85, 0, 0, 6), tiang(KAYU_GELAP, 0.05, 2, 0.85, 0, 0, 6), kotak(KAYU, 1.8, 0.05, 0.05, 0, 1.85, 0), kotak(KAYU, 1.8, 0.05, 0.05, 0, 1.2, 0)];
      for (let i = 0; i < 9; i++) g.push(olah(new ConeGeometry(0.09, 0.36, 5), { warna: i % 3 ? DAUN : 0x8a7a45, goyang: 0.02, putar: [Math.PI, 0, 0], posisi: [-0.68 + i * 0.17, (i % 2 ? 1.85 : 1.2) - 0.18, 0] }));
      return g;
    }
    case 'panji':
      return [tiang(KAYU_GELAP, 0.05, 2.6, 0, 0, 0, 6), kotak(KAYU, 0.9, 0.06, 0.06, 0, 2.4, 0.05), olah(new BoxGeometry(0.8, 1.4, 0.03, 4, 6, 1), { warna: KAIN, goyang: 0.03, posisi: [0, 1.7, 0.07] }), olah(new TorusGeometry(0.17, 0.03, 5, 12), { warna: KUNINGAN, posisi: [0, 1.85, 0.1] }), ...[-0.1, 0, 0.1].map((x) => olah(new ConeGeometry(0.04, 0.16, 4), { warna: KUNINGAN, posisi: [x, 2.07, 0.1] })), bongkah(BATU_GELAP, 0.2, 0, 0.04, 0, [1, 0.5, 1])];
    case 'catur': {
      const g = mejaKayu(0.8, 0.8, 0.62);
      for (let i = 0; i < 36; i++) g.push(kotak((i + Math.floor(i / 6)) % 2 ? TULANG : 0x2a2119, 0.115, 0.03, 0.115, -0.29 + (i % 6) * 0.116, 0.62, -0.29 + Math.floor(i / 6) * 0.116, { goyang: 0 }));
      for (let i = 0; i < 8; i++) g.push(olah(new ConeGeometry(0.035, 0.13, 6), { warna: i % 2 ? TULANG : 0x3a2f26, posisi: [-0.29 + (i % 6) * 0.116, 0.71, i < 4 ? -0.29 : 0.17] }));
      return g;
    }
    case 'tengkorakRusa': {
      const g = [tiang(KAYU_GELAP, 0.06, 1.3, 0, 0, 0, 6), bongkah(TULANG, 0.16, 0, 1.4, 0.02, [0.85, 1, 1.1]), olah(new BoxGeometry(0.13, 0.13, 0.32), { warna: TULANG, goyang: 0.015, putar: [0.3, 0, 0], posisi: [0, 1.32, 0.22] })];
      for (const s of [-1, 1]) g.push(olah(new SphereGeometry(0.035, 5, 4), { warna: 0x0c0b09, posisi: [s * 0.08, 1.43, 0.14] }), ...[[0.2, 0.55, 0.6], [0.36, 0.3, 1.1], [0.42, 0.36, 0.2]].map(([x, l, m]) => olah(new CylinderGeometry(0.014, 0.026, l!, 5), { warna: 0x7a6a4c, putar: [0, 0, -s * m!], posisi: [s * x!, 1.68 + (l! - 0.3) * 0.3, 0] })));
      return g;
    }
    case 'rakKapak': {
      const g = [kotak(KAYU_GELAP, 0.1, 1.4, 0.1, -0.62, 0, 0), kotak(KAYU_GELAP, 0.1, 1.4, 0.1, 0.62, 0, 0), kotak(KAYU, 1.36, 0.1, 0.08, 0, 1.2, 0), kotak(KAYU, 1.36, 0.1, 0.08, 0, 0.35, 0)];
      for (const x of [-0.36, 0, 0.36]) g.push(...kapakLempar().map((p) => p.rotateX(0.1).scale(1.5, 1.5, 1.5).translate(x, 0.85, 0.1)));
      return g;
    }
    case 'ikanAwetan':
      return [kotak(KAYU_GELAP, 0.08, 1.4, 0.08, -0.45, 0, 0), kotak(KAYU_GELAP, 0.08, 1.4, 0.08, 0.45, 0, 0), kotak(KAYU, 1.2, 0.45, 0.06, 0, 1, 0), bongkah(0x55676a, 0.2, -0.03, 1.22, 0.09, [2, 0.75, 0.5]), olah(new ConeGeometry(0.17, 0.22, 4), { warna: 0x55676a, goyang: 0.01, putar: [0, 0, 1.57], posisi: [0.44, 1.22, 0.09] }), olah(new SphereGeometry(0.025, 5, 4), { warna: 0xe6dcc8, posisi: [-0.31, 1.26, 0.18] })];
    case 'perahu':
      return [
        ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => olah(new BoxGeometry(0.06, 0.2, 2.5 - (2 - i) * 0.25), { warna: i % 2 ? KAYU : KAYU_GELAP, goyang: 0.03, putar: [0, 0, -s * 0.35], posisi: [s * (0.28 + i * 0.09), 0.12 + i * 0.18, 0] }))),
        kotak(KAYU_GELAP, 0.55, 0.06, 2.3, 0, 0.03, 0), kotak(KAYU, 0.85, 0.05, 0.25, 0, 0.42, -0.5), kotak(KAYU, 0.85, 0.05, 0.25, 0, 0.42, 0.5),
        ...[-1, 1].map((s) => olah(new ConeGeometry(0.42, 0.45, 4), { warna: KAYU_GELAP, goyang: 0.03, putar: [s * 1.57, 0, 0], posisi: [0, 0.35, s * 1.35] })), kotak(KAYU, 0.07, 0.04, 2, 0.12, 0.47, 0.1, { putar: [0, 0.2, 0] }),
      ];
  }
}

interface Nyala {
  api: readonly (readonly [x: number, y: number, z: number, besar?: number])[];
  cahaya: { y: number; z?: number; terang: number; warna?: number };
}
const APE = 0xffa858;
const NYALA: Partial<Record<IdPotongan, Nyala>> = {
  apiUnggun: { api: [[0, 0.2, 0, 5], [0.12, 0.18, 0.08, 3.6], [-0.13, 0.18, -0.05, 3.9]], cahaya: { y: 1.1, terang: 17, warna: 0xff9a48 } },
  mejaPeta: { api: [[0.78, 1.12, -0.45], [-0.8, 1.05, 0.46]], cahaya: { y: 1.7, terang: 5 } },
  arsip: { api: [[0.7, 2.4, -0.5]], cahaya: { y: 2, z: 0.7, terang: 5 } },
  dapur: { api: [[0.5, 1, -0.07, 1.6], [0.42, 1, -0.07, 1.2]], cahaya: { y: 1.5, z: 0.5, terang: 6 } },
  alkimia: { api: [[-0.5, 1.09, -0.1]], cahaya: { y: 1.7, z: 0.3, terang: 5, warna: 0xb8e0a0 } },
  altarJiwa: { api: [[0, 1.16, 0, 2.6]], cahaya: { y: 1.9, terang: 7, warna: 0x7fb4d8 } },
  kedai: { api: [[0, 1.3, -2.5], [-0.45, 0.94, -0.35]], cahaya: { y: 2.2, terang: 8 } },
  obor: { api: [[0, 1.66, 0, 2], [0.04, 1.64, 0.03, 1.5]], cahaya: { y: 2, terang: 6 } },
  lilin: { api: [[0, 0.28, 0], [0.13, 0.18, 0.06], [-0.09, 0.13, 0.12]], cahaya: { y: 0.6, terang: 3 } },
};

const BAHAN_RANCANGAN = new MeshBasicMaterial({ color: 0xd9a441, transparent: true, opacity: 0.2, depthWrite: false, fog: false });

/** Semua potongan sejenis digambar dalam satu perintah gambar. */
/** Potongan sejenis di satu petak digambar sekali jalan. Petak yang tidak terlihat dilewati. */
const SISI_PETAK = 14;
/** Hiasan di petak yang lebih jauh dari ini hampir hilang di balik kabut dan dinding. */
const JARAK_HIASAN = 27;
/** Terlalu rendah untuk menjatuhkan bayangan yang terlihat. */
const REBAH: ReadonlySet<IdPotongan> = new Set(['fondasi', 'tikar', 'lilin']);

class Kumpulan {
  mesh: InstancedMesh | null = null;
  readonly isi = new Map<number, Potongan>();
  kotor = false;

  constructor(
    private readonly grup: Group,
    private readonly bentuk: BufferGeometry,
    private readonly bahan: Material,
    private readonly jadi: boolean,
    private readonly bayangan: boolean,
    /** Titik tengah petaknya, hanya untuk hiasan yang boleh disembunyikan dari jauh. */
    private readonly hiasan: { x: number; z: number } | null,
  ) {}

  tampil(mata: { x: number; z: number }): void {
    if (!this.mesh) return;
    const jauh = this.hiasan ? Math.hypot(this.hiasan.x - mata.x, this.hiasan.z - mata.z) : 0;
    this.mesh.visible = this.isi.size > 0 && jauh < JARAK_HIASAN;
    this.mesh.castShadow = this.jadi && this.bayangan && jauh < SISI_PETAK;
  }

  susun(): void {
    this.kotor = false;
    if (!this.mesh || this.mesh.instanceMatrix.count < this.isi.size) {
      this.buang();
      if (!this.isi.size) return;
      this.mesh = new InstancedMesh(this.bentuk, this.bahan, Math.ceil(this.isi.size * 1.5) + 2);
      this.mesh.receiveShadow = this.jadi;
      this.grup.add(this.mesh);
    }
    let i = 0;
    for (const p of this.isi.values()) this.mesh.setMatrixAt(i++, letak(p));
    this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (i) this.mesh.computeBoundingSphere();
  }

  buang(): void {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    this.mesh = null;
  }
}

const JARAK_DUDUK = 3.4;
const TEGAK = new Vector3(0, 1, 0);
const SATU = new Vector3(1, 1, 1);
const letak = (p: Pick<Potongan, 'x' | 'y' | 'z' | 'putar'>): Matrix4 => new Matrix4().compose(new Vector3(p.x, p.y, p.z), new Quaternion().setFromAxisAngle(TEGAK, sudutPutar(p.putar)), SATU);

/** Seluruh isi markas: potongan yang sudah jadi, rancangan, hantu yang sedang ditaruh, dan isi tempat santai. */
export class RupaMarkas {
  readonly grup = new Group();
  readonly sumber: SumberCahaya[] = [];
  private readonly semua = new Map<number, Potongan>();
  private readonly kumpulan = new Map<string, Kumpulan>();
  private readonly bentuk = new Map<string, BufferGeometry>();
  private readonly cahaya = new Map<number, SumberCahaya>();
  private tingkat: Partial<Record<IdBangunan, number>> = {};
  private api: InstancedMesh | null = null;
  private lidah: { x: number; y: number; z: number; besar: number; fase: number }[] = [];
  private apiKotor = true;
  private readonly hantu = new Mesh<BufferGeometry, MeshBasicMaterial>(undefined, new MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false, side: DoubleSide, fog: false }));
  private hantuKini = '';
  private readonly kapak = Array.from({ length: KAPAK.lemparan }, () => gabung(kapakLempar()));
  private readonly pelampung = new Map<number, Mesh>();
  private santai: KeadaanSantai | null = null;

  constructor() {
    this.hantu.visible = false;
    this.grup.add(this.hantu, ...this.kapak);
    this.kapak.forEach((k) => (k.visible = false));
  }

  atur(p: PerubahanBangunan): void {
    if (p.semua) {
      for (const n of [...this.semua.keys()]) this.hapus(n);
      p.semua.forEach((q) => this.taruh(q));
    } else {
      p.lepas.forEach((n) => this.hapus(n));
      p.pasang.forEach((q) => this.taruh(q));
    }
  }

  aturTingkat(tingkat: Record<IdBangunan, number>): void {
    for (const p of [...this.semua.values()]) {
      const baru = tingkat[p.jenis as IdBangunan];
      if (baru === undefined || baru === this.tingkat[p.jenis as IdBangunan]) continue;
      this.hapus(p.n);
      this.tingkat[p.jenis as IdBangunan] = baru;
      this.taruh(p);
    }
    this.tingkat = { ...tingkat };
  }

  aturSantai(s: KeadaanSantai): void {
    this.santai = s;
    const papan = this.cari('papanKapak');
    this.kapak.forEach((k, i) => {
      const l = s.kapak?.lemparan[i];
      k.visible = !!papan && !!l && l.x < 9;
      if (!k.visible) return;
      const sudut = sudutPutar(papan!.putar);
      const [x, z] = [l!.x, KAPAK.sasaran.z + 0.12];
      k.position.set(papan!.x + x * Math.cos(sudut) + z * Math.sin(sudut), papan!.y + KAPAK.sasaran.y + l!.y - 0.12, papan!.z - x * Math.sin(sudut) + z * Math.cos(sudut));
      k.rotation.set(-0.35, sudut, 0, 'YXZ');
    });
  }

  /** Potongan yang sedang dibidik di mode bangun, atau null untuk menyembunyikannya. */
  pratinjau(p: Omit<Potongan, 'n' | 'isi'> | null, boleh = true): void {
    this.hantu.visible = !!p;
    if (!p) return;
    const kunci = this.kunci(p.jenis);
    if (kunci !== this.hantuKini) {
      this.hantuKini = kunci;
      this.hantu.geometry = this.ambilBentuk(p.jenis);
    }
    this.hantu.position.set(p.x, p.y, p.z);
    this.hantu.rotation.y = sudutPutar(p.putar);
    this.hantu.scale.setScalar(1.004);
    this.hantu.material.color.set(boleh ? 0x9fc27a : 0xc8452f);
  }

  gerak(waktu: number, pemain: readonly (Titik3 & { id: number })[], mata: { x: number; z: number }): void {
    for (const k of this.kumpulan.values()) {
      if (k.kotor) k.susun();
      k.tampil(mata);
    }
    if (this.apiKotor) this.susunApi();
    const m = new Matrix4();
    this.lidah.forEach((l, i) => this.api!.setMatrixAt(i, m.makeScale(l.besar, l.besar * kedip(waktu, l.fase) * 1.05, l.besar).setPosition(l.x, l.y, l.z)));
    if (this.api) this.api.instanceMatrix.needsUpdate = true;
    this.gerakPelampung(waktu, pemain);
  }

  get letakApi(): { x: number; z: number } | null {
    return this.cari('apiUnggun') ?? null;
  }

  /** Tinggi kursi yang tempat duduknya ada di titik ini, atau null kalau tidak ada. */
  tinggiKursi(p: Pick<Titik3, 'x' | 'z'>): number | null {
    const q = kursiDi(this.semua.values(), p);
    return q ? KURSI[q.jenis as IdKursi].tinggi : null;
  }

  /** Pemain yang jongkok di dekat api unggun terlihat duduk. */
  dekatApi(p: Pick<Titik3, 'x' | 'z'>): boolean {
    const api = this.letakApi;
    return !!api && Math.hypot(api.x - p.x, api.z - p.z) < JARAK_DUDUK;
  }

  lepas(): void {
    this.grup.removeFromParent();
    for (const k of this.kumpulan.values()) k.buang();
    for (const b of this.bentuk.values()) b.dispose();
    this.kapak.forEach((k) => k.geometry.dispose());
    for (const p of this.pelampung.values()) p.geometry.dispose();
    this.api?.dispose();
    this.hantu.material.dispose();
  }

  private cari(jenis: IdPotongan): Potongan | undefined {
    for (const p of this.semua.values()) if (p.jenis === jenis) return p;
    return undefined;
  }

  private kunci(jenis: IdPotongan): string {
    return `${jenis}:${Math.max(1, this.tingkat[jenis as IdBangunan] ?? 1)}`;
  }

  private ambilBentuk(jenis: IdPotongan): BufferGeometry {
    const kunci = this.kunci(jenis);
    let b = this.bentuk.get(kunci);
    if (!b) this.bentuk.set(kunci, (b = gabung(bentuk(jenis, Number(kunci.split(':')[1]))).geometry));
    return b;
  }

  private kumpulanDari(p: Potongan): Kumpulan {
    const jadi = selesai(p);
    const [i, j] = [Math.floor(p.x / SISI_PETAK), Math.floor(p.z / SISI_PETAK)];
    const kunci = `${this.kunci(p.jenis)}:${jadi}:${i}:${j}`;
    let k = this.kumpulan.get(kunci);
    if (!k) this.kumpulan.set(kunci, (k = new Kumpulan(this.grup, this.ambilBentuk(p.jenis), jadi ? BAHAN_DASAR : BAHAN_RANCANGAN, jadi, !REBAH.has(p.jenis), p.jenis in HIASAN ? { x: (i + 0.5) * SISI_PETAK, z: (j + 0.5) * SISI_PETAK } : null)));
    return k;
  }

  private taruh(p: Potongan): void {
    this.hapus(p.n);
    this.semua.set(p.n, p);
    const k = this.kumpulanDari(p);
    k.isi.set(p.n, p);
    k.kotor = true;
    const n = NYALA[p.jenis];
    if (!n || !selesai(p)) return;
    const s = sudutPutar(p.putar);
    const { y, z = 0, terang, warna = APE } = n.cahaya;
    const c = { x: p.x + z * Math.sin(s), y: p.y + y, z: p.z + z * Math.cos(s), terang, warna, fase: p.n * 1.7 };
    this.cahaya.set(p.n, c);
    this.sumber.push(c);
    this.apiKotor = true;
  }

  private hapus(n: number): void {
    const p = this.semua.get(n);
    if (!p) return;
    this.semua.delete(n);
    for (const k of this.kumpulan.values()) if (k.isi.delete(n)) k.kotor = true;
    const c = this.cahaya.get(n);
    if (!c) return;
    this.cahaya.delete(n);
    this.sumber.splice(this.sumber.indexOf(c), 1);
    this.apiKotor = true;
  }

  private susunApi(): void {
    this.apiKotor = false;
    this.lidah = [];
    for (const p of this.semua.values()) {
      const n = NYALA[p.jenis];
      if (!n || !selesai(p)) continue;
      const m = letak(p);
      n.api.forEach(([x, y, z, besar = 1], i) => {
        const v = new Vector3(x, y, z).applyMatrix4(m);
        this.lidah.push({ x: v.x, y: v.y, z: v.z, besar, fase: p.n * 2.3 + i });
      });
    }
    this.api?.removeFromParent();
    this.api?.dispose();
    this.api = this.lidah.length ? new InstancedMesh(LIDAH_API, BAHAN_API, this.lidah.length) : null;
    if (!this.api) return;
    this.api.frustumCulled = false;
    this.grup.add(this.api);
  }

  /** Pelampung tenggelam saat ikan menggigit. */
  private gerakPelampung(waktu: number, pemain: readonly (Titik3 & { id: number })[]): void {
    const kolam = this.cari('kolam');
    const aktif = kolam ? this.santai!.pancing : {};
    for (const [id, p] of this.pelampung) {
      if (aktif[id]) continue;
      p.removeFromParent();
      p.geometry.dispose();
      this.pelampung.delete(id);
    }
    for (const [kunci, v] of Object.entries(aktif)) {
      const id = Number(kunci);
      const o = pemain.find((q) => q.id === id);
      if (!o || !kolam) continue;
      let p = this.pelampung.get(id);
      if (!p) {
        p = gabung([olah(new SphereGeometry(0.07, 8, 6), { warna: 0xc23a24, ragam: 0.05 }), olah(new CylinderGeometry(0.012, 0.012, 0.22, 5), { warna: TULANG, posisi: [0, 0.14, 0] })]);
        this.pelampung.set(id, p);
        this.grup.add(p);
      }
      const [dx, dz] = [o.x - kolam.x, o.z - kolam.z];
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const gigit = v.keadaan === 'gigit';
      p.position.set(kolam.x + (dx / d) * 1.1, 0.19 + (gigit ? -0.09 + 0.05 * Math.sin(waktu * 31) : 0.018 * Math.sin(waktu * 2 + id)), kolam.z + (dz / d) * 1.1);
      p.rotation.z = gigit ? 0.5 : 0.08 * Math.sin(waktu * 1.4);
    }
  }
}
