import { Group, Matrix4, MeshBasicMaterial, Vector3, type Mesh } from 'three';
import type { Aksi } from '../../bersama/tubuh';
import { DATA_JENIS, SENJATA, type IdSenjata, type JenisSenjata } from '../../data/senjata';
import type { Tanda } from '../../data/tanda';
import { gabung, panggangCahaya } from './bentuk';
import { lapisi, PancaranTanda, PitaJejak, tengahTanda, TERANG_TANDA, warnaTanda } from './efek-tanda';
import { KumpulanPendar } from './pendar';
import { buatSenjata3d, type Senjata3d } from './rupa-senjata';
import { GANTUNG, lentera } from './lentera';
import type { Api, SumberCahaya } from './rupa-ruangan';
import { GENGGAMAN, lenganBawah, pindah, tangan, TITIK_SENJATA } from './tubuh-manusia';

const BAHAN = new MeshBasicMaterial({ vertexColors: true, fog: false });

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

/** Bagian ayunan yang meninggalkan pita. */
const PITA = { dari: 0.14, sampai: 0.66, langkah: 5 };
/** Yang keluar dari senjata tangan paling banyak sebagian dari seluruh percikan. */
const JATAH_TANGAN = 0.35;
/** Tangan kiri menelungkup di atas gagang lentera, dan pergelangannya turun sebesar ini, dalam radian. */
const TUNDUK_KIRI = 0.5;
/** Buku ditahan dari bawah: letak pergelangannya terhadap tengah punggung buku. */
const SANGGA_BUKU = new Vector3(0.012, -0.235, 0);
/** Letak siku dari pergelangan kanan. Buku ditahan dengan lengan yang lebih tegak. */
const SIKU_KANAN = { biasa: new Vector3(0.13, -0.22, 0.27), buku: new Vector3(0.15, -0.3, 0.16) };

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

/** Ayunan benda yang tergantung, dalam radian. */
interface Ayunan {
  sudut: number;
  laju: number;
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
  /** Tangan kiri dan lentera, berputar di gagangnya. */
  private readonly genggaman = new Group();
  private readonly gantungan = new Group();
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
  /** Titik cahaya yang ikut bergerak bersama kamera. */
  private readonly pendar = new KumpulanPendar(420);
  private pancaran: PancaranTanda | null = null;
  private pita: PitaJejak | null = null;
  private jenis: JenisSenjata | null = null;
  private tanda: Tanda | null = null;
  private readonly ruang = new Matrix4();
  /** Cahaya tanda di dunia. Terangnya nol kalau tidak memegang senjata. */
  readonly cahaya: SumberCahaya = { x: 0, y: 0, z: 0, terang: 0, warna: 0xffffff, fase: 1 };
  private readonly putarLalu = { putar: 0, angguk: 0, ada: false };
  /** Kecepatan kamera berputar yang sudah dihaluskan, dalam radian per detik. */
  private lajuPutar = 0;
  private lajuAngguk = 0;
  private readonly samping: Ayunan = { sudut: 0, laju: 0 };
  private readonly depan: Ayunan = { sudut: 0, laju: 0 };
  /** Senjata berhenti sekejap saat mengenai. */
  private henti = 0;
  /** Tangan kirinya memegang buku rancangan, bukan lentera. */
  membaca = false;
  private tolak = 0;
  private getar = 0;
  private tarikLalu = 0;

  constructor() {
    const { grup, rangka, api } = lentera(true);
    this.api = api;
    rangka.material = BAHAN;
    // Punggung tangan kiri menghadap ke atas dan ibu jarinya ke kanan.
    const letak = new Matrix4().makeRotationX(TUNDUK_KIRI)
      .multiply(new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1)))
      .multiply(new Matrix4().makeTranslation(-GENGGAMAN.x, -GENGGAMAN.y, -GENGGAMAN.z));
    const kiri = gabung(tangan('kepal', 2).map((g) => pindah(g, letak)), BAHAN);
    const pergelangan = new Vector3().applyMatrix4(letak);
    this.lenganKiri = lengan(pergelangan, pergelangan.clone().add(new Vector3(-0.12, -0.2, 0.27)), [1, 0, 0]);
    this.genggaman.position.y = this.lenganKiri.position.y = GANTUNG;
    grup.position.y = -GANTUNG;
    this.gantungan.add(grup);
    this.genggaman.add(kiri, this.gantungan);
    // Cahaya lentera sendiri terlalu dekat untuk dihitung per lampu, jadi dipanggang ke warna titik.
    for (const [m, y] of [[this.lenganKiri, GANTUNG], [kiri, GANTUNG], [rangka, 0]] as const) {
      panggangCahaya(m.geometry, new Vector3(0, 0.13 - y, 0));
      m.castShadow = false;
      m.receiveShadow = false;
    }
    this.kiri.add(this.genggaman, this.lenganKiri);
    this.kanan.visible = false;
    this.grup.add(this.kiri, this.kanan, this.pendar.grup);
  }

  aturPercikan(banyak: number): void {
    this.pendar.atur(Math.round(banyak * JATAH_TANGAN));
  }

  aturSenjata(id: IdSenjata | null, tanda: Tanda | null = null, langka = 0): void {
    if (id === this.id && tanda === this.tanda) return;
    this.id = id;
    this.tanda = tanda;
    this.jenis = id && SENJATA[id].jenis;
    this.pita?.lepas();
    this.pita = this.pancaran = null;
    this.pendar.kosongkan();
    this.cahaya.terang = 0;
    this.kanan.clear();
    if (this.senjata?.kiri) this.senjata.kiri.removeFromParent();
    this.senjata = id ? buatSenjata3d(id, BAHAN, 'tangan', (g) => panggangCahaya(g, new Vector3(-0.45, 0.25, 0.1), 2.2)) : null;
    this.kanan.visible = !!this.senjata;
    if (!this.senjata || !id) return;
    for (const m of [...this.senjata.utama.children, this.senjata.kiri]) if (m) m.castShadow = m.receiveShadow = false;
    const berbuku = this.jenis === 'buku';
    const letak = berbuku
      // Jarinya tegak di belakang sampul, dan ibu jarinya menahan halaman.
      ? new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(1, 0, 0), new Vector3(0, -1, 0)).setPosition(SANGGA_BUKU)
      : new Matrix4().makeTranslation(-GENGGAMAN.x, -GENGGAMAN.y, -GENGGAMAN.z);
    const geser = TITIK_SENJATA[this.jenis!];
    if (geser) letak.premultiply(new Matrix4().makeTranslation(-geser.x, -geser.y, -geser.z));
    const pergelangan = new Vector3().applyMatrix4(letak);
    const kanan = gabung([
      ...tangan(berbuku ? 'sangga' : 'kepal', 2).map((g) => pindah(g, letak)),
      ...lenganBawah(pergelangan, pergelangan.clone().add(berbuku ? SIKU_KANAN.buku : SIKU_KANAN.biasa), berbuku ? [1, 0, 0] : [0, 1, 0], 2),
    ], BAHAN);
    panggangCahaya(kanan.geometry, new Vector3(-0.34, 0.12, 0.1), 7);
    kanan.castShadow = kanan.receiveShadow = false;
    this.kanan.add(this.senjata.utama, kanan);
    if (this.senjata.kiri) this.kiri.add(this.senjata.kiri);
    if (tanda) {
      lapisi(this.senjata.utama, tanda, this.jenis!);
      if (this.senjata.kiri) lapisi(this.senjata.kiri, tanda, this.jenis!);
      this.pancaran = new PancaranTanda(tanda, this.jenis!, langka);
      this.pita = new PitaJejak(tanda, this.jenis!);
      this.grup.add(this.pita.mesh);
      this.cahaya.warna = warnaTanda(tanda);
    }
    // Dengan perisai, lentera digantung di ikat pinggang supaya tangan kiri kosong.
    this.genggaman.visible = this.lenganKiri.visible = !this.senjata.kiri;
    this.kemajuan = 1;
  }

  /** Serangan sendiri mengenai musuh. `guncang` mengikuti pengaturan kenyamanan. */
  mengenai(keras: boolean, guncang: number): void {
    this.henti = keras ? 0.075 : 0.045;
    this.tolak = (keras ? 1 : 0.55) * guncang;
  }

  aksi(a: Aksi): void {
    if (!this.id) return;
    const jenis = SENJATA[this.id].jenis;
    this.semburkan(jenis);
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
  gerak(dt: number, waktu: number, langkah: number, ayun: number, angguk: number, k: KeadaanTangan, putar = 0): void {
    this.ikutiKamera(dt, putar, angguk);
    const halus = (n: number, ke: number, laju: number) => n + (ke - n) * Math.min(1, dt * laju);
    const napas = Math.sin(waktu * 1.3) * 0.004;
    const goyangX = Math.sin(langkah) * 0.014 * ayun;
    const goyangY = napas - Math.abs(Math.cos(langkah)) * 0.018 * ayun;
    this.tahan = halus(this.tahan, k.menahan || k.sisaTangkis > 0 ? 1 : 0, 16);
    this.ancang = halus(this.ancang, k.sisaAncang > 0 ? 1 : 0, 14);
    this.bidik = halus(this.bidik, k.tarik > 0 ? 1 : 0, 12);
    this.api.gerak(waktu);
    this.ayunkanLentera(dt, langkah, ayun);
    this.kiri.visible = !this.membaca;

    const berperisai = !!this.senjata?.kiri;
    if (berperisai) {
      this.kiri.position.set(-0.42 + this.tahan * 0.34 - goyangX, -0.44 + this.tahan * 0.26 + goyangY, -0.72);
      this.kiri.rotation.set(0.1, 0.35 * (1 - this.tahan), 0.1 * (1 - this.tahan));
    } else {
      this.kiri.position.set(-0.42 - goyangX - this.bidik * 0.1, -0.5 + goyangY, -0.78);
      this.kiri.rotation.set(-angguk * 0.12, 0, Math.sin(langkah) * 0.05 * ayun);
    }

    if (!this.senjata || !this.id) return this.pendar.gerak(dt);
    this.tolak = Math.max(0, this.tolak - dt * 7);
    this.henti -= dt;
    const dulu = this.kemajuan;
    if (this.henti <= 0) this.kemajuan = Math.min(1, this.kemajuan + dt / this.lama);
    const berpita = this.pita && dulu < PITA.sampai && this.kemajuan > PITA.dari && this.kemajuan > dulu;
    // Letak bilah dihitung di antara dua bingkai juga, supaya pitanya melengkung mulus di FPS rendah.
    for (let i = berpita ? 1 : PITA.langkah; i <= PITA.langkah; i++) {
      const maju = dulu + ((this.kemajuan - dulu) * i) / PITA.langkah;
      this.pasangSikap(maju, goyangX, goyangY, waktu, berperisai);
      if (berpita && maju > PITA.dari && maju < PITA.sampai) this.pita!.catat((p) => p.applyMatrix4(this.ruangSenjata()), dt * (1 - i / PITA.langkah));
    }
    this.pita?.gerak(dt);
    this.getarkanTali(dt, k.tarik);
    const kedalaman = 0.55;
    this.pancaran?.gerak(dt, this.pendar, (p) => p.applyMatrix4(this.ruangSenjata()), 1 + this.bidik * 0.6);
    this.pendar.gerak(dt, [this.lajuPutar * kedalaman, -this.lajuAngguk * kedalaman, ayun * 0.45]);
    if (this.tanda) {
      this.grup.updateWorldMatrix(true, false);
      const { x, y, z } = tengahTanda(this.jenis!, new Vector3()).applyMatrix4(this.ruangSenjata()).applyMatrix4(this.grup.matrixWorld);
      Object.assign(this.cahaya, { x, y, z, terang: TERANG_TANDA[this.tanda] });
    }
  }

  private pasangSikap(kemajuan: number, goyangX: number, goyangY: number, waktu: number, berperisai: boolean): void {
    const jenis = this.jenis!;
    const { posisi, putar } = SIKAP[jenis];
    const a = [1, 2, 3, 4, 5, 6].map((i) => sikapPada(this.gerakan, kemajuan, i));
    const tangkis = berperisai ? 0 : this.tahan;
    // Senjata tertinggal sedikit di belakang putaran kamera.
    const [seretX, seretY] = [Math.max(-1, Math.min(1, this.lajuPutar * 0.16)), Math.max(-1, Math.min(1, this.lajuAngguk * 0.16))];
    const tolak = this.tolak * this.tolak;
    this.kanan.position.set(
      posisi[0] + a[0]! + goyangX - tangkis * 0.26 - this.bidik * 0.2 + seretX * 0.05,
      posisi[1] + a[1]! + goyangY + tangkis * 0.12 + this.ancang * 0.12 + this.bidik * 0.1 - seretY * 0.04 + tolak * 0.02,
      posisi[2] + a[2]! + this.bidik * 0.08 + tolak * 0.07,
    );
    this.kanan.rotation.set(
      putar[0] + a[3]! + tangkis * 0.3 + this.ancang * 0.18 + tolak * 0.16 - seretY * 0.1,
      putar[1] + a[4]! - tangkis * 0.2 - seretX * 0.12,
      putar[2] + a[5]! + seretX * 0.1 + tangkis * (jenis === 'pedang' ? 0.95 : 0.3) + this.bidik * 0.28 + this.ancang * Math.sin(waktu * 40) * 0.015,
    );
  }

  private ruangSenjata(): Matrix4 {
    this.kanan.updateMatrix();
    this.senjata!.utama.updateMatrix();
    return this.ruang.multiplyMatrices(this.kanan.matrix, this.senjata!.utama.matrix);
  }

  private ikutiKamera(dt: number, putar: number, angguk: number): void {
    const l = this.putarLalu;
    if (l.ada && dt > 0) {
      const [a, b] = [Math.atan2(Math.sin(putar - l.putar), Math.cos(putar - l.putar)) / dt, (angguk - l.angguk) / dt];
      const t = Math.min(1, dt * 11);
      this.lajuPutar += (Math.max(-9, Math.min(9, a)) - this.lajuPutar) * t;
      this.lajuAngguk += (Math.max(-9, Math.min(9, b)) - this.lajuAngguk) * t;
    }
    Object.assign(l, { putar, angguk, ada: true });
  }

  /** Lentera tergantung bebas: tertinggal saat kamera berputar, lalu berayun pelan sampai diam. */
  private ayunkanLentera(dt: number, langkah: number, ayun: number): void {
    const t = Math.min(dt, 0.05);
    const pegas = (a: Ayunan, dorong: number, maks: number) => {
      a.laju += (dorong - a.sudut * 46 - a.laju * 3.4) * t;
      a.sudut = Math.max(-maks, Math.min(maks, a.sudut + a.laju * t));
      return a.sudut;
    };
    const samping = pegas(this.samping, this.lajuPutar * 2 + Math.sin(langkah) * 1.4 * ayun, 0.34);
    // Kawatnya berputar bebas di gagang, jadi ke depan dan ke belakang ayunannya lebih lebar.
    this.gantungan.rotation.x = pegas(this.depan, this.lajuAngguk * 2.4 + Math.cos(langkah * 2) * 1.6 * ayun, 0.5);
    this.gantungan.rotation.z = samping * 0.4;
    this.genggaman.rotation.z = samping * 0.6;
  }

  /** Tali busur bergetar sebentar setelah panahnya lepas. */
  private getarkanTali(dt: number, tarik: number): void {
    if (this.tarikLalu > 0.25 && tarik === 0) this.getar = 1;
    this.tarikLalu = tarik;
    this.getar = Math.max(0, this.getar - dt * 3.2);
    this.senjata!.tarik(tarik || Math.sin(this.getar * 60) * this.getar ** 2 * 0.12, tarik > 0);
  }

  /** Yang keluar sekali setiap menyerang: halaman dari buku, riak dari lonceng, dan lambang dari tongkat Scholar. */
  private semburkan(jenis: JenisSenjata): void {
    if (!this.senjata || !this.tanda) return;
    const { x, y, z } = tengahTanda(jenis, new Vector3()).applyMatrix4(this.ruangSenjata());
    const warna = warnaTanda(this.tanda);
    if (jenis === 'buku') {
      for (let i = 0; i < 5; i++) this.pendar.pancar({ x: x + (Math.random() - 0.5) * 0.16, y: y + 0.04, z, vx: (Math.random() - 0.5) * 1.1, vy: 0.5 + Math.random() * 0.6, vz: -0.9 - Math.random(), naik: -0.9, seret: 1.6, lama: 0.5 + Math.random() * 0.35, besar: 0.045, warna: 0xd8c79a, warnaAkhir: 0x8a7a55, kuat: 0.95, bentuk: 'lembar', putar: (Math.random() - 0.5) * 5, asap: true });
    }
    if (jenis === 'lonceng') for (let i = 0; i < 3; i++) this.pendar.pancar({ x, y, z, lama: 0.4 + i * 0.16, besar: 0.05, akhir: 0.34 + i * 0.2, warna, kuat: 0.4 - i * 0.08, bentuk: 'cincin' });
    if (jenis === 'scholar' || jenis === 'mage' || jenis === 'buku') this.pendar.pancar({ x, y, z, lama: 0.22, besar: 0.1, akhir: 0.26, warna, kuat: 0.9, bentuk: jenis === 'scholar' ? 'cincin' : 'kilau' });
  }
}

function lengan(dari: Vector3, ke: Vector3, acuan: readonly [number, number, number]): Mesh {
  return gabung(lenganBawah(dari, ke, acuan, 2), BAHAN);
}
