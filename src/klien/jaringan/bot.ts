import { MASUKAN_DIAM, tinggiMata, type Masukan } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import { dataSenjata, DATA_JENIS, JURUS, type JenisSenjata } from '../../data/senjata';
import { diDalam, type Objek } from '../../bersama/ruangan';
import { kartuTersedia } from '../../bersama/tawaran-kartu';
import { cabangBerikut } from '../../bersama/tempat';
import { JARINGAN } from '../../data/jaringan';
import type { PemainSimulasi, Simulasi } from './simulasi';

const DEKAT: ReadonlySet<JenisSenjata> = new Set(['pedang', 'perisai', 'lonceng']);

/** Di dekat elite dan bos, stamina disisakan untuk menghindar. */
const CADANGAN_STAMINA = 35;

/** Pemain buatan untuk tes dan simulasi keseimbangan. Membaca simulasi langsung dan bermain sewajarnya. */
export class Bot {
  private nomor = 0;
  private jalur: { x: number; z: number }[] = [];
  private umurJalur = 0;
  private tahanTarik = 0;
  private arahPutar = 1;
  private jurusLalu = false;
  private padamLalu: Simulasi['bos']['padam'] = null;
  private lalai = false;
  /** Lama setiap yang menyamar terlihat dari dekat. */
  private readonly curiga = new Map<number, number>();

  private tetap = { x: Infinity, z: 0, sejak: 0 };
  private getar = { putar: 0, angguk: 0 };

  /** `galat` adalah melesetnya bidikan dalam radian, karena tangan manusia tidak setepat mesin. */
  constructor(private readonly sim: Simulasi, readonly id: number, private readonly acak: () => number, private readonly galat = 0) {}

  masukan(): Masukan {
    const p = this.sim.pemain.get(this.id)!;
    const m: Masukan = { ...MASUKAN_DIAM, nomor: ++this.nomor, putar: p.terakhir.putar };
    const senjata = this.sim.tim.pemain[this.id]?.senjata;
    if (p.sisaJatuh > 0) return m;
    if (this.sim.tim.babak !== 'dungeon') {
      this.memilih();
      return m;
    }
    if (!senjata) return this.ambilSenjata(m);
    const musuh = this.sim.ekspedisi.tertidur ? null : this.pilih();
    if (!musuh) {
      this.jelajah(m);
      return m;
    }
    const jenis = dataSenjata(senjata.id).jenis;
    const data = DATA_JENIS[jenis];
    const { x, z } = p.gerak;
    if (p.nyawa < p.sifat.nyawaMaks * 0.4) {
      const slot = this.sim.tim.pemain[this.id]!.bekal.indexOf('potionNyawa');
      if (slot >= 0) this.sim.aksi(this.id, { a: 'bekal', slot });
    }
    // Saat lilin padam ia berjongkok diam, walau kadang terlambat menyadarinya.
    const { padam } = this.sim.bos;
    if (padam !== this.padamLalu) {
      this.padamLalu = padam;
      this.lalai = this.acak() < 0.15;
    }
    if (padam && !this.lalai) return { ...m, jongkok: true };
    // Berpindah ke pilar yang bertahan begitu waktunya tinggal cukup untuk berlari.
    const { runtuh } = this.sim.bos;
    if (runtuh) {
      const d = Math.hypot(runtuh.di.x - x, runtuh.di.z - z);
      if (d > runtuh.data.r - 0.8 && (d / 3.6 + 1.2 > runtuh.sisa || runtuh.sisa < 2)) {
        this.dekati(m, runtuh.di, 1.6);
        return m;
      }
      if (d <= runtuh.data.r && runtuh.sisa < 1.5) return m;
    }
    if (this.hindariBahaya(m, p)) return m;
    if (p.debuff.dihisap && this.sim.berdiri.length === 1 && p.gerak.stamina > 25) {
      return { ...m, hindar: true, maju: 1 };
    }
    // Bos baru bangun setelah semua pemain masuk ke arenanya.
    if (musuh.tidur) {
      this.dekati(m, musuh, 7);
      return m;
    }
    const mata = { x, y: p.gerak.y + tinggiMata(false), z };
    const jarak = Math.hypot(musuh.x - x, musuh.z - z);
    const terlihat = !this.sim.fisika.terhalang(mata, { x: musuh.x, y: musuh.data.tinggi * 0.7, z: musuh.z });
    const bidikY = musuh.data.tinggi * (DEKAT.has(jenis) ? 0.6 : 0.65);
    m.putar = Math.atan2(x - musuh.x, z - musuh.z);
    m.angguk = Math.atan2(bidikY - mata.y, Math.max(0.3, jarak));
    if (this.galat && this.nomor % 9 === 0) this.getar = { putar: this.meleset(), angguk: this.meleset() };
    m.putar += this.getar.putar;
    m.angguk += this.getar.angguk;

    const jangkauan = DEKAT.has(jenis) ? data.jangkauan + musuh.data.jariJari - 0.4 : Math.min(13, data.jangkauan * 0.7);
    if (!terlihat || jarak > jangkauan) {
      this.menuju(m, musuh, p.gerak);
      m.lari = p.gerak.stamina > 45 && jarak > jangkauan + 3;
      return m;
    }
    this.jalur = [];

    const diserang = this.ancaman(p.id, x, z);
    // Menghindar ke samping saat pukulan hampir mendarat; perisai dan pedang menahannya.
    if (diserang) {
      if (jenis === 'pedang' && p.gerak.jedaJurus <= 0) m.jurus = !this.jurusLalu;
      else if (jenis === 'perisai' && !diserang.menerjang && p.gerak.stamina > 15) {
        m.tahan = true;
        m.putar = Math.atan2(x - diserang.x, z - diserang.z);
      } else if (diserang.ancang < 0.2 && p.gerak.stamina > 25) {
        if (p.gerak.jedaHindar <= 0) this.arahPutar = this.acak() < 0.5 ? -1 : 1;
        m.hindar = true;
        m.samping = this.arahPutar;
      }
      this.jurusLalu = m.jurus;
      if (m.jurus || m.tahan || m.hindar) return m;
    }

    // Menjaga jarak dengan senjata jarak jauh.
    if (!DEKAT.has(jenis) && jarak < 6) m.maju = -1;
    m.samping = jarak < 4 ? this.arahPutar : 0;
    if (this.acak() < 0.01) this.arahPutar *= -1;

    m.jurus = !this.jurusLalu && p.gerak.jedaJurus <= 0 && this.mauJurus(jenis, p, jarak);
    this.jurusLalu = m.jurus;
    if (jenis === 'busur') {
      // Lepaskan tali setelah tarikan penuh.
      this.tahanTarik = p.gerak.tarik >= 1 && p.gerak.jedaSerang <= 0 ? 0 : this.tahanTarik + 1;
      m.serang = this.tahanTarik > 1;
    } else m.serang = !musuh.besar || jarak > 6 || p.gerak.stamina > CADANGAN_STAMINA;
    return m;
  }

  /** Keluar dari lingkaran bahaya di lantai sebelum mengenai. */
  private hindariBahaya(m: Masukan, p: PemainSimulasi): boolean {
    const { x, z } = p.gerak;
    // Kadang terlambat bereaksi, seperti pemain sungguhan.
    const b = this.sim.bahaya.isi.find((b) => b.jenis !== 'tumbuh' && b.sisa < 0.9 && Math.sin(b.x * 91 + b.z * 47 + this.id) > -0.4 && Math.hypot(b.x - x, b.z - z) < b.r + 0.5);
    if (!b) return false;
    // Lantai bergetar: berhenti bergerak sampai kelabangnya menyembul.
    if (b.jenis === 'getar') return true;
    m.putar = Math.hypot(b.x - x, b.z - z) < 0.05 ? this.acak() * 6 : Math.atan2(b.x - x, b.z - z);
    m.maju = 1;
    m.lari = true;
    m.hindar = b.sisa < 0.3 && p.gerak.stamina > 25;
    return true;
  }

  private mauJurus(jenis: JenisSenjata, p: PemainSimulasi, jarak: number): boolean {
    if (jenis === 'pedang') return false;
    if (jenis === 'buku') return this.sim.berdiri.some((q) => q.nyawa < q.sifat.nyawaMaks * 0.7 && Math.hypot(q.gerak.x - p.gerak.x, q.gerak.z - p.gerak.z) < JURUS.doa.radius);
    if (jenis === 'lonceng') return true;
    if (jenis === 'mage') return jarak > 3;
    return true;
  }

  /** Kira-kira berdistribusi normal. */
  private meleset(): number {
    return (this.acak() + this.acak() + this.acak() - 1.5) * 2 * this.galat;
  }

  private memilih(): void {
    const { tim } = this.sim;
    const kartu = tim.ekspedisi ? kartuTersedia(tim.ekspedisi, this.id) : [];
    if (tim.babak === 'kartu' && kartu.length) this.sim.aksi(this.id, { a: 'kartu', id: kartu[Math.floor(this.acak() * kartu.length)]! });
    if (tim.babak !== 'peta' || tim.ekspedisi!.suara[this.id] !== undefined) return;
    const cabang = cabangBerikut(tim);
    this.sim.aksi(this.id, { a: 'suara', ke: cabang[Math.floor(this.acak() * cabang.length)]!.nomor });
  }

  private ambilSenjata(m: Masukan): Masukan {
    const meja = this.sim.ruangan.objek.find((o) => o.jenis === 'meja');
    const isi = this.sim.tim.meja;
    if (!meja || !isi.length) return m;
    if (this.dekati(m, meja, 2.4)) this.sim.aksi(this.id, { a: 'ambil', n: isi[Math.floor(this.acak() * isi.length)]!.n });
    return m;
  }

  /** Membuka pintu, mengambil semua isi dungeon, lalu keluar. */
  private jelajah(m: Masukan): void {
    const { sim } = this;
    const { objek } = sim.tim;
    const terkunci = this.terkunci;
    const saya = sim.pemain.get(this.id)!;
    if (saya.kerja) {
      m.interaksi = true;
      return;
    }
    const perlu = sim.ruangan.objek.filter((o) => {
      if (o.jenis === 'pintu') return !!objek[o.id] && o.kunci !== 'bersih';
      return (o.jenis === 'peti' || o.jenis === 'sumber') && !objek[o.id];
    });
    const jarak = (o: Objek) => Math.hypot(o.x - saya.gerak.x, o.z - saya.gerak.z);
    // Pintu elite dibuka paling akhir, setelah ruangan lain kosong.
    const urutan = (o: Objek) => jarak(o) + (o.jenis === 'pintu' && o.bagian ? 1000 : 0) + (terkunci.has(o.bagian) && o.jenis !== 'pintu' ? 2000 : 0);
    const tuju = perlu.sort((a, b) => urutan(a) - urutan(b))[0] ?? sim.ruangan.objek.find((o) => o.jenis === 'gerbang');
    if (this.buru(m, tuju)) return;
    if (!tuju || !this.dekati(m, tuju, 2.2)) return;
    if (tuju.jenis === 'pintu' && tuju.bagian === 0 && sim.tim.siap.includes(this.id)) return;
    m.interaksi = true;
    sim.aksi(this.id, { a: 'pakai', id: tuju.id });
  }

  /** Menjelajahi ruangan yang masih dijaga, supaya monster yang bersembunyi keluar. */
  private buru(m: Masukan, tuju: Objek | undefined): boolean {
    const { sim } = this;
    if (sim.ekspedisi.tertidur || (tuju?.jenis === 'gerbang' && !sim.tim.objek[tuju.id])) return false;
    const terkunci = this.terkunci;
    const dijaga = sim.ruangan.bagian.findIndex((_, i) => i > 0 && !terkunci.has(i) && sim.ekspedisi.penjaga(i) > 0);
    // Peti dan titik panen di ruangan yang sudah bersih tetap diambil dulu.
    if (dijaga < 0 || (tuju && (tuju.jenis === 'peti' || tuju.jenis === 'sumber') && !terkunci.has(tuju.bagian) && (tuju.jenis === 'sumber' || !sim.ekspedisi.penjaga(tuju.bagian)))) return false;
    const { jaga, x, z } = sim.ruangan.bagian[dijaga]!;
    const titik = jaga.length ? jaga : [{ x, z }];
    this.dekati(m, titik[Math.floor(this.nomor / 150) % titik.length]!, 1);
    return true;
  }

  /** Ruangan yang pintunya masih tertutup. */
  private get terkunci(): Set<number> {
    const { objek, bagian } = this.sim.ruangan;
    return new Set(objek.filter((o) => o.jenis === 'pintu' && this.sim.tim.objek[o.id]).flatMap((o) => (o.kunci === 'bersih' ? bagian.map((_, i) => i).filter((i) => i > o.bagian) : [o.bagian])));
  }

  private dekati(m: Masukan, ke: { x: number; z: number }, jarak: number): boolean {
    const { x, z } = this.sim.pemain.get(this.id)!.gerak;
    if (Math.hypot(ke.x - x, ke.z - z) <= jarak) return true;
    this.menuju(m, ke, { x, z });
    m.lari = true;
    return false;
  }

  /** Musuh yang memburu didahulukan, lalu yang terdekat. */
  private pilih(): Monster | null {
    const { x, z } = this.sim.pemain.get(this.id)!.gerak;
    let terbaik: Monster | null = null;
    let nilai = Infinity;
    const terkunci = this.terkunci;
    for (const m of this.sim.monster.values()) {
      // Akar teman didahulukan. Akar sendiri hanya dipotong kalau tidak ada yang bisa menolong.
      if (m.mengikat === this.id && this.sim.berdiri.some((p) => p.id !== this.id && !p.debuff.terikat)) continue;
      if (m.terkubur || (m.menyamar && !this.curigai(m, x, z))) continue;
      if (terkunci.has(m.bagian) && !diDalam(this.sim.ruangan.bagian[m.bagian]!, { x, z })) continue;
      const n = Math.hypot(m.x - x, m.z - z) - (m.sadar ? 6 : 0) - (m.mengikat ? 40 : 0);
      if (n < nilai) {
        nilai = n;
        terbaik = m;
      }
    }
    return terbaik;
  }

  /** Seperti pemain yang memanggil dan menunggu jawaban, ia butuh beberapa detik untuk yakin. */
  private curigai(m: Monster, x: number, z: number): boolean {
    if (Math.hypot(m.x - x, m.z - z) > 9) return false;
    const lama = (this.curiga.get(m.id) ?? 0) + 1 / JARINGAN.masukanPerDetik;
    this.curiga.set(m.id, lama);
    return lama > 2.5 + (1 + Math.sin(m.id * 78 + this.id)) * 2.5;
  }

  private ancaman(id: number, x: number, z: number): Monster | null {
    for (const m of this.sim.monster.values()) {
      if (m.gerakanKe < 0 || m.sasaranId !== id) continue;
      const g = m.data.gerakan[m.gerakanKe]!;
      const d = Math.hypot(m.x - x, m.z - z);
      if ((m.menerjang && d < 4) || (m.ancang > 0 && m.ancang < 0.45 && d <= g.sampai + 0.8)) return m;
    }
    return null;
  }

  private menuju(m: Masukan, ke: { x: number; z: number }, dari: { x: number; z: number }): void {
    if (this.umurJalur-- <= 0 || !this.jalur.length) {
      this.jalur = this.sim.cariJalan(dari, ke);
      this.umurJalur = 10;
    }
    while (this.jalur.length > 1 && Math.hypot(this.jalur[0]!.x - dari.x, this.jalur[0]!.z - dari.z) < 0.5) this.jalur.shift();
    const t = this.jalur[0];
    if (!t) return;
    m.putar = Math.atan2(dari.x - t.x, dari.z - t.z);
    m.maju = 1;
    // Tersangkut di sudut: menyamping sebentar, bergantian kiri dan kanan.
    if (Math.hypot(dari.x - this.tetap.x, dari.z - this.tetap.z) > 0.4) this.tetap = { ...dari, sejak: this.nomor };
    const lama = this.nomor - this.tetap.sejak;
    if (lama > 60) {
      m.samping = lama % 80 < 40 ? 1 : -1;
      m.maju = lama % 160 < 80 ? 0 : -1;
    }
  }
}
