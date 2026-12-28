import { bangunanAwal, Bangunan, isiPotongan, kebutuhan, kotakPotongan, selesai, sudutPutar, tapak, tempelKisi, type Potongan } from '../../bersama/bangun';
import { bisaDiteruskan } from '../../bersama/lanjutan';
import { bawaanKosong, type KeadaanTim } from '../../bersama/perlengkapan';
import { santaiKosong } from '../../bersama/santai';
import {
  adalahIdArmor, batasUpgrade, bayar, beliUpgrade, bisaDikutuk, catatPakai, cukup, daftarkan, ID_PERLENGKAPAN, kembalikanBekal, makanBersama, masakIkan, naikkanTingkat, naikLevel, naikRarity, racik, simpanBahan, slotBekal, terimaPulang,
  type IdPerlengkapan, type Markas,
} from '../../bersama/simpanan';
import { wilayahTertinggi } from '../../bersama/dungeon';
import { bangunTempat } from '../../bersama/tempat';
import type { Titik } from '../../bersama/ruangan';
import { ID_BEKAL, dataBekal, type IdBekal } from '../../data/bekal';
import type { IdArmor } from '../../data/armor';
import { BADAN } from '../../data/gerak';
import { dataKostum, ID_KOSTUM, type IdKostum } from '../../data/hadiah';
import { adalahKursi, BANGUN, BANGUNAN, dataPotongan, golongan, ID_BANGUNAN, ID_POTONGAN, ID_UPGRADE, KURSI, UPGRADE, type IdBangunan, type IdPotongan, type IdSantai, type IdUpgrade } from '../../data/markas';
import { dataArmor } from '../../data/armor';
import { dataSenjata, type IdSenjata } from '../../data/senjata';
import { TINGKAT_KUTUKAN, type TingkatKutukan } from '../../data/kutukan';
import type { NomorWilayah } from '../../data/wilayah';
import { teksHasil } from './ekspedisi';
import { PengaturSantai, type AksiSantai } from './santai';
import type { PemainSimulasi, Simulasi } from './simulasi';

export type AksiMarkas =
  | { a: 'rancang'; jenis: IdPotongan; x: number; z: number; lantai: number; putar: number }
  | { a: 'bongkar'; n: number }
  | { a: 'isi'; n: number }
  | { a: 'tingkat'; id: IdBangunan }
  | { a: 'racik'; id: IdBekal; banyak: number }
  | { a: 'masakIkan' }
  | { a: 'makan' }
  | { a: 'muat'; id: IdBekal }
  | { a: 'turunkan'; slot: number }
  | { a: 'upgrade'; id: IdUpgrade }
  | { a: 'arsip'; id: IdPerlengkapan; naik: 'level' | 'rarity' }
  | { a: 'kostum'; id: IdKostum | null }
  | { a: 'siap' }
  /** Duduk di kursi bernomor `n`, atau berdiri kalau sedang duduk. */
  | { a: 'duduk'; n: number }
  | { a: 'tujuan'; wilayah: NomorWilayah }
  | { a: 'kutukan'; tingkat: TingkatKutukan }
  | { a: 'berangkat' }
  /** Meneruskan ekspedisi yang belum selesai, atau mengakhirinya dan mengambil hasilnya. */
  | { a: 'lanjutan'; terus: boolean }
  | AksiSantai;

export type PerubahanBangunan = { semua: Potongan[] } | { semua?: undefined; pasang: Potongan[]; lepas: number[] };

/** Host sedikit lebih longgar, karena posisi pemain di layarnya sendiri lebih baru. */
const LEBIH = 0.5;

export const namaPerlengkapan = (id: IdPerlengkapan): string => (adalahIdArmor(id) ? dataArmor(id as IdArmor).nama : dataSenjata(id as IdSenjata).nama);

/** Titik ada di dalam potongan ini, dengan tambahan `tepi` di sekelilingnya. */
export function diPotongan(p: Pick<Potongan, 'jenis' | 'putar' | 'x' | 'z'>, t: Titik, tepi = 0): boolean {
  const [l, d] = tapak({ jenis: p.jenis, putar: 0 });
  const s = sudutPutar(p.putar);
  const [dx, dz] = [t.x - p.x, t.z - p.z];
  const lx = dx * Math.cos(s) - dz * Math.sin(s);
  const lz = dx * Math.sin(s) + dz * Math.cos(s);
  return Math.abs(lx) <= l / 2 + tepi && Math.abs(lz) <= d / 2 + tepi;
}

/** Semua tempat duduk di satu kursi: letak kakinya dan arah hadapnya. */
export function tempatDuduk(q: Pick<Potongan, 'jenis' | 'putar' | 'x' | 'z'>): { x: number; z: number; arahX: number; arahZ: number }[] {
  if (!adalahKursi(q.jenis)) return [];
  const { titik, jauh } = KURSI[q.jenis];
  return [0, Math.PI].flatMap((sisi) => titik.map(([lx, lz]) => {
    const s = sudutPutar(q.putar) + jauh + sisi;
    const [c, sn] = [Math.cos(s), Math.sin(s)];
    return { x: q.x + lx * c + lz * sn, z: q.z - lx * sn + lz * c, arahX: sn, arahZ: c };
  }));
}

/** Kursi yang tempat duduknya berada tepat di titik ini. */
export function kursiDi(semua: Iterable<Potongan>, di: Titik): Potongan | null {
  for (const q of semua) if (adalahKursi(q.jenis) && selesai(q) && tempatDuduk(q).some((t) => Math.hypot(t.x - di.x, t.z - di.z) < 0.08)) return q;
  return null;
}

/** Badan pemain bertabrakan dengan potongan kalau potongannya jadi padat sekarang. */
function menimpa(p: Potongan, o: { x: number; y: number; z: number }): boolean {
  const s = sudutPutar(p.putar);
  const [dx, dz] = [o.x - p.x, o.z - p.z];
  const lx = dx * Math.cos(s) - dz * Math.sin(s);
  const lz = dx * Math.sin(s) + dz * Math.cos(s);
  return kotakPotongan(p.jenis).some((k) => {
    const bawah = p.y + k.y - k.tinggi / 2;
    return o.y + BADAN.tinggiBerdiri > bawah && o.y + BADAN.tinggiLangkah < bawah + k.tinggi
      && Math.abs(lx - k.x) < k.lebar / 2 + BADAN.jariJari && Math.abs(lz - k.z) < k.dalam / 2 + BADAN.jariJari;
  });
}

/** Semua yang terjadi di markas, dihitung host. */
export class PengaturMarkas {
  bangunan = new Bangunan();
  readonly santai: PengaturSantai;
  /** Potongan yang berubah sejak terakhir dikirim ke pemain lain. */
  private pasang = new Set<number>();
  private lepas = new Set<number>();
  private semua = false;
  /** Yang belum tersimpan di server. */
  kotor = { data: false, potongan: false, segera: false };
  /** Awal dungeon baru ikut tersimpan. Pemain dikabari setelah server menerimanya. */
  titikSimpan = false;

  constructor(private readonly sim: Simulasi) {
    this.santai = new PengaturSantai(sim, this);
  }

  private get tim(): KeadaanTim {
    return this.sim.tim;
  }

  get data(): Markas | null {
    return this.tim.markas;
  }

  get aktif(): boolean {
    return this.tim.tempat.jenis === 'markas';
  }

  /** Membuka markas dari simpanan. Ekspedisi yang belum selesai menunggu pilihan host. Kalau tidak bisa diteruskan, hasilnya langsung masuk gudang. */
  buka(markas: Markas, bangunan: Bangunan | null): void {
    this.tim.markas = markas;
    this.bangunan = bangunan ?? bangunanAwal();
    this.semua = true;
    // Server belum punya potongan milik tim baru, jadi simpanan pertama wajib menyertakannya.
    if (!bangunan) this.tandai(false, true);
    this.tim.tujuan = wilayahTertinggi(markas);
    if (markas.lanjutan && !this.sim.ekspedisi.bisaDilanjutkan(markas.lanjutan)) markas.lanjutan = null;
    if (!markas.lanjutan) this.akhiriPerjalanan();
    this.masuk();
    this.sim.adegan.putarSekali('pembukaan', 'pembukaan', 1);
  }

  /** Hasil dungeon yang sudah selesai masuk gudang, tanpa meneruskan ekspedisinya. */
  private akhiriPerjalanan(): void {
    const m = this.data!;
    if (!m.lanjutan && !m.perjalanan) return;
    m.lanjutan = null;
    if (m.perjalanan) {
      const { masuk } = terimaPulang(m, m.perjalanan);
      this.kabar(`Hasil perjalanan terakhir diselamatkan: ${teksHasil(masuk) || 'tidak ada bahan'}.`);
    }
    this.berubah(true);
  }

  /** Memindahkan tim ke markas. Bekal yang tersisa kembali ke gudang. */
  masuk(): void {
    const { tim } = this;
    for (const [id, b] of Object.entries(tim.pemain)) {
      this.kembalikanBekal(b.bekal);
      tim.pemain[Number(id)] = bawaanKosong(b.nama, slotBekal(tim.markas));
      daftarkan(tim.markas!, b.nama);
    }
    Object.assign(tim, { babak: 'dungeon', siap: [], objek: {}, meja: [], ekspedisi: null, santai: santaiKosong(), tempat: { ke: tim.tempat.ke + 1, jenis: 'markas' } });
    this.sim.pindah(bangunTempat(tim));
  }

  /** Host baru meneruskan markas. Mini game dan duel yang sedang berjalan dihentikan. */
  lanjutkan(bangunan: Bangunan | null): void {
    if (bangunan) this.bangunan = bangunan;
    this.tim.santai = santaiKosong();
    if (this.aktif) for (const b of Object.values(this.tim.pemain)) Object.assign(b, { senjata: null, armor: null });
    if (this.data) this.tandai(true, true);
  }

  pemainMasuk(nama: string): void {
    if (this.data && daftarkan(this.data, nama)) this.tandai();
  }

  pemainKeluar(id: number): void {
    if (this.aktif) this.kembalikanBekal(this.tim.pemain[id]?.bekal ?? []);
    this.santai.keluar(id);
  }

  tandai(segera = false, potongan = false): void {
    const { kotor } = this;
    kotor.data = true;
    kotor.potongan ||= potongan;
    kotor.segera ||= segera;
  }

  tersimpan(nomor: number): void {
    this.tim.simpanKe = nomor;
    this.tim.versi++;
    // Simpanan yang dikirim sebelum titik itu belum memuatnya, jadi datanya masih kotor.
    if (!this.titikSimpan || this.kotor.data) return;
    this.kabar('Kemajuan tersimpan.');
    this.titikSimpan = false;
  }

  /** Data yang siap disimpan. Bekal yang sedang disiapkan di markas dihitung masih di gudang. */
  salinan(): Markas {
    const m = structuredClone(this.data!);
    if (this.aktif) for (const b of Object.values(this.tim.pemain)) for (const id of b.bekal) if (id) m.bekal[id] = (m.bekal[id] ?? 0) + 1;
    return m;
  }

  /** Mengambil perubahan potongan untuk dikirim, lalu mengosongkannya. */
  ambilPerubahan(): PerubahanBangunan | null {
    if (!this.semua && !this.pasang.size && !this.lepas.size) return null;
    const hasil = this.semua ? { semua: [...this.bangunan.semua.values()] } : { pasang: [...this.pasang].map((n) => this.bangunan.semua.get(n)).filter((p) => !!p), lepas: [...this.lepas] };
    this.semua = false;
    this.pasang.clear();
    this.lepas.clear();
    return hasil;
  }

  langkah(dt: number): void {
    if (!this.aktif) return;
    this.santai.langkah(dt);
    // Kursinya dibongkar atau dipindahkan selagi diduduki.
    for (const p of this.sim.pemain.values()) if (p.gerak.dikursi && !kursiDi(this.bangunan.semua.values(), p.gerak)) p.gerak = { ...p.gerak, dikursi: false };
  }

  aksi(p: PemainSimulasi, a: AksiMarkas): void {
    const m = this.data;
    if (!m || !this.aktif) return;
    switch (a.a) {
      case 'rancang':
        return this.rancang(p, a);
      case 'bongkar':
        return this.bongkar(p, a.n);
      case 'isi':
        return this.mulaiIsi(p, a.n);
      case 'duduk':
        return this.duduk(p, a.n);
      case 'tingkat':
        if (ID_BANGUNAN.includes(a.id) && this.dekat(p, a.id) && naikkanTingkat(m, a.id)) {
          this.kabar(`${BANGUNAN[a.id].nama} naik ke tingkat ${m.bangunan[a.id]}.`);
          this.berubah(true);
        }
        return;
      case 'racik': {
        if (!ID_BEKAL.includes(a.id) || !this.dekat(p, dataBekal(a.id).buat.di)) return;
        if (racik(m, a.id, a.banyak)) this.berubah();
        return;
      }
      case 'masakIkan':
        if (this.dekat(p, 'dapur') && masakIkan(m)) this.berubah();
        return;
      case 'makan':
        if (this.dekat(p, 'dapur') && makanBersama(m)) {
          this.kabar(`Tim makan bersama. Nyawa +${Math.round(m.makan * 100)}% di ekspedisi berikutnya.`);
          this.berubah(true);
        }
        return;
      case 'muat': {
        const b = this.tim.pemain[p.id]!;
        const kosong = b.bekal.indexOf(null);
        if (!ID_BEKAL.includes(a.id) || kosong < 0 || !m.bekal[a.id] || !this.dekat(p, 'mejaPeta')) return;
        m.bekal[a.id]!--;
        b.bekal[kosong] = a.id;
        return this.berubah();
      }
      case 'turunkan': {
        const b = this.tim.pemain[p.id]!;
        const id = b.bekal[a.slot];
        if (!id || !this.dekat(p, 'mejaPeta')) return;
        this.kembalikanBekal([id]);
        b.bekal[a.slot] = null;
        return this.berubah();
      }
      case 'upgrade':
        if (!ID_UPGRADE.includes(a.id) || !this.dekat(p, 'altarJiwa') || m.upgrade[a.id] >= batasUpgrade(m, a.id) || !beliUpgrade(m, a.id)) return;
        this.kabar(`${UPGRADE[a.id].nama} naik ke tingkat ${m.upgrade[a.id]}.`);
        if (a.id === 'tasBesar') for (const b of Object.values(this.tim.pemain)) while (b.bekal.length < slotBekal(m)) b.bekal.push(null);
        this.sim.hitungSemua();
        return this.berubah(true);
      case 'arsip':
        if (!ID_PERLENGKAPAN.includes(a.id) || !this.dekat(p, 'arsip')) return;
        if (a.naik === 'level' ? naikLevel(m, a.id) : naikRarity(m, a.id)) {
          this.kabar(`${namaPerlengkapan(a.id)} ditingkatkan di arsip.`);
          this.berubah(true);
        }
        return;
      case 'kostum': {
        const milik = m.anggota[this.tim.pemain[p.id]!.nama];
        if (!milik || !(a.id === null || (ID_KOSTUM.includes(a.id) && m.kostum.includes(a.id)))) return;
        milik.kostum = a.id;
        return this.berubah();
      }
      case 'siap':
        this.tim.siap = this.tim.siap.includes(p.id) ? this.tim.siap.filter((i) => i !== p.id) : [...this.tim.siap, p.id];
        this.tim.versi++;
        return;
      case 'tujuan':
        if (p.id !== this.sim.idHost || !Number.isInteger(a.wilayah) || a.wilayah < 1 || a.wilayah > wilayahTertinggi(m)) return;
        this.tim.tujuan = a.wilayah;
        this.tim.versi++;
        return;
      case 'kutukan':
        if (p.id !== this.sim.idHost || !TINGKAT_KUTUKAN.includes(a.tingkat) || !bisaDikutuk(m)) return;
        this.tim.kutukan = a.tingkat;
        this.tim.versi++;
        return;
      case 'berangkat':
        return this.berangkat(p);
      case 'lanjutan':
        if (p.id !== this.sim.idHost || !m.lanjutan) return;
        if (!a.terus) return this.akhiriPerjalanan();
        if (bisaDiteruskan(m.lanjutan, Object.values(this.tim.pemain).map((b) => b.nama))) this.sim.ekspedisi.lanjutkan(m.lanjutan);
        return;
      default:
        this.santai.aksi(p, a);
    }
  }

  /** Hanya host yang memberangkatkan tim, setelah semua yang lain siap. */
  private berangkat(p: PemainSimulasi): void {
    if (p.id !== this.sim.idHost || !this.dekat(p, 'mejaPeta') || this.data!.lanjutan) return;
    if (!Object.keys(this.tim.pemain).every((i) => Number(i) === p.id || this.tim.siap.includes(Number(i)))) return;
    this.sim.mulaiEkspedisi(this.tim.tujuan, Math.floor(Math.random() * 2 ** 31));
    this.tandai(true);
  }

  /** Mencatat perlengkapan yang dibawa masuk dungeon ke arsip. */
  catatPerlengkapan(): void {
    if (!this.data) return;
    for (const b of Object.values(this.tim.pemain)) {
      if (b.senjata) catatPakai(this.data, b.senjata.id);
      if (b.armor) catatPakai(this.data, b.armor.id);
    }
    this.berubah();
  }

  berubah(segera = false): void {
    this.tim.versi++;
    this.tandai(segera);
  }

  kabar(teks: string): void {
    this.sim.catat({ j: 'kabar', teks });
  }

  /** Pemain berada di samping bangunan yang sudah berdiri. */
  dekat(p: PemainSimulasi, jenis: IdBangunan | IdSantai): boolean {
    const b = this.bangunan.cari(jenis);
    return !!b && selesai(b) && diPotongan(b, p.gerak, BANGUN.jangkauPakai + LEBIH);
  }

  /** Memilih tempat kosong terdekat di sisi kursi yang dihampiri pemain. */
  private duduk(p: PemainSimulasi, n: number): void {
    if (p.gerak.dikursi) {
      p.gerak = { ...p.gerak, dikursi: false };
      return;
    }
    const q = this.bangunan.semua.get(n);
    if (!q || !adalahKursi(q.jenis) || !selesai(q) || p.kerja || !diPotongan(q, p.gerak, BANGUN.jangkauPakai + LEBIH)) return;
    const kosong = tempatDuduk(q).filter((t) => [...this.sim.pemain.values()].every((o) => o === p || Math.hypot(o.gerak.x - t.x, o.gerak.z - t.z) > 0.45));
    const t = kosong.sort((a, b) => Math.hypot(a.x - p.gerak.x, a.z - p.gerak.z) - Math.hypot(b.x - p.gerak.x, b.z - p.gerak.z))[0];
    if (!t) return this.sim.kabari(p.id, 'Tempat duduknya penuh.');
    p.gerak = { ...p.gerak, x: t.x, y: q.y, z: t.z, arahX: t.arahX, arahZ: t.arahZ, dikursi: true, jongkok: false, vy: 0, menapak: true, sisaHindar: 0, sisaDorong: 0 };
  }

  hadiah(jenis: 'hiasan' | 'kostum', id: IdPotongan | IdKostum): void {
    const m = this.data!;
    (m[jenis] as string[]).push(id);
    this.kabar(jenis === 'hiasan' ? `Hiasan baru: ${dataPotongan(id as IdPotongan).nama}.` : `Kostum baru: ${dataKostum(id as IdKostum).nama}.`);
    this.berubah(true);
  }

  kembalikanBekal(bekal: readonly (IdBekal | null)[]): void {
    if (!this.data) return;
    kembalikanBekal(this.data, bekal);
    this.tandai();
  }

  // Membangun

  private rancang(p: PemainSimulasi, a: Extract<AksiMarkas, { a: 'rancang' }>): void {
    if (!ID_POTONGAN.includes(a.jenis) || ![a.x, a.z].every(Number.isFinite) || !Number.isInteger(a.lantai) || !Number.isInteger(a.putar)) return;
    const letak = tempelKisi(a.jenis, a, a.lantai, ((a.putar % BANGUN.putaran) + BANGUN.putaran) % BANGUN.putaran);
    const g = golongan(a.jenis);
    const lama = g === 'bangunan' || g === 'santai' ? this.bangunan.cari(a.jenis) : undefined;
    const baru: Potongan = { ...letak, jenis: a.jenis, n: lama?.n ?? this.bangunan.nomorBaru(), isi: lama?.isi ?? 0 };
    if (Math.hypot(letak.x - p.gerak.x, letak.z - p.gerak.z) > BANGUN.jangkau + Math.max(...tapak(baru)) / 2) return;
    const alasan = this.bangunan.tolak(baru, this.data!) ?? (lama && selesai(lama) && this.terhalangPemain(baru) ? 'Ada pemain yang berdiri di sini.' : null);
    if (alasan) return this.sim.kabari(p.id, alasan);
    this.simpanPotongan(baru);
  }

  private bongkar(p: PemainSimulasi, n: number): void {
    const b = this.bangunan.semua.get(n);
    if (!b || !diPotongan(b, p.gerak, BANGUN.jangkau)) return;
    if (golongan(b.jenis) === 'bangunan' && selesai(b)) return this.sim.kabari(p.id, `${dataPotongan(b.jenis).nama} tidak bisa dibongkar, tetapi bisa dipindahkan.`);
    if (b.jenis === 'apiUnggun') return this.sim.kabari(p.id, 'Api unggun tidak bisa dibongkar, tetapi bisa dipindahkan.');
    simpanBahan(this.data!, isiPotongan(b));
    this.bangunan.lepas(n);
    this.pasang.delete(n);
    this.lepas.add(n);
    this.sim.fisika.aturPotongan(n, null);
    this.berubahPotongan();
  }

  private mulaiIsi(p: PemainSimulasi, n: number): void {
    const b = this.bangunan.semua.get(n);
    if (!b || selesai(b) || !diPotongan(b, p.gerak, BANGUN.jangkauIsi + LEBIH)) return;
    if (!cukup(this.data!, kebutuhan(b, 1))) return this.sim.kabari(p.id, 'Bahan di gudang tidak cukup untuk rancangan ini.');
    p.kerja = { id: n, sisa: BANGUN.lamaIsi, lama: BANGUN.lamaIsi, potongan: true };
  }

  /** Satu kali setoran bahan selesai. Kalau belum penuh dan tombolnya masih ditahan, setoran berlanjut. */
  selesaiIsi(p: PemainSimulasi, n: number): void {
    const b = this.bangunan.semua.get(n);
    if (!b || selesai(b)) return;
    let banyak: number = BANGUN.isiSekali;
    while (banyak && !cukup(this.data!, kebutuhan(b, banyak))) banyak--;
    const biaya = kebutuhan(b, banyak);
    const jadi: Potongan = { ...b, isi: b.isi + Object.values(biaya).reduce((x, y) => x + y, 0) };
    if (!banyak) return;
    if (selesai(jadi) && this.terhalangPemain(jadi)) return this.sim.kabari(p.id, 'Mundur sedikit. Masih ada yang berdiri di dalam rancangan.');
    bayar(this.data!, biaya);
    this.simpanPotongan(jadi);
    if (!selesai(jadi)) {
      if (p.terakhir.interaksi) this.mulaiIsi(p, n);
      return;
    }
    if (golongan(jadi.jenis) !== 'bangunan') return;
    this.data!.bangunan[jadi.jenis as IdBangunan] = 1;
    this.kabar(`${dataPotongan(jadi.jenis).nama} selesai dibangun.`);
    this.tandai(true, true);
  }

  private simpanPotongan(p: Potongan): void {
    this.bangunan.pasang(p);
    this.lepas.delete(p.n);
    this.pasang.add(p.n);
    this.sim.fisika.aturPotongan(p.n, selesai(p) ? p : null);
    this.berubahPotongan();
  }

  private berubahPotongan(): void {
    this.tim.versi++;
    this.tandai(false, true);
  }

  private terhalangPemain(p: Potongan): boolean {
    return [...this.sim.pemain.values()].some((o) => menimpa(p, o.gerak));
  }
}

