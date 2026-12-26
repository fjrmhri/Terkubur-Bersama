import { BoxGeometry, CylinderGeometry, Group, MeshBasicMaterial, Quaternion, Vector3, type BufferGeometry, type Mesh } from 'three';
import type { Aksi } from '../../bersama/tubuh';
import { DATA_JENIS, SENJATA, type IdSenjata, type JenisSenjata } from '../../data/senjata';
import { gabung, olah, panggangCahaya } from './bentuk';
import { buatSenjata3d, type Senjata3d } from './rupa-senjata';
import { lentera, type Api } from './rupa-ruangan';

const BAHAN = new MeshBasicMaterial({ vertexColors: true, fog: false });
const KULIT = 0x8a7862;
const KAIN = 0x3a332c;

/** Waktu 0 sampai 1, lalu geser x, y, z dan putar x, y, z dari sikap diam. */
type Kunci = readonly [number, number, number, number, number, number, number];
const NOL: Kunci = [0, 0, 0, 0, 0, 0, 0];
const AKHIR: Kunci = [1, 0, 0, 0, 0, 0, 0];

const SIKAP: Record<JenisSenjata, { posisi: [number, number, number]; putar: [number, number, number] }> = {
  pedang: { posisi: [0.36, -0.34, -0.66], putar: [-0.55, 0.25, 0.16] },
  busur: { posisi: [0.3, -0.22, -0.72], putar: [0.06, 0.1, -0.42] },
  mage: { posisi: [0.4, -0.3, -0.72], putar: [-0.28, 0, 0.1] },
  scholar: { posisi: [0.4, -0.3, -0.72], putar: [-0.28, 0, 0.1] },
  perisai: { posisi: [0.4, -0.38, -0.66], putar: [-0.35, 0.2, 0.1] },
  buku: { posisi: [0.3, -0.27, -0.62], putar: [-0.5, -0.16, 0] },
  lonceng: { posisi: [0.38, -0.36, -0.68], putar: [-0.3, 0, 0.14] },
};

const TEBASAN: readonly (readonly Kunci[])[] = [
  [NOL, [0.18, 0.1, 0.16, 0.06, 0.55, -0.5, -0.7], [0.48, -0.42, -0.02, -0.14, -0.75, 0.9, 1.15], [0.62, -0.46, -0.06, -0.08, -0.8, 1, 1.25], AKHIR],
  [NOL, [0.18, -0.4, 0.05, -0.04, -0.6, 0.8, 1.2], [0.48, 0.16, 0.02, -0.16, -0.8, -0.5, -0.9], [0.62, 0.18, 0, -0.1, -0.8, -0.6, -1], AKHIR],
  [NOL, [0.24, -0.14, 0.3, 0.1, 0.95, 0, 0.1], [0.5, -0.24, -0.14, -0.2, -1.15, 0, 0.2], [0.64, -0.24, -0.18, -0.16, -1.25, 0, 0.2], AKHIR],
];
const HANTAMAN: readonly Kunci[] = [NOL, [0.3, -0.06, 0.32, 0.1, 0.9, 0, 0.1], [0.5, -0.18, -0.12, -0.2, -1.2, 0, 0.15], [0.66, -0.18, -0.16, -0.16, -1.25, 0, 0.15], AKHIR];
const DORONGAN: readonly Kunci[] = [NOL, [0.2, 0.02, 0.03, 0.1, 0.2, 0, 0], [0.42, -0.06, 0.04, -0.2, -0.5, 0, 0], AKHIR];
const GONCANG: readonly Kunci[] = [NOL, [0.15, 0, 0.1, -0.05, -0.2, 0, 0.35], [0.35, 0, 0.1, -0.05, -0.2, 0, -0.35], [0.55, 0, 0.08, -0.05, -0.2, 0, 0.28], [0.75, 0, 0.05, -0.02, -0.1, 0, -0.18], AKHIR];
const ANGKAT: readonly Kunci[] = [NOL, [0.3, -0.12, 0.16, -0.04, 0.15, 0, 0], [0.7, -0.12, 0.16, -0.04, 0.15, 0, 0], AKHIR];

const GERAK_SERANG: Record<JenisSenjata, (kombo: number) => readonly Kunci[]> = {
  pedang: (k) => TEBASAN[(k - 1) % 3]!,
  busur: () => [NOL, [0.15, 0, 0.02, 0.06, 0.1, 0, 0], AKHIR],
  mage: () => DORONGAN,
  scholar: () => DORONGAN,
  perisai: () => HANTAMAN,
  buku: () => DORONGAN,
  lonceng: () => GONCANG,
};

function sikapPada(kunci: readonly Kunci[], t: number, ke: number): number {
  for (let i = 1; i < kunci.length; i++) {
    const a = kunci[i - 1]!;
    const b = kunci[i]!;
    if (t > b[0]) continue;
    const f = (t - a[0]) / (b[0] - a[0]);
    return a[ke]! + (b[ke]! - a[ke]!) * f * f * (3 - 2 * f);
  }
  return 0;
}

export interface KeadaanTangan {
  tarik: number;
  menahan: boolean;
  sisaTangkis: number;
  sisaAncang: number;
}

/** Tangan sendiri: lentera di kiri dan senjata di kanan. */
export class RupaTangan {
  readonly grup = new Group();
  private readonly kiri = new Group();
  private readonly kanan = new Group();
  private readonly lampu: Group;
  private readonly lenganKiri: Mesh;
  private readonly api: Api;
  private senjata: Senjata3d | null = null;
  private id: IdSenjata | null = null;
  private gerakan: readonly Kunci[] = [NOL, AKHIR];
  private kemajuan = 1;
  private lama = 0.4;
  private tahan = 0;
  private ancang = 0;
  private bidik = 0;

  constructor() {
    const { grup, api } = lentera();
    this.lampu = grup;
    this.api = api;
    const lentera3d = grup.children[0] as Mesh;
    lentera3d.material = BAHAN;
    this.lenganKiri = lengan(-1);
    // Cahaya lentera sendiri terlalu dekat untuk dihitung per lampu, jadi dipanggang ke warna titik.
    for (const m of [this.lenganKiri, lentera3d]) {
      panggangCahaya(m.geometry, new Vector3(0, 0.13, 0));
      m.castShadow = false;
      m.receiveShadow = false;
    }
    this.kiri.add(this.lampu, this.lenganKiri);
    this.kanan.visible = false;
    this.grup.add(this.kiri, this.kanan);
  }

  aturSenjata(id: IdSenjata | null): void {
    if (id === this.id) return;
    this.id = id;
    this.kanan.clear();
    if (this.senjata?.kiri) this.senjata.kiri.removeFromParent();
    this.senjata = id ? buatSenjata3d(id, BAHAN, 'tangan', (g) => panggangCahaya(g, new Vector3(-0.45, 0.25, 0.1), 2.2)) : null;
    this.kanan.visible = !!this.senjata;
    if (!this.senjata || !id) return;
    for (const m of [...this.senjata.utama.children, this.senjata.kiri]) if (m) m.castShadow = m.receiveShadow = false;
    const l = lengan(1);
    panggangCahaya(l.geometry, new Vector3(-0.35, 0.3, 0), 4);
    l.position.set(0, -0.32, 0.02);
    l.castShadow = l.receiveShadow = false;
    this.kanan.add(this.senjata.utama, l);
    if (this.senjata.kiri) this.kiri.add(this.senjata.kiri);
    // Dengan perisai, lentera digantung di ikat pinggang supaya tangan kiri kosong.
    this.lampu.visible = this.lenganKiri.visible = !this.senjata.kiri;
    this.kemajuan = 1;
  }

  aksi(a: Aksi): void {
    if (!this.id) return;
    const jenis = SENJATA[this.id].jenis;
    this.kemajuan = 0;
    if (a.j === 'serang') {
      this.gerakan = GERAK_SERANG[jenis](a.kombo);
      this.lama = Math.min(0.55, DATA_JENIS[jenis].jeda * 0.85);
    } else {
      this.gerakan = jenis === 'lonceng' ? GONCANG : ANGKAT;
      this.lama = 0.6;
    }
  }

  /** `langkah` adalah fase kaki dan `ayun` kuat ayunannya, 0 sampai 1. */
  gerak(dt: number, waktu: number, langkah: number, ayun: number, angguk: number, k: KeadaanTangan): void {
    const halus = (n: number, ke: number, laju: number) => n + (ke - n) * Math.min(1, dt * laju);
    const napas = Math.sin(waktu * 1.3) * 0.004;
    const goyangX = Math.sin(langkah) * 0.014 * ayun;
    const goyangY = napas - Math.abs(Math.cos(langkah)) * 0.018 * ayun;
    this.tahan = halus(this.tahan, k.menahan || k.sisaTangkis > 0 ? 1 : 0, 16);
    this.ancang = halus(this.ancang, k.sisaAncang > 0 ? 1 : 0, 14);
    this.bidik = halus(this.bidik, k.tarik > 0 ? 1 : 0, 12);
    this.api.gerak(waktu);

    const berperisai = !!this.senjata?.kiri;
    if (berperisai) {
      this.kiri.position.set(-0.42 + this.tahan * 0.34 - goyangX, -0.44 + this.tahan * 0.26 + goyangY, -0.72);
      this.kiri.rotation.set(0.1, 0.35 * (1 - this.tahan), 0.1 * (1 - this.tahan));
    } else {
      this.kiri.position.set(-0.42 - goyangX - this.bidik * 0.1, -0.5 + goyangY, -0.78);
      this.kiri.rotation.set(-angguk * 0.12, 0, Math.sin(langkah) * 0.05 * ayun);
    }

    if (!this.senjata || !this.id) return;
    this.kemajuan = Math.min(1, this.kemajuan + dt / this.lama);
    const jenis = SENJATA[this.id].jenis;
    const { posisi, putar } = SIKAP[jenis];
    const a = [1, 2, 3, 4, 5, 6].map((i) => sikapPada(this.gerakan, this.kemajuan, i));
    const tangkis = berperisai ? 0 : this.tahan;
    this.kanan.position.set(
      posisi[0] + a[0]! + goyangX - tangkis * 0.26 - this.bidik * 0.2,
      posisi[1] + a[1]! + goyangY + tangkis * 0.12 + this.ancang * 0.12 + this.bidik * 0.1,
      posisi[2] + a[2]! + this.bidik * 0.08,
    );
    this.kanan.rotation.set(
      putar[0] + a[3]! + tangkis * 0.3 + this.ancang * 0.18,
      putar[1] + a[4]! - tangkis * 0.2,
      putar[2] + a[5]! + tangkis * (jenis === 'pedang' ? 0.95 : 0.3) + this.bidik * 0.28 + this.ancang * Math.sin(waktu * 40) * 0.015,
    );
    this.senjata.tarik(k.tarik);
  }
}

/** Lengan bawah dengan kepalan di titik nol. `sisi` 1 untuk kanan. */
function lengan(sisi: 1 | -1): Mesh {
  const arah = new Vector3(0.3 * sisi, -0.3, 0.3);
  const pangkal = new Vector3(0.03 * sisi, 0.31, 0.03);
  const kain = new CylinderGeometry(0.042, 0.095, arah.length(), 8, 3).applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), arah.clone().normalize()),
  );
  const potongan: BufferGeometry[] = [
    olah(kain, { warna: KAIN, goyang: 0.01, posisi: pangkal.clone().addScaledVector(arah, 0.5).toArray() }),
    olah(new BoxGeometry(0.075, 0.055, 0.08), { warna: KULIT, goyang: 0.009, posisi: [0.008 * sisi, 0.325, 0.015] }),
  ];
  for (let i = 0; i < 4; i++) {
    potongan.push(olah(new BoxGeometry(0.016, 0.045, 0.02), { warna: KULIT, goyang: 0.004, posisi: [(-0.024 + i * 0.018) * sisi, 0.312, -0.03], putar: [0.3, 0, 0] }));
  }
  return gabung(potongan, BAHAN);
}
