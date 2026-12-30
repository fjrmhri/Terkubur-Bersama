import { AdditiveBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Sprite, SpriteMaterial, type Vector3 } from 'three';
import { adalahArmor, type Barang } from '../../bersama/perlengkapan';
import { letakMeja, type Objek } from '../../bersama/ruangan';
import { RARITY, SENJATA, type IdSenjata, type JenisSenjata, type Rarity } from '../../data/senjata';
import { SENJATA_MELAYANG as ATUR } from '../../data/tampilan';
import { teksturPendar } from './bentuk';
import { lapisi, PancaranTanda } from './efek-tanda';
import type { KumpulanPendar } from './pendar';
import { armorDiMeja } from './rupa-armor';
import type { SumberCahaya } from './rupa-ruangan';
import { buatSenjata3d } from './rupa-senjata';

/** Titik putar di badan senjata, ukurannya, dan sisi yang menghadap pemain. */
const SIKAP: Record<JenisSenjata, { tengah: number; skala: number; hadap: number; miring: number }> = {
  pedang: { tengah: 0.48, skala: 0.76, hadap: 0, miring: 0.22 },
  busur: { tengah: 0, skala: 0.68, hadap: Math.PI / 2, miring: 0.12 },
  mage: { tengah: 0.05, skala: 0.62, hadap: 0, miring: 0.18 },
  scholar: { tengah: 0.05, skala: 0.62, hadap: 0, miring: 0.18 },
  perisai: { tengah: 0.22, skala: 0.7, hadap: Math.PI, miring: 0.4 },
  buku: { tengah: 0, skala: 1.05, hadap: 0, miring: 0 },
  lonceng: { tengah: 0.3, skala: 0.76, hadap: 0, miring: 0.14 },
};

/** Tiang cahaya tipis yang memudar ke atas. */
const TIANG = new CylinderGeometry(0.07, 0.12, 1, 14, 1, true).translate(0, 0.5, 0);
{
  const p = TIANG.getAttribute('position');
  TIANG.setAttribute('color', new Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => (p.getY(i) > 0.5 ? [0, 0, 0] : [1, 1, 1])).flat(), 3));
}

interface Pajangan {
  n: number;
  grup: Group;
  badan: Group;
  x: number;
  y: number;
  z: number;
  hadap: number;
  fase: number;
  /** Seberapa dekat ia maju ke pemain yang melihatnya, 0 sampai 1. */
  maju: number;
  putar: number;
  tiang: MeshBasicMaterial;
  alas: SpriteMaterial;
  rarity: Rarity;
  pancaran: { tanda: PancaranTanda; senjata: Group } | null;
}

const halusSudut = (dari: number, ke: number, t: number) => dari + Math.atan2(Math.sin(ke - dari), Math.cos(ke - dari)) * t;

/** Menaruh senjata tegak di dalam `badan`, dengan titik putar di tengahnya. */
export function tegakkanSenjata(id: IdSenjata, badan: Group): { utama: Group; hadap: number } {
  const s = SIKAP[SENJATA[id].jenis];
  const { utama, kiri, tarik } = buatSenjata3d(id);
  tarik(0);
  utama.scale.setScalar(s.skala);
  utama.rotation.z = s.miring;
  utama.position.set(Math.sin(s.miring) * s.tengah * s.skala, -Math.cos(s.miring) * s.tengah * s.skala, kiri ? 0.1 : 0);
  badan.add(utama);
  if (kiri) {
    kiri.scale.setScalar(0.62);
    kiri.position.set(0, 0.03, -0.04);
    badan.add(kiri);
  }
  return { utama, hadap: s.hadap };
}

/** Senjata dan armor yang melayang di atas meja bersama. */
export class RupaMeja {
  readonly grup = new Group();
  /** Cahaya meja, sewarna barang terbaiknya. */
  readonly sumber: SumberCahaya[] = [];
  private pajangan: Pajangan[] = [];
  private isi = '';

  atur(o: Objek | undefined, isi: readonly Barang[]): void {
    const kunci = o ? isi.map((b) => b.n).join() : '';
    if (kunci === this.isi) return;
    this.isi = kunci;
    const lama = new Map(this.pajangan.map((p) => [p.n, p]));
    this.lepasIsi();
    if (!o || !isi.length) return;
    this.pajangan = isi.map((b, i) => {
      const p = this.pajang(b, letakMeja(o, i, isi.length), o.y);
      // Yang masih ada di meja meneruskan putarannya, jadi mengambil satu barang tidak mengagetkan yang lain.
      const dulu = lama.get(b.n);
      if (dulu) Object.assign(p, { putar: dulu.putar, maju: dulu.maju, fase: dulu.fase });
      return p;
    });
    const terbaik = Math.max(...isi.map((b) => b.rarity)) as Rarity;
    this.sumber.push({ x: o.x, y: o.y + ATUR.tinggi + 0.5, z: o.z, terang: ATUR.terang, warna: terbaik >= 2 ? Number.parseInt(RARITY[terbaik].warna.slice(1), 16) : 0xffc890, fase: 2 });
  }

  /** `pilih` adalah nomor barang yang sedang dilihat pemain. */
  gerak(dt: number, waktu: number, pilih: number | null, mata: Vector3, pendar: KumpulanPendar): void {
    for (const p of this.pajangan) {
      const dilihat = p.n === pilih;
      p.maju += ((dilihat ? 1 : 0) - p.maju) * Math.min(1, dt * 7);
      const [dx, dz] = [mata.x - p.x, mata.z - p.z];
      const jauh = Math.max(0.01, Math.hypot(dx, dz));
      if (dilihat) p.putar = halusSudut(p.putar, Math.atan2(dx, dz) + p.hadap, Math.min(1, dt * 6));
      else p.putar += dt * ATUR.putar;
      p.badan.rotation.y = p.putar;
      p.badan.position.set((dx / jauh) * ATUR.maju * p.maju, Math.sin(waktu * ATUR.laju + p.fase) * ATUR.ayun * (1 - p.maju * 0.6), (dz / jauh) * ATUR.maju * p.maju);
      p.badan.scale.setScalar(1 + p.maju * 0.12);
      const denyut = 0.85 + 0.15 * Math.sin(waktu * 2.3 + p.fase);
      p.tiang.opacity = (0.05 + p.rarity * 0.045) * denyut * (1 + p.maju);
      p.alas.opacity = (0.22 + p.rarity * 0.07) * denyut * (1 + p.maju * 0.8);
      if (p.pancaran && jauh < ATUR.jauhPancar) {
        const { senjata, tanda } = p.pancaran;
        senjata.updateWorldMatrix(true, false);
        tanda.gerak(dt, pendar, (v) => v.applyMatrix4(senjata.matrixWorld), dilihat ? 0.9 : 0.45, 0.85);
      }
    }
  }

  lepas(): void {
    this.lepasIsi();
    this.grup.removeFromParent();
  }

  private pajang(b: Barang, letak: { x: number; y: number; z: number }, dasar: number): Pajangan {
    const grup = new Group();
    const badan = new Group();
    grup.position.set(letak.x, letak.y, letak.z);
    let hadap = 0;
    let pancaran: Pajangan['pancaran'] = null;
    if (adalahArmor(b)) badan.add(armorDiMeja(b.id));
    else {
      const { jenis } = SENJATA[b.id];
      const { utama } = tegakkanSenjata(b.id, badan);
      lapisi(badan, b.tanda, jenis);
      hadap = SIKAP[jenis].hadap;
      pancaran = { tanda: new PancaranTanda(b.tanda, jenis, b.rarity), senjata: utama };
    }
    const { warna } = RARITY[b.rarity];
    const tiang = new MeshBasicMaterial({ color: warna, vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
    const cahaya = new Mesh(TIANG, tiang);
    cahaya.scale.y = 0.55 + b.rarity * 0.4;
    cahaya.position.y = dasar - letak.y + 0.01;
    const alas = new SpriteMaterial({ map: teksturPendar(), color: warna, transparent: true, blending: AdditiveBlending, depthWrite: false });
    const pendar = new Sprite(alas);
    pendar.scale.set(0.42, 0.16, 1);
    pendar.position.y = cahaya.position.y + 0.02;
    grup.add(badan, cahaya, pendar);
    this.grup.add(grup);
    return { n: b.n, grup, badan, ...letak, hadap, fase: b.n * 1.7, maju: 0, putar: hadap + b.n, tiang, alas, rarity: b.rarity, pancaran };
  }

  private lepasIsi(): void {
    for (const p of this.pajangan) {
      p.grup.removeFromParent();
      p.tiang.dispose();
      p.alas.dispose();
    }
    this.pajangan = [];
    this.sumber.length = 0;
  }
}
