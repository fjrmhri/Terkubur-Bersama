import {
  AdditiveBlending,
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
  PointLight,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Texture,
} from 'three';
import { buatAcak } from '../../bersama/acak';
import type { Senjata } from '../../bersama/perlengkapan';
import { letakMeja, type Benda, type Objek, type Ruangan } from '../../bersama/ruangan';
import { TINGGI_UNDAKAN } from '../../data/ruangan-uji';
import { RARITY, SENJATA } from '../../data/senjata';
import { gabung, olah, warnaiTitik } from './bentuk';
import { buatSenjata3d } from './rupa-senjata';

const BATU = 0x5b5f52;
const BATU_GELAP = 0x3f4339;
const LUMUT = 0x47552f;
const TANAH = 0x2f2b1f;
const KAYU = 0x3b3127;
const TULANG = 0xb8ad94;
const LILIN = 0xd8c9a0;

/** Cahaya tipis yang naik dari senjata, sewarna rarity-nya. */
const PENDAR = new CylinderGeometry(0.1, 0.17, 0.8, 12, 1, true).translate(0, 0.4, 0);
{
  // Memudar ke atas.
  const p = PENDAR.getAttribute('position');
  PENDAR.setAttribute('color', new Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => (p.getY(i) > 0.4 ? [0, 0, 0] : [1, 1, 1])).flat(), 3));
}

type Acak = () => number;
const antara = (a: Acak, min: number, maks: number) => min + (maks - min) * a();

/** Dinding dari balok batu bertumpuk dengan tepi atas yang runtuh. */
function dinding(b: Benda, a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const memanjangX = b.lebar >= b.dalam;
  const panjang = memanjangX ? b.lebar : b.dalam;
  const tebal = memanjangX ? b.dalam : b.lebar;
  const baris = Math.round(b.tinggi / 0.55);
  const t = b.tinggi / baris;
  for (let i = 0; i < baris; i++) {
    let s = -panjang / 2 - (i % 2 ? 0.5 : 0);
    while (s < panjang / 2 - 0.05) {
      const awal = Math.max(s, -panjang / 2);
      const akhir = Math.min(s + antara(a, 0.8, 1.5), panjang / 2);
      s = akhir;
      const runtuh = i >= baris - 2 && a() < (i === baris - 1 ? 0.55 : 0.2);
      if (runtuh || akhir - awal < 0.08) continue;
      const tengah = (awal + akhir) / 2;
      const p = akhir - awal - 0.03;
      const d = tebal + antara(a, -0.06, 0.06);
      const y = i * t + t / 2;
      const warna = new Color(a() < 0.22 ? LUMUT : a() < 0.4 ? BATU_GELAP : BATU).multiplyScalar(antara(a, 0.75, 1.1));
      if (i === 0) warna.lerp(new Color(LUMUT), 0.4);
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

function pilar(b: Benda, a: Acak): BufferGeometry[] {
  const r = b.lebar / 2;
  const patah = b.tinggi < 4;
  const hasil = [
    olah(new BoxGeometry(b.lebar + 0.25, 0.28, b.dalam + 0.25), { warna: BATU_GELAP, goyang: 0.03, posisi: [b.x, 0.14, b.z] }),
  ];
  let y = 0.28;
  while (y < b.tinggi - 0.1) {
    const t = Math.min(antara(a, 0.6, 0.95), b.tinggi - y);
    const ujung = patah && y + t >= b.tinggi - 0.1;
    hasil.push(
      olah(new CylinderGeometry(r * 0.9, r * 0.92, t - 0.03, 8), {
        warna: a() < 0.3 ? BATU_GELAP : BATU,
        goyang: ujung ? 0.12 : 0.025,
        posisi: [b.x + antara(a, -0.02, 0.02), y + t / 2, b.z],
        putar: [0, a() * 3, 0],
      }),
    );
    y += t;
  }
  if (!patah) hasil.push(olah(new BoxGeometry(b.lebar + 0.35, 0.35, b.dalam + 0.35), { warna: BATU, goyang: 0.05, posisi: [b.x, b.tinggi, b.z] }));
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
  hasil.push(olah(g, { warna: KAYU, goyang: tebal * 0.16, ragam: 0.3 }));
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
  return olah(new TubeGeometry(new CatmullRomCurve3(titik), 9, tebal, 4), { warna: KAYU, goyang: tebal * 0.25, ragam: 0.3 });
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
    olah(tubuh, { warna: BATU, goyang: 0.025, putar, posisi }),
    olah(kepala, { warna: BATU, goyang: 0.02, putar, posisi }),
    ...salib.map((g) => olah(g, { warna: 0x24261f, putar, posisi })),
    olah(new IcosahedronGeometry(0.7, 1), { warna: TANAH, goyang: 0.08, skala: [b.lebar, 0.22, 1.3], posisi: [b.x + Math.sin(b.putar ?? 0) * 0.9, 0, b.z + Math.cos(b.putar ?? 0) * 0.9], putar: [0, b.putar ?? 0, 0] }),
  ];
}

function sarkofagus(b: Benda): BufferGeometry[] {
  const d = b.dasar ?? 0;
  const atas = d + b.tinggi;
  const peti = (l: number, t: number, p: number, y: number, warna: number) =>
    olah(new BoxGeometry(l, t, p, 2, 1, 4), { warna, goyang: 0.02, posisi: [b.x, y, b.z] });
  const raja: BufferGeometry[] = [
    // Patung raja berbaring dengan kepala di -z.
    olah(new CylinderGeometry(0.2, 0.33, 1.5, 7), { warna: BATU, goyang: 0.02, putar: [Math.PI / 2, 0, 0], skala: [1, 1, 1], posisi: [b.x, atas + 0.08, b.z + 0.25] }),
    olah(new IcosahedronGeometry(0.19, 1), { warna: BATU, goyang: 0.015, posisi: [b.x, atas + 0.17, b.z - 0.78] }),
    olah(new CylinderGeometry(0.24, 0.2, 0.12, 9, 1, true), { warna: 0x6b5a31, goyang: 0.01, putar: [Math.PI / 2, 0, 0], posisi: [b.x, atas + 0.17, b.z - 0.95] }),
    olah(new BoxGeometry(0.09, 0.05, 1.35), { warna: 0x6a5a4a, posisi: [b.x, atas + 0.36, b.z + 0.2] }),
    olah(new BoxGeometry(0.42, 0.06, 0.09), { warna: 0x6a5a4a, posisi: [b.x, atas + 0.36, b.z - 0.35] }),
  ];
  for (let i = 0; i < 6; i++) {
    const s = (i / 6) * Math.PI * 2;
    raja.push(olah(new ConeGeometry(0.045, 0.16, 4), { warna: 0x7a6636, putar: [-Math.PI / 2, 0, 0], posisi: [b.x + Math.cos(s) * 0.21, atas + 0.17 + Math.sin(s) * 0.21, b.z - 1.06] }));
  }
  return [
    peti(b.lebar, 0.18, b.dalam, d + 0.09, BATU_GELAP),
    peti(b.lebar - 0.22, b.tinggi - 0.3, b.dalam - 0.22, d + 0.18 + (b.tinggi - 0.3) / 2, BATU),
    peti(b.lebar, 0.14, b.dalam, atas - 0.07, BATU_GELAP),
    ...raja,
  ];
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
          warna: new Color(a() < 0.25 ? LUMUT : BATU).multiplyScalar(antara(a, 0.65, 0.95)),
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
    olah(new BoxGeometry(b.lebar, b.tinggi, b.dalam, 2, 2, 2), { warna: BATU, goyang: 0.07, posisi: [b.x, b.tinggi / 2, b.z], putar: [0, b.putar ?? 0, 0] }),
  ];
}

function balok(b: Benda): BufferGeometry[] {
  const r = b.tinggi / 2;
  return [
    olah(new CylinderGeometry(r, r, b.lebar, 8, 5), {
      warna: BATU,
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
    pasang(new BoxGeometry(b.lebar + antara(a, -0.12, 0.06), 0.06, p - 0.015, 4, 1, 1), 0, b.tinggi - 0.03, -b.dalam / 2 + (i + 0.5) * p, KAYU);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) pasang(new BoxGeometry(0.11, b.tinggi - 0.06, 0.11), x * (b.lebar / 2 - 0.18), (b.tinggi - 0.06) / 2, z * (b.dalam / 2 - 0.12), 0x2f271f);
    pasang(new BoxGeometry(0.07, 0.09, b.dalam - 0.2), x * (b.lebar / 2 - 0.18), 0.22, 0, 0x2f271f);
  }
  return hasil;
}

function lantai(ukuran: number, a: Acak): Mesh {
  const g = olah(new PlaneGeometry(ukuran + 2, ukuran + 2, 44, 44).rotateX(-Math.PI / 2), { warna: TANAH, goyang: 0.035, ragam: 0.28 });
  const lumut = new Color(LUMUT);
  const lumpur = new Color(0x17160f);
  warnaiTitik(g, (p, w) => {
    const n = Math.sin(p.x * 0.55 + 1.3) * Math.cos(p.z * 0.47) + Math.sin(p.x * 0.21 - p.z * 0.33);
    if (n > 0.5) w.lerp(lumut, Math.min(0.55, (n - 0.5) * 0.7));
    if (n < -0.6) w.lerp(lumpur, Math.min(0.6, (-0.6 - n) * 0.8));
  });
  const potongan = [g];
  // Jalan batu dari tempat muncul menuju makam.
  for (let z = 4.2; z < 12.5; z += 0.85) {
    potongan.push(
      olah(new CylinderGeometry(antara(a, 0.35, 0.5), 0.5, 0.09, 6), {
        warna: BATU_GELAP, goyang: 0.03, posisi: [antara(a, -0.45, 0.45), 0.02, z], putar: [0, a() * 3, 0],
      }),
    );
  }
  const mesh = gabung(potongan);
  mesh.castShadow = false;
  return mesh;
}

function tulang(a: Acak): BufferGeometry[] {
  const hasil: BufferGeometry[] = [];
  const tumpukan: [number, number][] = [[-2.3, 2.6], [2.2, -2.2], [-12.6, -6.4], [12.4, 5.6], [4.8, -11.6], [-4.4, 12.6]];
  for (const [x, z] of tumpukan) {
    const d = Math.abs(x) < 2.7 && Math.abs(z) < 3.2 ? TINGGI_UNDAKAN : 0;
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

function rumput(ukuran: number, benda: Benda[], a: Acak): InstancedMesh {
  const helai = [-0.35, 0, 0.4].map((m, i) =>
    olah(new ConeGeometry(0.035, 0.42 - i * 0.07, 3).translate(0, 0.18, 0), { warna: 0x4d5a2f, putar: [m * 0.6, i * 2, m], ragam: 0.4 }),
  );
  const satu = gabung(helai);
  const banyak = 620;
  const mesh = new InstancedMesh(satu.geometry, satu.material, banyak);
  const m = new Matrix4();
  const q = new Quaternion();
  const atas = new Vector3(0, 1, 0);
  let i = 0;
  while (i < banyak) {
    const x = antara(a, -ukuran / 2, ukuran / 2);
    const z = antara(a, -ukuran / 2, ukuran / 2);
    // Rumput berkumpul di tepi dan di sekitar benda.
    const dekat = benda.some((b) => Math.hypot(b.x - x, b.z - z) < Math.max(b.lebar, b.dalam) / 2 + 0.7);
    if (Math.hypot(x, z) < 4 || (!dekat && a() < 0.65)) continue;
    const s = antara(a, 0.6, 1.5);
    mesh.setMatrixAt(i++, m.compose(new Vector3(x, 0, z), q.setFromAxisAngle(atas, a() * 6), new Vector3(s, s * antara(a, 0.7, 1.4), s)));
  }
  mesh.receiveShadow = true;
  return mesh;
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

export class Api {
  readonly cahaya: PointLight | null;
  readonly nyala = new Group();
  private readonly fase: number;

  constructor(private readonly terang: number, bercahaya: boolean, fase: number) {
    this.fase = fase;
    const luar = new Mesh(new ConeGeometry(0.035, 0.15, 5).translate(0, 0.06, 0), new MeshBasicMaterial({ color: 0xffa53a, fog: false }));
    const dalam = new Mesh(new ConeGeometry(0.018, 0.09, 5).translate(0, 0.045, 0), new MeshBasicMaterial({ color: 0xfff0c0, fog: false }));
    dalam.renderOrder = 1;
    this.nyala.add(luar, dalam);
    this.cahaya = bercahaya ? new PointLight(0xffa858, terang, 9, 1.7) : null;
  }

  gerak(waktu: number, kuat = 1): void {
    const g = 0.86 + 0.1 * Math.sin(waktu * 9.7 + this.fase) + 0.07 * Math.sin(waktu * 23.1 + this.fase * 3);
    this.nyala.scale.set(1, g * 1.05, 1);
    this.nyala.visible = kuat > 0;
    if (this.cahaya) this.cahaya.intensity = this.terang * g * kuat;
  }
}

function batangLilin(tinggi: number, r: number): BufferGeometry {
  return olah(new CylinderGeometry(r * 0.85, r * 1.15, tinggi, 7).translate(0, tinggi / 2, 0), { warna: LILIN, goyang: r * 0.18 });
}

/** Seluruh isi ruangan uji yang terlihat. Tabrakannya dihitung terpisah dari data yang sama. */
export class RupaRuangan {
  readonly grup = new Group();
  private readonly meja = new Group();
  /** Banyak lilin makam yang menyala, satu untuk setiap anggota. */
  lilinMakam = 0;
  private readonly api: Api[] = [];
  private readonly apiMakam: Api[] = [];
  private readonly cahayaMakam = new PointLight(0xffa858, 0, 10, 1.6);
  private readonly kabut: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];

  constructor(ruangan: Ruangan) {
    const a = buatAcak(ruangan.seed);
    const potongan: BufferGeometry[] = [];
    for (const b of ruangan.benda) {
      if (b.jenis === 'dinding') potongan.push(...dinding(b, a));
      else if (b.jenis === 'pilar') potongan.push(...pilar(b, a));
      else if (b.jenis === 'pohon') potongan.push(...pohon(b, a));
      else if (b.jenis === 'nisan') potongan.push(...nisan(b, a));
      else if (b.jenis === 'batu') potongan.push(...batu(b));
      else if (b.jenis === 'balok') potongan.push(...balok(b));
      else if (b.jenis === 'undakan') potongan.push(...undakan(b, a));
      else if (b.jenis === 'meja') potongan.push(...meja(b, a));
      else {
        potongan.push(...sarkofagus(b));
        this.grup.add(ukiran(b));
        this.pasangLilinMakam(b, potongan);
      }
    }
    // Akar dari dinding luar yang mulai menelan ruangan.
    const tepi = ruangan.ukuran / 2;
    for (let i = 0; i < 26; i++) {
      const s = antara(a, -tepi, tepi);
      const [x, z, arah] = ([[s, -tepi, 1.57], [s, tepi, -1.57], [-tepi, s, 0], [tepi, s, 3.14]] as const)[i % 4]!;
      potongan.push(akar(x, z, arah + antara(a, -0.5, 0.5), antara(a, 1.5, 4), antara(a, 0.07, 0.17), a));
    }
    potongan.push(...tulang(a));
    for (const l of ruangan.lilin) this.pasangLilin(l, a, potongan);

    this.grup.add(gabung(potongan), lantai(ruangan.ukuran, a), rumput(ruangan.ukuran, ruangan.benda, a), this.cahayaMakam, this.meja);

    const tekstur = teksturKabut(a);
    [0.22, 0.5, 0.85].forEach((y, i) => {
      const t = tekstur.clone();
      t.repeat.set(3 - i * 0.6, 3 - i * 0.6);
      t.offset.set(a(), a());
      const m = new Mesh(
        new PlaneGeometry(ruangan.ukuran + 2, ruangan.ukuran + 2).rotateX(-Math.PI / 2),
        new MeshBasicMaterial({ map: t, color: 0x5d6b50, transparent: true, opacity: 0.34 - i * 0.08, depthWrite: false, side: DoubleSide }),
      );
      m.position.y = y;
      m.renderOrder = 2 + i;
      this.kabut.push(m);
      this.grup.add(m);
    });
  }

  /** Menata senjata di atas meja bersama. */
  aturMeja(o: Objek | undefined, isi: readonly Senjata[]): void {
    this.meja.clear();
    if (!o) return;
    isi.forEach((s, i) => {
      const { x, y, z } = letakMeja(o, i, isi.length);
      const g = new Group();
      const { utama, kiri, tarik } = buatSenjata3d(s.id);
      tarik(0);
      const rebah = new Group();
      rebah.add(utama);
      const { jenis } = SENJATA[s.id];
      const tegak = jenis === 'mage' || jenis === 'scholar' ? 0 : jenis === 'buku' || jenis === 'busur' ? 0 : -0.3;
      utama.position.y = tegak;
      if (jenis === 'buku') rebah.rotation.set(-Math.PI / 2, 0, 0);
      else rebah.rotation.set(-Math.PI / 2, 0, Math.PI * 0.94);
      if (jenis === 'busur') rebah.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
      rebah.scale.setScalar(jenis === 'mage' || jenis === 'scholar' ? 0.72 : 0.82);
      if (kiri) {
        kiri.scale.setScalar(0.5);
        kiri.position.set(0.02, 0.05, 0.16);
        kiri.rotation.x = -Math.PI / 2;
        g.add(kiri);
      }
      rebah.position.y = 0.05;
      g.add(rebah);
      if (s.rarity) {
        const pendar = new Mesh(PENDAR, new MeshBasicMaterial({ color: RARITY[s.rarity].warna, vertexColors: true, transparent: true, opacity: 0.08 + s.rarity * 0.06, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
        pendar.scale.y = 0.6 + s.rarity * 0.45;
        g.add(pendar);
      }
      g.position.set(x, y, z);
      g.rotation.y = o.putar;
      this.meja.add(g);
    });
  }

  gerak(waktu: number): void {
    for (const a of this.api) a.gerak(waktu);
    this.apiMakam.forEach((a, i) => a.gerak(waktu, i < this.lilinMakam ? 1 : 0));
    this.cahayaMakam.intensity = this.lilinMakam * 2.2 * (0.9 + 0.1 * Math.sin(waktu * 11));
    this.kabut.forEach((k, i) => k.material.map!.offset.set(waktu * 0.006 * (i + 1), waktu * 0.004 * (i % 2 ? -1 : 1)));
  }

  private pasangLilinMakam(b: Benda, potongan: BufferGeometry[]): void {
    const atas = (b.dasar ?? 0) + b.tinggi;
    const tinggi = [0.26, 0.2, 0.16, 0.24];
    ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).forEach(([sx, sz], i) => {
      const x = b.x + sx * (b.lebar / 2 - 0.16);
      const z = b.z + sz * (b.dalam / 2 - 0.18);
      potongan.push(batangLilin(tinggi[i]!, 0.055).translate(x, atas, z));
      const api = new Api(0, false, i * 1.7);
      api.nyala.position.set(x, atas + tinggi[i]! + 0.02, z);
      this.apiMakam.push(api);
      this.grup.add(api.nyala);
    });
    this.cahayaMakam.position.set(b.x, atas + 0.75, b.z);
  }

  private pasangLilin(l: { x: number; y: number; z: number }, a: Acak, potongan: BufferGeometry[]): void {
    for (let i = 0; i < 4; i++) {
      const x = l.x + antara(a, -0.28, 0.28);
      const z = l.z + antara(a, -0.18, 0.18);
      const t = antara(a, 0.12, 0.42);
      potongan.push(batangLilin(t, antara(a, 0.04, 0.065)).translate(x, l.y, z));
      const api = new Api(5, i === 0, a() * 9);
      api.nyala.position.set(x, l.y + t + 0.02, z);
      this.api.push(api);
      this.grup.add(api.nyala);
      if (api.cahaya) {
        api.cahaya.position.set(l.x, l.y + 0.7, l.z);
        this.grup.add(api.cahaya);
      }
    }
  }
}

/** Lentera besi yang dibawa setiap pemain. */
export function lentera(): { grup: Group; api: Api } {
  const grup = new Group();
  const besi = 0x2c2622;
  const rangka: BufferGeometry[] = [
    olah(new CylinderGeometry(0.075, 0.085, 0.03, 6), { warna: besi, posisi: [0, 0, 0] }),
    olah(new ConeGeometry(0.09, 0.07, 6), { warna: besi, posisi: [0, 0.245, 0] }),
    olah(new TorusGeometry(0.04, 0.007, 4, 8), { warna: besi, posisi: [0, 0.31, 0] }),
    olah(new CylinderGeometry(0.022, 0.026, 0.07, 6), { warna: LILIN, posisi: [0, 0.05, 0] }),
  ];
  for (let i = 0; i < 6; i++) {
    const s = (i / 6) * Math.PI * 2;
    rangka.push(olah(new BoxGeometry(0.01, 0.2, 0.01), { warna: besi, posisi: [Math.cos(s) * 0.072, 0.11, Math.sin(s) * 0.072] }));
  }
  const mesh = gabung(rangka);
  mesh.castShadow = false;
  const api = new Api(0, false, 0.6);
  api.nyala.scale.setScalar(0.8);
  api.nyala.position.y = 0.085;
  grup.add(mesh, api.nyala);
  return { grup, api };
}
