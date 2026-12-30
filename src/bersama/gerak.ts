import RAPIER from '@dimforge/rapier3d-compat';
import { BADAN, GERAK } from '../data/gerak';
import { HANTU } from '../data/karakter';
import { kotakPotongan, sudutPutar, type Potongan } from './bangun';
import type { Ruangan } from './ruangan';
import { SIFAT_BAWAAN, type SifatTubuh } from './sifat';
import type { CaraGerak, Titik3 } from './suara';
import { bolehLari, langkahTubuh, tubuhAwal, type Aksi, type KeadaanTubuh } from './tubuh';

export interface Masukan {
  nomor: number;
  /** Bilangan -1, 0, atau 1. */
  maju: number;
  samping: number;
  lari: boolean;
  jongkok: boolean;
  lompat: boolean;
  hindar: boolean;
  serang: boolean;
  tahan: boolean;
  jurus: boolean;
  interaksi: boolean;
  /** Irama bell tree yang dipilih, 0 sampai 2. */
  irama: number;
  putar: number;
  angguk: number;
  volume: number;
}

/** Posisi x, y, z adalah titik telapak kaki. */
export interface KeadaanGerak extends Titik3, KeadaanTubuh {
  vy: number;
  menapak: boolean;
  jongkok: boolean;
  /** Duduk di kursi. Arah hadap badannya ada di `arahX` dan `arahZ`. */
  dikursi: boolean;
  sisaHindar: number;
  jedaHindar: number;
  sisaDorong: number;
  /** Arah satuan untuk menghindar atau terdorong. */
  arahX: number;
  arahZ: number;
}

export function keadaanAwal(x: number, y: number, z: number): KeadaanGerak {
  return {
    ...tubuhAwal(),
    x, y, z,
    vy: 0,
    menapak: true,
    jongkok: false,
    dikursi: false,
    sisaHindar: 0,
    jedaHindar: 0,
    sisaDorong: 0,
    arahX: 0,
    arahZ: 0,
  };
}

const TANPA_PUTAR = { x: 0, y: 0, z: 0, w: 1 };
const CELAH = 0.02;
const TINGGI_PINTU = 4.4;
const SEMBUNYI = 50;

/** Dunia tabrakan statis yang dibangun dari data ruangan. */
export class Fisika {
  private readonly dunia: RAPIER.World;
  private readonly pengendali: RAPIER.KinematicCharacterController;
  private readonly berdiri: RAPIER.Collider;
  private readonly jongkok: RAPIER.Collider;
  private readonly hasil = new RAPIER.Vector3(0, 0, 0);
  private readonly pintu = new Map<number, { badan: RAPIER.Collider; y: number }>();
  private readonly potongan = new Map<number, RAPIER.Collider[]>();
  /** Tepi seluruh ruangan, untuk hantu yang menembus dinding. */
  readonly tepi: { x: [number, number]; z: [number, number] };

  static siapkan(): Promise<void> {
    return RAPIER.init();
  }

  constructor(ruangan: Ruangan) {
    this.dunia = new RAPIER.World({ x: 0, y: 0, z: 0 });
    const s = ruangan.ukuran;
    const batas = (sumbu: 'x' | 'z', sisi: 'lebar' | 'dalam'): [number, number] =>
      ruangan.bagian.length ? [Math.min(...ruangan.bagian.map((b) => b[sumbu] - b[sisi] / 2)), Math.max(...ruangan.bagian.map((b) => b[sumbu] + b[sisi] / 2))] : [-s / 2, s / 2];
    this.tepi = { x: batas('x', 'lebar'), z: batas('z', 'dalam') };
    this.dunia.createCollider(RAPIER.ColliderDesc.cuboid(s, 0.5, s).setTranslation(0, -0.5, 0));
    for (const b of ruangan.benda) {
      const h = b.tinggi / 2;
      const bentuk =
        b.jenis === 'pilar' || b.jenis === 'pohon'
          ? RAPIER.ColliderDesc.cylinder(h, b.lebar / 2)
          : RAPIER.ColliderDesc.cuboid(b.lebar / 2, h, b.dalam / 2);
      const p = (b.putar ?? 0) / 2;
      bentuk.setTranslation(b.x, (b.dasar ?? 0) + h, b.z).setRotation({ x: 0, y: Math.sin(p), z: 0, w: Math.cos(p) });
      this.dunia.createCollider(bentuk);
    }
    for (const o of ruangan.objek) {
      if (o.jenis !== 'pintu') continue;
      const p = o.putar / 2;
      const badan = this.dunia.createCollider(
        RAPIER.ColliderDesc.cuboid(o.lebar! / 2, TINGGI_PINTU / 2, 0.2).setTranslation(o.x, -SEMBUNYI, o.z).setRotation({ x: 0, y: Math.sin(p), z: 0, w: Math.cos(p) }),
      );
      this.pintu.set(o.id, { badan, y: TINGGI_PINTU / 2 });
    }
    this.berdiri = this.buatBadan(BADAN.tinggiBerdiri);
    this.jongkok = this.buatBadan(BADAN.tinggiJongkok);
    this.pengendali = this.dunia.createCharacterController(CELAH);
    this.pengendali.enableAutostep(BADAN.tinggiLangkah, 0.15, false);
    this.pengendali.enableSnapToGround(0.2);
    this.dunia.step();
  }

  /** Melepas memori setelah tempat ini ditinggalkan. */
  lepas(): void {
    this.dunia.free();
  }

  /** Pintu yang terbuka dipindahkan ke bawah lantai. */
  aturPintu(tertutup: (id: number) => boolean): void {
    for (const [id, { badan, y }] of this.pintu) {
      const t = badan.translation();
      badan.setTranslation({ x: t.x, y: tertutup(id) ? y : -SEMBUNYI, z: t.z });
    }
    if (this.pintu.size) this.dunia.step();
  }

  /** Memasang tabrakan satu potongan markas, atau melepasnya kalau `p` kosong. */
  aturPotongan(n: number, p: Potongan | null): void {
    for (const c of this.potongan.get(n) ?? []) this.dunia.removeCollider(c, false);
    this.potongan.delete(n);
    if (p) this.potongan.set(n, this.pasangPotongan(p));
    this.dunia.step();
  }

  private pasangPotongan(p: Potongan): RAPIER.Collider[] {
    const s = sudutPutar(p.putar);
    const rotasi = { x: 0, y: Math.sin(s / 2), z: 0, w: Math.cos(s / 2) };
    return kotakPotongan(p.jenis).map((k) =>
      this.dunia.createCollider(
        RAPIER.ColliderDesc.cuboid(k.lebar / 2, k.tinggi / 2, k.dalam / 2)
          .setTranslation(p.x + k.x * Math.cos(s) + k.z * Math.sin(s), p.y + k.y, p.z - k.x * Math.sin(s) + k.z * Math.cos(s))
          .setRotation(rotasi),
      ),
    );
  }

  pasangSemua(potongan: Iterable<Potongan>): void {
    for (const p of potongan) this.potongan.set(p.n, this.pasangPotongan(p));
    this.dunia.step();
  }

  private buatBadan(tinggi: number): RAPIER.Collider {
    const r = BADAN.jariJari;
    return this.dunia.createCollider(RAPIER.ColliderDesc.capsule(tinggi / 2 - r, r).setSensor(true));
  }

  /** Menggeser badan dari titik kaki, lalu mengembalikan perpindahan yang bisa dilakukan. */
  geser(dari: Titik3, jongkok: boolean, dx: number, dy: number, dz: number): Titik3 & { menapak: boolean } {
    const badan = jongkok ? this.jongkok : this.berdiri;
    const tengah = (jongkok ? BADAN.tinggiJongkok : BADAN.tinggiBerdiri) / 2;
    badan.setTranslation({ x: dari.x, y: dari.y + tengah, z: dari.z });
    if (dy > 0) this.pengendali.disableSnapToGround();
    this.pengendali.computeColliderMovement(badan, { x: dx, y: dy, z: dz }, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
    if (dy > 0) this.pengendali.enableSnapToGround(0.2);
    const g = this.pengendali.computedMovement(this.hasil);
    return { x: g.x, y: g.y, z: g.z, menapak: this.pengendali.computedGrounded() };
  }

  bisaBerdiri(kaki: Titik3): boolean {
    const r = BADAN.jariJari - 0.02;
    const bentuk = new RAPIER.Capsule(BADAN.tinggiBerdiri / 2 - BADAN.jariJari - 0.03, r);
    const pusat = { x: kaki.x, y: kaki.y + BADAN.tinggiBerdiri / 2 + 0.05, z: kaki.z };
    return !this.dunia.intersectionWithShape(pusat, TANPA_PUTAR, bentuk, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
  }

  terhalang = (dari: Titik3, ke: Titik3): boolean => {
    const arah = { x: ke.x - dari.x, y: ke.y - dari.y, z: ke.z - dari.z };
    const jarak = Math.hypot(arah.x, arah.y, arah.z);
    if (jarak < 0.01) return false;
    const sinar = new RAPIER.Ray(dari, arah);
    return this.dunia.castRay(sinar, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS) !== null;
  };

  /** Jarak ke dinding atau lantai pertama di arah satuan, atau null kalau tidak ada sampai `jauh`. */
  sinar(dari: Titik3, arah: Titik3, jauh: number): number | null {
    const kena = this.dunia.castRay(new RAPIER.Ray(dari, arah), jauh, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
    return kena ? kena.timeOfImpact : null;
  }

  bebaskan(): void {
    this.dunia.free();
  }
}

/** Masukan kosong: berdiri diam dan melihat ke -z. */
export const MASUKAN_DIAM: Masukan = {
  nomor: 0, maju: 0, samping: 0, lari: false, jongkok: false, lompat: false, hindar: false,
  serang: false, tahan: false, jurus: false, interaksi: false, irama: 0, putar: 0, angguk: 0, volume: 0,
};

/**
 * Satu langkah gerak dan stamina. Dipakai host dan pemain dengan hasil yang sama.
 * Serangan dan jurus yang terjadi di langkah ini ditambahkan ke `aksi`.
 */
export function langkahGerak(fisika: Fisika, k: KeadaanGerak, m: Masukan, dt: number, sifat: SifatTubuh = SIFAT_BAWAAN, aksi: Aksi[] = []): KeadaanGerak {
  // Bergerak ke mana pun membuat pemain berdiri dari kursinya.
  if (k.dikursi && !m.maju && !m.samping && !m.lompat && !m.hindar && !m.jongkok) return { ...k, vy: 0, menapak: true };
  const b = { ...k, dikursi: false };
  b.jedaHindar = Math.max(0, k.jedaHindar - dt);

  if (m.jongkok) b.jongkok = true;
  else if (b.jongkok && fisika.bisaBerdiri(b)) b.jongkok = false;

  const panjang = Math.hypot(m.maju, m.samping);
  const s = Math.sin(m.putar);
  const c = Math.cos(m.putar);
  let ux = 0;
  let uz = 0;
  if (panjang > 0) {
    ux = (-s * m.maju + c * m.samping) / panjang;
    uz = (-c * m.maju - s * m.samping) / panjang;
  }

  const gerak = langkahTubuh(b, m, dt, sifat, panjang > 0, aksi);
  if (gerak.hindar) {
    b.sisaHindar = GERAK.lamaHindar;
    b.jedaHindar = GERAK.jedaHindar;
    // Tanpa tombol arah, pemain mundur menjauhi yang dilihatnya.
    b.arahX = panjang > 0 ? ux : s;
    b.arahZ = panjang > 0 ? uz : c;
  }

  let vx: number;
  let vz: number;
  if (b.sisaDorong > 0) {
    const laju = (GERAK.jarakDorong / GERAK.lamaDorong) * Math.min(1, b.sisaDorong / dt);
    vx = b.arahX * laju;
    vz = b.arahZ * laju;
    b.sisaDorong = Math.max(0, b.sisaDorong - dt);
  } else if (b.sisaHindar > 0) {
    const laju = (GERAK.jarakHindar / GERAK.lamaHindar) * Math.min(1, b.sisaHindar / dt);
    vx = b.arahX * laju;
    vz = b.arahZ * laju;
    b.sisaHindar = Math.max(0, b.sisaHindar - dt);
  } else {
    const laju = b.jongkok ? GERAK.kecepatanJongkok : gerak.lari ? GERAK.kecepatanLari : GERAK.kecepatanJalan;
    vx = ux * laju * gerak.pengali;
    vz = uz * laju * gerak.pengali;
  }

  // Saat menapak, gerak turun diserahkan ke pengendali Rapier. Kalau digabung, sebagian langkah hilang.
  if (m.lompat && b.menapak && !b.jongkok && gerak.pengali > 0) b.vy = GERAK.lajuLompat;
  else if (!b.menapak) b.vy -= GERAK.gravitasi * dt;

  const mauNaik = b.vy * dt;
  const g = fisika.geser(b, b.jongkok, vx * dt, mauNaik, vz * dt);
  b.x += g.x;
  b.y += g.y;
  b.z += g.z;
  if (mauNaik > 0 && g.y < mauNaik * 0.5) b.vy = 0;
  b.menapak = g.menapak && b.vy <= 0;
  if (b.menapak) b.vy = 0;
  return b;
}

/** Hantu melayang ke arah yang dilihat dan menembus dinding, tetapi tidak keluar dari tempat ini. */
export function langkahHantu(fisika: Fisika, k: KeadaanGerak, m: Masukan, dt: number): KeadaanGerak {
  const laju = ((m.lari ? HANTU.lari : HANTU.jalan) * dt) / (Math.hypot(m.maju, m.samping) || 1);
  const s = Math.sin(m.putar);
  const c = Math.cos(m.putar);
  const datar = m.maju * Math.cos(m.angguk);
  const naik = m.maju * Math.sin(m.angguk) + (m.lompat ? 1 : 0) - (m.jongkok ? 1 : 0);
  const batasi = (n: number, [min, maks]: readonly [number, number]) => Math.min(maks, Math.max(min, n));
  return {
    ...k,
    x: batasi(k.x + (-s * datar + c * m.samping) * laju, fisika.tepi.x),
    y: batasi(k.y + naik * laju, [0, HANTU.tinggiMaks]),
    z: batasi(k.z + (-c * datar - s * m.samping) * laju, fisika.tepi.z),
    vy: 0, jongkok: false, menapak: false, menahan: false, sisaHindar: 0, sisaDorong: 0, tarik: 0, sisaAncang: 0, sisaTangkis: 0,
  };
}

export function dorong(k: KeadaanGerak, arahX: number, arahZ: number): void {
  k.sisaDorong = GERAK.lamaDorong;
  k.sisaHindar = 0;
  k.arahX = arahX;
  k.arahZ = arahZ;
}

export function caraGerak(m: Masukan, k: KeadaanGerak): CaraGerak {
  if (k.sisaHindar > 0) return 'lari';
  if (!m.maju && !m.samping) return 'diam';
  if (k.jongkok) return 'jongkok';
  return bolehLari(m, k) ? 'lari' : 'jalan';
}

export const tinggiMata = (jongkok: boolean) => (jongkok ? BADAN.mataJongkok : BADAN.mataBerdiri);
