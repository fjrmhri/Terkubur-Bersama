import { sudutPutar, type Potongan } from '../../bersama/bangun';
import {
  BOT, cangkulanBaru, daduBaru, goyangKapak, jumlahKapak, langkahBotCangkul, langkahBotDadu, mainCangkul, mainDadu, nilaiKapak, santaiKosong, undiHadiah, type KeadaanSantai, type PesertaMeja,
} from '../../bersama/santai';
import { HIASAN_HADIAH, dataHiasan, SIMPAN } from '../../data/markas';
import { dataKostum, ID_KOSTUM, JENIS_IKAN, KAPAK, PANCING, PELUANG_HADIAH, type IdKostum } from '../../data/hadiah';
import type { IdHiasan } from '../../data/markas';
import { Duel, type AksiDuel } from './duel';
import type { PengaturMarkas } from './markas';
import type { Titik3 } from '../../bersama/suara';
import type { PemainSimulasi, Simulasi } from './simulasi';
import { arahPandang } from './tempur';

export type AksiSantai =
  | { a: 'kedai'; lakukan: 'ikut' | 'pergi' | 'dadu' | 'cangkulan' | 'gulung' | 'simpan' | 'cangkul' }
  | { a: 'remi'; kartu: number }
  | { a: 'kapak'; lakukan: 'mulai' | 'lempar' }
  | { a: 'pancing' }
  | AksiDuel;

const JEDA_BOT = 1.1;
const NAMA_BOT = 'Penjaga kedai';
/** Letak sasaran di papan, dari titik tengah potongannya. */
export const SASARAN = { y: 1.45, z: -2.64, tepi: 0.85, garis: 1 };

/** Kedai, lempar kapak, memancing, dan arena, semuanya dihitung host. */
export class PengaturSantai {
  readonly duel: Duel;
  private sampaiBot = 0;
  private jedaKapak = 0;
  private terbang: { n: number; sisa: number; x: number; y: number; di: Titik3 } | null = null;
  private kapakKe = 0;
  private readonly pancing = new Map<number, number>();

  constructor(private readonly sim: Simulasi, private readonly markas: PengaturMarkas) {
    this.duel = new Duel(sim, markas);
  }

  private get s(): KeadaanSantai {
    return this.sim.tim.santai;
  }

  aksi(p: PemainSimulasi, a: AksiSantai): void {
    if (a.a === 'kedai') this.kedai(p, a.lakukan);
    else if (a.a === 'remi') this.main(() => this.s.kedai.main?.jenis === 'cangkulan' && mainCangkul(this.s.kedai.main, p.id, a.kartu));
    else if (a.a === 'kapak') a.lakukan === 'mulai' ? this.mulaiKapak(p) : this.lempar(p);
    else if (a.a === 'pancing') this.memancing(p);
    else if (a.a === 'duel') this.duel.aksi(p, a);
  }

  keluar(id: number): void {
    this.bangunDariKursi(id);
    if (this.s.kapak?.id === id) this.s.kapak = null;
    this.berhentiMancing(id);
    this.duel.keluar(id);
  }

  langkah(dt: number): void {
    const { kedai, kapak } = this.s;
    for (const k of [...kedai.kursi]) {
      const p = this.sim.pemain.get(k.id);
      if (!p || !this.markas.dekat(p, 'kedai')) this.bangunDariKursi(k.id);
    }
    const m = kedai.main;
    if (m && m.menang === null && m.pemain[m.giliran]?.id === BOT) {
      this.sampaiBot -= dt;
      if (this.sampaiBot <= 0) {
        this.main(() => (m.jenis === 'dadu' ? mainDadu(m, BOT, langkahBotDadu(m), this.sim.acak) : mainCangkul(m, BOT, langkahBotCangkul(m))));
        this.sampaiBot = JEDA_BOT;
      }
    }
    this.jedaKapak = Math.max(0, this.jedaKapak - dt);
    this.langkahKapak(dt);
    if (kapak && kapak.lemparan.length < KAPAK.lemparan) {
      const p = this.sim.pemain.get(kapak.id);
      if (!p || !this.markas.dekat(p, 'papanKapak')) {
        this.s.kapak = null;
        this.berubah();
      }
    }
    this.langkahPancing(dt);
    this.duel.langkah(dt);
  }

  private berubah(): void {
    this.sim.tim.versi++;
  }

  // Kedai

  private kedai(p: PemainSimulasi, lakukan: Extract<AksiSantai, { a: 'kedai' }>['lakukan']): void {
    const { kedai } = this.s;
    const duduk = kedai.kursi.some((k) => k.id === p.id);
    if (lakukan === 'ikut') {
      if (duduk || kedai.kursi.length >= 4 || !this.markas.dekat(p, 'kedai')) return;
      kedai.kursi.push({ id: p.id, nama: this.sim.tim.pemain[p.id]!.nama });
      return this.berubah();
    }
    if (!duduk) return;
    if (lakukan === 'pergi') return this.bangunDariKursi(p.id);
    if (lakukan === 'dadu' || lakukan === 'cangkulan') {
      if (kedai.main && kedai.main.menang === null) return;
      const pemain: PesertaMeja[] = kedai.kursi.length > 1 ? structuredClone(kedai.kursi) : [...structuredClone(kedai.kursi), { id: BOT, nama: NAMA_BOT }];
      kedai.main = lakukan === 'dadu' ? daduBaru(pemain) : cangkulanBaru(pemain, this.sim.acak);
      this.sampaiBot = JEDA_BOT;
      return this.berubah();
    }
    this.main(() => {
      const m = kedai.main;
      if (!m) return false;
      if (m.jenis === 'dadu') return lakukan !== 'cangkul' && mainDadu(m, p.id, lakukan, this.sim.acak);
      return lakukan === 'cangkul' && mainCangkul(m, p.id, 'cangkul');
    });
  }

  private main(langkah: () => boolean): void {
    const m = this.s.kedai.main;
    if (!m || m.menang !== null || !langkah()) return;
    this.sampaiBot = JEDA_BOT;
    if (m.menang !== null) this.menangKedai(m.menang, m.pemain);
    this.berubah();
  }

  private menangKedai(id: number, pemain: readonly PesertaMeja[]): void {
    this.markas.kabar(`${pemain.find((k) => k.id === id)?.nama ?? ''} menang di kedai.`);
    if (id !== BOT) this.undi('kedai');
  }

  /** Permainan yang ditinggal salah satu pemainnya dihentikan. */
  private bangunDariKursi(id: number): void {
    const { kedai } = this.s;
    if (!kedai.kursi.some((k) => k.id === id)) return;
    kedai.kursi = kedai.kursi.filter((k) => k.id !== id);
    if (kedai.main?.pemain.some((k) => k.id === id)) kedai.main = null;
    this.berubah();
  }

  // Hadiah

  private undi(dari: 'kedai' | 'papanKapak' | 'kolam', peluang = PELUANG_HADIAH): void {
    const { hiasan, kostum } = this.markas.data!;
    const semua = [...HIASAN_HADIAH.filter((h) => dataHiasan(h).hadiah === dari), ...ID_KOSTUM.filter((k) => dataKostum(k).dari === dari)];
    const dapat = undiHadiah<string>(this.sim.acak, semua, [...hiasan, ...kostum], peluang);
    if (!dapat) return;
    if ((ID_KOSTUM as string[]).includes(dapat)) this.markas.hadiah('kostum', dapat as IdKostum);
    else this.markas.hadiah('hiasan', dapat as IdHiasan);
  }

  // Lempar kapak

  private get papan(): Potongan | undefined {
    return this.markas.bangunan.cari('papanKapak');
  }

  private mulaiKapak(p: PemainSimulasi): void {
    const kini = this.s.kapak;
    if (!this.markas.dekat(p, 'papanKapak')) return;
    if (kini && kini.id !== p.id && kini.lemparan.length < KAPAK.lemparan) return this.sim.kabari(p.id, 'Tunggu giliran. Temanmu masih melempar.');
    this.s.kapak = { id: p.id, lemparan: [] };
    this.jedaKapak = KAPAK.jeda;
    this.berubah();
  }

  private lempar(p: PemainSimulasi): void {
    const { kapak } = this.s;
    const b = this.papan;
    if (!b || kapak?.id !== p.id || kapak.lemparan.length >= KAPAK.lemparan || this.jedaKapak > 0 || this.terbang) return;
    const goyang = goyangKapak(this.sim.waktu);
    const mata = this.sim.tempur.mata(p);
    const arah = arahPandang({ terakhir: { putar: p.terakhir.putar + goyang.x, angguk: p.terakhir.angguk + goyang.y } });
    const s = sudutPutar(b.putar);
    const [dx, dz] = [mata.x - b.x, mata.z - b.z];
    const dari = { x: dx * Math.cos(s) - dz * Math.sin(s), z: dx * Math.sin(s) + dz * Math.cos(s) };
    const ke = { x: arah.x * Math.cos(s) - arah.z * Math.sin(s), z: arah.x * Math.sin(s) + arah.z * Math.cos(s) };
    if (dari.z < SASARAN.garis) return this.sim.kabari(p.id, 'Mundur ke belakang garis lempar.');
    this.jedaKapak = KAPAK.jeda;
    const t = ke.z < -0.05 ? (SASARAN.z - dari.z) / ke.z : Infinity;
    const x = dari.x + ke.x * t;
    const y = mata.y - b.y + arah.y * t - KAPAK.jatuh * (t / KAPAK.laju) ** 2 * 9.8 * 0.5 - SASARAN.y;
    const jauh = Math.min(t, 9);
    this.terbang = { n: --this.kapakKe, sisa: jauh / KAPAK.laju, x, y, di: { x: mata.x + arah.x * jauh, y: Math.max(0.1, mata.y + arah.y * jauh), z: mata.z + arah.z * jauh } };
    this.sim.catat({ j: 'peluru', n: this.kapakKe, jenis: 'kapak', oleh: p.id, ...mata, dx: arah.x, dy: arah.y, dz: arah.z, laju: KAPAK.laju });
  }

  /** Nilainya baru masuk setelah kapaknya sampai di papan. */
  private langkahKapak(dt: number): void {
    const { terbang } = this;
    const { kapak } = this.s;
    if (!terbang || (terbang.sisa -= dt) > 0) return;
    this.terbang = null;
    const { x, y } = terbang;
    const kena = Math.abs(x) <= SASARAN.tepi && Math.abs(y) <= SASARAN.tepi;
    this.sim.catat({ j: 'habis', n: terbang.n, ...terbang.di });
    if (!kapak) return;
    kapak.lemparan.push({ x: kena ? x : 9, y: kena ? y : 9, nilai: kena ? nilaiKapak(x, y) : 0 });
    if (kapak.lemparan.length >= KAPAK.lemparan) {
      const nilai = jumlahKapak(kapak);
      this.markas.kabar(`${this.sim.tim.pemain[kapak.id]?.nama ?? ''} mendapat ${nilai} poin di papan kapak.`);
      if (nilai >= KAPAK.menang) this.undi('papanKapak');
    }
    this.berubah();
  }

  // Memancing

  private memancing(p: PemainSimulasi): void {
    const kini = this.s.pancing[p.id];
    if (!this.markas.dekat(p, 'kolam')) return;
    if (!kini) {
      this.s.pancing[p.id] = { keadaan: 'tunggu' };
      this.pancing.set(p.id, PANCING.tungguMin + this.sim.acak() * (PANCING.tungguMaks - PANCING.tungguMin));
      return this.berubah();
    }
    this.berhentiMancing(p.id);
    if (kini.keadaan === 'tunggu') return this.sim.kabari(p.id, 'Terlalu cepat. Ikannya belum menggigit.');
    const m = this.markas.data!;
    const ikan = JENIS_IKAN[Math.floor(this.sim.acak() * JENIS_IKAN.length)]!;
    m.ikan = Math.min(SIMPAN.maksBekal, m.ikan + 1);
    this.markas.kabar(`${this.sim.tim.pemain[p.id]!.nama} mendapat ${ikan}.`);
    if (m.hiasan.some((h) => dataHiasan(h).hadiah === 'kolam')) this.undi('kolam', PANCING.peluangHiasan);
    else if (m.ikan >= PANCING.ikanPertama) this.undi('kolam');
    this.markas.berubah();
  }

  private langkahPancing(dt: number): void {
    for (const [id, sisa] of this.pancing) {
      const p = this.sim.pemain.get(id);
      const kini = this.s.pancing[id];
      if (!p || !kini || !this.markas.dekat(p, 'kolam')) {
        this.berhentiMancing(id);
        continue;
      }
      this.pancing.set(id, sisa - dt);
      if (sisa - dt > 0) continue;
      if (kini.keadaan === 'tunggu') {
        kini.keadaan = 'gigit';
        this.pancing.set(id, PANCING.jendela);
        this.berubah();
      } else {
        this.berhentiMancing(id);
        this.sim.kabari(id, 'Ikannya lepas.');
      }
    }
  }

  private berhentiMancing(id: number): void {
    this.pancing.delete(id);
    if (!this.s.pancing[id]) return;
    delete this.s.pancing[id];
    this.berubah();
  }


  kosongkan(): void {
    this.terbang = null;
    this.pancing.clear();
    this.duel.kosongkan();
    this.sim.tim.santai = santaiKosong();
  }
}
