import { ambilAcak, kocok } from '../../bersama/acak';
import { keadaanAwal } from '../../bersama/gerak';
import { Monster } from '../../bersama/monster';
import { adalahArmor, adalahHantu, bawaanKosong, ekspedisiBaru, PULANG, type Absen, type AkhirEkspedisi, type Bawaan, type KeadaanEkspedisi } from '../../bersama/perlengkapan';
import { imbalanLokasi } from '../../bersama/peta';
import { diDalam, type Objek } from '../../bersama/ruangan';
import { wilayahTertinggi } from '../../bersama/dungeon';
import { bisaDikutuk, denganPengumpul, levelAnggota, slotBekal, terimaPulang, type Perjalanan } from '../../bersama/simpanan';
import { bangunTempat, cabangBerikut, petaTim, simpulKini } from '../../bersama/tempat';
import { tambahTingkah } from '../../bersama/tingkah';
import { isiArmor, isiMeja, senjataPinjaman } from '../../bersama/tawaran';
import { kartuTersedia, tawarkanKartu } from '../../bersama/tawaran-kartu';
import { isiMonster } from '../../bersama/dungeon';
import { ANGKA_ANOMALI, type IdAnomali } from '../../data/anomali';
import { BAHAN, NAMA_BAHAN, type Hasil } from '../../data/bahan';
import { dataBekal, PENGALI_PEDAGANG, type IdBekal } from '../../data/bekal';
import { dataKartu, type IdKartu } from '../../data/kartu';
import { HANTU, KARAKTER } from '../../data/karakter';
import { GELOMBANG, JATAH_MONSTER, LAMA_PANEN, PENJAGA_AKHIR, PETA } from '../../data/lokasi';
import { dataSenjata } from '../../data/senjata';
import type { Tingkah } from '../../data/tingkah';
import type { NomorWilayah } from '../../data/wilayah';
import { ringkasEkspedisi, type Lanjutan } from '../../bersama/lanjutan';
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
  /** Lama tidak ada lagi pemain yang hidup, dalam detik. */
  private lamaKalah = 0;
  /** Lama tidak ada monster yang memburu pemain, dalam detik. */
  private sejakDilihat = 0;
  /** Ruangan yang monsternya masih banyak pada pemeriksaan terakhir. */
  private ramai = new Set<number>();
  /** Pemain yang ikut berangkat, termasuk yang koneksinya masih menyusul. */
  private banyakPemain = 1;
  private anomaliLalu: IdAnomali[] = [];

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
    return this.sim.ruangan.objek.find((o) => o.kunci === 'siap');
  }

  /** Pintu ruangan terakhir di dungeon elite dan arena bos. */
  private get pintuElite(): Objek | undefined {
    return this.sim.ruangan.objek.find((o) => o.kunci === 'penjaga');
  }

  mulai(wilayah: NomorWilayah, seed: number, banyakPemain: number): void {
    this.banyakPemain = banyakPemain;
    const { markas } = this.tim;
    // Bekal yang disiapkan di Meja Peta ikut berangkat.
    for (const b of Object.values(this.tim.pemain)) Object.assign(b, { senjata: null, armor: null, kartu: [], pilihTanda: null, penangkal: [], hantu: false, terlambat: false, lelah: 0 });
    const kutukan = markas && bisaDikutuk(markas) ? this.tim.kutukan : 0;
    this.tim.ekspedisi = ekspedisiBaru(wilayah, seed, { ulang: !!markas && markas.tamat >= wilayah, kutukan, makan: markas?.makan ?? 0, lempar: markas?.upgrade.lemparUlang ?? 0 });
    if (markas) {
      markas.makan = 0;
      this.selamatkan();
    }
    this.masuk();
    this.sim.adegan.putarSekali('wilayah', `wilayah${wilayah}`, wilayah);
  }

  /** Petanya masih mengenali tempat terakhir ekspedisi itu. */
  bisaDilanjutkan({ ekspedisi }: Lanjutan): boolean {
    const peta = petaTim({ ...this.tim, ekspedisi })!;
    return ekspedisi.jalur.every((n, i) => !!peta.lapis[i]?.[n]);
  }

  /** Meneruskan ekspedisi yang ditinggalkan, dari awal dungeon terakhirnya atau dari pemilihan kartunya. */
  lanjutkan(asal: Lanjutan): void {
    const { tim, sim } = this;
    const l = structuredClone(asal);
    const slot = slotBekal(tim.markas);
    const utuh = (b: Bawaan): Bawaan => ({ ...b, bekal: [...b.bekal, ...bawaanKosong('', slot).bekal].slice(0, Math.max(slot, b.bekal.length)) });
    const e = (tim.ekspedisi = l.ekspedisi);
    const nyawa = new Map<number, number | null>();
    // Kartu tim menunjuk ke nomor pemain di sesi lama, jadi semuanya dipindah sekaligus.
    const nomor = new Map<number, number>();
    for (const [id, b] of Object.entries(tim.pemain)) {
      const ke = l.pemain.findIndex((p) => p.bawaan.nama === b.nama);
      const [lama] = ke < 0 ? [] : l.pemain.splice(ke, 1);
      sim.markas.kembalikanBekal(b.bekal);
      tim.pemain[Number(id)] = lama ? utuh(lama.bawaan) : bawaanKosong(b.nama, slot);
      if (!lama) continue;
      nomor.set(lama.id, Number(id));
      nyawa.set(Number(id), lama.nyawa);
    }
    l.pemain.forEach((p, i) => {
      nomor.set(p.id, -1 - i);
      e.absen[p.bawaan.nama] = { id: -1 - i, bawaan: utuh(p.bawaan), nyawa: p.nyawa || null, posisi: { x: 0, y: 0, z: 0 }, ke: tim.tempat.ke + 1 };
    });
    for (const k of e.kartuTim) k.oleh = nomor.get(k.oleh) ?? k.oleh;
    this.banyakPemain = Object.keys(tim.pemain).length + l.pemain.length;
    this.masuk(l);
    // Yang belum masuk nanti muncul di Ruang Persenjataan.
    const muncul = sim.ruangan.munculPemain[0]!;
    for (const a of Object.values(e.absen)) a.posisi = { x: muncul.x, y: 0, z: muncul.z };
    for (const p of sim.pemain.values()) p.nyawa = Math.min(nyawa.get(p.id) || p.sifat.nyawaMaks, p.sifat.nyawaMaks);
    if (l.selesai) {
      sim.bersihkanMonster();
      this.bagikanKartu();
    }
    this.catatLanjutan(l.selesai);
    this.berubah();
  }

  /** Pindah ke lokasi yang sudah ditulis di `jalur`. `lama` diisi saat meneruskan ekspedisi yang ditinggalkan. */
  private masuk(lama: Lanjutan | null = null): void {
    const simpul = simpulKini(this.tim)!;
    const e = this.e!;
    this.kumpulkanTingkah();
    Object.assign(this.tim, { babak: 'dungeon', siap: [], objek: {}, tempat: { ke: this.tim.tempat.ke + 1, jenis: 'dungeon' } });
    Object.assign(e, { tawaran: {}, pilihan: {}, suara: {}, berkatBulan: lama ? e.berkatBulan : e.anomali.includes('bulanDarah'), anomali: simpul.anomali });
    if (!lama) for (const b of Object.values(this.tim.pemain)) Object.assign(b, { penangkal: [], terlambat: false });
    const banyak = Math.max(this.banyakPemain, this.sim.pemain.size);
    // Isi meja lama dipakai lagi, kecuali tidak cukup untuk teman yang baru ikut.
    const tanganKosong = Object.values(this.tim.pemain).filter((b) => !b.senjata).length;
    if (lama && lama.meja.filter((b) => !adalahArmor(b)).length >= (simpul.senjata.length ? tanganKosong : 0)) Object.assign(this.tim, { meja: lama.meja, nomorBarang: lama.nomorBarang });
    else {
      if (lama) this.tim.nomorBarang = lama.nomorBarang;
      this.isiMeja(banyak + 2 + (this.tim.markas?.upgrade.mataPandaiBesi ?? 0), simpul.armor ? banyak : 0);
    }
    this.banyakPemain = 1;
    this.sisaGelombang = GELOMBANG.jeda;
    this.anomaliLalu = [];
    e.gelombang = 0;
    this.lamaKalah = 0;
    const ruangan = bangunTempat(this.tim);
    // Gerbang keluar ikut terkunci kalau ruangannya dijaga.
    for (const o of ruangan.objek) if (o.jenis === 'pintu' || (o.jenis === 'gerbang' && ruangan.penghuni.some((p) => p.bagian === o.bagian))) this.tim.objek[o.id] = 1;
    this.sejakDilihat = 0;
    this.ramai.clear();
    this.sim.pindah(ruangan);
    for (const id of Object.keys(this.tim.pemain)) this.pinjami(Number(id));
    if (lama) return;
    this.catatLanjutan(false);
    this.sim.markas.titikSimpan = true;
  }

  private kumpulkanTingkah(): void {
    for (const [nama, isi] of Object.entries(this.sim.ambilTingkah())) for (const [jenis, n] of Object.entries(isi)) tambahTingkah(this.e!.tingkah, nama, jenis as Tingkah, Math.round(n));
  }

  private isiMeja(banyakSenjata: number, banyakArmor: number): void {
    const simpul = simpulKini(this.tim)!;
    const e = this.e!;
    const { acak } = this.sim;
    const arsip = this.tim.markas?.arsip;
    const senjata = isiMeja(acak, simpul, e.wilayah, banyakSenjata, this.tim.nomorBarang, e.berkatBulan ? ANGKA_ANOMALI.bulanDarah.peluangRarity : 0, arsip);
    // Tanpa meja senjata, armornya menyesuaikan senjata yang sedang dipegang tim.
    const dipegang = this.semuaBawaan.flatMap((b) => (b.senjata ? [dataSenjata(b.senjata.id).jenis] : []));
    const armor = isiArmor(acak, simpul.senjata.length ? simpul : { senjata: dipegang }, e.wilayah, banyakArmor, this.tim.nomorBarang + senjata.length, arsip);
    this.tim.meja = [...senjata, ...armor];
    this.tim.nomorBarang += this.tim.meja.length;
  }

  /** Di dungeon tanpa meja senjata, pemain yang belum punya senjata mendapat pinjaman. */
  private pinjami(id: number): void {
    const b = this.tim.pemain[id];
    if (!b || b.senjata || simpulKini(this.tim)?.senjata.length) return;
    b.senjata = senjataPinjaman(this.sim.acak, this.e!.wilayah, this.tim.nomorBarang++);
    this.sim.kabari(id, `Kamu meminjam ${dataSenjata(b.senjata.id).nama}.`);
    this.sim.hitungSemua();
    this.berubah();
  }

  /** Mengganti semua barang yang masih ada di meja. Yang sudah dipegang pemain tidak berubah. */
  lemparUlang(p: PemainSimulasi): void {
    const e = this.e;
    const meja = this.sim.ruangan.objek.find((o) => o.jenis === 'meja');
    if (!e || e.lempar < 1 || this.tim.babak !== 'dungeon' || !this.tertidur || !meja || !this.sim.dekat(p, meja) || !this.tim.meja.length) return;
    e.lempar--;
    const armor = this.tim.meja.filter(adalahArmor).length;
    this.isiMeja(this.tim.meja.length - armor, armor);
    this.sim.catat({ j: 'kabar', teks: 'Isi meja diacak ulang.' });
    this.berubah();
  }

  /** Membeli bekal di Pedagang dengan bahan yang terkumpul di ekspedisi ini. */
  beli(p: PemainSimulasi, id: IdBekal): void {
    const e = this.e;
    const o = this.sim.ruangan.objek.find((b) => b.jenis === 'pedagang');
    const b = this.tim.pemain[p.id]!;
    const kosong = b.bekal.indexOf(null);
    if (!e || this.tim.babak !== 'dungeon' || !o || !this.sim.dekat(p, o) || kosong < 0) return;
    const harga = hargaPedagang(id);
    if (!BAHAN.every((n) => (e.hasil[n] ?? 0) >= (harga[n] ?? 0))) return;
    for (const n of BAHAN) if (harga[n]) e.hasil[n]! -= harga[n]!;
    b.bekal[kosong] = id;
    this.berubah();
  }

  langkah(dt: number): void {
    const e = this.e;
    if (!e) return;
    if (this.tim.babak === 'dungeon') {
      if (this.periksaKalah(dt) || this.tertidur) return;
      this.jagaPintuElite();
      this.jagaRuangan(dt);
      if (simpulKini(this.tim)?.jenis === 'panen') this.jalankanGelombang(dt);
    } else if (this.tim.babak === 'kartu') this.periksaKartu(this.sim.waktu >= e.batas);
    else if (this.tim.babak === 'peta') this.periksaSuara(this.sim.waktu >= e.batas);
  }

  /** Pemain menekan E di dekat sebuah benda. */
  pakai(p: PemainSimulasi, o: Objek): void {
    if (this.tim.babak !== 'dungeon' || !this.e) return;
    const sudah = !!this.tim.objek[o.id];
    if (o.jenis === 'pintu' && sudah) {
      if (o.kunci === 'siap') this.nyatakanSiap(p);
      else if (o.kunci === 'penjaga') this.bukaPintuElite(o);
    } else if (o.jenis === 'peti' && !sudah && this.penjaga(o.bagian) === 0) this.ambil(o);
    else if (o.jenis === 'sumber' && !sudah) p.kerja = { id: o.id, sisa: LAMA_PANEN, lama: LAMA_PANEN };
    else if (o.jenis === 'altar' && !sudah) {
      this.tim.objek[o.id] = 1;
      for (const t of this.sim.berdiri) this.sim.tempur.sembuhkan(t, t.sifat.nyawaMaks);
      this.sim.catat({ j: 'kabar', teks: 'Nyawa seluruh tim pulih.' });
      for (const t of this.sim.pemain.values()) {
        const b = this.tim.pemain[t.id]!;
        if (!b.hantu) continue;
        b.hantu = false;
        this.sim.hidupkan(t, p.gerak, HANTU.nyawaBangkit);
      }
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
    const wajib = Object.keys(pemain).map(Number).filter((i) => !adalahHantu(pemain[i]));
    if (!this.e || !this.tertidur || !wajib.length || !wajib.every((i) => siap.includes(i))) return;
    this.aturPintu(this.pintuUtama!, false);
    this.sim.markas.catatPerlengkapan();
    this.catatLanjutan(false);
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
    if (this.penjaga(o.bagian - 1) > 0) return;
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
      if (this.sim.bos.bos) {
        this.sim.bos.bangunkan();
        this.sim.adegan.putar('bos', this.e!.wilayah);
      } else this.sim.catat({ j: 'kabar', teks: 'Pintu tertutup. Kalahkan penjaganya.' });
    }
  }

  /** Membuka jalan dari setiap ruangan yang monsternya sudah habis. Sekali terbuka, jalannya tidak menutup lagi. */
  private jagaRuangan(dt: number): void {
    let terkunci = false;
    for (const o of this.sim.ruangan.objek) {
      if ((o.kunci !== 'bersih' && o.jenis !== 'gerbang') || !this.tim.objek[o.id]) continue;
      const sisa = this.penjaga(o.bagian);
      if (sisa > 0) {
        terkunci = true;
        if (sisa > PENJAGA_AKHIR.banyak) this.ramai.add(o.bagian);
        else if (this.ramai.delete(o.bagian)) this.sim.catat({ j: 'kabar', teks: `Tersisa ${sisa} monster di ruangan ini.` });
        continue;
      }
      this.aturPintu(o, false);
      this.sim.catat({ j: 'kabar', teks: o.jenis === 'gerbang' ? 'Gerbang keluar terbuka.' : 'Ruangan bersih. Pintu terbuka.' });
    }
    if (terkunci) this.panggilSisa(dt);
  }

  /**
   * Setelah lama tidak ada yang memburu, monster yang tersisa mendatangi pemain. Yang terkubur dan berwujud asap
   * selalu ikut, karena tidak bisa dicari dengan mata. Tanpa ini tim bisa terjebak di ruangan yang terkunci.
   */
  private panggilSisa(dt: number): void {
    const { sim } = this;
    this.sejakDilihat += dt;
    if ([...sim.monster.values()].some((m) => m.sadar)) this.sejakDilihat = 0;
    if (this.sejakDilihat < PENJAGA_AKHIR.jeda) return;
    this.sejakDilihat = 0;
    const dekat = (m: Monster) => [...sim.berdiri].sort((a, b) => Math.hypot(a.gerak.x - m.x, a.gerak.z - m.z) - Math.hypot(b.gerak.x - m.x, b.gerak.z - m.z))[0];
    const sisa = [...sim.monster.values()].filter((m) => !m.tidur && !!dekat(m) && sim.terhubung(m, dekat(m)!.gerak));
    const terlihat = sisa.filter((m) => !m.terkubur);
    for (const m of sisa) if (m.terkubur || terlihat.length <= PENJAGA_AKHIR.banyak) m.datangi(dekat(m)!.gerak);
  }

  private ambil(o: Objek): void {
    this.tim.objek[o.id] = 1;
    tambahHasil(this.e!.hasil, o.isi ?? {});
    this.sim.catat({ j: 'kabar', teks: teksHasil(o.isi ?? {}) });
    this.berubah();
  }

  /** Hasil bos masuk ke kantong tim begitu ia mati. */
  terimaDariBos(): void {
    const s = this.e && simpulKini(this.tim);
    if (!s?.bos) return;
    tambahHasil(this.e!.hasil, s.hasil);
    this.sim.catat({ j: 'kabar', teks: teksHasil(s.hasil) });
    this.berubah();
  }

  /** Anomali arena diganti di tengah pertarungan. Yang sudah pernah muncul tidak diulang. */
  gantiAnomali(calon: readonly IdAnomali[]): void {
    const e = this.e;
    if (!e) return;
    this.anomaliLalu.push(...e.anomali);
    const baru = calon.filter((a) => !this.anomaliLalu.includes(a));
    const id = ambilAcak(this.sim.acak, baru.length ? baru : calon);
    e.anomali = [id];
    this.sim.hitungSemua();
    this.sim.catat({ j: 'anomali', anomali: id });
    this.berubah();
  }

  private jalankanGelombang(dt: number): void {
    this.sisaGelombang -= dt;
    if (this.sisaGelombang > 0) return;
    this.sisaGelombang = GELOMBANG.jeda;
    const { sim } = this;
    const titik = sim.ruangan.bagian
      .flatMap((b, i) => b.jaga.map((t) => ({ ...t, bagian: i })))
      .filter((t) => sim.berdiri.every((p) => Math.hypot(p.gerak.x - t.x, p.gerak.z - t.z) >= GELOMBANG.jarakMin) && sim.berdiri.some((p) => sim.terhubung(t, p.gerak)));
    if (!titik.length) return;
    const dekat = kocok(sim.acak, titik).slice(0, 3);
    const jenis = isiMonster(sim.acak, this.e!.wilayah, GELOMBANG.awal + GELOMBANG.tambahan * this.e!.gelombang++, 0);
    jenis.forEach((j, i) => {
      if (sim.monster.size >= JATAH_MONSTER.maksHidup) return;
      const t = dekat[i % dekat.length]!;
      const m = new Monster(sim.nomorMonster(), j, [{ x: t.x + Math.cos(i) * 0.7, z: t.z + Math.sin(i) * 0.7 }], sim.pengaliNyawa);
      m.bagian = t.bagian;
      sim.monster.set(m.id, m);
      const tujuan = sim.berdiri[i % Math.max(1, sim.berdiri.length)];
      if (tujuan) m.datangi(tujuan.gerak);
    });
    sim.catat({ j: 'kabar', teks: 'Gelombang monster datang.', bunyi: 'gelombang' });
  }

  private keluar(o: Objek): void {
    if (!this.semuaDekat(o, JARAK_GERBANG)) return;
    const jenis = simpulKini(this.tim)!.jenis;
    if (this.tim.objek[o.id]) return;
    const e = this.e!;
    const { xp, jiwa } = imbalanLokasi(jenis, e.wilayah);
    e.xp += xp;
    e.jiwa += jiwa;
    this.sim.bersihkanMonster();
    if (jenis === 'bos') return this.akhiri('tamat');
    for (const b of Object.values(this.tim.pemain)) if (!adalahHantu(b)) b.lelah += KARAKTER.lelahPerDungeon;
    this.selamatkan();
    this.catatLanjutan(true);
    this.bagikanKartu();
  }

  /** Yang dibawa pulang kalau ekspedisi berakhir sekarang. */
  private perjalanan(): Perjalanan {
    const { hasil, xp, jiwa } = this.e!;
    const semua = this.semuaBawaan;
    return {
      hasil: denganPengumpul(this.tim.markas, hasil), xp, jiwa,
      anggota: [...new Set(semua.map((b) => b.nama).filter(Boolean))],
      bekal: semua.flatMap((b) => b.bekal).filter((b) => b !== null),
    };
  }

  /** Bawaan semua yang berangkat, termasuk yang sedang terputus. */
  private get semuaBawaan(): Bawaan[] {
    return [...Object.values(this.tim.pemain), ...Object.values(this.e!.absen).map((a) => a.bawaan)];
  }

  /** Menyimpan yang boleh dibawa pulang kalau room terputus sebelum ekspedisi selesai. */
  private selamatkan(): void {
    if (!this.tim.markas) return;
    this.tim.markas.perjalanan = this.perjalanan();
    this.sim.markas.tandai(true);
  }

  /** Titik simpan ekspedisi: di awal setiap dungeon, setelah pintunya dibuka, dan setelah dungeonnya selesai. */
  private catatLanjutan(selesai: boolean): void {
    const { markas, pemain, meja, nomorBarang } = this.tim;
    if (!markas) return;
    const e = this.e!;
    markas.lanjutan = structuredClone({
      selesai, ekspedisi: ringkasEkspedisi(e), meja: selesai ? [] : meja, nomorBarang,
      pemain: [
        ...Object.entries(pemain).map(([id, bawaan]) => ({ id: Number(id), nyawa: this.sim.pemain.get(Number(id))?.nyawa ?? null, bawaan })),
        ...Object.values(e.absen).map(({ id, nyawa, bawaan }) => ({ id, nyawa, bawaan })),
      ],
    });
    this.sim.markas.tandai(true);
  }

  private get diDungeon(): boolean {
    return !!this.e && this.tim.tempat.jenis === 'dungeon' && this.tim.babak !== 'hasil';
  }

  /** Mengembalikan false kalau pemain solo masih bisa bangkit sendiri, atau kalau tidak sedang di dungeon. */
  jadiHantu(p: PemainSimulasi): boolean {
    const { pemain } = this.tim;
    if (!this.diDungeon) return false;
    const e = this.e!;
    this.berubah();
    if (Object.values(pemain).filter((b) => !b.terlambat).length === 1 && e.bangkit > 0) {
      e.bangkit--;
      return false;
    }
    pemain[p.id]!.hantu = true;
    this.tim.siap = this.tim.siap.filter((i) => i !== p.id);
    return true;
  }

  /** Ekspedisi berakhir setelah tidak ada yang hidup. Pemain terputus yang masih hidup ditunggu sebentar. */
  private periksaKalah(dt: number): boolean {
    const { pemain } = this.tim;
    if (!this.sim.pemain.size || Object.values(pemain).some((b) => !adalahHantu(b))) {
      this.lamaKalah = 0;
      return false;
    }
    const ditunggu = Object.values(this.e!.absen).filter((a) => !adalahHantu(a.bawaan)).map((a) => a.bawaan.nama);
    if (!this.lamaKalah) this.sim.catat({ j: 'kabar', teks: ditunggu.length ? `Menunggu ${ditunggu.join(', ')} tersambung lagi.` : 'Semua pemain gugur.' });
    this.lamaKalah += dt;
    if (this.lamaKalah < (ditunggu.length ? HANTU.tungguPutus : HANTU.jedaKalah)) return false;
    this.akhiri(ditunggu.length ? 'putus' : 'gugur');
    return true;
  }

  /** Menyimpan bawaan pemain yang pergi di tengah ekspedisi. */
  simpanAbsen(id: number, bawaan: Bawaan, p: PemainSimulasi | undefined): boolean {
    if (!this.diDungeon) return false;
    const { x, y, z } = p?.gerak ?? { ...this.sim.ruangan.munculPemain[0]!, y: 0 };
    const a: Absen = { id, bawaan, nyawa: p && p.sisaJatuh <= 0 ? p.nyawa : null, posisi: { x, y, z }, ke: this.tim.tempat.ke };
    // Pemain yang sama bisa tersambung lagi sebelum karakter lamanya dianggap pergi.
    const pengganti = [...this.sim.pemain.values()].find((q) => {
      const b = this.tim.pemain[q.id];
      return q.id !== id && b?.nama === bawaan.nama && !b.senjata && !b.kartu.length;
    });
    if (pengganti) this.pulihkan(pengganti, a);
    else this.e!.absen[bawaan.nama] = a;
    return true;
  }

  /** Menyambut pemain yang datang di tengah ekspedisi: yang tersambung lagi, atau teman yang terlambat. */
  sambut(p: PemainSimulasi): void {
    if (!this.diDungeon) return;
    const b = this.tim.pemain[p.id]!;
    const a = this.e!.absen[b.nama];
    if (a) return this.pulihkan(p, a);
    b.terlambat = this.tim.babak === 'dungeon' && !this.tertidur;
    if (!b.terlambat) this.pinjami(p.id);
  }

  private pulihkan(p: PemainSimulasi, a: Absen): void {
    const e = this.e!;
    const sama = a.ke === this.tim.tempat.ke;
    delete e.absen[a.bawaan.nama];
    this.tim.pemain[p.id] = sama ? a.bawaan : { ...a.bawaan, penangkal: [], terlambat: false };
    for (const k of e.kartuTim) if (k.oleh === a.id) k.oleh = p.id;
    for (const isi of [e.tawaran, e.pilihan, e.suara] as Record<number, unknown>[]) {
      if (!(a.id in isi)) continue;
      isi[p.id] = isi[a.id];
      delete isi[a.id];
    }
    // Yang tersambung saat kartu dibagikan tetap mendapat pilihannya.
    if (this.tim.babak === 'kartu' && !(p.id in e.tawaran)) this.tawarkan(p.id);
    if (sama) p.gerak = keadaanAwal(a.posisi.x, a.posisi.y, a.posisi.z);
    this.sim.hitungSemua();
    p.nyawa = Math.min(a.nyawa ?? p.sifat.nyawaMaks, p.sifat.nyawaMaks);
    p.gerak.stamina = p.sifat.staminaMaks;
    this.berubah();
  }

  private bagikanKartu(): void {
    const e = this.e!;
    this.tim.babak = 'kartu';
    e.pilihan = {};
    e.tawaran = {};
    for (const id of Object.keys(this.tim.pemain)) this.tawarkan(Number(id));
    this.aturBatas();
  }

  private tawarkan(id: number): void {
    const e = this.e!;
    const b = this.tim.pemain[id]!;
    const jenis = b.senjata ? dataSenjata(b.senjata.id).jenis : null;
    e.tawaran[id] = tawarkanKartu(this.sim.acak, jenis, b.kartu, e.kartuTim.map((k) => k.id));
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
    const { markas } = this.tim;
    const e = this.e!;
    const semua = this.semuaBawaan;
    this.kumpulkanTingkah();
    this.sim.bersihkanMonster();
    this.tim.babak = 'hasil';
    e.akhir = akhir;
    if (akhir === 'gugur') {
      e.hilang = { hasil: e.hasil, jiwa: e.jiwa, bawaan: structuredClone(semua) };
      Object.assign(e, { hasil: {}, jiwa: 0 });
      for (const b of semua) Object.assign(b, bawaanKosong(b.nama, b.bekal.length));
    }
    if (markas) {
      const bawa = (akhir === 'putus' && markas.perjalanan) || this.perjalanan();
      const lama = bawa.anggota.map((nama) => [nama, levelAnggota(markas, nama)] as const);
      Object.assign(e, { hasil: bawa.hasil, xp: bawa.xp, jiwa: bawa.jiwa }, terimaPulang(markas, bawa));
      for (const [nama, level] of lama) if (levelAnggota(markas, nama) > level) this.sim.markas.kabar(`${nama} naik ke level ${levelAnggota(markas, nama)}.`);
      this.sim.markas.tandai(true);
    }
    if (akhir === 'gugur') this.sim.adegan.putar('kalah', e.wilayah);
    if (akhir === 'tamat' && markas && markas.tamat < e.wilayah) {
      markas.tamat = e.wilayah;
      markas.wilayah = Math.max(markas.wilayah, Math.min(5, e.wilayah + 1)) as NomorWilayah;
      this.tim.tujuan = wilayahTertinggi(markas);
      this.sim.adegan.putar(e.wilayah === 5 ? 'penutup' : 'segel', e.wilayah);
    }
    // Bekal yang tersisa sudah kembali ke gudang.
    for (const b of semua) Object.assign(b, { bekal: b.bekal.map(() => null), hantu: false, terlambat: false });
    e.absen = {};
    this.berubah();
  }
}

export const hargaPedagang = (id: IdBekal): Hasil => Object.fromEntries(Object.entries(dataBekal(id).resep).map(([b, n]) => [b, n * PENGALI_PEDAGANG]));

/** Suara terbanyak menang. Kalau seri, dipilih acak di antara yang seri. */
export function hitungSuara(suara: readonly number[], acak: () => number): number {
  const jumlah = new Map<number, number>();
  for (const s of suara) jumlah.set(s, (jumlah.get(s) ?? 0) + 1);
  const terbanyak = Math.max(...jumlah.values());
  const seri = [...jumlah].filter(([, n]) => n === terbanyak).map(([s]) => s).sort((a, b) => a - b);
  return seri[Math.min(seri.length - 1, Math.floor(acak() * seri.length))]!;
}
