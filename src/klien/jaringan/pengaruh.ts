import type { Monster } from '../../bersama/monster';
import { diDalam } from '../../bersama/ruangan';
import { anomaliTerasa } from '../../bersama/sifat';
import type { SumberSuara, Titik3 } from '../../bersama/suara';
import { gabunganAktif } from '../../bersama/tanda';
import { ANGKA_ANOMALI } from '../../data/anomali';
import { RAMUAN } from '../../data/bekal';
import { DATA_DEBUFF, DEBUFF, SEBAB_DEBUFF, type Debuff } from '../../data/debuff';
import { ANGKA_GABUNGAN, type IdGabungan } from '../../data/gabungan';
import { BATAS_BUFF } from '../../data/karakter';
import { IRAMA } from '../../data/senjata';
import { API_MENYEBAR } from '../../data/wilayah';
import type { PemainSimulasi, Simulasi } from './simulasi';

interface Jejak {
  id: number;
  x: number;
  z: number;
  sisa: number;
}

/** Monster memeriksa jejak dua kali per detik. */
const JEDA_CIUM = 0.5;

/** Hal yang terjadi di luar serangan: gabungan tim, debuff, anomali, suara palsu, dan bola nyawa. */
export class Pengaruh {
  private gabungan: ReadonlySet<IdGabungan> = new Set();
  private umpan: (SumberSuara & { sisa: number })[] = [];
  private bola: { n: number; x: number; z: number; sisa: number }[] = [];
  private jejak: Jejak[] = [];
  private nomor = 0;
  private sampaiCium = 0;
  private readonly racunKabut = new Map<number, number>();

  constructor(private readonly sim: Simulasi) {}

  punya(id: IdGabungan): boolean {
    return this.gabungan.has(id);
  }

  segarkan(): void {
    this.gabungan = new Set(gabunganAktif(this.sim.tim));
  }

  kosongkan(): void {
    this.umpan = [];
    this.bola = [];
    this.jejak = [];
    this.racunKabut.clear();
  }

  /** Bunyi yang bukan berasal dari pemain. */
  get suara(): readonly SumberSuara[] {
    return this.umpan;
  }

  langkah(dt: number): void {
    this.umpan = this.umpan.filter((u) => (u.sisa -= dt) > 0);
    this.langkahBola(dt);
    const kena = new Map(this.sim.berdiri.map((p) => [p, anomaliTerasa(this.sim.tim, p.id)]));
    for (const [p, anomali] of kena) {
      this.detakDebuff(p, dt);
      if (anomali.includes('kabutRacun')) this.hirupKabut(p, dt);
      if (anomali.includes('rawaDarah')) this.tinggalkanJejak(p);
      this.jerit(p, dt);
    }
    this.ikutiJejak(dt);
    this.jalarkanApi(dt);
  }

  beriDebuff(p: PemainSimulasi, jenis: Debuff): void {
    if (this.sim.tumbang(p)) return;
    p.debuff[jenis] = DATA_DEBUFF[jenis].lama;
    this.sim.catat({ j: 'debuff', id: p.id, jenis });
  }

  /** Menghapus satu debuff, dari yang masih paling lama. */
  hapusDebuff(p: PemainSimulasi): void {
    const [jenis] = DEBUFF.filter((d) => p.debuff[d]).sort((a, b) => p.debuff[b]! - p.debuff[a]!);
    if (jenis) delete p.debuff[jenis];
  }

  jumlahDebuff(p: PemainSimulasi, kunci: 'kecepatan' | 'sembuhTerima'): number {
    let n = 0;
    for (const d of DEBUFF) if (p.debuff[d]) n += DATA_DEBUFF[d][kunci] ?? 0;
    return n;
  }

  /** Pemain hanya menampung beberapa buff sementara sekaligus. Yang paling cepat habis digeser. */
  batasiSementara(p: PemainSimulasi): void {
    const semua = [
      ...IRAMA.flatMap((j) => (p.irama[j] ? [{ sisa: p.irama[j].sisa, hapus: () => delete p.irama[j] }] : [])),
      ...RAMUAN.flatMap((r) => (p.ramuan[r] ? [{ sisa: p.ramuan[r], hapus: () => delete p.ramuan[r] }] : [])),
    ].sort((a, b) => a.sisa - b.sisa);
    for (const s of semua.slice(0, Math.max(0, semua.length - BATAS_BUFF.sementara))) s.hapus();
  }

  sembunyikan(p: PemainSimulasi, lama: number): void {
    p.sisaSembunyi = Math.max(p.sisaSembunyi, lama);
  }

  /** Musuh beku yang terbakar. */
  uap(m: Monster): void {
    if (!this.punya('uap')) return;
    for (const p of this.sim.berdiri) this.sembunyikan(p, ANGKA_GABUNGAN.uap.lama);
    this.sim.catat({ j: 'area', jenis: 'uap', x: m.x, y: 0, z: m.z, r: 5, lama: ANGKA_GABUNGAN.uap.lama });
  }

  jatuhkanBola(m: Monster): void {
    const { lama } = ANGKA_GABUNGAN.jantungBeku;
    const b = { n: ++this.nomor, x: m.x, z: m.z, sisa: lama };
    this.bola.push(b);
    this.sim.catat({ j: 'bola', n: b.n, x: b.x, z: b.z, lama });
  }

  pasangSuaraPalsu(p: PemainSimulasi, di: Titik3): void {
    const data = p.sifat.daya.suaraPalsu;
    if (!data || p.jedaPalsu > 0) return;
    p.jedaPalsu = data.jeda;
    this.umpan.push({ id: -1, x: di.x, y: Math.max(0.5, di.y), z: di.z, jangkauan: data.jangkauan, sisa: data.lama });
    this.sim.catat({ j: 'area', jenis: 'umpan', x: di.x, y: 0, z: di.z, r: 1, lama: data.lama });
  }

  private langkahBola(dt: number): void {
    this.bola = this.bola.filter((b) => {
      const p = this.sim.berdiri.find((t) => t.nyawa < t.sifat.nyawaMaks && Math.hypot(t.gerak.x - b.x, t.gerak.z - b.z) <= ANGKA_GABUNGAN.jantungBeku.jarak);
      if (p) this.sim.catat({ j: 'sembuh', id: p.id, jumlah: Math.round(this.sim.tempur.sembuhkan(p, ANGKA_GABUNGAN.jantungBeku.nyawa)) });
      const habis = !!p || (b.sisa -= dt) <= 0;
      if (habis) this.sim.catat({ j: 'bolaHabis', n: b.n });
      return !habis;
    });
  }

  private detakDebuff(p: PemainSimulasi, dt: number): void {
    for (const d of DEBUFF) {
      const sisa = p.debuff[d];
      if (!sisa) continue;
      if (sisa <= dt) delete p.debuff[d];
      else p.debuff[d] = sisa - dt;
      const perDetik = DATA_DEBUFF[d].nyawaPerDetik;
      if (perDetik) this.sim.tempur.sakiti(p, -perDetik * Math.min(dt, sisa), SEBAB_DEBUFF[d]);
    }
  }

  /** Ruang Persenjataan aman dari kabut. */
  private hirupKabut(p: PemainSimulasi, dt: number): void {
    const aman = this.sim.ruangan.bagian.some((b) => b.jenis === 'persenjataan' && diDalam(b, p.gerak));
    const { jeda, nyawa } = ANGKA_ANOMALI.kabutRacun;
    let lama = (this.racunKabut.get(p.id) ?? 0) + (aman ? 0 : dt);
    if (lama >= jeda) {
      lama -= jeda;
      this.sim.tempur.sakiti(p, nyawa, 'karena menghirup kabut racun');
    }
    this.racunKabut.set(p.id, lama);
  }

  private tinggalkanJejak(p: PemainSimulasi): void {
    const { jarakJejak, lamaJejak } = ANGKA_ANOMALI.rawaDarah;
    const akhir = this.jejak.findLast((j) => j.id === p.id);
    if (akhir && Math.hypot(akhir.x - p.gerak.x, akhir.z - p.gerak.z) < jarakJejak) akhir.sisa = lamaJejak;
    else this.jejak.push({ id: p.id, x: p.gerak.x, z: p.gerak.z, sisa: lamaJejak });
  }

  /** Monster yang belum memburu siapa pun berjalan ke jejak paling baru di dekatnya. */
  private ikutiJejak(dt: number): void {
    if (!this.jejak.length) return;
    this.jejak = this.jejak.filter((j) => (j.sisa -= dt) > 0);
    this.sampaiCium -= dt;
    if (this.sampaiCium > 0) return;
    this.sampaiCium = JEDA_CIUM;
    for (const m of this.sim.monster.values()) {
      if (m.sadar) continue;
      let baru: Jejak | null = null;
      for (const j of this.jejak) if (Math.hypot(j.x - m.x, j.z - m.z) <= ANGKA_ANOMALI.rawaDarah.jarakCium && (!baru || j.sisa > baru.sisa)) baru = j;
      if (baru && Math.hypot(baru.x - m.x, baru.z - m.z) > 0.5) m.datangi(baru);
    }
  }

  private jerit(p: PemainSimulasi, dt: number): void {
    p.jedaJerit = Math.max(0, p.jedaJerit - dt);
    const { volume, jeda, jarak, kuat, lama } = ANGKA_GABUNGAN.jeritanBeku;
    if (!this.punya('jeritanBeku') || p.jedaJerit > 0 || p.terakhir.volume < volume) return;
    p.jedaJerit = jeda;
    for (const m of this.sim.monster.values()) if (Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z) <= jarak) m.lambatkan(kuat * p.sifat.kaliLambat, lama);
    this.sim.catat({ j: 'area', jenis: 'jeritan', x: p.gerak.x, y: p.gerak.y, z: p.gerak.z, r: jarak, lama: 0.8 });
  }

  /** Ciri Hutan Bangkai: api pada musuh menjalar ke pemain yang terlalu dekat. */
  private jalarkanApi(dt: number): void {
    if (this.sim.tim.ekspedisi?.wilayah !== API_MENYEBAR.wilayah) return;
    const terbakar = [...this.sim.monster.values()].filter((m) => m.bakar.sisa > 0);
    if (!terbakar.length) return;
    for (const p of this.sim.berdiri) {
      const dekat = terbakar.some((m) => Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z) - m.data.jariJari <= API_MENYEBAR.jarak);
      if (dekat) this.sim.tempur.sakiti(p, API_MENYEBAR.damagePerDetik * dt, 'terbakar api yang menjalar');
    }
  }
}
