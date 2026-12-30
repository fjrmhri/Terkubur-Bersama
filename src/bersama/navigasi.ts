import type { Benda, Ruangan, Titik } from './ruangan';

const SEL = 0.5;
const LANGKAH_RENDAH = 0.35;
const BUNDAR = new Set(['pilar', 'pohon']);

/** Jarak dari titik ke tepi benda pada bidang lantai; nol kalau di dalamnya. */
function jarakKeBenda(b: Benda, x: number, z: number): number {
  const dx = x - b.x;
  const dz = z - b.z;
  if (BUNDAR.has(b.jenis)) return Math.max(0, Math.hypot(dx, dz) - b.lebar / 2);
  const c = Math.cos(b.putar ?? 0);
  const s = Math.sin(b.putar ?? 0);
  const lx = Math.abs(dx * c - dz * s) - b.lebar / 2;
  const lz = Math.abs(dx * s + dz * c) - b.dalam / 2;
  return Math.hypot(Math.max(lx, 0), Math.max(lz, 0));
}

/** Batas sel yang diperiksa per pencarian, supaya tujuan yang mustahil tidak membebani host. */
const MAKS_PERIKSA = 24_000;
/** Sel terjauh yang dicoba sebagai garis lurus saat meluruskan jalur. */
const LIHAT_DEPAN = 48;
/** Tujuan yang tertutup diganti sel terdekat yang bisa dicapai, paling jauh sekian sel. */
const JAUH_TUJUAN = 8;

/** Kisi jalan untuk monster dengan pencarian A*. */
export class Kisi {
  readonly sisi: number;
  private readonly asal: number;
  private readonly buntu: Uint8Array;
  private readonly biaya: Float32Array;
  private readonly sebelum: Int32Array;
  /** Nomor pencarian terakhir yang menyentuh sel, supaya larik tidak perlu dikosongkan. */
  private readonly sentuh: Uint32Array;
  private readonly tutup: Uint32Array;
  private pencarian = 0;
  private readonly pintu: { id: number; sel: number[] }[] = [];
  /** Nomor daerah setiap sel. Dua sel terhubung hanya kalau nomornya sama. */
  private readonly daerah: Int32Array;
  private readonly antre: Int32Array;
  private daerahBasi = true;

  constructor(ruangan: Ruangan, jariJari: number, tinggi: number) {
    this.sisi = Math.round(ruangan.ukuran / SEL);
    this.asal = -ruangan.ukuran / 2 + SEL / 2;
    const n = this.sisi * this.sisi;
    this.buntu = new Uint8Array(n);
    this.biaya = new Float32Array(n);
    this.sebelum = new Int32Array(n);
    this.sentuh = new Uint32Array(n);
    this.tutup = new Uint32Array(n);
    this.daerah = new Int32Array(n);
    this.antre = new Int32Array(n);
    for (const b of ruangan.benda) {
      const dasar = b.dasar ?? 0;
      if (dasar >= tinggi || dasar + b.tinggi <= LANGKAH_RENDAH) continue;
      const r = Math.hypot(b.lebar, b.dalam) / 2 + jariJari;
      const [x0, x1, z0, z1] = [b.x - r, b.x + r, b.z - r, b.z + r].map((v) => Math.min(this.sisi - 1, Math.max(0, Math.round((v - this.asal) / SEL)))) as [number, number, number, number];
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const i = x + z * this.sisi;
          if (this.buntu[i]) continue;
          const p = this.pusat(i);
          if (jarakKeBenda(b, p.x, p.z) < jariJari) this.buntu[i] = 1;
        }
      }
    }
    for (const o of ruangan.objek) {
      if (o.jenis !== 'pintu') continue;
      const rintang: Benda = { jenis: 'dinding', x: o.x, z: o.z, lebar: o.lebar!, dalam: 0.4, tinggi: 4, putar: o.putar };
      const sel: number[] = [];
      const [x0, x1, z0, z1] = [o.x - 3, o.x + 3, o.z - 3, o.z + 3].map((v) => Math.min(this.sisi - 1, Math.max(0, Math.round((v - this.asal) / SEL)))) as [number, number, number, number];
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const i = x + z * this.sisi;
        const p = this.pusat(i);
        if (!this.buntu[i] && Math.abs(p.x - o.x) < 3 && Math.abs(p.z - o.z) < 3 && jarakKeBenda(rintang, p.x, p.z) < jariJari) sel.push(i);
      }
      this.pintu.push({ id: o.id, sel });
    }
  }

  aturPintu(tertutup: (id: number) => boolean): void {
    for (const p of this.pintu) for (const i of p.sel) this.buntu[i] = tertutup(p.id) ? 1 : 0;
    this.daerahBasi = true;
  }

  /** Menghitung daerahnya lebih awal, supaya pencarian pertama tidak menanggungnya. */
  siapkan(): void {
    if (this.daerahBasi) this.tandaiDaerah();
  }

  private tandaiDaerah(): void {
    this.daerahBasi = false;
    const { daerah, buntu, sisi: n } = this;
    daerah.fill(0);
    const { antre } = this;
    const banyak = daerah.length;
    let nomor = 0;
    let isi = 0;
    // Dijalankan setiap ada pintu yang terbuka, jadi tanpa larik sementara.
    const masuk = (j: number) => {
      if (daerah[j] || buntu[j]) return;
      daerah[j] = nomor;
      antre[isi++] = j;
    };
    for (let awal = 0; awal < banyak; awal++) {
      if (daerah[awal] || buntu[awal]) continue;
      nomor++;
      masuk(awal);
      while (isi) {
        const i = antre[--isi]!;
        const x = i % n;
        if (x > 0) masuk(i - 1);
        if (x < n - 1) masuk(i + 1);
        if (i >= n) masuk(i - n);
        if (i + n < banyak) masuk(i + n);
      }
    }
  }

  bebas(p: Titik): boolean {
    const i = this.indeks(p);
    return i >= 0 && !this.buntu[i];
  }

  /** Kedua titik terhubung tanpa melewati dinding dan pintu tertutup. */
  terhubung(a: Titik, b: Titik): boolean {
    if (this.daerahBasi) this.tandaiDaerah();
    const awal = this.terdekatBebas(a);
    return awal >= 0 && this.terdekatBebas(b, this.daerah[awal]!, 2) >= 0;
  }

  /** Titik belok menuju tujuan tanpa posisi awal. Kosong kalau tidak ada jalan. */
  cari(dari: Titik, ke: Titik): Titik[] {
    if (this.bebas(ke) && this.garisBebas(dari, ke)) return [{ x: ke.x, z: ke.z }];
    if (this.daerahBasi) this.tandaiDaerah();
    const awal = this.terdekatBebas(dari);
    const akhir = awal < 0 ? -1 : this.terdekatBebas(ke, this.daerah[awal]!);
    if (awal < 0 || akhir < 0) return [];
    const n = this.sisi;
    const { biaya, sebelum, sentuh, tutup } = this;
    const kini = ++this.pencarian;
    const ax = akhir % n;
    const az = (akhir / n) | 0;
    const taksir = (i: number) => {
      const dx = Math.abs((i % n) - ax);
      const dz = Math.abs(((i / n) | 0) - az);
      return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
    };
    const antre = new Tumpukan();
    biaya[awal] = 0;
    sebelum[awal] = -1;
    sentuh[awal] = kini;
    let periksa = 0;
    antre.masuk(awal, taksir(awal));
    while (antre.ada && periksa++ < MAKS_PERIKSA) {
      const i = antre.keluar();
      if (i === akhir) break;
      if (tutup[i] === kini) continue;
      tutup[i] = kini;
      const x = i % n;
      const z = (i / n) | 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          if (!this.bukaSel(x + dx, z + dz)) continue;
          if (dx && dz && !(this.bukaSel(x + dx, z) && this.bukaSel(x, z + dz))) continue;
          const j = i + dx + dz * n;
          const baru = biaya[i]! + (dx && dz ? 1.414 : 1);
          if (sentuh[j] !== kini || baru < biaya[j]!) {
            biaya[j] = baru;
            sebelum[j] = i;
            sentuh[j] = kini;
            antre.masuk(j, baru + taksir(j));
          }
        }
      }
    }
    if (sentuh[akhir] !== kini) return [];
    const jalur: Titik[] = [];
    for (let i = akhir; i !== -1 && i !== awal; i = sebelum[i]!) jalur.push(this.pusat(i));
    jalur.reverse();
    // Kalau tujuannya di balik pintu tertutup, jalurnya berhenti di titik terdekat yang bisa dicapai.
    if (akhir === this.indeks(ke)) jalur[Math.max(0, jalur.length - 1)] = { x: ke.x, z: ke.z };
    return this.luruskan(dari, jalur);
  }

  private luruskan(dari: Titik, jalur: Titik[]): Titik[] {
    const hasil: Titik[] = [];
    let sini = dari;
    let i = 0;
    while (i < jalur.length) {
      let jauh = i;
      for (let j = Math.min(jalur.length - 1, i + LIHAT_DEPAN); j > i; j--) {
        if (this.garisBebas(sini, jalur[j]!)) {
          jauh = j;
          break;
        }
      }
      sini = jalur[jauh]!;
      hasil.push(sini);
      i = jauh + 1;
    }
    return hasil;
  }

  private garisBebas(a: Titik, b: Titik): boolean {
    const langkah = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (SEL / 2));
    for (let i = 1; i <= langkah; i++) {
      const t = i / langkah;
      if (!this.bebas({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
    }
    return true;
  }

  private terdekatBebas(p: Titik, daerah = 0, jauh = daerah ? JAUH_TUJUAN : this.sisi): number {
    const n = this.sisi;
    const cx = Math.min(n - 1, Math.max(0, Math.round((p.x - this.asal) / SEL)));
    const cz = Math.min(n - 1, Math.max(0, Math.round((p.z - this.asal) / SEL)));
    for (let r = 0; r <= jauh; r++) {
      let terbaik = -1;
      let jarak = Infinity;
      for (let z = cz - r; z <= cz + r; z++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r || !this.bukaSel(x, z)) continue;
          if (daerah && this.daerah[x + z * n] !== daerah) continue;
          const q = this.pusat(x + z * n);
          const d = Math.hypot(q.x - p.x, q.z - p.z);
          if (d < jarak) {
            jarak = d;
            terbaik = x + z * n;
          }
        }
      }
      if (terbaik >= 0) return terbaik;
    }
    return -1;
  }

  private bukaSel(x: number, z: number): boolean {
    return x >= 0 && z >= 0 && x < this.sisi && z < this.sisi && !this.buntu[x + z * this.sisi];
  }

  private indeks(p: Titik): number {
    const x = Math.round((p.x - this.asal) / SEL);
    const z = Math.round((p.z - this.asal) / SEL);
    return x < 0 || z < 0 || x >= this.sisi || z >= this.sisi ? -1 : x + z * this.sisi;
  }

  private pusat(i: number): Titik {
    return { x: this.asal + (i % this.sisi) * SEL, z: this.asal + ((i / this.sisi) | 0) * SEL };
  }
}

/** Antrean prioritas biner berisi nomor sel. */
class Tumpukan {
  private readonly isi: { i: number; p: number }[] = [];

  get ada(): boolean {
    return this.isi.length > 0;
  }

  masuk(i: number, p: number): void {
    const t = this.isi;
    let k = t.push({ i, p }) - 1;
    while (k > 0) {
      const induk = (k - 1) >> 1;
      if (t[induk]!.p <= t[k]!.p) break;
      [t[induk], t[k]] = [t[k]!, t[induk]!];
      k = induk;
    }
  }

  keluar(): number {
    const t = this.isi;
    const puncak = t[0]!;
    const akhir = t.pop()!;
    if (t.length) {
      t[0] = akhir;
      let k = 0;
      for (;;) {
        const kiri = 2 * k + 1;
        if (kiri >= t.length) break;
        const anak = kiri + 1 < t.length && t[kiri + 1]!.p < t[kiri]!.p ? kiri + 1 : kiri;
        if (t[k]!.p <= t[anak]!.p) break;
        [t[anak], t[k]] = [t[k]!, t[anak]!];
        k = anak;
      }
    }
    return puncak.i;
  }
}
