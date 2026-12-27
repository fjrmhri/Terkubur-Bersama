import { BoxGeometry, ConeGeometry, Group, IcosahedronGeometry, LatheGeometry, TorusGeometry, Vector2, type BufferGeometry, type Mesh } from 'three';
import { ARMOR, type IdArmor, type KelasArmor } from '../../data/armor';
import { gabungBersama, olah } from './bentuk';

interface Corak {
  utama: number;
  gelap: number;
  hias: number;
}

const CORAK: Record<IdArmor, Corak> = {
  zirahAlgojo: { utama: 0x5c5a57, gelap: 0x2f2b29, hias: 0x7e2620 },
  jubahPemburuMalam: { utama: 0x2c3540, gelap: 0x191f27, hias: 0x5d6f80 },
  jubahAbu: { utama: 0x4b4642, gelap: 0x2a2624, hias: 0xe8803a },
  togaPenyingkap: { utama: 0x8c8164, gelap: 0x4f4836, hias: 0xc9a24e },
  zirahBenteng: { utama: 0x6b6862, gelap: 0x3a3835, hias: 0x8d8a80 },
  jubahPeziarah: { utama: 0x6e5a3e, gelap: 0x3b3022, hias: 0xd8c79a },
  selendangLonceng: { utama: 0x4a3a5c, gelap: 0x2a2136, hias: 0xc79a4a },
  kulitSerigala: { utama: 0x5e5347, gelap: 0x322b24, hias: 0x8a7d6c },
  mantelPengelana: { utama: 0x43503a, gelap: 0x262d21, hias: 0x7c6a45 },
  zirahTulang: { utama: 0x4a4038, gelap: 0x2a2420, hias: 0xb8b29c },
};

const lathe = (titik: readonly [number, number][]) => new LatheGeometry(titik.map(([r, y]) => new Vector2(r, y)), 9);

/** Bentuk dasar menurut kelas: kerudung bahu, pelat dada, atau zirah penuh. Bagian depan menghadap -z. */
const DASAR: Record<KelasArmor, (c: Corak) => BufferGeometry[]> = {
  ringan: (c) => [
    olah(lathe([[0.38, 0.96], [0.355, 1.12], [0.32, 1.28], [0.2, 1.46]]), { warna: c.utama, goyang: 0.03, ragam: 0.26 }),
    olah(lathe([[0.4, 0.9], [0.385, 1]]), { warna: c.gelap, goyang: 0.035 }),
  ],
  sedang: (c) => [
    olah(lathe([[0.32, 0.86], [0.3, 1.02], [0.335, 1.26], [0.22, 1.45]]), { warna: c.utama, goyang: 0.014, ragam: 0.28 }),
    olah(new TorusGeometry(0.31, 0.03, 5, 10).rotateX(Math.PI / 2), { warna: c.gelap, goyang: 0.008, posisi: [0, 0.96, 0] }),
    ...[-1, 1].map((s) => olah(new IcosahedronGeometry(0.12, 1), { warna: c.gelap, goyang: 0.012, skala: [1, 0.7, 1.05], posisi: [s * 0.31, 1.34, 0] })),
  ],
  berat: (c) => [
    olah(lathe([[0.36, 0.84], [0.335, 1.02], [0.37, 1.26], [0.24, 1.47]]), { warna: c.utama, goyang: 0.012, ragam: 0.3 }),
    olah(new TorusGeometry(0.34, 0.035, 5, 10).rotateX(Math.PI / 2), { warna: c.gelap, goyang: 0.008, posisi: [0, 0.94, 0] }),
    ...[-1, 1].flatMap((s) => [
      olah(new IcosahedronGeometry(0.17, 1), { warna: c.utama, goyang: 0.014, ragam: 0.3, skala: [1, 0.72, 1.1], posisi: [s * 0.34, 1.36, 0] }),
      olah(new BoxGeometry(0.05, 0.26, 0.2), { warna: c.gelap, goyang: 0.012, posisi: [s * 0.37, 0.76, 0], putar: [0, 0, s * 0.16] }),
    ]),
    olah(new BoxGeometry(0.24, 0.28, 0.05), { warna: c.gelap, goyang: 0.012, posisi: [0, 0.75, -0.36], putar: [-0.14, 0, 0] }),
  ],
};

/** `n` benda kecil mengelilingi badan. */
const keliling = (n: number, r: number, buat: (sudut: number, x: number, z: number, i: number) => BufferGeometry) =>
  Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2;
    return buat(s, Math.sin(s) * r, Math.cos(s) * r, i);
  });

const selempang = (warna: number) => olah(new TorusGeometry(0.335, 0.028, 5, 14), { warna, goyang: 0.008, skala: [1, 1, 1.4], putar: [Math.PI / 2 - 0.75, 0, 0], posisi: [0, 1.16, 0] });

const HIASAN: Record<IdArmor, (c: Corak) => BufferGeometry[]> = {
  zirahAlgojo: (c) => [
    olah(new BoxGeometry(0.09, 0.44, 0.03), { warna: c.hias, goyang: 0.01, posisi: [0, 1.14, -0.33], putar: [0.06, 0, 0] }),
    ...[-1, 1].map((s) => olah(new ConeGeometry(0.03, 0.14, 4), { warna: c.utama, posisi: [s * 0.34, 1.47, 0] })),
  ],
  jubahPemburuMalam: (c) => keliling(11, 0.34, (s, x, z, i) => olah(new ConeGeometry(0.05, 0.26, 3), { warna: i % 2 ? c.hias : c.gelap, goyang: 0.008, putar: [Math.PI, s, 0], posisi: [x, 1.16, z] })),
  jubahAbu: (c) => keliling(12, 0.385, (_, x, z, i) => olah(new IcosahedronGeometry(0.016 + (i % 3) * 0.006, 0), { warna: c.hias, posisi: [x, 0.94 + (i % 4) * 0.05, z] })),
  togaPenyingkap: (c) => [selempang(c.hias), olah(new IcosahedronGeometry(0.05, 0), { warna: c.hias, posisi: [0.14, 1.3, -0.26] })],
  zirahBenteng: (c) => keliling(8, 0.25, (s, x, z) => olah(new BoxGeometry(0.1, 0.12, 0.05), { warna: c.hias, goyang: 0.006, putar: [0, s, 0], posisi: [x, 1.5, z] })),
  jubahPeziarah: (c) => [
    olah(new BoxGeometry(0.035, 0.2, 0.02), { warna: c.hias, posisi: [0, 1.12, -0.37] }),
    olah(new BoxGeometry(0.12, 0.035, 0.02), { warna: c.hias, posisi: [0, 1.15, -0.372] }),
    olah(new TorusGeometry(0.24, 0.02, 5, 10).rotateX(Math.PI / 2), { warna: c.hias, goyang: 0.006, posisi: [0, 1.42, 0] }),
  ],
  selendangLonceng: (c) => [selempang(c.gelap), ...[-0.2, -0.07, 0.07, 0.2].map((x) => olah(new ConeGeometry(0.04, 0.08, 6), { warna: c.hias, posisi: [x, 1.08 + x * 0.9, -0.36] }))],
  kulitSerigala: (c) => keliling(14, 0.27, (s, x, z, i) => olah(new ConeGeometry(0.055, 0.2, 4), { warna: i % 2 ? c.hias : c.utama, goyang: 0.012, putar: [1.9, s, 0], posisi: [x, 1.42, z] })),
  mantelPengelana: (c) => [[-0.2, 1.05, -0.32], [0.16, 1.16, -0.3], [0.25, 1, 0.26]].map(([x, y, z], i) => olah(new BoxGeometry(0.12, 0.11, 0.04), { warna: c.hias, goyang: 0.012, posisi: [x!, y!, z!], putar: [0, (i - 1) * 0.5, 0.2] })),
  zirahTulang: (c) => [
    ...[1.02, 1.12, 1.22, 1.32].map((y, i) => olah(new TorusGeometry(0.36 - Math.abs(i - 1.5) * 0.015, 0.02, 4, 9, Math.PI * 0.9).rotateX(Math.PI / 2).rotateY(Math.PI * 1.05), { warna: c.hias, goyang: 0.008, posisi: [0, y, 0] })),
    olah(new BoxGeometry(0.05, 0.4, 0.03), { warna: c.hias, goyang: 0.01, posisi: [0, 1.17, -0.37] }),
  ],
};

/** Dada manusia lebih lebar daripada tebalnya, jadi bentuk bundarnya dipipihkan. */
const PIPIH = [0.78, 1, 0.6] as const;

/** Armor yang menempel di badan pemain. */
export const buatArmor3d = (id: IdArmor): Mesh => gabungBersama(`armor:${id}`, () => [...DASAR[ARMOR[id].kelas](CORAK[id]), ...HIASAN[id](CORAK[id])].map((g) => g.scale(...PIPIH)));

const SKALA_MEJA = 0.52;

/** Armor yang berdiri di atas meja, menghadap pemain yang datang. */
export function armorDiMeja(id: IdArmor): Group {
  const g = new Group();
  const m = buatArmor3d(id);
  m.scale.setScalar(SKALA_MEJA);
  m.position.y = -(ARMOR[id].kelas === 'berat' ? 0.62 : 0.86) * SKALA_MEJA;
  m.rotation.y = Math.PI;
  g.add(m);
  return g;
}
