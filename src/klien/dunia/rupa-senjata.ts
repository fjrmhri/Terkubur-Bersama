import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, Line, LineBasicMaterial, MeshLambertMaterial, Vector3, type Material, type Mesh } from 'three';
import { SENJATA, type IdSenjata } from '../../data/senjata';
import { gabungBersama, olah } from './bentuk';
import { anakPanah, BENTUK_SENJATA, CORAK, perisai } from './bentuk-senjata';
import { beriPermukaan } from './permukaan';

/** Bayangannya halus, karena bentuk senjata sudah punya sudutnya sendiri. */
export const BAHAN_SENJATA = beriPermukaan(new MeshLambertMaterial({ vertexColors: true }), 3, true, 0.3, 0.4);
const BAHAN_TALI = new LineBasicMaterial({ color: 0xb8ad94 });

export interface Senjata3d {
  /** Yang dipegang tangan kanan, dengan genggaman di titik nol. */
  utama: Group;
  /** Perisai di tangan kiri. */
  kiri: Mesh | null;
  /** Menarik tali busur, 0 sampai 1. Tanpa panah, talinya hanya bergetar. */
  tarik(n: number, berpanah?: boolean): void;
}

export function buatSenjata3d(id: IdSenjata, bahan: Material = BAHAN_SENJATA): Senjata3d {
  const { jenis } = SENJATA[id];
  const buat = (nama: string, potongan: () => BufferGeometry[]) => gabungBersama(`senjata:${id}:${nama}`, potongan, bahan);
  const utama = new Group();
  utama.add(buat('utama', () => BENTUK_SENJATA[jenis](CORAK[id], id)));
  const kiri = jenis === 'perisai' ? buat('kiri', () => perisai(CORAK[id], id)) : null;
  if (jenis !== 'busur') return { utama, kiri, tarik: () => {} };

  const tali = new Line(new BufferGeometry().setFromPoints([new Vector3(0, 0.62, 0.17), new Vector3(0, 0, 0.17), new Vector3(0, -0.62, 0.17)]), BAHAN_TALI);
  tali.frustumCulled = false;
  const panah = buat('panah', () => anakPanah());
  utama.add(tali, panah);
  return {
    utama,
    kiri,
    tarik: (n, berpanah = n > 0) => {
      const z = 0.17 + n * 0.34;
      tali.geometry.getAttribute('position').setZ(1, z);
      tali.geometry.getAttribute('position').needsUpdate = true;
      panah.visible = berpanah;
      panah.position.z = z - 0.36;
    },
  };
}

/** Kapak lempar. Ujungnya di arah -z, dan berputar di sumbu x. */
export const kapakLempar = (): BufferGeometry[] => [
  olah(new CylinderGeometry(0.015, 0.02, 0.42, 6), { warna: 0x5a4630, goyang: 0.003, posisi: [0, -0.08, 0] }),
  olah(new BoxGeometry(0.03, 0.1, 0.12), { warna: 0x55524c, posisi: [0, 0.1, -0.03] }),
  olah(new CylinderGeometry(0.1, 0.13, 0.022, 10, 1, false, Math.PI * 0.72, Math.PI * 0.56), { warna: 0xa8a59a, putar: [0, 0, Math.PI / 2], posisi: [0, 0.1, -0.03] }),
];
