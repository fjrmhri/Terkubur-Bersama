import { totalIsi } from '../../bersama/bangun';
import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import { adalahArmor } from '../../bersama/perlengkapan';
import type { JenisObjek } from '../../bersama/ruangan';
import { ID_CERITA, markasBaru, type Markas } from '../../bersama/simpanan';
import type { IdPotongan } from '../../data/markas';
import { PETA } from '../../data/lokasi';
import { RUANGAN_UJI } from '../../data/ruangan-uji';
import type { TingkatKutukan } from '../../data/kutukan';
import type { NomorWilayah } from '../../data/wilayah';
import type { Kejadian } from './kejadian';
import { Simulasi, type AksiTim } from './simulasi';

/** Tim di markas tanpa browser, untuk tes. Pemain bernomor sesuai urutan namanya, mulai dari 1. */
export class Markas3d {
  readonly sim = new Simulasi(RUANGAN_UJI, new Fisika(RUANGAN_UJI));
  kejadian: Kejadian[] = [];
  private nomor = 0;

  constructor(nama: string[], ubah: (m: Markas) => void = () => {}, readonly m = markasBaru()) {
    m.cerita = [...ID_CERITA];
    ubah(m);
    const { sim } = this;
    sim.idHost = 1;
    sim.namaPemain = (id) => nama[id - 1]!;
    nama.forEach((_, i) => sim.tambah(i + 1));
    sim.markas.buka(m, null);
  }

  jalan(detik: number, masukan: Record<number, Partial<Masukan>> = {}): void {
    for (let i = 0; i < Math.round(detik * 20); i++) {
      for (let k = 0; k < (i % 2 ? 1 : 2); k++) {
        this.nomor++;
        for (const id of this.sim.idPemain) this.sim.terima(id, [{ ...MASUKAN_DIAM, ...masukan[id], nomor: this.nomor }]);
      }
      this.sim.langkah();
      this.kejadian.push(...this.sim.ambilKejadian());
    }
  }

  ke(id: number, jenis: IdPotongan, dx = 0, dz = 1.9): void {
    const b = this.sim.markas.bangunan.cari(jenis)!;
    Object.assign(this.sim.pemain.get(id)!.gerak, { x: b.x + dx, y: 0, z: b.z + dz });
  }

  aksi(id: number, a: AksiTim): void {
    this.sim.aksi(id, a);
  }

  bangun(jenis: IdPotongan, x: number, z: number, isi = totalIsi(jenis)): number {
    const { bangunan } = this.sim.markas;
    const p = bangunan.pasang({ jenis, x, y: 0, z, putar: 0, isi });
    if (isi === totalIsi(jenis)) this.sim.fisika.aturPotongan(p.n, p);
    return p.n;
  }

  get kabar(): string {
    return this.kejadian.filter((k) => k.j === 'kabar').map((k) => k.teks).join('\n');
  }

  /** Berangkat dari Meja Peta, mengambil senjata, lalu membuka pintu Ruang Persenjataan. */
  berangkat(buka = true): void {
    const { sim } = this;
    for (const id of sim.idPemain) {
      this.ke(id, 'mejaPeta');
      if (id !== sim.idHost) this.aksi(id, { a: 'siap' });
    }
    // Seed ekspedisi diambil dari Math.random, jadi dikunci supaya tesnya selalu sama.
    const acak = Math.random;
    Math.random = () => 0.42;
    this.aksi(sim.idHost, { a: 'berangkat' });
    Math.random = acak;
    if (buka) this.bukaPintu();
  }

  bukaPintu(): void {
    const { sim } = this;
    for (const id of sim.idPemain) {
      if (sim.tumbang(sim.pemain.get(id)!)) continue;
      if (!sim.tim.pemain[id]!.senjata) this.dekatkan(id, 'meja');
      if (!sim.tim.pemain[id]!.senjata) this.aksi(id, { a: 'ambil', n: sim.tim.meja.find((b) => !adalahArmor(b))!.n });
      this.aksi(id, { a: 'pakai', id: this.dekatkan(id, 'pintu') });
    }
  }

  /** Memindahkan pemain ke dekat sebuah benda, dan mengembalikan nomor benda itu. */
  dekatkan(id: number, jenis: JenisObjek): number {
    const o = this.sim.ruangan.objek.find((b) => b.jenis === jenis)!;
    Object.assign(this.sim.pemain.get(id)!.gerak, { x: o.x, y: 0, z: o.z + (jenis === 'pintu' || jenis === 'gerbang' ? 1.5 : -1.5) });
    return o.id;
  }

  /** Menyelesaikan dungeon ini, lalu semua pemain memilih kartu pertama. */
  selesaikan(): void {
    const { sim } = this;
    sim.bersihkanMonster();
    // Gerbangnya terbuka di langkah berikutnya, setelah monsternya habis.
    this.jalan(0.05);
    const hidup = sim.berdiri.map((p) => p.id);
    let gerbang = 0;
    for (const id of hidup) gerbang = this.dekatkan(id, 'gerbang');
    this.aksi(hidup[0]!, { a: 'pakai', id: gerbang });
    for (const id of sim.idPemain) {
      const kartu = sim.tim.ekspedisi!.tawaran[id]?.find((k) => !Object.values(sim.tim.ekspedisi!.pilihan).includes(k));
      if (kartu) this.aksi(id, { a: 'kartu', id: kartu });
    }
    this.jalan(0.1);
  }

  lanjut(ke: number): void {
    for (const id of this.sim.idPemain) this.aksi(id, { a: 'suara', ke });
    this.jalan(0.1);
  }
}

/** Berangkat, lalu langsung ke lapis bos dengan pintu persenjataan terbuka dan semua pemain di arena. */
export function keBos(nama: string[], wilayah: NomorWilayah = 1, tamat: number = wilayah - 1, kutukan: TingkatKutukan = 0): Markas3d {
  const t = new Markas3d(nama, (m) => Object.assign(m, { tamat, wilayah }));
  Object.assign(t.sim.tim, { tujuan: wilayah, kutukan });
  t.berangkat(false);
  const lapis = wilayah === 5 ? PETA.lapisTakhta : PETA.lapis;
  Object.assign(t.sim.tim.ekspedisi!, { lapis: lapis + 1, jalur: Array(lapis + 1).fill(0) });
  (t.sim.ekspedisi as unknown as { masuk(): void }).masuk();
  t.bukaPintu();
  const pintu = t.sim.ruangan.objek.find((o) => o.kunci === 'penjaga')!;
  for (const p of t.sim.pemain.values()) Object.assign(p.gerak, { x: pintu.x, z: pintu.z + 1.5 });
  t.aksi(1, { a: 'pakai', id: pintu.id });
  const arena = t.sim.ruangan.bagian.find((b) => b.jenis === 'bos')!;
  for (const p of t.sim.pemain.values()) Object.assign(p.gerak, { x: arena.x + p.id - 1, z: arena.z });
  t.jalan(0.2);
  return t;
}

/** Semua pemain melewati cutscene yang sedang diputar. */
export function lewati(t: Markas3d): void {
  for (const id of t.sim.idPemain) t.aksi(id, { a: 'lewati' });
  t.jalan(0.1);
}
