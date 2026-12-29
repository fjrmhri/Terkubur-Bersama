import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  MeshPhongMaterial,
  RepeatWrapping,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  ShaderChunk,
  type DirectionalLight,
  type Texture,
} from 'three';
import { buatAcak } from '../../bersama/acak';
import type { Cicilan } from '../cicil';
import type { Benda, Ruangan, Titik } from '../../bersama/ruangan';
import { TINGGI_UNDAKAN } from '../../data/ruangan-uji';
import { beriAngin } from './angin';
import { bongkah, gabung, gabungPetak, gelapkanKaki, olah, warnaiTitik, type Saringan } from './bentuk';
import { isiTambahan, lantaiBatu, perkemahan } from './perabot-tambahan';
import { beriPermukaan } from './permukaan';
import { sinarBulan, type Berkas } from './sinar';
import { HIASAN } from './hiasan';
import type { Perabot } from './perabot';
import { TEMA, TEMA_MARKAS, type Tema } from './tema';

/** Tema ruangan yang sedang dibangun. */
let T: Tema = TEMA[1];
const TULANG = 0xb8ad94;
const LILIN = 0xd8c9a0;

type Acak = () => number;
const antara = (a: Acak, min: number, maks: number) => min + (maks - min) * a();

/** Dinding dari balok batu bertumpuk dengan tepi atas yang runtuh. */
function dinding(b: Benda, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const memanjangX = b.lebar >= b.dalam;
  const panjang = memanjangX ? b.lebar : b.dalam;
  const tebal = memanjangX ? b.dalam : b.lebar;
  const baris = Math.max(2, Math.round(b.tinggi / 0.55));
  const t = b.tinggi / baris;
  for (let i = 0; i < baris; i++) {
    let s = -panjang / 2 - (i % 2 ? 0.5 : 0);
    while (s < panjang / 2 - 0.05) {
      const awal = Math.max(s, -panjang / 2);
      const akhir = Math.min(s + antara(a, 0.8, 1.5), panjang / 2);
      s = akhir;
      const runtuh = i >= baris - (b.rendah ? 1 : 2) && a() < (i === baris - 1 ? (b.rendah ? 0.3 : 0.55) : 0.2);
      if (runtuh || akhir - awal < 0.08) continue;
      const tengah = (awal + akhir) / 2;
      const p = akhir - awal - 0.03;
      const d = tebal + antara(a, -0.06, 0.06);
      const y = i * t + t / 2;
      const warna = new Color(a() < 0.22 ? T.tumbuh : a() < 0.4 ? T.batuGelap : T.batu).multiplyScalar(antara(a, 0.75, 1.1));
      if (i === 0) warna.lerp(new Color(T.tumbuh), 0.4);
      hasil.push(
        olah(new BoxGeometry(memanjangX ? p : d, t - 0.03, memanjangX ? d : p), {
          warna,
          goyang: 0.03,
          posisi: memanjangX ? [b.x + tengah, y, b.z] : [b.x, y, b.z + tengah],
        }),
      );
    }
  }
  return hasil;
}

export function pilar(b: Benda, a: Acak): BufferGeometry[] {
  const r = b.lebar / 2;
  const patah = b.tinggi < 4;
  const hasil = [
    olah(new BoxGeometry(b.lebar + 0.25, 0.28, b.dalam + 0.25), { warna: T.batuGelap, goyang: 0.03, posisi: [b.x, 0.14, b.z] }),
  ];
  let y = 0.28;
  while (y < b.tinggi - 0.1) {
    const t = Math.min(antara(a, 0.6, 0.95), b.tinggi - y);
    const ujung = patah && y + t >= b.tinggi - 0.1;
    hasil.push(
      olah(new CylinderGeometry(r * 0.9, r * 0.92, t - 0.03, 8), {
        warna: a() < 0.3 ? T.batuGelap : T.batu,
        goyang: ujung ? 0.12 : 0.025,
        posisi: [b.x + antara(a, -0.02, 0.02), y + t / 2, b.z],
        putar: [0, a() * 3, 0],
      }),
    );
    y += t;
  }
  if (!patah) hasil.push(olah(new BoxGeometry(b.lebar + 0.35, 0.35, b.dalam + 0.35), { warna: T.batu, goyang: 0.05, posisi: [b.x, b.tinggi, b.z] }));
  return hasil;
}

function cabang(
  hasil: BufferGeometry[],
  a: Acak,
  pangkal: Vector3,
  arah: Vector3,
  panjang: number,
  tebal: number,
  sisa: number,
): void {
  const ujung = pangkal.clone().addScaledVector(arah, panjang);
  const g = new CylinderGeometry(tebal * 0.6, tebal, panjang, sisa > 2 ? 6 : 4, 1);
  g.translate(0, panjang / 2, 0);
  g.applyMatrix4(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah)));
  g.translate(pangkal.x, pangkal.y, pangkal.z);
  hasil.push(olah(g, { warna: T.kayu, goyang: tebal * 0.16, ragam: 0.3 }));
  if (!sisa) return;
  const anak = sisa > 2 ? 3 : 2;
  for (let i = 0; i < anak; i++) {
    const belok = new Vector3(antara(a, -1, 1), antara(a, -0.15, 0.7), antara(a, -1, 1)).normalize();
    cabang(hasil, a, ujung, arah.clone().lerp(belok, 0.55).normalize(), panjang * antara(a, 0.55, 0.8), tebal * 0.6, sisa - 1);
  }
}

function pohon(b: Benda, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const condong = new Vector3(antara(a, -0.18, 0.18), 1, antara(a, -0.18, 0.18)).normalize();
  cabang(hasil, a, new Vector3(b.x, -0.1, b.z), condong, b.tinggi * 0.42, b.lebar / 2, 4);
  for (let i = 0; i < 6; i++) hasil.push(akar(b.x, b.z, a() * Math.PI * 2, antara(a, 1.4, 3.2), antara(a, 0.08, 0.15), a));
  return hasil;
}

/** Akar yang merayap di tanah. */
function akar(x: number, z: number, arah: number, panjang: number, tebal: number, a: Acak): BufferGeometry {
  const titik: Vector3[] = [];
  let sudut = arah;
  let px = x;
  let pz = z;
  for (let i = 0; i < 5; i++) {
    titik.push(new Vector3(px, i === 0 ? 0.25 : i === 4 ? -0.1 : antara(a, 0, 0.1), pz));
    sudut += antara(a, -0.6, 0.6);
    px += (Math.cos(sudut) * panjang) / 4;
    pz += (Math.sin(sudut) * panjang) / 4;
  }
  return olah(new TubeGeometry(new CatmullRomCurve3(titik), 9, tebal, 4), { warna: T.kayu, goyang: tebal * 0.25, ragam: 0.3 });
}

function nisan(b: Benda, a: Acak): BufferGeometry[] {
  const miring = antara(a, -0.12, 0.12);
  const putar: [number, number, number] = [antara(a, -0.1, 0.1), b.putar ?? 0, miring];
  const badan = b.tinggi - b.lebar / 2;
  const kepala = new CylinderGeometry(b.lebar / 2, b.lebar / 2, b.dalam, 8, 1, false, 0, Math.PI);
  kepala.rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, badan, 0);
  const tubuh = new BoxGeometry(b.lebar, badan, b.dalam).translate(0, badan / 2, 0);
  const salib = [new BoxGeometry(0.07, 0.42, 0.04).translate(0, badan * 0.85, b.dalam / 2), new BoxGeometry(0.26, 0.07, 0.04).translate(0, badan * 0.95, b.dalam / 2)];
  const posisi: [number, number, number] = [b.x, -0.04, b.z];
  return [
    olah(tubuh, { warna: T.batu, goyang: 0.025, putar, posisi }),
    olah(kepala, { warna: T.batu, goyang: 0.02, putar, posisi }),
    ...salib.map((g) => olah(g, { warna: 0x24261f, putar, posisi })),
    olah(new IcosahedronGeometry(0.7, 1), { warna: T.tanah, goyang: 0.08, skala: [b.lebar, 0.22, 1.3], posisi: [b.x + Math.sin(b.putar ?? 0) * 0.9, 0, b.z + Math.cos(b.putar ?? 0) * 0.9], putar: [0, b.putar ?? 0, 0] }),
  ];
}

function sarkofagus(asal: Benda): BufferGeometry[] {
  const b = { ...asal, x: 0, z: 0 };
  const d = b.dasar ?? 0;
  const atas = d + b.tinggi;
  const peti = (l: number, t: number, p: number, y: number, warna: number) =>
    olah(new BoxGeometry(l, t, p, 2, 1, 4), { warna, goyang: 0.02, posisi: [b.x, y, b.z] });
  const raja: BufferGeometry[] = [
    // Patung raja berbaring dengan kepala di -z.
    olah(new CylinderGeometry(0.2, 0.33, 1.5, 7), { warna: T.batu, goyang: 0.02, putar: [Math.PI / 2, 0, 0], skala: [1, 1, 1], posisi: [b.x, atas + 0.08, b.z + 0.25] }),
    olah(new IcosahedronGeometry(0.19, 1), { warna: T.batu, goyang: 0.015, posisi: [b.x, atas + 0.17, b.z - 0.78] }),
    olah(new CylinderGeometry(0.24, 0.2, 0.12, 9, 1, true), { warna: 0x6b5a31, goyang: 0.01, putar: [Math.PI / 2, 0, 0], posisi: [b.x, atas + 0.17, b.z - 0.95] }),
    olah(new BoxGeometry(0.09, 0.05, 1.35), { warna: 0x6a5a4a, posisi: [b.x, atas + 0.36, b.z + 0.2] }),
    olah(new BoxGeometry(0.42, 0.06, 0.09), { warna: 0x6a5a4a, posisi: [b.x, atas + 0.36, b.z - 0.35] }),
  ];
  for (let i = 0; i < 6; i++) {
    const s = (i / 6) * Math.PI * 2;
    raja.push(olah(new ConeGeometry(0.045, 0.16, 4), { warna: 0x7a6636, putar: [-Math.PI / 2, 0, 0], posisi: [b.x + Math.cos(s) * 0.21, atas + 0.17 + Math.sin(s) * 0.21, b.z - 1.06] }));
  }
  return [
    peti(b.lebar, 0.18, b.dalam, d + 0.09, T.batuGelap),
    peti(b.lebar - 0.22, b.tinggi - 0.3, b.dalam - 0.22, d + 0.18 + (b.tinggi - 0.3) / 2, T.batu),
    peti(b.lebar, 0.14, b.dalam, atas - 0.07, T.batuGelap),
    ...raja,
  ].map((g) => g.rotateY(asal.putar ?? 0).translate(asal.x, 0, asal.z));
}

function undakan(b: Benda, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const n = 5;
  const m = 6;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const l = b.lebar / n;
      const p = b.dalam / m;
      hasil.push(
        olah(new BoxGeometry(l - 0.03, b.tinggi + 0.1, p - 0.03), {
          warna: new Color(a() < 0.25 ? T.tumbuh : T.batu).multiplyScalar(antara(a, 0.65, 0.95)),
          goyang: 0.012,
          posisi: [b.x - b.lebar / 2 + (i + 0.5) * l, b.tinggi / 2 - 0.05, b.z - b.dalam / 2 + (j + 0.5) * p],
        }),
      );
    }
  }
  return hasil;
}

function batu(b: Benda): BufferGeometry[] {
  return [
    olah(bongkah(b.lebar * 1.08, b.tinggi * 1.06, b.dalam * 1.08, 0.4, 5), { warna: T.batu, goyang: 0.05, ragam: 0.06, posisi: [b.x, b.tinggi / 2, b.z], putar: [0, b.putar ?? 0, 0] }),
  ];
}

function balok(b: Benda): BufferGeometry[] {
  const r = b.tinggi / 2;
  return [
    olah(new CylinderGeometry(r, r, b.lebar, 8, 5), {
      warna: T.batu,
      goyang: 0.035,
      putar: [0, b.putar ?? 0, Math.PI / 2],
      posisi: [b.x, (b.dasar ?? 0) + r, b.z],
    }),
  ];
}

function meja(b: Benda, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const pasang = (g: BufferGeometry, x: number, y: number, z: number, warna: number, goyang = 0.012) => {
    g.translate(x, y, z).rotateY(b.putar ?? 0).translate(b.x, b.dasar ?? 0, b.z);
    hasil.push(olah(g, { warna, goyang, ragam: 0.3 }));
  };
  const papan = Math.max(3, Math.round(b.dalam / 0.24));
  for (let i = 0; i < papan; i++) {
    const p = b.dalam / papan;
    pasang(new BoxGeometry(b.lebar + antara(a, -0.12, 0.06), 0.06, p - 0.015, 4, 1, 1), 0, b.tinggi - 0.03, -b.dalam / 2 + (i + 0.5) * p, T.kayu);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) pasang(new BoxGeometry(0.11, b.tinggi - 0.06, 0.11), x * (b.lebar / 2 - 0.18), (b.tinggi - 0.06) / 2, z * (b.dalam / 2 - 0.12), 0x2f271f);
    pasang(new BoxGeometry(0.07, 0.09, b.dalam - 0.2), x * (b.lebar / 2 - 0.18), 0.22, 0, 0x2f271f);
  }
  return hasil;
}

/** Gelap di pertemuan lantai dan benda: kuatnya di lantai, seberapa cepat hilang, lalu tinggi dan kuatnya di bendanya. */
const KAKI = { lantai: 0.5, pudar: 1.5, tinggi: 1.3, benda: 0.5 } as const;

/** Lantai persegi. Bercaknya mengikuti letak di dunia, jadi menyambung antar ruangan. */
function lantai(l: Titik & { lebar: number; dalam: number }, benda: readonly Benda[]): BufferGeometry {
  const [n, m] = [l.lebar, l.dalam].map((p) => Math.max(1, Math.round(p / 0.8))) as [number, number];
  const g = olah(new PlaneGeometry(l.lebar, l.dalam, n, m).rotateX(-Math.PI / 2).translate(l.x, 0, l.z), { warna: T.tanah, goyang: 0.035, ragam: 0.28 });
  const tumbuh = new Color(T.tumbuh);
  const becek = new Color(T.becek);
  const berdiri = benda.filter((b) => !b.dasar && b.tinggi > 0.3);
  return warnaiTitik(g, (p, w) => {
    const c = Math.sin(p.x * 0.55 + 1.3) * Math.cos(p.z * 0.47) + Math.sin(p.x * 0.21 - p.z * 0.33);
    if (c > 0.5) w.lerp(tumbuh, Math.min(0.55, (c - 0.5) * 0.7));
    if (c < -0.6) w.lerp(becek, Math.min(0.6, (-0.6 - c) * 0.8));
    // Lantai gelap di kaki tembok dan benda besar.
    let jauh = Infinity;
    for (const b of berdiri) jauh = Math.min(jauh, jarakPersegi(b, p.x, p.z));
    w.multiplyScalar(1 - KAKI.lantai * Math.exp(-jauh * KAKI.pudar));
  });
}

/** Jalan batu dari tempat muncul menuju makam di ruangan uji. */
function jalanMakam(a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  for (let z = 4.2; z < 12.5; z += 0.85) {
    hasil.push(
      olah(new CylinderGeometry(antara(a, 0.35, 0.5), 0.5, 0.09, 6), {
        warna: T.batuGelap, goyang: 0.03, posisi: [antara(a, -0.45, 0.45), 0.02, z], putar: [0, a() * 3, 0],
      }),
    );
  }
  return hasil;
}

function tulang(tumpukan: readonly (readonly [number, number, number?])[], a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  for (const [x, z, d = 0] of tumpukan) {
    for (let i = 0; i < 5; i++) {
      hasil.push(olah(new CylinderGeometry(0.025, 0.035, antara(a, 0.25, 0.5), 5), {
        warna: TULANG, putar: [Math.PI / 2, a() * 6, antara(a, -0.2, 0.2)], posisi: [x + antara(a, -0.35, 0.35), d + 0.05, z + antara(a, -0.35, 0.35)],
      }));
    }
    const putar: [number, number, number] = [0.2, a() * 6, 0.1];
    hasil.push(
      olah(new IcosahedronGeometry(0.13, 1), { warna: TULANG, goyang: 0.01, skala: [0.9, 1, 1.15], posisi: [x, d + 0.12, z], putar }),
      olah(new SphereGeometry(0.035, 5, 4).translate(0.05, 0.02, 0.12), { warna: 0x0c0b09, posisi: [x, d + 0.12, z], putar }),
      olah(new SphereGeometry(0.035, 5, 4).translate(-0.05, 0.02, 0.12), { warna: 0x0c0b09, posisi: [x, d + 0.12, z], putar }),
    );
  }
  return hasil;
}

const PETAK_RUMPUT = 12;
const BAHAN_RUMPUT = (() => {
  const b = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  // Kedua sisi helainya disinari seperti tanah di bawahnya, jadi tidak ada helai yang tiba-tiba hitam.
  b.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return beriAngin(b, 'rumput');
})();
const BAHAN_LANTAI = beriPermukaan(new MeshLambertMaterial({ vertexColors: true }), 1, false, 0.7);
const BAHAN_DAHAN = beriAngin(beriPermukaan(new MeshLambertMaterial({ vertexColors: true }), 1, true, 0.3), 'dahan');
const BAHAN_KAIN = beriAngin(beriPermukaan(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), 3, false, 0, 0.25), 'kain');

const HELAI = 6;
/** Serumpun helai pipih yang melengkung keluar, gelap di pangkal dan pucat di ujung. */
function rumpun(warna: number): BufferGeometry {
  const a = buatAcak(83);
  const [letak, arah, warnaTitik]: [number[], number[], number[]] = [[], [], []];
  const dasar = new Color(warna);
  const w = new Color();
  const titik = (x: number, y: number, z: number, naik: number) => {
    letak.push(x, y, z);
    arah.push(0, 1, 0);
    w.copy(dasar).multiplyScalar(0.3 + 0.95 * naik);
    warnaTitik.push(w.r, w.g, w.b * (1 - 0.25 * naik), 1);
  };
  for (let i = 0; i < HELAI; i++) {
    const s = (i / HELAI) * Math.PI * 2 + antara(a, -0.4, 0.4);
    const [dx, dz] = [Math.cos(s), Math.sin(s)];
    const [pangkal, tinggi, lengkung, tebal] = [antara(a, 0.01, 0.12), antara(a, 0.2, 0.44), antara(a, 0.06, 0.2), antara(a, 0.009, 0.016)];
    const di = (naik: number, sisi: number) => {
      const r = pangkal + lengkung * naik * naik;
      const l = tebal * (1 - naik * 0.35) * sisi;
      return [dx * r - dz * l, tinggi * naik, dz * r + dx * l] as const;
    };
    const [a0, a1, b0, b1, ujung] = [di(0, -1), di(0, 1), di(0.55, -1), di(0.55, 1), di(1, 0)];
    for (const [t, naik] of [[a0, 0], [a1, 0], [b1, 0.55], [a0, 0], [b1, 0.55], [b0, 0.55], [b0, 0.55], [b1, 0.55], [ujung, 1]] as const) titik(...t, naik);
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(letak, 3)).setAttribute('normal', new Float32BufferAttribute(arah, 3)).setAttribute('color', new Float32BufferAttribute(warnaTitik, 4));
}

function rumput(l: Titik & { lebar: number; dalam: number }, benda: readonly Benda[], warna: number, a: Acak): InstancedMesh[] {
  const satu = new Mesh(rumpun(warna), BAHAN_RUMPUT);
  const banyak = Math.round(l.lebar * l.dalam * 0.62);
  const petak = new Map<string, Matrix4[]>();
  const q = new Quaternion();
  const atas = new Vector3(0, 1, 0);
  for (let i = 0; i < banyak; ) {
    const x = l.x + antara(a, -l.lebar / 2, l.lebar / 2);
    const z = l.z + antara(a, -l.dalam / 2, l.dalam / 2);
    // Rumput berkumpul di tepi dan di sekitar benda.
    const dekat = benda.some((b) => Math.abs(b.x - x) < b.lebar / 2 + 0.7 && Math.abs(b.z - z) < b.dalam / 2 + 0.7);
    if (!dekat && a() < 0.65) continue;
    const s = antara(a, 0.6, 1.5);
    i++;
    const m = new Matrix4().compose(new Vector3(x, 0, z), q.setFromAxisAngle(atas, a() * 6), new Vector3(s, s * antara(a, 0.7, 1.4), s));
    const kunci = `${Math.floor(x / PETAK_RUMPUT)}:${Math.floor(z / PETAK_RUMPUT)}`;
    petak.set(kunci, [...(petak.get(kunci) ?? []), m]);
  }
  return [...petak.values()].map((isi) => {
    const mesh = new InstancedMesh(satu.geometry, satu.material, isi.length);
    isi.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  });
}

/** Tekstur kabut berulang dari gumpalan lembut. */
function teksturKabut(a: Acak): Texture {
  const sisi = 256;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = sisi;
  const c = kanvas.getContext('2d')!;
  for (let i = 0; i < 46; i++) {
    const r = antara(a, 24, 70);
    const x = a() * sisi;
    const y = a() * sisi;
    const kuat = antara(a, 0.05, 0.16);
    for (const dx of [-sisi, 0, sisi]) {
      for (const dy of [-sisi, 0, sisi]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, `rgba(255,255,255,${kuat})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
  const t = new CanvasTexture(kanvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Riak air sebagai peta arah permukaan, bisa diulang tanpa sambungan. */
function teksturRiak(): CanvasTexture {
  const sisi = 128;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = sisi;
  const c = kanvas.getContext('2d')!;
  const gambar = c.createImageData(sisi, sisi);
  const gelombang = [[1, 2, 0.6], [3, -1, 0.5], [-2, 4, 0.4], [5, 3, 0.25], [-4, -6, 0.2], [7, -5, 0.14]] as const;
  for (let y = 0; y < sisi; y++) for (let x = 0; x < sisi; x++) {
    let [nx, ny] = [0, 0];
    gelombang.forEach(([kx, ky, kuat], i) => {
      const s = Math.cos(((x * kx + y * ky) / sisi) * Math.PI * 2 + i * 1.9) * kuat;
      nx += s * kx * 0.16;
      ny += s * ky * 0.16;
    });
    const p = Math.hypot(nx, ny, 1);
    gambar.data.set([128 + (nx / p) * 127, 128 + (ny / p) * 127, 128 + 127 / p, 255], (y * sisi + x) * 4);
  }
  c.putImageData(gambar, 0, 0);
  const t = new CanvasTexture(kanvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Air yang dilihat menyamping memantulkan langit, jadi genangannya terlihat dari jauh. */
function pantulkanLangit(bahan: MeshPhongMaterial, warna: Color): void {
  bahan.onBeforeCompile = (s) => {
    s.uniforms.pantulan = { value: warna };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 pantulan;')
      // Riak halus di atas riak besar, supaya kilaunya pecah menjadi serpihan kecil.
      .replace('#include <normal_fragment_maps>', ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', '(texture2D( normalMap, vNormalMapUv ).xyz + texture2D( normalMap, vNormalMapUv.yx * vec2(-3.7, 3.1) + 0.31 ).xyz) - 1.0'))
      .replace('#include <opaque_fragment>', `float pantul = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 4.0) * 0.8;
outgoingLight = mix(min(outgoingLight, vec3(0.5)), pantulan, pantul); diffuseColor.a = mix(diffuseColor.a, 0.94, pantul);
#include <opaque_fragment>`);
  };
}

/** Permukaan air satu tempat. Letak riaknya mengikuti dunia, jadi menyambung antar ruangan. */
function permukaanAir(l: Persegi, tinggi: number, bahan: MeshPhongMaterial): Mesh {
  const g = new PlaneGeometry(l.lebar, l.dalam).rotateX(-Math.PI / 2).translate(l.x, tinggi, l.z);
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.4, p.getZ(i) / 3.4);
  const m = new Mesh(g, bahan);
  m.receiveShadow = true;
  m.renderOrder = 1;
  return m;
}

function ukiran(b: Benda): Mesh {
  const kanvas = document.createElement('canvas');
  kanvas.width = 1024;
  kanvas.height = 192;
  const c = kanvas.getContext('2d')!;
  const tekstur = new CanvasTexture(kanvas);
  const tulis = () => {
    c.clearRect(0, 0, 1024, 192);
    c.font = '104px "IM Fell English", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(200,190,160,0.45)';
    c.fillText('Terkubur Bersama', 514, 100);
    c.fillStyle = 'rgba(8,8,6,0.95)';
    c.fillText('Terkubur Bersama', 511, 96);
    tekstur.needsUpdate = true;
  };
  tulis();
  void document.fonts.load('104px "IM Fell English"').then(tulis);
  const p = b.dalam - 0.5;
  const g = new PlaneGeometry(p, (p * 192) / 1024);
  const mesh = new Mesh(g, new MeshLambertMaterial({ map: tekstur, transparent: true, depthWrite: false, side: DoubleSide }));
  mesh.position.set(b.x + (b.lebar - 0.22) / 2 + 0.03, (b.dasar ?? 0) + b.tinggi * 0.52, b.z);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
}

/** Terang api yang berkedip, sekitar 0,7 sampai 1. */
export const kedip = (waktu: number, fase: number): number => 0.86 + 0.1 * Math.sin(waktu * 9.7 + fase) + 0.07 * Math.sin(waktu * 23.1 + fase * 3);

export class Api {
  readonly nyala = new Group();

  /** `lidah` mengganti bentuk apinya: bagian luar, lalu intinya. */
  constructor(private readonly fase: number, lidah?: readonly [Mesh, Mesh]) {
    if (lidah) {
      lidah[1].renderOrder = 1;
      this.nyala.add(...lidah);
      return;
    }
    const luar = new Mesh(new ConeGeometry(0.035, 0.15, 5).translate(0, 0.06, 0), new MeshBasicMaterial({ color: 0xffa53a, fog: false }));
    const dalam = new Mesh(new ConeGeometry(0.018, 0.09, 5).translate(0, 0.045, 0), new MeshBasicMaterial({ color: 0xfff0c0, fog: false }));
    dalam.renderOrder = 1;
    this.nyala.add(luar, dalam);
  }

  gerak(waktu: number, kuat = 1): void {
    this.nyala.scale.set(1, kedip(waktu, this.fase) * 1.05, 1);
    this.nyala.visible = kuat > 0;
  }
}

export function batangLilin(tinggi: number, r: number): BufferGeometry {
  return olah(new CylinderGeometry(r * 0.85, r * 1.15, tinggi, 7).translate(0, tinggi / 2, 0), { warna: LILIN, goyang: r * 0.18 });
}

/** Sumber cahaya yang dipinjami lampu dari kumpulan lampu saat pemain mendekat. */
export interface SumberCahaya {
  x: number;
  y: number;
  z: number;
  terang: number;
  warna: number;
  fase: number;
}

type Persegi = Titik & { lebar: number; dalam: number };

/** Satu ruangan atau lorong. Disembunyikan kalau sudah tertutup kabut. */
interface Kelompok {
  tempat: Persegi;
  grup: Group;
  potongan: BufferGeometry[];
  tempelan: BufferGeometry[];
  /** Lempeng dan kerikil di lantai. Tidak menjatuhkan bayangan. */
  lantai: BufferGeometry[];
  /** Yang tertiup angin. */
  dahan: BufferGeometry[];
  kain: BufferGeometry[];
  api: { x: number; y: number; z: number; fase: number }[];
  menyala: BufferGeometry[];
  nyala: InstancedMesh | null;
}

export const LIDAH_API = (() => {
  const warna = (g: BufferGeometry, w: number) => olah(g, { warna: w, ragam: 0 });
  const g = gabung([warna(new ConeGeometry(0.035, 0.15, 5).translate(0, 0.06, 0), 0xffa53a), warna(new ConeGeometry(0.02, 0.1, 5).translate(0, 0.045, 0.012), 0xfff0c0)]).geometry;
  return g;
})();
export const BAHAN_API = beriAngin(new MeshBasicMaterial({ vertexColors: true, fog: false }), 'api');
/** Kaca dan bara tidak menerima cahaya, tetapi tetap tertutup kabut. */
const BAHAN_MENYALA = new MeshBasicMaterial({ vertexColors: true });
const JARAK_TAMPIL = 34;
const KUAT_SINAR = 0.3;
const JARAK_OBJEK = 2.6;
/** Lapisan kabut yang digambar menurut banyaknya. */
const LAPIS_KABUT = [[0], [0, 2], [0, 1, 2]] as const satisfies readonly (readonly number[])[];
/** Lebih jauh dari ini di luar ruangan berarti di balik separuh tebal tembok. */
const JARAK_LUAR = 0.6;

const jarakPersegi = (l: Persegi, x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - l.x) - l.lebar / 2), Math.max(0, Math.abs(z - l.z) - l.dalam / 2));

/** Seluruh isi tempat yang terlihat. Tabrakannya dihitung terpisah dari data yang sama. */
export class RupaRuangan {
  readonly grup = new Group();
  readonly tema: Tema;
  readonly sumber: SumberCahaya[] = [];
  /** Banyak lilin makam yang menyala, satu untuk setiap anggota. */
  lilinMakam = 0;
  private readonly kelompok: Kelompok[] = [];
  private readonly apiMakam: Api[] = [];
  private cahayaMakam: SumberCahaya | null = null;
  private readonly kabut: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  /** Lempeng dan kerikil, hanya digambar di grafik yang lebih tinggi. */
  private readonly rincian: Mesh[] = [];
  private readonly berkas: Berkas[] = [];
  private sinar: ReturnType<typeof sinarBulan> | null = null;
  private air: MeshPhongMaterial | null = null;
  /** Warna langit di permukaan air. */
  private readonly pantulan = new Color();
  /** Semua lilin dan obor di tempat ini sedang padam. */
  padam = false;

  /** Isinya masih kosong sampai `susun` selesai. */
  constructor(private readonly ruangan: Ruangan) {
    this.tema = ruangan.markas ? TEMA_MARKAS : TEMA[ruangan.wilayah];
  }

  /** Membentuk seluruh isinya. Hanya boleh ada satu tempat yang sedang disusun. */
  *susun(): Cicilan {
    const { ruangan } = this;
    T = this.tema;
    const a = buatAcak(ruangan.seed);
    const { bagian, lorong, ukuran } = ruangan;
    const tempat: Persegi[] = bagian.length ? [...bagian, ...lorong] : [{ x: 0, z: 0, lebar: ukuran + 2, dalam: ukuran + 2 }];
    for (const t of tempat) this.kelompok.push({ tempat: t, grup: new Group(), potongan: [], tempelan: [], lantai: [], dahan: [], kain: [], api: [], menyala: [], nyala: null });

    const pasang = (k: Kelompok, p: Perabot) => this.pasangPerabot(k, p, a);
    const hias = HIASAN[T.hiasan];
    for (const b of ruangan.benda) {
      yield;
      const kelompok = this.kelompokDi(b);
      const { potongan } = kelompok;
      if (b.jenis === 'dinding') hias.dinding ? pasang(kelompok, hias.dinding(b, a, T)) : potongan.push(...dinding(b, a));
      else if (b.jenis === 'pilar') hias.pilar ? pasang(kelompok, hias.pilar(b, a, T)) : potongan.push(...pilar(b, a));
      else if (b.jenis === 'pohon') hias.tiang ? pasang(kelompok, hias.tiang(b, a, T)) : kelompok.dahan.push(...pohon(b, a));
      else if (b.jenis === 'nisan') hias.perabot ? pasang(kelompok, hias.perabot(b, a, T)) : potongan.push(...nisan(b, a));
      else if (b.jenis === 'batu') hias.batu ? pasang(kelompok, hias.batu(b, a, T)) : potongan.push(...batu(b));
      else if (b.jenis === 'balok') potongan.push(...balok(b));
      else if (b.jenis === 'undakan') potongan.push(...undakan(b, a));
      else if (b.jenis === 'meja') potongan.push(...meja(b, a));
      else if (b.jenis === 'sarkofagus') {
        potongan.push(...sarkofagus(b));
        // Makam Raja di ruangan uji berada di atas undakan.
        if (b.dasar) {
          this.grup.add(ukiran(b));
          this.pasangLilinMakam(b, potongan);
        }
      }
    }
    if (bagian.length) yield* this.hiasDungeon(a);
    else if (!ruangan.markas) this.hiasRuanganUji(a);
    for (const l of ruangan.lilin) this.pasangLilin(l, a);

    const { air } = this.tema;
    if (air) this.air = new MeshPhongMaterial({ color: air.warna, specular: air.kilau, shininess: 130, normalMap: teksturRiak(), normalScale: new Vector2(0.42, 0.42), transparent: true, opacity: 0.74, depthWrite: false });
    if (this.air) pantulkanLangit(this.air, this.pantulan);
    if (this.berkas.length) this.grup.add((this.sinar = sinarBulan(this.berkas, this.tema.bulan[0], KUAT_SINAR)));
    const tekstur = teksturKabut(a);
    const saring = this.saringLuar();
    for (const [i, k] of this.kelompok.entries()) {
      yield;
      const { tempat: t, grup, potongan, api } = k;
      const l = { ...t, lebar: t.lebar + (i < bagian.length ? 1.2 : 0), dalam: t.dalam + (i < bagian.length ? 1.2 : 0) };
      const berdiri = [...(potongan.length ? gabungPetak(potongan, undefined, saring) : []), ...(k.dahan.length ? gabungPetak(k.dahan, BAHAN_DAHAN, saring) : [])];
      yield;
      for (const m of berdiri) gelapkanKaki(m.geometry, KAKI.tinggi, KAKI.benda);
      if (berdiri.length) grup.add(...berdiri);
      if (k.kain.length) {
        for (const m of gabungPetak(k.kain, BAHAN_KAIN, saring)) {
          m.castShadow = false;
          grup.add(m);
        }
      }
      if (k.lantai.length) {
        for (const m of gabungPetak(k.lantai, undefined, saring)) {
          m.castShadow = false;
          this.rincian.push(m);
          grup.add(m);
        }
      }
      if (k.tempelan.length) {
        for (const m of gabungPetak(k.tempelan, undefined, saring)) {
          m.castShadow = false;
          grup.add(m);
        }
      }
      if (k.menyala.length) {
        for (const m of gabungPetak(k.menyala, BAHAN_MENYALA, saring)) {
          m.castShadow = m.receiveShadow = false;
          grup.add(m);
        }
      }
      yield;
      const dasar = gabungPetak([lantai(l, ruangan.benda.filter((b) => jarakPersegi(l, b.x, b.z) < 2)), ...(bagian.length || ruangan.markas ? [] : jalanMakam(a)), ...(bagian.length && hias.atap ? [hias.atap(l, T)] : [])], BAHAN_LANTAI);
      for (const m of dasar) {
        m.castShadow = false;
        // Digambar terakhir, supaya bagian yang tertutup perabot tidak dihitung dua kali.
        m.renderOrder = 1;
      }
      grup.add(...dasar);
      yield;
      if (this.tema.rumput !== null) grup.add(...rumput(t, ruangan.benda.filter((b) => jarakPersegi(t, b.x, b.z) < 1), this.tema.rumput, a));
      if (api.length) {
        k.nyala = new InstancedMesh(LIDAH_API, BAHAN_API, api.length);
        k.nyala.frustumCulled = false;
        grup.add(k.nyala);
      }
      if (this.air) grup.add(permukaanAir(l, air!.tinggi, this.air));
      this.pasangKabut(l, tekstur, grup, a);
      this.grup.add(grup);
    }
  }

  lepas(): void {
    this.grup.removeFromParent();
    this.grup.traverse((o) => {
      if (o instanceof InstancedMesh) o.dispose();
      if (o instanceof Mesh && o.geometry !== LIDAH_API) o.geometry.dispose();
    });
    for (const k of this.kabut) {
      k.material.map!.dispose();
      k.material.dispose();
    }
    this.sinar?.material.dispose();
    this.air?.normalMap!.dispose();
    this.air?.dispose();
  }

  /** Sisi luar tembok dan apa pun di baliknya yang lebih rendah dari tembok tidak pernah terlihat dari dalam. */
  private saringLuar(): Saringan | null {
    const { bagian, benda } = this.ruangan;
    const tembok = benda.filter((b) => b.luar);
    if (!bagian.length || !tembok.length) return null;
    const batas = Math.min(...tembok.map((b) => b.tinggi)) - 0.3;
    const tempat = this.kelompok.map((k) => k.tempat);
    return (x, z, puncak) => puncak > batas || tempat.some((t) => jarakPersegi(t, x, z) < JARAK_LUAR);
  }

  private pasangPerabot(k: Kelompok, { potongan, tempelan = [], api, menyala = [], cahaya = [] }: Perabot, a: Acak): void {
    const kain = (g: BufferGeometry) => !!g.userData.kain;
    k.potongan.push(...potongan.filter((g) => !kain(g)));
    k.tempelan.push(...tempelan.filter((g) => !kain(g)));
    k.kain.push(...[...potongan, ...tempelan].filter(kain));
    k.menyala.push(...menyala);
    for (const [x, y, z] of api) k.api.push({ x, y, z, fase: a() * 9 });
    for (const [x, y, z, terang] of cahaya) this.sumber.push({ x, y, z, terang, warna: this.tema.api, fase: a() * 9 });
  }

  private kelompokDi(p: Titik): Kelompok {
    let pilih = this.kelompok[0]!;
    let terdekat = Infinity;
    for (const k of this.kelompok) {
      const d = jarakPersegi(k.tempat, p.x, p.z);
      if (d < terdekat) {
        terdekat = d;
        pilih = k;
      }
    }
    return pilih;
  }

  private hiasRuanganUji(a: Acak): void {
    const { potongan } = this.kelompok[0]!;
    // Akar dari dinding luar yang mulai menelan ruangan.
    const tepi = this.ruangan.ukuran / 2;
    for (let i = 0; i < 26; i++) {
      const s = antara(a, -tepi, tepi);
      const [x, z, arah] = ([[s, -tepi, 1.57], [s, tepi, -1.57], [-tepi, s, 0], [tepi, s, 3.14]] as const)[i % 4]!;
      potongan.push(akar(x, z, arah + antara(a, -0.5, 0.5), antara(a, 1.5, 4), antara(a, 0.07, 0.17), a));
    }
    potongan.push(...tulang([[-2.3, 2.6, TINGGI_UNDAKAN], [2.2, -2.2, TINGGI_UNDAKAN], [-12.6, -6.4], [12.4, 5.6], [4.8, -11.6], [-4.4, 12.6]], a));
  }

  private *hiasDungeon(a: Acak): Cicilan {
    const { bagian, lorong, benda } = this.ruangan;
    for (const [i, b] of bagian.entries()) {
      yield;
      const kelompok = this.kelompok[i]!;
      const { potongan } = kelompok;
      const keliling = (jauh: number): [number, number, number] => {
        const sisi = Math.floor(a() * 4);
        const t = antara(a, -0.5, 0.5);
        return ([
          [b.x + t * b.lebar, b.z - b.dalam / 2 - jauh, 1.57], [b.x + t * b.lebar, b.z + b.dalam / 2 + jauh, -1.57],
          [b.x - b.lebar / 2 - jauh, b.z + t * b.dalam, 0], [b.x + b.lebar / 2 + jauh, b.z + t * b.dalam, 3.14],
        ] as [number, number, number][])[sisi]!;
      };
      if (this.tema.rumput !== null) {
        for (let n = 0; n < 12; n++) {
          const [x, z, arah] = keliling(0);
          potongan.push(akar(x, z, arah + antara(a, -0.5, 0.5), antara(a, 1, 2.6), antara(a, 0.06, 0.14), a));
        }
        // Pohon mati di balik tembok, hanya terlihat puncaknya.
        for (let n = 0; n < 7; n++) {
          const [x, z] = keliling(antara(a, 1.6, 3));
          if ([...bagian, ...lorong].some((l) => jarakPersegi(l, x, z) < 1.4)) continue;
          cabang(kelompok.dahan, a, new Vector3(x, 0, z), new Vector3(antara(a, -0.15, 0.15), 1, antara(a, -0.15, 0.15)).normalize(), antara(a, 4, 5.6), antara(a, 0.28, 0.45), 3);
        }
      }
      const kosong = (x: number, z: number) => !benda.some((o) => Math.abs(o.x - x) < o.lebar / 2 + 0.6 && Math.abs(o.z - z) < o.dalam / 2 + 0.6);
      const tumpukan: [number, number][] = [];
      for (let n = 0; n < 5; n++) {
        const x = b.x + antara(a, -0.46, 0.46) * b.lebar;
        const z = b.z + antara(a, -0.46, 0.46) * b.dalam;
        if (kosong(x, z)) tumpukan.push([x, z]);
      }
      potongan.push(...tulang(tumpukan, a));
      yield;
      const { ruang } = HIASAN[this.tema.hiasan];
      const pintu = (x: number, z: number) => this.ruangan.lorong.some((l) => Math.abs(x - l.x) < l.lebar / 2 + 1 && Math.abs(z - l.z) < l.dalam / 2 + 1);
      if (ruang) this.pasangPerabot(kelompok, ruang(b, a, kosong, this.tema, pintu), a);
      // Ruangan awal tanpa meja senjata berisi bekas perkemahan, agak jauh dari tempat pemain muncul.
      const kemah: Titik[] = [];
      if (b.jenis === 'persenjataan' && !benda.some((o) => o.jenis === 'meja' && jarakPersegi(b, o.x, o.z) < 0.1)) {
        const muncul = this.ruangan.munculPemain;
        const jauh = (x: number, z: number) => Math.min(...muncul.map((p) => Math.hypot(p.x - x, p.z - z)));
        const calon = [[0, 0], [-0.24, 0], [0.24, 0], [0, -0.24], [0, 0.24]].map(([x, z]) => ({ x: b.x + x! * b.lebar, z: b.z + z! * b.dalam })).filter((p) => kosong(p.x, p.z));
        const pilih = calon.sort((p, q) => jauh(q.x, q.z) - jauh(p.x, p.z))[0];
        if (pilih) kemah.push(pilih);
      }
      // Perabot tidak boleh menutupi gerbang, peti, altar, dan benda lain yang dipakai.
      const lapang = (x: number, z: number) => kosong(x, z) && !this.ruangan.objek.some((o) => Math.hypot(o.x - x, o.z - z) < JARAK_OBJEK);
      this.pasangPerabot(kelompok, isiTambahan(b, a, lapang, this.tema, pintu, kemah.map((p) => [perkemahan, p])), a);
      yield;
      const keluar = lorong.map((l) => ({ x: Math.max(b.x - b.lebar / 2, Math.min(b.x + b.lebar / 2, l.x)), z: Math.max(b.z - b.dalam / 2, Math.min(b.z + b.dalam / 2, l.z)) })).filter((p) => lorong.some((l) => Math.abs(l.x - p.x) < l.lebar / 2 + 0.6 && Math.abs(l.z - p.z) < l.dalam / 2 + 0.6));
      kelompok.lantai.push(...lantaiBatu(b, a, kosong, this.tema, keluar.map((p) => [p, b])));
      // Cahaya bulan turun lewat celah. Di bawah langit-langit celahnya lebih sedikit.
      const banyakSinar = Math.round((b.lebar * b.dalam) / (HIASAN[this.tema.hiasan].atap ? 150 : 90));
      for (let n = 0; n < Math.max(1, banyakSinar); n++) {
        const [x, z] = [b.x + antara(a, -0.42, 0.3) * b.lebar, b.z + antara(a, -0.3, 0.42) * b.dalam];
        if (kosong(x, z)) this.berkas.push({ x, z, lebar: antara(a, 1.2, 2.8), kuat: antara(a, 0.6, 1) });
      }
    }
    // Obor di tengah lorong menandai jalan ke ruangan berikutnya.
    for (const l of lorong) {
      const mendatar = l.lebar > l.dalam;
      const geser = (mendatar ? l.dalam : l.lebar) / 2 - 0.12;
      const [x, z] = mendatar ? [l.x, l.z + geser] : [l.x + geser, l.z];
      const k = this.kelompokDi(l);
      k.potongan.push(...(HIASAN[this.tema.hiasan].lorong?.(l, a, this.tema) ?? []));
      k.potongan.push(
        olah(new CylinderGeometry(0.045, 0.03, 0.6, 5), { warna: T.kayu, posisi: [x, 1.75, z] }),
        olah(new CylinderGeometry(0.085, 0.05, 0.14, 6), { warna: 0x2c2622, posisi: [x, 2.05, z] }),
      );
      for (let i = 0; i < 3; i++) k.api.push({ x: x + (i - 1) * 0.035, y: 2.1 + (i % 2) * 0.05, z, fase: a() * 9 });
      this.sumber.push({ x: mendatar ? x : x - 0.35, y: 2.25, z: mendatar ? z - 0.35 : z, terang: 6, warna: this.tema.api, fase: a() * 9 });
    }
  }

  private pasangKabut(l: Persegi, tekstur: Texture, grup: Group, a: Acak): void {
    [0.22, 0.5, 0.85].forEach((y, i) => {
      const t = tekstur.clone();
      const rapat = (3 - i * 0.6) / 32;
      t.repeat.set(l.lebar * rapat, l.dalam * rapat);
      const m = new Mesh(
        new PlaneGeometry(l.lebar, l.dalam).rotateX(-Math.PI / 2),
        new MeshBasicMaterial({ map: t, color: this.tema.lapisanKabut, transparent: true, opacity: 0.34 - i * 0.08, depthWrite: false, side: DoubleSide }),
      );
      m.position.set(l.x, y, l.z);
      m.renderOrder = 2 + i;
      m.userData = { lapis: i, dari: [a(), a()] };
      this.kabut.push(m);
      grup.add(m);
    });
  }

  aturRincian(tampil: boolean): void {
    for (const m of this.rincian) m.visible = tampil;
  }

  /** Mengurangi lapisan kabut rendah. Yang tersisa dibuat lebih pekat supaya tebalnya tetap terasa sama. */
  aturKabut(banyak: number): void {
    if (this.sinar) this.sinar.visible = banyak > 1;
    const tampil: readonly number[] = LAPIS_KABUT[banyak - 1] ?? LAPIS_KABUT[2];
    for (const k of this.kabut) {
      const { lapis } = k.userData as { lapis: number };
      k.visible = tampil.includes(lapis);
      k.material.opacity = (0.34 - lapis * 0.08) * (1 + (LAPIS_KABUT.length - tampil.length) * 0.22);
    }
  }

  /** Berkas cahayanya mengikuti warna dan terang bulan, termasuk saat Gelap Total. */
  sinari(bulan: DirectionalLight): void {
    (this.sinar?.material.uniforms.warna!.value as Color | undefined)?.copy(bulan.color).multiplyScalar((KUAT_SINAR * bulan.intensity) / this.tema.bulan[1]);
  }

  /** Langit yang terpantul ikut berubah warna oleh anomali. */
  warnaiAir(langit: Color): void {
    this.pantulan.copy(langit).multiplyScalar(1.7);
  }

  /** Kabut rendah ikut berubah warna oleh anomali. */
  warnaiKabut(warna: Color): void {
    for (const k of this.kabut) k.material.color.copy(warna);
  }

  gerak(waktu: number, x: number, z: number): void {
    const m = new Matrix4();
    for (const k of this.kelompok) {
      k.grup.visible = jarakPersegi(k.tempat, x, z) < JARAK_TAMPIL;
      if (k.nyala) k.nyala.visible = !this.padam;
      if (!k.nyala || !k.grup.visible) continue;
      k.api.forEach((a, i) => k.nyala!.setMatrixAt(i, m.makeScale(1, kedip(waktu, a.fase) * 1.05, 1).setPosition(a.x, a.y, a.z)));
      k.nyala.instanceMatrix.needsUpdate = true;
    }
    if (this.sinar) this.sinar.material.uniforms.waktu!.value = waktu;
    this.air?.normalMap!.offset.set(waktu * 0.012, waktu * 0.019);
    this.apiMakam.forEach((a, i) => a.gerak(waktu, i < this.lilinMakam ? 1 : 0));
    if (this.cahayaMakam) this.cahayaMakam.terang = this.lilinMakam * 2.2;
    for (const k of this.kabut) {
      const { lapis, dari } = k.userData as { lapis: number; dari: [number, number] };
      k.material.map!.offset.set(dari[0] + waktu * 0.006 * (lapis + 1), dari[1] + waktu * 0.004 * (lapis % 2 ? -1 : 1));
    }
  }

  private pasangLilinMakam(b: Benda, potongan: BufferGeometry[]): void {
    const atas = (b.dasar ?? 0) + b.tinggi;
    const tinggi = [0.26, 0.2, 0.16, 0.24];
    ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).forEach(([sx, sz], i) => {
      const x = b.x + sx * (b.lebar / 2 - 0.16);
      const z = b.z + sz * (b.dalam / 2 - 0.18);
      potongan.push(batangLilin(tinggi[i]!, 0.055).translate(x, atas, z));
      const api = new Api(i * 1.7);
      api.nyala.position.set(x, atas + tinggi[i]! + 0.02, z);
      this.apiMakam.push(api);
      this.grup.add(api.nyala);
    });
    this.cahayaMakam = { x: b.x, y: atas + 0.75, z: b.z, terang: 0, warna: this.tema.api, fase: 0 };
    this.sumber.push(this.cahayaMakam);
  }

  private pasangLilin(l: { x: number; y: number; z: number }, a: Acak): void {
    const k = this.kelompokDi(l);
    for (let i = 0; i < 4; i++) {
      const x = l.x + antara(a, -0.28, 0.28);
      const z = l.z + antara(a, -0.18, 0.18);
      const t = antara(a, 0.12, 0.42);
      k.potongan.push(batangLilin(t, antara(a, 0.04, 0.065)).translate(x, l.y, z));
      k.api.push({ x, y: l.y + t + 0.02, z, fase: a() * 9 });
    }
    this.sumber.push({ x: l.x, y: l.y + 0.7, z: l.z, terang: 5, warna: this.tema.api, fase: a() * 9 });
  }
}
