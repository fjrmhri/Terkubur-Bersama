import { kocok } from '../../bersama/acak';
import { Monster } from '../../bersama/monster';
import { bawaanKosong, PULANG, type AkhirEkspedisi, type KeadaanEkspedisi } from '../../bersama/perlengkapan';
import { imbalanLokasi } from '../../bersama/peta';
import { diDalam, type Objek } from '../../bersama/ruangan';
import { bangunTempat, cabangBerikut, simpulKini } from '../../bersama/tempat';
import { isiArmor, isiMeja } from '../../bersama/tawaran';
import { kartuTersedia, tawarkanKartu } from '../../bersama/tawaran-kartu';
import { isiMonster } from '../../bersama/dungeon';
import { ANGKA_ANOMALI } from '../../data/anomali';
import { BAHAN, NAMA_BAHAN, type Hasil } from '../../data/bahan';
import { BEKAL_AWAL } from '../../data/bekal';
import { dataKartu, type IdKartu } from '../../data/kartu';
import { GELOMBANG, JATAH_MONSTER, LAMA_PANEN, PETA } from '../../data/lokasi';
import { dataSenjata } from '../../data/senjata';
import type { NomorWilayah } from '../../data/wilayah';
import type { PemainSimulasi, Simulasi } from './simulasi';

const JARAK_GERBANG = 8;
const JARAK_PINTU = 6;
const SELAMANYA = 99;

export const teksHasil = (hasil: Hasil): string => BAHAN.filter((b) => hasil[b]).map((b) => `+${hasil[b]} ${NAMA_BAHAN[b]}`).join(', ');

export function tambahHasil(ke: Hasil, dari: Hasil): void {
  for (const b of BAHAN) if (dari[b]) ke[b] = (ke[b] ?? 0) + dari[b]!;
}

/** Jalannya satu ekspedisi di host: pindah lokasi, pintu, peti, gelombang, kartu, dan pemungutan suara. */
export class PengaturEkspedisi {
  private sisaGelombang = GELOMBANG.jeda;
  private gelombangKe = 0;
  /** Pemain yang ikut berangkat, termasuk yang koneksinya masih menyusul. */
  private banyakPemain = 1;

  constructor(private readonly sim: Simulasi) {}

  private get tim() {
    return this.sim.tim;
  }

  private get e(): KeadaanEkspedisi | null {
    return this.tim.ekspedisi;
  }

  /** Monster diam sampai pintu Ruang Persenjataan terbuka. */
  get tertidur(): boolean {
    const p = this.pintuUtama;
    return !!p && !!this.tim.objek[p.id];
  }

  private get pintuUtama(): Objek | undefined {
    return this.sim.ruangan.objek.find((o) => o.jenis === 'pintu' && o.bagian === 0 && this.sim.ruangan.bagian.length > 0);
  }

  /** Pintu ruangan terakhir di dungeon elite dan arena bos. */
  private get pintuElite(): Objek | undefined {
    return this.sim.ruangan.objek.find((o) => o.jenis === 'pintu' && o.bagian > 0);
  }

  mulai(wilayah: NomorWilayah, seed: number, banyakPemain: number): void {
    this.banyakPemain = banyakPemain;
    for (const b of Object.values(this.tim.pemain)) {
      Object.assign(b, bawaanKosong());
      BEKAL_AWAL.forEach((id, i) => (b.bekal[i] = id));
    }
    this.tim.ekspedisi = {
      wilayah, seed, lapis: 1, jalur: [0], hasil: {}, xp: 0, jiwa: 0, anomali: [], berkatBulan: false, gabungan: [], kartuTim: [], tawaran: {}, pilihan: {}, suara: {}, batas: 0, akhir: null,
    };
    this.masuk();
  }

  /** Pindah ke lokasi yang sudah ditulis di `jalur`. */
  private masuk(): void {
    const simpul = simpulKini(this.tim)!;
    const e = this.e!;
    Object.assign(this.tim, { babak: 'dungeon', siap: [], objek: {}, tempat: { ke: this.tim.tempat.ke + 1, jenis: 'dungeon' } });
    Object.assign(e, { tawaran: {}, pilihan: {}, suara: {}, berkatBulan: e.anomali.includes('bulanDarah'), anomali: simpul.anomali });
    for (const b of Object.values(this.tim.pemain)) b.penangkal = [];
    const banyak = Math.max(this.banyakPemain, this.sim.pemain.size);
    const senjata = isiMeja(this.sim.acak, simpul, e.wilayah, banyak + 2, this.tim.nomorBarang, e.berkatBulan ? ANGKA_ANOMALI.bulanDarah.peluangRarity : 0);
    const armor = simpul.armor ? isiArmor(this.sim.acak, simpul, e.wilayah, banyak, this.tim.nomorBarang + senjata.length) : [];
    this.tim.meja = [...senjata, ...armor];
    this.tim.nomorBarang += this.tim.meja.length;
    this.banyakPemain = 1;
    this.sisaGelombang = GELOMBANG.jeda;
    this.gelombangKe = 0;
    const ruangan = bangunTempat(this.tim);
    for (const o of ruangan.objek) if (o.jenis === 'pintu') this.tim.objek[o.id] = 1;
    this.sim.pindah(ruangan);
  }

  langkah(dt: number): void {
    const e = this.e;
    if (!e) return;
    if (this.tim.babak === 'dungeon') {
      if (this.tertidur) return;
      this.jagaPintuElite();
      if (simpulKini(this.tim)?.jenis === 'panen') this.jalankanGelombang(dt);
    } else if (this.tim.babak === 'kartu') this.periksaKartu(this.sim.waktu >= e.batas);
    else if (this.tim.babak === 'peta') this.periksaSuara(this.sim.waktu >= e.batas);
  }

  /** Pemain menekan E di dekat sebuah benda. */
  pakai(p: PemainSimulasi, o: Objek): void {
    if (this.tim.babak !== 'dungeon' || !this.e) return;
    const sudah = !!this.tim.objek[o.id];
    if (o.jenis === 'pintu' && sudah) {
      if (o.bagian === 0) this.nyatakanSiap(p);
      else this.bukaPintuElite(o);
    } else if (o.jenis === 'peti' && !sudah && this.penjaga(o.bagian) === 0) this.ambil(o);
    else if (o.jenis === 'sumber' && !sudah) p.kerja = { id: o.id, sisa: LAMA_PANEN, lama: LAMA_PANEN };
    else if (o.jenis === 'altar' && !sudah) {
      this.tim.objek[o.id] = 1;
      for (const t of this.sim.berdiri) this.sim.tempur.sembuhkan(t, t.sifat.nyawaMaks);
      this.sim.catat({ j: 'kabar', teks: 'Nyawa seluruh tim pulih.' });
      this.berubah();
    } else if (o.jenis === 'gerbang') this.keluar(o);
  }

  /** Memanen selesai. */
  selesaiKerja(id: number): void {
    const o = this.sim.ruangan.objek.find((b) => b.id === id);
    if (o && !this.tim.objek[id]) this.ambil(o);
  }

  pilihKartu(id: number, kartu: IdKartu): void {
    const e = this.e;
    if (!e || this.tim.babak !== 'kartu' || e.pilihan[id] || !kartuTersedia(e, id).includes(kartu)) return;
    e.pilihan[id] = kartu;
    const data = dataKartu(kartu);
    if (!data.tim) this.tim.pemain[id]?.kartu.push(kartu);
    else e.kartuTim.push({ id: kartu, sampai: data.sekali ? e.lapis + 1 : SELAMANYA, oleh: id });
    this.berubah();
    this.sim.hitungSemua();
  }

  pilihCabang(id: number, ke: number): void {
    const e = this.e;
    if (!e || this.tim.babak !== 'peta' || !this.tim.pemain[id]) return;
    if (ke !== PULANG && !cabangBerikut(this.tim).some((s) => s.nomor === ke)) return;
    e.suara[id] = ke;
    this.berubah();
  }

  penjaga(bagian: number): number {
    let n = 0;
    for (const m of this.sim.monster.values()) if (m.bagian === bagian) n++;
    return n;
  }

  private semuaPenjagaDi(bagian: number): boolean {
    const b = this.sim.ruangan.bagian[bagian]!;
    return [...this.sim.monster.values()].every((m) => m.bagian !== bagian || diDalam(b, m));
  }

  private berubah(): void {
    this.tim.versi++;
  }

  private nyatakanSiap(p: PemainSimulasi): void {
    const { siap, pemain } = this.tim;
    if (siap.includes(p.id)) this.tim.siap = siap.filter((i) => i !== p.id);
    // Di dungeon pertama, semua pemain wajib memilih senjata.
    else if (pemain[p.id]?.senjata) siap.push(p.id);
    this.berubah();
    this.periksaSiap();
  }

  /** Dipanggil juga saat ada pemain yang pergi. */
  periksaSiap(): void {
    const { siap, pemain } = this.tim;
    if (!this.e || !this.tertidur || !Object.keys(pemain).length || !Object.keys(pemain).every((i) => siap.includes(Number(i)))) return;
    this.aturPintu(this.pintuUtama!, false);
    this.sim.catat({ j: 'kabar', teks: 'Pintu terbuka.' });
  }

  private aturPintu(o: Objek, tertutup: boolean): void {
    if (!!this.tim.objek[o.id] === tertutup) return;
    if (tertutup) this.tim.objek[o.id] = 1;
    else delete this.tim.objek[o.id];
    this.berubah();
    this.sim.perbaruiPintu();
  }

  private semuaDekat(o: Objek, jarak: number): boolean {
    return this.sim.berdiri.every((p) => Math.hypot(p.gerak.x - o.x, p.gerak.z - o.z) <= jarak);
  }

  private bukaPintuElite(o: Objek): void {
    if (this.penjaga(o.bagian) > 0 && !this.semuaDekat(o, JARAK_PINTU)) return;
    this.aturPintu(o, false);
  }

  /** Pintu tertutup di belakang tim, lalu terbuka lagi setelah penjaganya mati. */
  private jagaPintuElite(): void {
    const o = this.pintuElite;
    if (!o) return;
    const b = this.sim.ruangan.bagian[o.bagian]!;
    const tertutup = !!this.tim.objek[o.id];
    if (this.penjaga(o.bagian) === 0) this.aturPintu(o, false);
    else if (!tertutup && this.sim.berdiri.length && this.sim.berdiri.every((p) => diDalam(b, p.gerak, -1.2)) && this.semuaPenjagaDi(o.bagian)) {
      this.aturPintu(o, true);
      this.sim.catat({ j: 'kabar', teks: 'Pintu tertutup. Kalahkan penjaganya.' });
    }
  }

  private ambil(o: Objek): void {
    this.tim.objek[o.id] = 1;
    tambahHasil(this.e!.hasil, o.isi ?? {});
    this.sim.catat({ j: 'kabar', teks: teksHasil(o.isi ?? {}) });
    this.berubah();
  }

  private jalankanGelombang(dt: number): void {
    this.sisaGelombang -= dt;
    if (this.sisaGelombang > 0) return;
    this.sisaGelombang = GELOMBANG.jeda;
    const { sim } = this;
    const titik = sim.ruangan.bagian
      .flatMap((b, i) => b.jaga.map((t) => ({ ...t, bagian: i })))
      .filter((t) => sim.berdiri.every((p) => Math.hypot(p.gerak.x - t.x, p.gerak.z - t.z) >= GELOMBANG.jarakMin));
    if (!titik.length) return;
    const dekat = kocok(sim.acak, titik).slice(0, 3);
    const jenis = isiMonster(sim.acak, this.e!.wilayah, GELOMBANG.awal + GELOMBANG.tambahan * this.gelombangKe++, 0);
    jenis.forEach((j, i) => {
      if (sim.monster.size >= JATAH_MONSTER.maksHidup) return;
      const t = dekat[i % dekat.length]!;
      const m = new Monster(sim.nomorMonster(), j, [{ x: t.x + Math.cos(i) * 0.7, z: t.z + Math.sin(i) * 0.7 }], sim.pengaliNyawa);
      m.bagian = t.bagian;
      sim.monster.set(m.id, m);
      const tujuan = sim.berdiri[i % Math.max(1, sim.berdiri.length)];
      if (tujuan) m.datangi(tujuan.gerak);
    });
    sim.catat({ j: 'kabar', teks: 'Gelombang monster datang.' });
  }

  private keluar(o: Objek): void {
    if (!this.semuaDekat(o, JARAK_GERBANG)) return;
    const jenis = simpulKini(this.tim)!.jenis;
    if ((jenis === 'elite' || jenis === 'bos') && this.penjaga(o.bagian) > 0) return;
    const e = this.e!;
    const { xp, jiwa } = imbalanLokasi(jenis, e.wilayah);
    e.xp += xp;
    e.jiwa += jiwa;
    this.sim.bersihkanMonster();
    if (e.lapis >= this.lapisAkhir) this.akhiri('tamat');
    else this.bagikanKartu();
  }

  private get lapisAkhir(): number {
    return this.e!.wilayah === 5 ? PETA.lapisTakhta : PETA.lapis;
  }

  private bagikanKartu(): void {
    const e = this.e!;
    const dipilih = e.kartuTim.map((k) => k.id);
    this.tim.babak = 'kartu';
    e.pilihan = {};
    e.tawaran = {};
    for (const [id, b] of Object.entries(this.tim.pemain)) {
      const jenis = b.senjata ? dataSenjata(b.senjata.id).jenis : null;
      e.tawaran[Number(id)] = tawarkanKartu(this.sim.acak, jenis, b.kartu, dipilih);
    }
    this.aturBatas();
  }

  private aturBatas(): void {
    this.e!.batas = this.sim.waktu + PETA.batasPilih * 1000;
    this.berubah();
  }

  private periksaKartu(habis: boolean): void {
    const e = this.e!;
    const sisa = Object.keys(this.tim.pemain).map(Number).filter((id) => !e.pilihan[id] && kartuTersedia(e, id).length);
    if (sisa.length && !habis) return;
    for (const id of sisa) this.pilihKartu(id, kartuTersedia(e, id)[0]!);
    this.tim.babak = 'peta';
    e.suara = {};
    this.aturBatas();
  }

  private periksaSuara(habis: boolean): void {
    const e = this.e!;
    const hadir = Object.keys(this.tim.pemain).map(Number);
    const masuk = hadir.filter((id) => e.suara[id] !== undefined).map((id) => e.suara[id]!);
    if (!hadir.length || (masuk.length < hadir.length && !habis)) return;
    const pilihan = masuk.length ? hitungSuara(masuk, this.sim.acak) : cabangBerikut(this.tim)[0]!.nomor;
    if (pilihan === PULANG) return this.akhiri('pulang');
    e.jalur.push(pilihan);
    e.lapis++;
    this.masuk();
  }

  private akhiri(akhir: AkhirEkspedisi): void {
    this.tim.babak = 'hasil';
    this.e!.akhir = akhir;
    this.berubah();
  }
}

/** Suara terbanyak menang. Kalau seri, dipilih acak di antara yang seri. */
export function hitungSuara(suara: readonly number[], acak: () => number): number {
  const jumlah = new Map<number, number>();
  for (const s of suara) jumlah.set(s, (jumlah.get(s) ?? 0) + 1);
  const terbanyak = Math.max(...jumlah.values());
  const seri = [...jumlah].filter(([, n]) => n === terbanyak).map(([s]) => s).sort((a, b) => a - b);
  return seri[Math.min(seri.length - 1, Math.floor(acak() * seri.length))]!;
}
