import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, IcosahedronGeometry, LatheGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { Benda, JenisBagian } from '../../bersama/ruangan';
import { buangSisi, olah, warnaiTitik } from './bentuk';
import { jadikanKain } from './angin';
import { antara, letakkan, tanpaPunggung, type Acak, type Perabot, type Persegi } from './perabot';
import { akarLancip } from './rupa-dasar';
import type { Tema } from './tema';

const EMAS = 0xa07a34;
const EMAS_KUSAM = 0x5f4a26;
const BELUDRU = 0x4e1319;
const BELUDRU_GELAP = 0x2c0c11;
const DAGING = 0x5c1a1c;
const TULANG = 0xa79b82;
const LILIN = 0xd8c9a0;
const HITAM = 0x060507;
/** Dinding balairung lebih tinggi dari tembok wilayah lain, dan tertutup langit-langit. */
const TINGGI = 6.3;

type PerabotTakhta = Perabot & { menyala: BufferGeometry[]; tempelan: BufferGeometry[]; cahaya: [number, number, number, number][] };
const kosongkan = (): PerabotTakhta => ({ potongan: [], tempelan: [], api: [], menyala: [], cahaya: [] });
const profil = (titik: [number, number][], sisi: number) => new LatheGeometry(titik.map(([r, y]) => new Vector2(r, y)), sisi);

/** Mahkota yang tertutup kain: lambang Raja yang dikubur. */
const lambang = (x: number, y: number, z: number, s: number): BufferGeometry[] => [
  olah(new BoxGeometry(0.42 * s, 0.09 * s, 0.02), { warna: EMAS, posisi: [x, y, z] }),
  ...[-1, 0, 1].map((i) => olah(new ConeGeometry(0.075 * s, 0.26 * s, 4), { warna: EMAS, skala: [1, 1, 0.3], posisi: [x + i * 0.15 * s, y + 0.15 * s, z] })),
  olah(new BoxGeometry(0.035 * s, 0.4 * s, 0.02), { warna: EMAS_KUSAM, posisi: [x, y - 0.24 * s, z] }),
];

/** Panji beludru yang robek, menghadap +z. */
function panji(a: Acak, lebar: number, atas: number, panjang: number): BufferGeometry[] {
  const kain = olah(new PlaneGeometry(lebar, panjang, 5, 9), { warna: a() < 0.7 ? BELUDRU : BELUDRU_GELAP, goyang: 0.035, ragam: 0.25, posisi: [0, atas - panjang / 2, 0.1] });
  const p = kain.getAttribute('position');
  // Ujung bawahnya tidak rata.
  for (let i = 0; i < p.count; i++) if (p.getY(i) < atas - panjang * 0.9) p.setY(i, p.getY(i) + Math.abs(Math.sin(p.getX(i) * 11 + lebar * 7)) * 0.4);
  return [
    jadikanKain(kain),
    olah(new CylinderGeometry(0.035, 0.035, lebar + 0.2, 6).rotateZ(Math.PI / 2), { warna: EMAS, posisi: [0, atas, 0.1] }),
    ...[-1, 1].map((s) => olah(new PlaneGeometry(0.05, panjang * 0.86, 1, 5), { warna: EMAS_KUSAM, goyang: 0.02, posisi: [s * lebar * 0.43, atas - panjang * 0.43, 0.125] })),
    ...lambang(0, atas - panjang * 0.36, 0.13, lebar * 1.15),
  ];
}

/** Lukisan keluarga raja. Wajahnya sudah dicakar atau dilubangi. */
function lukisan(a: Acak, lebar: number, tinggi: number, y: number): BufferGeometry[] {
  const miring = a() < 0.4 ? antara(a, -0.09, 0.09) : 0;
  const warnaBaju = [0x3c2a34, 0x4a1c1e, 0x2f3330][Math.floor(a() * 3)]!;
  const isi = [
    olah(new PlaneGeometry(lebar, tinggi), { warna: 0x1d1815, ragam: 0.1, posisi: [0, 0, 0.06] }),
    olah(new CylinderGeometry(lebar * 0.12, lebar * 0.34, tinggi * 0.44, 7), { warna: warnaBaju, skala: [1, 1, 0.06], posisi: [0, -tinggi * 0.27, 0.075] }),
    olah(new SphereGeometry(lebar * 0.13, 8, 6), { warna: 0x7c6a58, skala: [0.85, 1.15, 0.1], posisi: [0, tinggi * 0.09, 0.075] }),
    ...(a() < 0.5
      ? [olah(new IcosahedronGeometry(lebar * 0.12, 1), { warna: HITAM, ragam: 0, goyang: 0.03, skala: [1, 1.2, 0.05], posisi: [0, tinggi * 0.1, 0.09] })]
      : [-0.05, 0.02, 0.09].map((x) => olah(new BoxGeometry(0.018, tinggi * 0.34, 0.006), { warna: HITAM, ragam: 0, posisi: [x, tinggi * 0.08, 0.095], putar: [0, 0, 0.35] }))),
    ...[-1, 1].flatMap((s) => [
      olah(new BoxGeometry(0.1, tinggi + 0.2, 0.09), { warna: EMAS, goyang: 0.012, ragam: 0.3, posisi: [s * (lebar / 2 + 0.03), 0, 0.06] }),
      olah(new BoxGeometry(lebar + 0.16, 0.1, 0.09), { warna: EMAS, goyang: 0.012, ragam: 0.3, posisi: [0, s * (tinggi / 2 + 0.03), 0.06] }),
    ]),
  ];
  return isi.map((g) => g.rotateZ(miring).translate(0, y, 0));
}

/** Pintu yang tidak menuju ke mana pun. Ada cahaya di celah bawahnya. */
function pintuButa(a: Acak): { potongan: BufferGeometry[]; menyala: BufferGeometry[] } {
  // Sebagian terpasang terbalik di atas dinding.
  const naik = a() < 0.35 ? 2.7 : 0;
  const potongan = [
    olah(new BoxGeometry(1.2, 2.5, 0.08, 3, 5, 1), { warna: 0x1e1512, goyang: 0.012, ragam: 0.35, posisi: [0, 1.29 + naik, 0.05] }),
    ...[-1, 1].map((s) => olah(new BoxGeometry(0.14, 2.7, 0.14), { warna: EMAS_KUSAM, goyang: 0.012, posisi: [s * 0.67, 1.35 + naik, 0.07] })),
    olah(new BoxGeometry(1.5, 0.16, 0.16), { warna: EMAS, goyang: 0.012, posisi: [0, (naik ? 0.02 : 2.7) + naik, 0.07] }),
    ...[0.7, 1.9].map((y) => olah(new BoxGeometry(1.1, 0.07, 0.03), { warna: EMAS_KUSAM, posisi: [0, y + naik, 0.1] })),
    olah(new TorusGeometry(0.09, 0.02, 5, 10), { warna: EMAS, posisi: [0.4, 1.25 + naik, 0.12] }),
  ];
  return { potongan, menyala: [olah(new BoxGeometry(1.02, 0.03, 0.02), { warna: 0xffa040, ragam: 0, posisi: [0, (naik ? 2.53 : 0.03) + naik, 0.1] })] };
}

/** Urat dari jantung raja yang merambat di batu. */
function urat(a: Acak, panjang: number, tinggi: number): BufferGeometry[] {
  return Array.from({ length: 3 }, (_, i) => {
    let [x, y] = [antara(a, -0.35, 0.35) * panjang, i === 0 ? 0 : antara(a, 0, 0.4) * tinggi];
    const jalur: [number, number, number][] = [[x, y, 0.03]];
    for (let j = 0; j < 4; j++) jalur.push([(x += antara(a, -0.5, 0.5)), (y += antara(a, 0.35, tinggi * 0.24)), 0.03 + a() * 0.05]);
    return olah(akarLancip(jalur, antara(a, 0.06, 0.1), 0.012, 11, 5), { warna: i % 2 ? DAGING : 0x3a1114, goyang: 0.012, ragam: 0.4 });
  });
}

/** Dinding batu hitam berbingkai emas. Isinya berubah-ubah: panji, lukisan, pintu buta, lilin, dan urat. */
export function dindingTakhta(b: Benda, a: Acak, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const mendatar = b.lebar >= b.dalam;
  const [panjang, tebal] = mendatar ? [b.lebar, b.dalam] : [b.dalam, b.lebar];
  const putar = mendatar ? 0 : Math.PI / 2;
  const badan: BufferGeometry[] = [];
  const balok = (l: number, h: number, d: number, x: number, y: number, warna: number | Color, goyang = 0.02) => badan.push(olah(new BoxGeometry(l, h, d, Math.max(1, Math.round(l / 1.6)), 1, 1), { warna, goyang, ragam: 0.22, posisi: [x, y, 0] }));
  if (b.rendah) {
    // Pagar balairung dengan tiang-tiang kecil.
    balok(panjang, 0.2, tebal, 0, 0.1, t.batuGelap);
    balok(panjang + 0.04, 0.16, tebal * 1.05, 0, b.tinggi - 0.08, t.batu);
    balok(panjang, 0.04, tebal * 1.1, 0, b.tinggi - 0.19, EMAS_KUSAM, 0.008);
    const n = Math.max(2, Math.round(panjang / 0.42));
    for (let i = 0; i < n; i++) {
      if (a() < 0.12) continue;
      badan.push(olah(new CylinderGeometry(0.075, 0.12, b.tinggi - 0.36, 7, 2), { warna: t.batu, goyang: 0.018, posisi: [((i + 0.5) / n - 0.5) * panjang, b.tinggi / 2, 0] }));
    }
    hasil.potongan.push(...letakkan(badan, b.x, b.z, putar));
    return hasil;
  }
  for (let y = 0; y < TINGGI - 0.1; y += TINGGI / 4) {
    const n = Math.max(1, Math.round(panjang / 2.1));
    for (let i = 0; i < n; i++) balok(panjang / n + 0.05, TINGGI / 4 + 0.05, tebal, ((i + 0.5) / n - 0.5) * panjang, y + TINGGI / 8, new Color(a() < 0.4 ? t.batuGelap : t.batu).multiplyScalar(antara(a, 0.75, 1.05)));
  }
  // Balok-balok ini saling tumpang tindih, jadi hanya muka dan kedua ujung temboknya yang terlihat.
  for (const g of badan) buangSisi(g, (n, t) => Math.abs(n.y) > 0.8 || (Math.abs(n.x) > 0.8 && Math.abs(t.x) < panjang / 2 - 0.1));
  balok(panjang + 0.02, 0.42, tebal + 0.16, 0, 0.21, t.batuGelap);
  balok(panjang + 0.02, 0.05, tebal + 0.19, 0, 0.45, EMAS_KUSAM, 0.006);
  balok(panjang + 0.02, 0.07, tebal + 0.12, 0, 4.05, EMAS, 0.006);
  balok(panjang + 0.02, 0.3, tebal + 0.24, 0, 4.26, t.batuGelap);
  const petak = Math.max(1, Math.round(panjang / 2.9));
  for (let i = 0; i <= petak; i++) {
    const x = (i / petak - 0.5) * panjang;
    balok(0.3, 4.1, tebal + 0.24, x, 2.05, t.batuGelap);
    balok(0.42, 0.16, tebal + 0.36, x, 3.95, EMAS, 0.01);
  }
  hasil.potongan.push(...letakkan(badan, b.x, b.z, putar));
  const lebar = panjang / petak;
  if (lebar < 1.5) return hasil;
  for (let i = 0; i < petak; i++) {
    for (const sisi of [0, 1]) {
      const muka: { potongan: BufferGeometry[]; menyala: BufferGeometry[] } = { potongan: [], menyala: [] };
      const jenis = a();
      let lilin = false;
      // Bingkai panel di setiap petak supaya dindingnya tidak rata.
      const [pl, pt] = [lebar * 0.78, 3.05];
      const bingkai = [
        ...[-1, 1].map((s) => olah(new BoxGeometry(0.07, pt, 0.07), { warna: t.batuGelap, goyang: 0.008, posisi: [(s * pl) / 2, 2.2, 0.02] })),
        ...[-1, 1].map((s) => olah(new BoxGeometry(pl + 0.07, 0.07, 0.07), { warna: t.batuGelap, goyang: 0.008, posisi: [0, 2.2 + (s * pt) / 2, 0.02] })),
        olah(new PlaneGeometry(pl - 0.1, pt - 0.1, 2, 3), { warna: new Color(t.batu).lerp(new Color(BELUDRU), 0.35).multiplyScalar(antara(a, 0.55, 0.8)), goyang: 0.01, ragam: 0.2, posisi: [0, 2.2, 0.012] }),
      ];
      if (jenis < 0.26) muka.potongan = panji(a, Math.min(1.25, lebar * 0.6), 3.75, antara(a, 2.2, 3));
      else if (jenis < 0.46) muka.potongan = lukisan(a, Math.min(1.3, lebar * 0.55), 1.7, antara(a, 1.9, 2.3));
      else if (jenis < 0.6) Object.assign(muka, pintuButa(a));
      else if (jenis < 0.78) {
        lilin = true;
        muka.potongan = [
          olah(new CylinderGeometry(0.16, 0.05, 0.5, 6), { warna: EMAS, goyang: 0.01, posisi: [0, 1.85, 0.08] }),
          olah(new BoxGeometry(0.76, 0.05, 0.1), { warna: EMAS, posisi: [0, 2.12, 0.2] }),
          ...[-0.32, 0, 0.32].map((x) => olah(new CylinderGeometry(0.035, 0.045, 0.24, 6), { warna: LILIN, goyang: 0.006, posisi: [x, 2.26, 0.2] })),
        ];
      }
      if (jenis >= 0.78 || a() < 0.3) muka.potongan.push(...urat(a, lebar * 0.8, 3.8));
      muka.potongan.push(...bingkai);
      const x = ((i + 0.5) / petak - 0.5) * panjang;
      const arah = putar + sisi * Math.PI;
      const geser = (g: BufferGeometry) => g.translate(sisi ? -x : x, 0, tebal / 2);
      hasil.tempelan.push(...letakkan(muka.potongan.map((g) => geser(tanpaPunggung(g))), b.x, b.z, arah));
      hasil.menyala.push(...letakkan(muka.menyala.map(geser), b.x, b.z, arah));
      if (!lilin) continue;
      const letak = (dx: number, dz: number): [number, number] => {
        const lx = (sisi ? -x : x) + dx;
        const lz = tebal / 2 + dz;
        return [b.x + lx * Math.cos(arah) + lz * Math.sin(arah), b.z - lx * Math.sin(arah) + lz * Math.cos(arah)];
      };
      for (const dx of [-0.32, 0, 0.32]) {
        const [px, pz] = letak(dx, 0.2);
        hasil.api.push([px, 2.42, pz]);
      }
      const [px, pz] = letak(0, 0.7);
      hasil.cahaya.push([px, 2.5, pz, 6.5]);
    }
  }
  return hasil;
}

/** Kolom hitam berlilit emas. Yang patah menyisakan teras merah di dalamnya. */
export function kolom(b: Benda, a: Acak, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const utuh = b.tinggi >= 4;
  const tinggi = utuh ? TINGGI : b.tinggi;
  const r = b.lebar * 0.44;
  const batang = olah(new CylinderGeometry(utuh ? r * 0.86 : r * 0.95, r, tinggi, 12, utuh ? 9 : 4, utuh), { warna: t.batu, goyang: utuh ? 0.015 : 0.05, ragam: 0.24, posisi: [0, tinggi / 2, 0] });
  // Pita emas yang melilit ke atas.
  const emas = new Color(EMAS_KUSAM);
  warnaiTitik(batang, (p, w) => Math.sin(Math.atan2(p.z, p.x) + p.y * 1.7) > 0.93 && w.copy(emas));
  const isi = [
    batang,
    olah(new BoxGeometry(b.lebar * 1.16, 0.3, b.lebar * 1.16), { warna: t.batuGelap, goyang: 0.02, posisi: [0, 0.15, 0] }),
    ...(utuh ? [
      olah(profil([[r * 0.86, 0], [r * 1.02, 0.25], [r * 1.3, 0.62], [r * 1.36, 0.72]], 12), { warna: EMAS, goyang: 0.02, ragam: 0.3, posisi: [0, tinggi - 1.02, 0] }),
      olah(new BoxGeometry(b.lebar * 1.3, 0.34, b.lebar * 1.3), { warna: t.batuGelap, goyang: 0.02, posisi: [0, tinggi - 0.16, 0] }),
      ...(a() < 0.4 ? [olah(akarLancip([[r * 1.02, 0, 0], [r * 0.4, 1.1, r * 0.95], [-r * 0.85, 2.3, r * 0.5], [-r * 0.4, 3.3, -r * 0.88]], 0.09, 0.015, 12, 5), { warna: DAGING, goyang: 0.012, ragam: 0.4 })] : []),
    ] : [
      olah(new DodecahedronGeometry(r * 0.62, 0), { warna: DAGING, goyang: 0.08, ragam: 0.4, posisi: [0, tinggi, 0] }),
      ...[0, 1, 2].map((i) => olah(new CylinderGeometry(r * 0.9, r * 0.9, 0.4, 10, 1, false, i * 2, 1.6), { warna: t.batu, goyang: 0.05, posisi: [Math.cos(i * 2.2) * r * 1.7, 0.16, Math.sin(i * 2.2) * r * 1.7], putar: [1.4, i, 0.4] })),
    ]),
  ];
  const putar = a() * 6;
  hasil.potongan.push(...letakkan(isi, b.x, b.z, putar));
  // Cincin emas di kakinya terlalu kecil untuk berbayang.
  hasil.tempelan.push(...letakkan([olah(new TorusGeometry(r * 1.04, 0.07, 5, 14).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.01, posisi: [0, 0.36, 0] })], b.x, b.z, putar));
  return hasil;
}

/** Penjaga istana yang tinggal zirahnya, atau kaki lilin besar. */
export function tiangTakhta(b: Benda, a: Acak, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const putar = Math.round(a() * 4) * (Math.PI / 2);
  if (a() < 0.45) {
    const besi = 0x3b3a40;
    hasil.potongan.push(...letakkan([
      olah(new BoxGeometry(0.95, 0.3, 0.95), { warna: t.batuGelap, goyang: 0.02, posisi: [0, 0.15, 0] }),
      ...[-1, 1].flatMap((s) => [
        olah(new CylinderGeometry(0.12, 0.1, 0.95, 7, 2), { warna: besi, goyang: 0.012, posisi: [s * 0.16, 0.8, 0] }),
        olah(new BoxGeometry(0.19, 0.12, 0.36), { warna: besi, goyang: 0.012, posisi: [s * 0.16, 0.36, -0.06] }),
        olah(new IcosahedronGeometry(0.19, 1), { warna: besi, goyang: 0.02, posisi: [s * 0.37, 2.06, 0] }),
        olah(new CylinderGeometry(0.08, 0.075, 0.8, 6, 2), { warna: besi, goyang: 0.01, posisi: [s * 0.42, 1.65, -0.1], putar: [0.3, 0, s * 0.08] }),
      ]),
      olah(profil([[0.2, 0], [0.27, 0.12], [0.3, 0.55], [0.36, 0.85], [0.2, 1.02], [0.1, 1.06]], 9), { warna: besi, goyang: 0.012, ragam: 0.25, posisi: [0, 1.2, 0] }),
      olah(new CylinderGeometry(0.32, 0.24, 0.3, 9, 1, true), { warna: BELUDRU_GELAP, goyang: 0.03, posisi: [0, 1.18, 0] }),
      // Helm kosong yang menunduk.
      olah(new SphereGeometry(0.19, 9, 7), { warna: besi, goyang: 0.012, skala: [0.9, 1.2, 1.05], posisi: [0, 2.4, -0.05] }),
      olah(new BoxGeometry(0.24, 0.035, 0.03), { warna: HITAM, ragam: 0, posisi: [0, 2.42, -0.245] }),
      olah(new BoxGeometry(0.03, 0.3, 0.3), { warna: EMAS, goyang: 0.01, posisi: [0, 2.66, 0.02] }),
      olah(new CylinderGeometry(0.03, 0.03, 3.3, 6), { warna: t.kayu, goyang: 0.01, posisi: [0.5, 1.95, -0.32] }),
      olah(new ConeGeometry(0.07, 0.5, 4), { warna: 0x6b6c72, posisi: [0.5, 3.8, -0.32] }),
      olah(new BoxGeometry(0.05, 0.42, 0.34), { warna: 0x5b5c62, goyang: 0.02, posisi: [0.5, 3.35, -0.5] }),
    ], b.x, b.z, putar));
    return hasil;
  }
  hasil.potongan.push(...letakkan([
    olah(profil([[0.44, 0], [0.42, 0.1], [0.16, 0.24], [0.07, 0.5], [0.12, 0.95], [0.055, 1.2], [0.07, 2.1], [0.13, 2.2], [0.05, 2.3]], 9), { warna: EMAS, goyang: 0.01, ragam: 0.3 }),
    olah(new TorusGeometry(0.46, 0.03, 5, 16).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.008, posisi: [0, 2.3, 0] }),
    ...[0, 1, 2].map((i) => olah(new BoxGeometry(0.92, 0.035, 0.035), { warna: EMAS, posisi: [0, 2.26, 0], putar: [0, i * 1.047, 0] })),
    ...Array.from({ length: 7 }, (_, i) => {
      const s = i * 1.047;
      const [x, z] = i === 6 ? [0, 0] : [Math.cos(s) * 0.46, Math.sin(s) * 0.46];
      return olah(new CylinderGeometry(0.035, 0.05, 0.26, 6), { warna: LILIN, goyang: 0.008, posisi: [x, 2.44, z] });
    }),
    olah(new IcosahedronGeometry(0.2, 1), { warna: LILIN, goyang: 0.04, skala: [1, 0.3, 1], posisi: [0.3, 0.04, 0.2] }),
  ], b.x, b.z, 0));
  for (let i = 0; i < 7; i++) if (i === 6 || a() < 0.75) hasil.api.push(i === 6 ? [b.x, 2.6, b.z] : [b.x + Math.cos(i * 1.047) * 0.46, 2.6, b.z + Math.sin(i * 1.047) * 0.46]);
  hasil.cahaya.push([b.x, 2.75, b.z, 9]);
  return hasil;
}

/** Penggali yang menjadi batu saat berlutut, masih mengangkat sekopnya untuk raja. */
export function penggaliBerlutut(b: Benda, a: Acak, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const warna = new Color(t.batu).lerp(new Color(0x8a8076), 0.35);
  const batu = (g: BufferGeometry, x: number, y: number, z: number, putar: [number, number, number] = [0, 0, 0], skala: [number, number, number] = [1, 1, 1]) => olah(g, { warna, goyang: 0.022, ragam: 0.28, posisi: [x, y, z], putar, skala });
  const kepala = a() < 0.8;
  const persembahan = a();
  const isi = [
    olah(new BoxGeometry(b.lebar, 0.16, b.dalam), { warna: t.batuGelap, goyang: 0.02, posisi: [0, 0.08, 0] }),
    ...[-1, 1].flatMap((s) => [
      batu(new CylinderGeometry(0.1, 0.13, 0.52, 7), s * 0.15, 0.27, -0.02, [Math.PI / 2 - 0.12, s * 0.1, 0]),
      batu(new CylinderGeometry(0.13, 0.11, 0.42, 7), s * 0.14, 0.42, 0.13, [0.9, 0, 0]),
      batu(new CylinderGeometry(0.055, 0.065, 0.42, 6), s * 0.27, 0.9, -0.16, [1.05, 0, 0]),
      batu(new CylinderGeometry(0.05, 0.055, 0.36, 6), s * 0.2, 1.05, -0.4, [2.4, s * -0.4, 0]),
    ]),
    batu(new CylinderGeometry(0.24, 0.19, 0.6, 8, 2), 0, 0.74, 0.08, [-0.34, 0, 0]),
    ...(kepala ? [batu(new SphereGeometry(0.14, 8, 6), 0, 1.12, -0.13, [-0.5, 0, 0], [0.9, 1.15, 1]), batu(new CylinderGeometry(0.16, 0.2, 0.09, 8), 0, 1.24, -0.12, [-0.4, 0, 0])] : [batu(new DodecahedronGeometry(0.08, 0), 0, 1.02, -0.06)]),
    // Yang diangkat kedua tangannya: sekop, mahkota kecil, atau mangkuk lilin.
    ...(persembahan < 0.4 ? [
      olah(new CylinderGeometry(0.022, 0.022, 1.2, 5).rotateZ(Math.PI / 2), { warna: t.kayu, goyang: 0.008, posisi: [0.08, 1.2, -0.46] }),
      olah(new BoxGeometry(0.28, 0.03, 0.22), { warna: 0x4a4a4e, goyang: 0.012, posisi: [-0.6, 1.2, -0.46] }),
    ] : persembahan < 0.65 ? [
      olah(new TorusGeometry(0.13, 0.03, 5, 12).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.008, posisi: [0, 1.23, -0.46] }),
      ...[0, 1, 2, 3, 4].map((i) => olah(new ConeGeometry(0.03, 0.14, 4), { warna: EMAS, posisi: [Math.cos(i * 1.257) * 0.13, 1.31, -0.46 + Math.sin(i * 1.257) * 0.13] })),
    ] : [
      olah(new CylinderGeometry(0.17, 0.08, 0.09, 9), { warna: EMAS_KUSAM, goyang: 0.01, posisi: [0, 1.22, -0.46] }),
      olah(new CylinderGeometry(0.05, 0.06, 0.14, 6), { warna: LILIN, goyang: 0.01, posisi: [0, 1.31, -0.46] }),
    ]),
  ];
  const putar = b.putar ?? 0;
  hasil.potongan.push(...letakkan(isi, b.x, b.z, putar));
  if (persembahan >= 0.65) hasil.api.push([b.x - Math.sin(putar) * 0.46, 1.42, b.z - Math.cos(putar) * 0.46]);
  return hasil;
}

/** Tumpukan harta dan tulang. */
export function tumpukanHarta(b: Benda, a: Acak, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const r = Math.max(b.lebar, b.dalam) / 2;
  const tepi = (jauh: number): [number, number] => {
    const s = a() * 6.3;
    return [Math.cos(s) * jauh * r, Math.sin(s) * jauh * r];
  };
  // Bayangan koin dan sisi bawahnya tidak terlihat.
  const koin = Array.from({ length: 20 }, () => {
    const j = Math.sqrt(a()) * 1.35;
    const [x, z] = tepi(j);
    return buangSisi(olah(new CylinderGeometry(0.06, 0.06, 0.02, 7), { warna: a() < 0.5 ? EMAS : 0xc09a48, posisi: [x, Math.max(0.02, b.tinggi * 0.84 * (1 - (j / 1.4) ** 2)), z], putar: [antara(a, -0.6, 0.6), 0, antara(a, -0.6, 0.6)] }), (n) => n.y < -0.6);
  });
  const potongan = [
    olah(new DodecahedronGeometry(r * 1.05, 1), { warna: EMAS_KUSAM, goyang: 0.09, ragam: 0.45, skala: [1, (b.tinggi / r) * 0.75, 0.95], posisi: [0, b.tinggi * 0.1, 0] }),
    ...Array.from({ length: 4 }, (_, i) => {
      const [x, z] = tepi(antara(a, 0.4, 1));
      const y = b.tinggi * antara(a, 0.3, 0.62);
      return i < 2
        ? olah(new IcosahedronGeometry(0.13, 1), { warna: TULANG, goyang: 0.014, skala: [0.85, 1, 1.1], posisi: [x, y, z], putar: [0, a() * 6, antara(a, -0.5, 0.5)] })
        : olah(new CylinderGeometry(0.03, 0.035, 0.6, 5), { warna: TULANG, goyang: 0.012, posisi: [x, y, z], putar: [antara(a, 0.8, 1.6), a() * 6, 0] });
    }),
    olah(new TorusGeometry(0.17, 0.035, 5, 12).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.01, posisi: [0.1, b.tinggi * 0.92, 0], putar: [0.3, 0, 0.2] }),
    olah(new BoxGeometry(0.34, 0.24, 0.24), { warna: t.kayu, goyang: 0.015, posisi: [-r * 0.9, 0.12, r * 0.5], putar: [0, 0.6, 0] }),
  ];
  hasil.potongan.push(...letakkan(potongan, b.x, b.z, b.putar ?? 0));
  hasil.tempelan.push(...letakkan(koin, b.x, b.z, b.putar ?? 0));
  return hasil;
}

/** Karpet beludru bertepi emas di atas lantai. */
function karpet(panjang: number, lebar: number, a: Acak): BufferGeometry[] {
  return [
    olah(new PlaneGeometry(lebar, panjang, 4, Math.max(2, Math.round(panjang / 1.2))).rotateX(-Math.PI / 2), { warna: BELUDRU, goyang: 0.012, ragam: 0.3, posisi: [0, 0.052, 0] }),
    ...[-1, 1].map((s) => olah(new PlaneGeometry(0.09, panjang, 1, Math.max(2, Math.round(panjang / 1.2))).rotateX(-Math.PI / 2), { warna: EMAS_KUSAM, ragam: 0.4, posisi: [s * lebar * 0.42, 0.066, 0] })),
    ...Array.from({ length: Math.round(panjang / 5) }, () => olah(new IcosahedronGeometry(antara(a, 0.2, 0.5), 1), { warna: BELUDRU_GELAP, goyang: 0.06, ragam: 0.2, skala: [1, 0.02, 1], posisi: [antara(a, -0.3, 0.3) * lebar, 0.062, antara(a, -0.45, 0.45) * panjang] })),
  ];
}

/** Lampu gantung emas dari langit-langit. */
function lampuGantung(x: number, z: number, y: number, r: number, a: Acak): PerabotTakhta {
  const hasil = kosongkan();
  const n = Math.round(r * 9);
  // Menempel di langit-langit yang gelap, jadi bayangannya tidak pernah terlihat.
  hasil.tempelan.push(...[
    olah(new TorusGeometry(r, 0.045, 5, 20).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.01, posisi: [0, y, 0] }),
    olah(new TorusGeometry(r * 0.5, 0.035, 5, 14).rotateX(Math.PI / 2), { warna: EMAS_KUSAM, goyang: 0.01, posisi: [0, y + 0.35, 0] }),
    olah(new CylinderGeometry(0.025, 0.025, TINGGI - y, 5), { warna: 0x2a2624, posisi: [0, (TINGGI + y) / 2, 0] }),
    ...[0, 1, 2, 3].map((i) => olah(new CylinderGeometry(0.014, 0.014, r * 1.35, 4), { warna: 0x2a2624, posisi: [Math.cos(i * 1.571) * r * 0.5, y + 0.45, Math.sin(i * 1.571) * r * 0.5], putar: [0, -i * 1.571, Math.PI / 4 + 0.05] })),
    ...Array.from({ length: n }, (_, i) => olah(new CylinderGeometry(0.03, 0.04, 0.18, 6), { warna: LILIN, goyang: 0.006, posisi: [Math.cos((i / n) * 6.283) * r, y + 0.12, Math.sin((i / n) * 6.283) * r] })),
  ].map((g) => g.translate(x, 0, z)));
  for (let i = 0; i < n; i++) if (a() < 0.7) hasil.api.push([x + Math.cos((i / n) * 6.283) * r, y + 0.26, z + Math.sin((i / n) * 6.283) * r]);
  hasil.cahaya.push([x, y - 0.4, z, 11]);
  return hasil;
}

/** Takhta raksasa yang tergantung dengan rantai, terlalu tinggi untuk diduduki siapa pun. */
function takhtaGantung(): BufferGeometry[] {
  const emas = (g: BufferGeometry, x: number, y: number, z: number, warna = EMAS, putar: [number, number, number] = [0, 0, 0]) => olah(g, { warna, goyang: 0.025, ragam: 0.32, posisi: [x, y, z], putar });
  return [
    emas(new BoxGeometry(1.9, 0.26, 1.7, 3, 1, 3), 0, 3, 0, EMAS_KUSAM),
    emas(new BoxGeometry(1.5, 0.16, 1.35), 0, 3.2, 0.02, BELUDRU),
    emas(new BoxGeometry(1.7, 2.5, 0.22, 3, 5, 1), 0, 4.3, 0.76, EMAS_KUSAM),
    emas(new BoxGeometry(1.25, 1.9, 0.08, 2, 4, 1), 0, 4.2, 0.62, BELUDRU),
    ...[-1, 1].flatMap((s) => [
      emas(new BoxGeometry(0.22, 0.2, 1.5), s * 0.85, 3.75, 0),
      emas(new BoxGeometry(0.2, 0.8, 0.2), s * 0.85, 3.35, -0.62),
      emas(new IcosahedronGeometry(0.17, 1), s * 0.85, 3.92, -0.7, TULANG),
      emas(new ConeGeometry(0.16, 0.95, 5), s * 0.75, 5.7, 0.76),
      emas(new CylinderGeometry(0.11, 0.05, 0.7, 6), s * 0.75, 2.6, -0.6, EMAS_KUSAM),
      emas(new CylinderGeometry(0.11, 0.05, 0.7, 6), s * 0.75, 2.6, 0.6, EMAS_KUSAM),
      ...[-0.7, 0.7].map((z) => emas(new CylinderGeometry(0.035, 0.035, 3.4, 5), s * 0.98, 4.7, z, 0x2a2624)),
    ]),
    ...[-0.38, 0, 0.38].map((x) => emas(new ConeGeometry(0.13, x ? 0.6 : 0.95, 5), x, x ? 5.75 : 5.9, 0.76)),
    // Tangan-tangan penggali yang menopangnya dari bawah.
    ...Array.from({ length: 7 }, (_, i) => olah(akarLancip([[Math.sin(i * 0.9) * 0.7, 3, Math.cos(i * 0.9) * 0.6], [Math.sin(i * 0.9) * 0.62, 2.55, Math.cos(i * 0.9) * 0.55], [Math.sin(i * 0.9) * 0.4, 2.1 - (i % 3) * 0.16, Math.cos(i * 0.9) * 0.3]], 0.07, 0.03, 7, 5), { warna: 0x55483d, goyang: 0.012, ragam: 0.3 })),
  ];
}

/** Lantai pualam bermotif catur, karpet, lampu gantung, koin, dan urat yang menuju arena raja. */
export function hiasTakhta(b: Persegi & { jenis?: JenisBagian; masuk?: { x: number; z: number } }, a: Acak, kosong: (x: number, z: number) => boolean, t: Tema): PerabotTakhta {
  const hasil = kosongkan();
  const { potongan } = hasil;
  const ubin = 1.6;
  const [n, m] = [Math.floor(b.lebar / ubin), Math.floor(b.dalam / ubin)];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    if (a() < 0.14) continue;
    const gelap = (i + j) % 2;
    potongan.push(olah(new PlaneGeometry(ubin - 0.05, ubin - 0.05).rotateX(-Math.PI / 2), {
      warna: new Color(gelap ? 0x1b191f : 0x57515a).multiplyScalar(antara(a, 0.75, 1.1)), ragam: 0.12,
      posisi: [b.x + (i + 0.5 - n / 2) * ubin, 0.034, b.z + (j + 0.5 - m / 2) * ubin], putar: [antara(a, -0.012, 0.012), 0, antara(a, -0.012, 0.012)],
    }));
  }
  const memanjang = b.dalam >= b.lebar;
  if (b.jenis !== 'persenjataan') potongan.push(...letakkan(karpet((memanjang ? b.dalam : b.lebar) * 0.94, 2.1, a), b.x, b.z, memanjang ? 0 : Math.PI / 2));
  const banyakLampu = Math.max(1, Math.round((b.lebar * b.dalam) / 190));
  for (let i = 0; i < banyakLampu; i++) {
    const s = (i + 0.5) / banyakLampu - 0.5;
    // Lampunya menepi supaya tidak menembus mahkota raja dan tidak menutupi pandangan cutscene.
    const tepi = a() < 0.5 ? 0.24 : -0.24;
    const l = b.jenis === 'bos'
      ? lampuGantung(b.x + (i % 2 ? 0.27 : -0.27) * b.lebar, b.z + (i < 2 ? 0.27 : -0.27) * b.dalam, 4.8, 1.3, a)
      : lampuGantung(b.x + (memanjang ? tepi * b.lebar : s * b.lebar), b.z + (memanjang ? s * b.dalam : tepi * b.dalam), antara(a, 4.2, 4.7), 0.85, a);
    potongan.push(...l.potongan);
    hasil.api.push(...l.api);
    hasil.cahaya.push(...l.cahaya);
  }
  for (let i = 0; i < 26; i++) {
    const [x, z] = [b.x + antara(a, -0.47, 0.47) * b.lebar, b.z + antara(a, -0.47, 0.47) * b.dalam];
    if (!kosong(x, z)) continue;
    const jenis = a();
    if (jenis < 0.4) for (let j = 0; j < 4; j++) potongan.push(olah(new CylinderGeometry(0.055, 0.055, 0.016, 7), { warna: EMAS, posisi: [x + antara(a, -0.35, 0.35), 0.055, z + antara(a, -0.35, 0.35)] }));
    else if (jenis < 0.62) potongan.push(olah(new BoxGeometry(antara(a, 0.18, 0.5), antara(a, 0.1, 0.24), antara(a, 0.18, 0.4)), { warna: a() < 0.5 ? t.batu : t.batuGelap, goyang: 0.045, posisi: [x, 0.08, z], putar: [antara(a, -0.3, 0.3), a() * 6, antara(a, -0.3, 0.3)] }));
    else if (jenis < 0.78) potongan.push(olah(new IcosahedronGeometry(0.12, 1), { warna: TULANG, goyang: 0.014, skala: [0.85, 1, 1.1], posisi: [x, 0.13, z], putar: [0, a() * 6, 0.3] }), olah(new CylinderGeometry(0.028, 0.034, 0.5, 5), { warna: TULANG, goyang: 0.012, posisi: [x + 0.3, 0.06, z], putar: [Math.PI / 2, a() * 6, 0] }));
    else {
      let [px, pz, s] = [x, z, a() * 6.3];
      const jalur: [number, number, number][] = [[px, 0.04, pz]];
      for (let j = 0; j < 4; j++) {
        s += antara(a, -0.7, 0.7);
        jalur.push([(px += Math.cos(s) * 0.7), 0.04 + a() * 0.05, (pz += Math.sin(s) * 0.7)]);
      }
      potongan.push(olah(akarLancip(jalur, antara(a, 0.06, 0.11), 0.012, 11, 5), { warna: a() < 0.5 ? DAGING : 0x3a1114, goyang: 0.012, ragam: 0.4 }));
    }
  }
  if (b.jenis === 'bos' && b.masuk) {
    // Di seberang pintu masuk, menghadap ke orang yang datang.
    const [dx, dz] = [b.masuk.x - b.x, b.masuk.z - b.z];
    const datar = Math.abs(dx) / b.lebar > Math.abs(dz) / b.dalam;
    const [x, z] = datar ? [b.x - Math.sign(dx) * (b.lebar / 2 - 1.9), b.z] : [b.x, b.z - Math.sign(dz) * (b.dalam / 2 - 1.9)];
    potongan.push(...letakkan(takhtaGantung(), x, z, Math.atan2(-(datar ? Math.sign(dx) : 0), -(datar ? 0 : Math.sign(dz))), 1.15).map((g) => g.translate(0, -0.35, 0)));
    hasil.cahaya.push([x + (datar ? Math.sign(dx) : 0) * 1.4, 3.4, z + (datar ? 0 : Math.sign(dz)) * 1.4, 10]);
  }
  return hasil;
}

/** Karpet sepanjang lorong dan gapura emas di atasnya. */
export function lorongTakhta(l: Persegi, a: Acak, t: Tema): BufferGeometry[] {
  const mendatar = l.lebar > l.dalam;
  const [panjang, bentang] = mendatar ? [l.lebar, l.dalam] : [l.dalam, l.lebar];
  const potongan = karpet(panjang, Math.min(2.1, bentang * 0.6), a);
  const n = Math.max(1, Math.round(panjang / 3.4));
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) / n - 0.5) * panjang;
    potongan.push(
      olah(new BoxGeometry(bentang, 0.5, 0.45, 4, 1, 1), { warna: t.batuGelap, goyang: 0.03, ragam: 0.25, posisi: [0, 4.1, z] }),
      olah(new BoxGeometry(bentang, 0.07, 0.5), { warna: EMAS, goyang: 0.008, posisi: [0, 3.83, z] }),
      ...lambang(0, 4.1, z + 0.24, 0.9), ...lambang(0, 4.1, z - 0.24, 0.9),
    );
  }
  return letakkan(potongan, l.x, l.z, mendatar ? Math.PI / 2 : 0);
}

/** Langit-langit berpetak dengan balok emas. */
export function atapTakhta(l: Persegi, t: Tema): BufferGeometry {
  const rapat = 2;
  const [n, m] = [l.lebar, l.dalam].map((p) => Math.max(2, Math.round(p / rapat) * 2)) as [number, number];
  const g = new PlaneGeometry(l.lebar + 0.4, l.dalam + 0.4, n, m).rotateX(Math.PI / 2).translate(l.x, TINGGI, l.z);
  const p = g.getAttribute('position');
  // Setiap petak naik di tengahnya, jadi terbentuk cekungan persegi.
  for (let i = 0; i < p.count; i++) if (i % (n + 1) % 2 && Math.floor(i / (n + 1)) % 2) p.setY(i, TINGGI + 0.9);
  const emas = new Color(EMAS_KUSAM).multiplyScalar(0.7);
  return warnaiTitik(olah(g, { warna: t.batuGelap, ragam: 0.25 }), (q, w) => q.y < TINGGI + 0.05 && w.lerp(emas, 0.35));
}
