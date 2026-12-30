import { CanvasTexture, Color, Group, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { buatAcak } from '../../bersama/acak';
import type { Ruangan } from '../../bersama/ruangan';
import type { Tema } from './tema';

type Acak = () => number;
export type JenisNoda = 'darah' | 'retak' | 'hangus' | 'lumut';
const SISI = 128;
/** Noda yang muncul selama bermain. Yang paling lama diganti lebih dulu. */
const BARU_MAKS = 28;
const LAMA_MUNCUL = 0.35;

const LUKIS: Record<JenisNoda, (c: CanvasRenderingContext2D, a: Acak) => void> = {
  darah: (c, a) => {
    const bulat = (x: number, y: number, r: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    c.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < 9; i++) bulat(64 + (a() - 0.5) * 34, 64 + (a() - 0.5) * 34, 9 + a() * 13);
    for (let i = 0; i < 26; i++) {
      const [s, j] = [a() * 6.28, 24 + a() * 34];
      bulat(64 + Math.cos(s) * j, 64 + Math.sin(s) * j, (1 - j / 66) * 9 * a() + 0.8);
    }
  },
  retak: (c, a) => {
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.lineCap = 'round';
    const garis = (x: number, y: number, s: number, tebal: number, sisa: number) => {
      if (sisa <= 0 || tebal < 0.35) return;
      const [p, q] = [x + Math.cos(s) * 9, y + Math.sin(s) * 9];
      c.lineWidth = tebal;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(p, q);
      c.stroke();
      garis(p, q, s + (a() - 0.5) * 1.1, tebal * 0.86, sisa - 1);
      if (a() < 0.28) garis(p, q, s + (a() < 0.5 ? -0.9 : 0.9), tebal * 0.6, sisa - 2);
    };
    for (let i = 0; i < 5; i++) garis(64, 64, (i / 5) * 6.28 + a() * 0.8, 2.8, 6);
  },
  hangus: (c, a) => {
    for (let i = 0; i < 60; i++) {
      const [s, j] = [a() * 6.28, Math.sqrt(a()) * 40];
      const g = c.createRadialGradient(64 + Math.cos(s) * j, 64 + Math.sin(s) * j, 0, 64 + Math.cos(s) * j, 64 + Math.sin(s) * j, 8 + a() * 12);
      g.addColorStop(0, `rgba(255,255,255,${0.3 * (1 - j / 52)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, SISI, SISI);
    }
  },
  lumut: (c, a) => {
    for (let i = 0; i < 240; i++) {
      const [s, j] = [a() * 6.28, Math.sqrt(a()) * 54];
      c.fillStyle = `rgba(255,255,255,${0.16 + a() * 0.3 * (1 - j / 58)})`;
      const r = 1.5 + a() * 5 * (1.1 - j / 58);
      c.fillRect(64 + Math.cos(s) * j - r / 2, 64 + Math.sin(s) * j - r / 2, r, r);
    }
  },
};

const tekstur = new Map<JenisNoda, CanvasTexture>();
function gambar(jenis: JenisNoda): CanvasTexture {
  const ada = tekstur.get(jenis);
  if (ada) return ada;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = SISI;
  LUKIS[jenis](kanvas.getContext('2d')!, buatAcak(jenis.length * 97 + jenis.charCodeAt(0)));
  const t = new CanvasTexture(kanvas);
  t.anisotropy = 4;
  tekstur.set(jenis, t);
  return t;
}

/** Noda tetap di setiap wilayah: jenis, banyaknya per ruangan, dan ukurannya. */
const TETAP: Record<Tema['hiasan'], readonly (readonly [JenisNoda, number, number])[]> = {
  hutan: [['lumut', 7, 1.5], ['darah', 2, 0.8], ['retak', 1, 1]],
  biara: [['lumut', 5, 1.4], ['retak', 4, 1.3]],
  tambang: [['retak', 6, 1.5], ['darah', 1, 0.7]],
  kota: [['hangus', 6, 1.6], ['retak', 4, 1.2], ['darah', 1, 0.8]],
  takhta: [['retak', 4, 1.4], ['darah', 3, 1]],
};

/** Noda di tembok, dihitung untuk setiap meter tembok. Lumut menempel di dekat tanah, dan yang lain di mana saja. */
const TETAP_TEMBOK: Record<Tema['hiasan'], readonly (readonly [JenisNoda, number, number])[]> = {
  hutan: [['lumut', 0.16, 1.1], ['retak', 0.05, 0.9]],
  biara: [['lumut', 0.24, 1.2], ['retak', 0.08, 1]],
  tambang: [['retak', 0.12, 1.2]],
  kota: [['hangus', 0.14, 1.2], ['retak', 0.05, 0.9]],
  takhta: [['retak', 0.08, 1.1], ['darah', 0.03, 0.8]],
};
/** Jarak dari muka tembok, supaya tidak tertanam di batunya yang tidak rata. */
const DEPAN_TEMBOK = 0.07;

interface Baru {
  jenis: JenisNoda;
  ke: number;
  umur: number;
  matriks: Matrix4;
}

/** Noda pipih di lantai dan tembok: yang sudah ada sejak dulu, dan yang tertinggal selama bertarung. */
export class Noda {
  readonly grup = new Group();
  private readonly lapis = new Map<JenisNoda, { mesh: InstancedMesh; tetap: number; berikut: number }>();
  private baru: Baru[] = [];

  constructor(ruangan: Ruangan, tema: Tema) {
    const a = buatAcak(ruangan.seed ^ 0x5bd1);
    const letak = new Map<JenisNoda, Matrix4[]>([['darah', []], ['retak', []], ['hangus', []], ['lumut', []]]);
    const dasar = tema.air ? tema.air.tinggi + 0.01 : 0;
    // Di bawah genangan, noda lantai tidak terlihat. Yang ditaruh hanya di lantai kering.
    if (!tema.air) for (const b of ruangan.bagian) for (const [jenis, banyak, besar] of TETAP[tema.hiasan]) {
      for (let i = 0; i < banyak; i++) letak.get(jenis)!.push(this.matriks(b.x + (a() - 0.5) * b.lebar * 0.92, b.z + (a() - 0.5) * b.dalam * 0.92, besar * (0.55 + a() * 0.8), a() * 6.28, dasar));
    }
    const tempat = [...ruangan.bagian, ...ruangan.lorong];
    const diDalam = (x: number, z: number) => tempat.some((t) => Math.abs(x - t.x) < t.lebar / 2 && Math.abs(z - t.z) < t.dalam / 2);
    for (const b of ruangan.benda) {
      if (b.jenis !== 'dinding') continue;
      const mendatar = b.lebar >= b.dalam;
      const panjang = mendatar ? b.lebar : b.dalam;
      for (const [jenis, rapat, besar] of TETAP_TEMBOK[tema.hiasan]) for (let i = 0; i < panjang; i++) {
        const [undi, geser, sisi, ukur, putar] = [a(), a() - 0.5, a() < 0.5 ? -1 : 1, 0.5 + a() * 0.7, a() * 6.28];
        const r = Math.min(besar * ukur, b.tinggi * 0.42, panjang * 0.45);
        const tinggi = jenis === 'lumut' ? r * 0.7 : r + a() * Math.max(0, b.tinggi - r * 2);
        const s = geser * (panjang - r * 2);
        const muka = sisi * ((mendatar ? b.dalam : b.lebar) / 2 + DEPAN_TEMBOK);
        const [x, z] = mendatar ? [b.x + s, b.z + muka] : [b.x + muka, b.z + s];
        if (undi > rapat || !diDalam(x + (mendatar ? 0 : sisi * 0.3), z + (mendatar ? sisi * 0.3 : 0))) continue;
        letak.get(jenis)!.push(this.diTembok(x, (b.dasar ?? 0) + tinggi, z, r, putar, mendatar ? [0, 0, sisi] : [sisi, 0, 0]));
      }
    }
    const warna: Record<JenisNoda, Color> = {
      darah: new Color(0x3a0806), retak: new Color(tema.becek).multiplyScalar(0.45), hangus: new Color(0x0b0908), lumut: new Color(tema.tumbuh).multiplyScalar(1.1),
    };
    for (const [jenis, isi] of letak) {
      const bahan = new MeshLambertMaterial({ map: gambar(jenis), color: warna[jenis], transparent: true, opacity: jenis === 'lumut' ? 0.75 : 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const bisaBaru = jenis === 'darah' || jenis === 'hangus';
      const mesh = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), bahan, Math.max(1, isi.length + (bisaBaru ? BARU_MAKS : 0)));
      isi.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.count = isi.length;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.lapis.set(jenis, { mesh, tetap: isi.length, berikut: 0 });
      this.grup.add(mesh);
    }
  }

  aturDarah(tampil: boolean): void {
    this.lapis.get('darah')!.mesh.visible = tampil;
  }

  /** Meninggalkan noda baru di lantai setinggi `y`. */
  tambah(jenis: 'darah' | 'hangus', x: number, y: number, z: number, r: number): void {
    const l = this.lapis.get(jenis)!;
    const ke = l.tetap + (l.berikut++ % BARU_MAKS);
    this.baru = this.baru.filter((b) => b.jenis !== jenis || b.ke !== ke);
    this.baru.push({ jenis, ke, umur: 0, matriks: this.matriks(x, z, r, Math.random() * 6.28, y) });
    l.mesh.count = Math.max(l.mesh.count, ke + 1);
  }

  gerak(dt: number): void {
    if (!this.baru.length) return;
    const skala = new Vector3();
    for (const b of this.baru) {
      b.umur += dt;
      const t = Math.min(1, b.umur / LAMA_MUNCUL);
      const { mesh } = this.lapis.get(b.jenis)!;
      const besar = 1 - (1 - t) ** 3;
      mesh.setMatrixAt(b.ke, b.matriks.clone().scale(skala.set(besar, 1, besar)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.baru = this.baru.filter((b) => b.umur < LAMA_MUNCUL);
  }

  lepas(): void {
    this.grup.removeFromParent();
    for (const { mesh } of this.lapis.values()) {
      mesh.geometry.dispose();
      (mesh.material as MeshLambertMaterial).dispose();
      mesh.dispose();
    }
  }

  private diTembok(x: number, y: number, z: number, r: number, putar: number, muka: [number, number, number]): Matrix4 {
    const atas = new Vector3(0, 1, 0);
    const q = new Quaternion().setFromUnitVectors(atas, new Vector3(...muka)).multiply(new Quaternion().setFromAxisAngle(atas, putar));
    return new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(r, 1, r));
  }

  private matriks(x: number, z: number, r: number, putar: number, y: number): Matrix4 {
    return new Matrix4().compose(new Vector3(x, y + 0.02 + Math.random() * 0.004, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), putar), new Vector3(r, 1, r));
  }
}
