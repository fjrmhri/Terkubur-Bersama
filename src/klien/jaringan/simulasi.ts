import { buatAcak } from '../../bersama/acak';
import { caraGerak, Fisika, keadaanAwal, langkahGerak, MASUKAN_DIAM, tinggiMata, type KeadaanGerak, type Masukan } from '../../bersama/gerak';
import { Monster, type KeadaanMonster, type LingkunganMonster } from '../../bersama/monster';
import { Kisi } from '../../bersama/navigasi';
import type { Bawaan, KeadaanTim } from '../../bersama/perlengkapan';
import type { Ruangan, Titik } from '../../bersama/ruangan';
import { hitungSifat, SIFAT_BAWAAN, type Sifat } from '../../bersama/sifat';
import { jarakDariVolume, jarakLangkah } from '../../bersama/suara';
import { buatSenjata, senjataBerjenis } from '../../bersama/tawaran';
import type { Aksi } from '../../bersama/tubuh';
import { BADAN } from '../../data/gerak';
import { JARINGAN } from '../../data/jaringan';
import { JATUH } from '../../data/karakter';
import { PENGALI_NYAWA_PEMAIN, type IdMonster } from '../../data/monster';
import { IRAMA, JENIS_SENJATA, type Irama } from '../../data/senjata';
import type { Kejadian } from './kejadian';
import { Tempur } from './tempur';

export interface PotretPemain extends KeadaanGerak {
  id: number;
  /** Nomor masukan terakhir yang sudah dihitung host. */
  nomor: number;
  putar: number;
  angguk: number;
  volume: number;
  /** Jarak suara pemain terdengar monster, dalam meter. */
  jarakSuara: number;
  nyawa: number;
  nyawaMaks: number;
  perisai: number;
  /** Pengali kecepatan dari irama dan debuff. */
  cepat: number;
  /** Bit irama yang sedang berlaku, sesuai urutan `IRAMA`. */
  irama: number;
  jatuh: boolean;
}

export interface PotretMonster {
  id: number;
  jenis: IdMonster;
  keadaan: KeadaanMonster;
  x: number;
  z: number;
  arah: number;
  laju: number;
  ancang: number;
  /** Nomor gerakan yang sedang dijalankan ditambah satu, atau nol. */
  gerakan: number;
  nyawa: number;
  nyawaMaks: number;
  efek: number;
}

export const EFEK = { bakar: 1, darah: 2, lambat: 4, beku: 8, oleng: 16, ditandai: 32, menerjang: 64 };

export interface Potret {
  waktu: number;
  monster: PotretMonster[];
  pemain: PotretPemain[];
}

export type AksiTim = { a: 'ambil'; n: number };

export interface PemainSimulasi {
  id: number;
  gerak: KeadaanGerak;
  terakhir: Masukan;
  antre: Masukan[];
  jatah: number;
  jarakSuara: number;
  /** Bunyi bertarung bertahan sebentar supaya monster sempat mendengarnya. */
  suaraTempur: number;
  sisaSuaraTempur: number;
  sifat: Sifat;
  nyawa: number;
  perisai: number;
  sisaPerisai: number;
  pantulPerisai: number;
  irama: Partial<Record<Irama, { sisa: number; kuat: number; pulih: number; oleh: number }>>;
  /** Sisa waktu sebelum bangkit, atau nol kalau hidup. */
  sisaJatuh: number;
}

const DT_MASUKAN = 1 / JARINGAN.masukanPerDetik;
const JARAK_MEJA = 3.4;

/** Simulasi yang dijalankan host: gerak, monster, dan semua hasil pertarungan. */
export class Simulasi {
  readonly dt = 1 / JARINGAN.simulasiPerDetik;
  waktu = 0;
  readonly pemain = new Map<number, PemainSimulasi>();
  readonly monster = new Map<number, Monster>();
  readonly tim: KeadaanTim;
  readonly acak: () => number;
  readonly tempur: Tempur;
  private kejadian: Kejadian[] = [];
  private readonly kisi = new Map<string, Kisi>();
  private readonly lingkungan: LingkunganMonster;

  constructor(
    readonly ruangan: Ruangan,
    readonly fisika: Fisika,
    awal: { potret: Potret; tim: KeadaanTim } | null = null,
  ) {
    this.acak = buatAcak(awal ? ruangan.seed ^ Math.round(awal.potret.waktu) : ruangan.seed);
    this.lingkungan = {
      terhalang: fisika.terhalang,
      cariJalur: (m, ke) => this.kisiUntuk(m).cari(m, ke),
      bebas: (m, p) => this.kisiUntuk(m).bebas(p),
      acak: this.acak,
    };
    this.tempur = new Tempur(this);
    if (awal) {
      this.tim = structuredClone(awal.tim);
      this.lanjutkan(awal.potret);
    } else {
      this.tim = { versi: 1, meja: [], pemain: {} };
      if (ruangan.objek.some((o) => o.jenis === 'meja')) {
        this.tim.meja = JENIS_SENJATA.map((j, i) => buatSenjata(this.acak, i + 1, senjataBerjenis(j)[Math.floor(this.acak() * senjataBerjenis(j).length)]!, 1, 0));
      }
      ruangan.penghuni.forEach((p, i) => this.monster.set(i + 1, new Monster(i + 1, p.jenis, p.patroli)));
    }
  }

  get idPemain(): number[] {
    return [...this.pemain.keys()];
  }

  /** Pemain yang masih bisa bertindak dan diserang. */
  get berdiri(): PemainSimulasi[] {
    return [...this.pemain.values()].filter((p) => p.sisaJatuh <= 0);
  }

  catat(k: Kejadian): void {
    this.kejadian.push(k);
  }

  ambilKejadian(): Kejadian[] {
    const k = this.kejadian;
    this.kejadian = [];
    return k;
  }

  tambah(id: number, posisi?: { x: number; y: number; z: number }): void {
    if (this.pemain.has(id)) return;
    const titik = this.ruangan.munculPemain;
    const batas = this.ruangan.ukuran / 2;
    const wajar =
      posisi &&
      [posisi.x, posisi.y, posisi.z].every(Number.isFinite) &&
      Math.max(Math.abs(posisi.x), Math.abs(posisi.z)) < batas &&
      posisi.y >= -0.1 &&
      posisi.y < batas;
    const p = titik[this.pemain.size % titik.length]!;
    this.pasang(id, wajar ? keadaanAwal(posisi.x, posisi.y, posisi.z) : keadaanAwal(p.x, 0, p.z), MASUKAN_DIAM);
    this.tim.pemain[id] ??= { senjata: null };
    this.hitungUlang(id);
    this.sesuaikanNyawaMonster();
    this.tim.versi++;
  }

  hapus(id: number): void {
    if (!this.pemain.delete(id)) return;
    // Senjatanya kembali ke meja supaya bisa dipakai teman.
    const s = this.tim.pemain[id]?.senjata;
    if (s) this.tim.meja.push(s);
    delete this.tim.pemain[id];
    this.tim.versi++;
  }

  terima(id: number, masukan: readonly Masukan[]): void {
    const p = this.pemain.get(id);
    if (!p) return;
    for (const m of masukan) {
      const akhir = p.antre.at(-1)?.nomor ?? p.terakhir.nomor;
      if (m.nomor > akhir) p.antre.push(m);
    }
    const lebih = p.antre.length - JARINGAN.maksAntreanMasukan;
    if (lebih > 0) p.antre.splice(0, lebih);
  }

  aksi(id: number, a: AksiTim): void {
    const p = this.pemain.get(id);
    if (!p || p.sisaJatuh > 0) return;
    if (a.a === 'ambil') this.ambilSenjata(p, a.n);
  }

  aturBawaan(id: number, b: Bawaan): void {
    this.tim.pemain[id] = b;
    this.tim.versi++;
    this.hitungUlang(id);
  }

  langkah(): void {
    this.waktu += this.dt * 1000;
    for (const p of this.pemain.values()) this.gerakkan(p);
    this.tempur.langkah(this.dt);

    const semua = this.berdiri;
    const sasaran = semua.map((p) => ({
      id: p.id, x: p.gerak.x, y: p.gerak.y, z: p.gerak.z, jongkok: p.gerak.jongkok, tinggiMata: tinggiMata(p.gerak.jongkok),
    }));
    const suara = semua.map((p) => ({
      id: p.id, x: p.gerak.x, y: p.gerak.y + tinggiMata(p.gerak.jongkok), z: p.gerak.z, jangkauan: p.jarakSuara,
    }));
    for (const m of this.monster.values()) {
      for (const s of m.langkah(this.dt, sasaran, suara, this.lingkungan)) {
        this.tempur.lukai(this.pemain.get(s.korban)!, m, s.gerakan.damage, s.gerakan.berat, s.arahX, s.arahZ);
      }
    }
    this.pisahkanMonster();
  }

  potret(): Potret {
    return {
      waktu: this.waktu,
      monster: [...this.monster.values()].map((m) => ({
        id: m.id,
        jenis: m.jenis,
        keadaan: m.keadaan,
        x: m.x,
        z: m.z,
        arah: m.arah,
        laju: m.laju,
        ancang: m.ancang,
        gerakan: m.gerakanKe + 1,
        nyawa: Math.ceil(m.nyawa),
        nyawaMaks: m.nyawaMaks,
        efek:
          (m.bakar.sisa > 0 ? EFEK.bakar : 0) |
          (m.darah.sisa > 0 ? EFEK.darah : 0) |
          (m.sisaLambat > 0 ? EFEK.lambat : 0) |
          (m.sisaBeku > 0 ? EFEK.beku : 0) |
          (m.sisaOleng > 0 ? EFEK.oleng : 0) |
          (m.sisaTanda > 0 ? EFEK.ditandai : 0) |
          (m.menerjang ? EFEK.menerjang : 0),
      })),
      pemain: [...this.pemain.values()].map((p) => ({
        ...p.gerak,
        id: p.id,
        nomor: p.terakhir.nomor,
        putar: p.terakhir.putar,
        angguk: p.terakhir.angguk,
        volume: p.terakhir.volume,
        jarakSuara: p.jarakSuara,
        nyawa: Math.ceil(p.nyawa),
        nyawaMaks: p.sifat.nyawaMaks,
        perisai: Math.ceil(p.perisai),
        cepat: this.kecepatan(p),
        irama: IRAMA.reduce((b, j, i) => b | (p.irama[j] ? 1 << i : 0), 0),
        jatuh: p.sisaJatuh > 0,
      })),
    };
  }

  private lanjutkan(potret: Potret): void {
    this.waktu = potret.waktu;
    for (const p of potret.pemain) {
      this.pasang(p.id, { ...p }, { ...MASUKAN_DIAM, nomor: p.nomor, putar: p.putar, angguk: p.angguk });
      const baru = this.pemain.get(p.id)!;
      this.hitungUlang(p.id);
      baru.nyawa = p.nyawa;
      baru.sisaJatuh = p.jatuh ? JATUH.lama : 0;
    }
    for (const id of Object.keys(this.tim.pemain)) if (!this.pemain.has(Number(id))) delete this.tim.pemain[Number(id)];
    for (const q of potret.monster) {
      const m = new Monster(q.id, q.jenis, this.ruangan.penghuni[q.id - 1]?.patroli ?? [{ x: q.x, z: q.z }]);
      Object.assign(m, { x: q.x, z: q.z, nyawa: q.nyawa, nyawaMaks: q.nyawaMaks });
      m.lanjutkan(q.keadaan, q.arah);
      this.monster.set(q.id, m);
    }
  }

  private pasang(id: number, gerak: KeadaanGerak, terakhir: Masukan): void {
    this.pemain.set(id, {
      id, gerak, terakhir, antre: [], jatah: 0, jarakSuara: 0, suaraTempur: 0, sisaSuaraTempur: 0,
      sifat: SIFAT_BAWAAN, nyawa: SIFAT_BAWAAN.nyawaMaks, perisai: 0, sisaPerisai: 0, pantulPerisai: 0, irama: {}, sisaJatuh: 0,
    });
  }

  private hitungUlang(id: number): void {
    const p = this.pemain.get(id);
    if (!p) return;
    p.sifat = hitungSifat(this.tim.pemain[id]!);
    p.nyawa = Math.min(p.nyawa, p.sifat.nyawaMaks);
  }

  /** Nyawa monster yang belum disentuh mengikuti jumlah pemain. */
  private sesuaikanNyawaMonster(): void {
    const pengali = PENGALI_NYAWA_PEMAIN[Math.min(4, this.pemain.size) - 1] ?? 1;
    for (const m of this.monster.values()) {
      const maks = Math.round(m.data.nyawa * pengali);
      if (maks <= m.nyawaMaks) continue;
      const bagian = m.nyawa / m.nyawaMaks;
      Object.assign(m, { nyawaMaks: maks, nyawa: maks * bagian });
    }
  }

  private kecepatan(p: PemainSimulasi): number {
    return p.irama.lari ? 1 + p.irama.lari.kuat : 1;
  }

  private gerakkan(p: PemainSimulasi): void {
    // Jatah waktu mencegah masukan yang menumpuk dijalankan lebih cepat dari seharusnya.
    p.jatah = Math.min(p.jatah + this.dt * 1.05, 0.5);
    let suara = 0;
    let dihitung = 0;
    const cepat = this.kecepatan(p);
    const sifat = cepat === 1 ? p.sifat : { ...p.sifat, kecepatan: p.sifat.kecepatan * cepat };
    while (p.antre.length && p.jatah >= DT_MASUKAN - 1e-6) {
      const m = p.antre.shift()!;
      p.jatah -= DT_MASUKAN;
      dihitung++;
      p.terakhir = m;
      if (p.sisaJatuh > 0) continue;
      const aksi: Aksi[] = [];
      p.gerak = langkahGerak(this.fisika, p.gerak, m, DT_MASUKAN, sifat, aksi);
      for (const a of aksi) this.tempur.laksanakan(p, a);
      suara = Math.max(suara, jarakLangkah(caraGerak(m, p.gerak)), jarakDariVolume(m.volume));
    }
    p.sisaSuaraTempur = Math.max(0, p.sisaSuaraTempur - this.dt);
    if (dihitung) p.jarakSuara = suara;
    else if (p.jatah >= 0.3) p.jarakSuara = 0;
    if (p.sisaSuaraTempur > 0) p.jarakSuara = Math.max(p.jarakSuara, p.suaraTempur);
    if (p.sisaJatuh > 0) {
      p.jarakSuara = 0;
      p.sisaJatuh -= this.dt;
      if (p.sisaJatuh <= 0) this.bangkitkan(p);
    }
  }

  private bangkitkan(p: PemainSimulasi): void {
    const t = this.ruangan.munculPemain[0]!;
    p.sisaJatuh = 0;
    p.nyawa = p.sifat.nyawaMaks;
    p.gerak = keadaanAwal(t.x, 0, t.z);
    this.catat({ j: 'bangkit', id: p.id });
  }

  private ambilSenjata(p: PemainSimulasi, n: number): void {
    const i = this.tim.meja.findIndex((s) => s.n === n);
    const dekat = this.ruangan.objek.some((o) => o.jenis === 'meja' && Math.hypot(o.x - p.gerak.x, o.z - p.gerak.z) <= JARAK_MEJA);
    if (i < 0 || !dekat) return;
    const lama = this.tim.pemain[p.id]!.senjata;
    // Senjata lama menempati tempat yang sama di meja.
    const [baru] = this.tim.meja.splice(i, 1, ...(lama ? [lama] : []));
    Object.assign(p.gerak, { jedaJurus: 0, jedaSerang: 0, sisaAncang: 0, tarik: 0, kombo: 0 });
    this.aturBawaan(p.id, { ...this.tim.pemain[p.id]!, senjata: baru! });
  }

  /** Jalan untuk pemain buatan. */
  cariJalan(dari: Titik, ke: Titik): Titik[] {
    return this.kisiUkuran(BADAN.jariJari + 0.05, BADAN.tinggiBerdiri).cari(dari, ke);
  }

  private kisiUntuk(m: Monster): Kisi {
    return this.kisiUkuran(m.data.jariJari, m.data.tinggi);
  }

  private kisiUkuran(jariJari: number, tinggi: number): Kisi {
    // Ukuran dikelompokkan supaya hanya ada beberapa kisi per ruangan.
    const r = Math.ceil(jariJari / 0.2) * 0.2;
    const kunci = `${r.toFixed(1)}:${tinggi > 1.2}`;
    let k = this.kisi.get(kunci);
    if (!k) this.kisi.set(kunci, (k = new Kisi(this.ruangan, r, tinggi > 1.2 ? 2 : 1)));
    return k;
  }

  /** Mendorong monster yang berhimpitan, supaya gerombolan terbaca dan tidak ada yang berdiri di dalam pemain. */
  private pisahkanMonster(): void {
    const daftar = [...this.monster.values()];
    const orang = this.berdiri;
    for (let i = 0; i < daftar.length; i++) {
      const m = daftar[i]!;
      for (const { gerak: p } of orang) {
        const d = Math.hypot(m.x - p.x, m.z - p.z);
        const kurang = m.data.jariJari + BADAN.jariJari - d;
        if (kurang <= 0 || p.y > m.data.tinggi) continue;
        const k = { x: m.x + ((m.x - p.x) / (d || 1)) * kurang, z: m.z + ((m.z - p.z) / (d || 1)) * kurang };
        if (this.kisiUntuk(m).bebas(k)) Object.assign(m, k);
      }
      for (let j = i + 1; j < daftar.length; j++) {
        const a = daftar[i]!;
        const b = daftar[j]!;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const min = a.data.jariJari + b.data.jariJari;
        const d = Math.hypot(dx, dz);
        if (d >= min) continue;
        const geser = (min - d) / 2;
        const ux = d > 0.001 ? dx / d : 1;
        const uz = d > 0.001 ? dz / d : 0;
        for (const [m, arah] of [[a, -1], [b, 1]] as const) {
          const p = { x: m.x + ux * geser * arah, z: m.z + uz * geser * arah };
          if (this.kisiUntuk(m).bebas(p)) Object.assign(m, p);
        }
      }
    }
  }
}

