import { ambilAcak, ambilBerbobot, buatAcak } from '../../bersama/acak';
import type { Titik } from '../../bersama/ruangan';
import { JENIS_TEROR, TEROR, type JenisTeror } from '../../data/teror';
import type { PemainSimulasi, Simulasi } from './simulasi';

/** Memilih kapan dungeon yang sepi terasa salah. Hanya mengirim kejadian; tidak mengubah jalannya permainan. */
export class PengaturTeror {
  private acak: () => number = Math.random;
  private sisa = 0;
  private tenang = 0;
  private lalu: JenisTeror | null = null;

  constructor(private readonly sim: Simulasi) {
    this.kosongkan();
  }

  /** Angka acaknya sendiri, supaya monster dan isi dungeon tidak ikut bergeser. */
  kosongkan(): void {
    this.acak = buatAcak(this.sim.ruangan.seed ^ 0x7e404);
    this.tenang = 0;
    this.lalu = null;
    this.aturJeda();
  }

  langkah(dt: number): void {
    const { sim } = this;
    const e = sim.tim.ekspedisi;
    if (!e || sim.tim.babak !== 'dungeon' || !sim.berdiri.length) return;
    const semua = [...sim.monster.values()];
    if (semua.some((m) => m.data.kelas === 'bos' && !m.tidur)) return;
    this.tenang = semua.some((m) => m.sadar || m.keadaan === 'curiga' || m.keadaan === 'mencari') ? 0 : this.tenang + dt;
    if (this.tenang < TEROR.tenang || (this.sisa -= dt) > 0) return;
    this.aturJeda();
    const korban = ambilBerbobot(this.acak, sim.berdiri, (p) => 1 + this.terpisah(p));
    const bobot = TEROR.bobot[e.wilayah];
    const jenis = ambilBerbobot(this.acak, JENIS_TEROR.filter((j) => j !== this.lalu && bobot[j] > 0), (j) => bobot[j]);
    this.pasang(jenis, korban);
  }

  /** Kalau tempatnya tidak cocok, korbannya mendengar langkah saja. */
  pasang(jenis: JenisTeror, korban: PemainSimulasi): void {
    const di = jenis === 'sosok' ? this.tempatSosok(korban) : jenis === 'ketukan' ? this.asalKetukan(korban) : { x: korban.gerak.x, z: korban.gerak.z };
    if (!di) return this.pasang('langkah', korban);
    this.lalu = jenis;
    this.sim.catat({ j: 'teror', jenis, id: korban.id, x: di.x, z: di.z, lama: TEROR.lama[jenis] });
  }

  private aturJeda(): void {
    const [min, maks] = TEROR.jeda;
    const dalam = Math.max(TEROR.palingCepat, 1 - TEROR.makinDalam * (this.sim.tim?.ekspedisi?.lapis ?? 0));
    this.sisa = (min + this.acak() * (maks - min)) * dalam;
  }

  /** Jarak ke teman terdekat, jadi yang memisahkan diri lebih sering diganggu. */
  private terpisah(p: PemainSimulasi): number {
    const jarak = this.sim.berdiri.filter((q) => q !== p).map((q) => Math.hypot(q.gerak.x - p.gerak.x, q.gerak.z - p.gerak.z));
    return jarak.length ? Math.min(20, ...jarak) / 4 : 0;
  }

  private tempatSosok(p: PemainSimulasi): Titik | null {
    const { sim } = this;
    if (sim.tim.ekspedisi?.anomali.includes('gelapTotal')) return null;
    const { jarak, sudut, jauhMonster } = TEROR.sosok;
    for (let coba = 0; coba < 16; coba++) {
      const s = p.terakhir.putar + (this.acak() * 2 - 1) * sudut;
      const r = jarak[0] + this.acak() * (jarak[1] - jarak[0]);
      const t = { x: p.gerak.x - Math.sin(s) * r, z: p.gerak.z - Math.cos(s) * r };
      if (!sim.titikBebas(t) || sim.fisika.terhalang({ x: p.gerak.x, y: 1.6, z: p.gerak.z }, { ...t, y: 1.5 })) continue;
      if (sim.berdiri.some((q) => Math.hypot(q.gerak.x - t.x, q.gerak.z - t.z) < jarak[0] - 1)) continue;
      if ([...sim.monster.values()].every((m) => Math.hypot(m.x - t.x, m.z - t.z) >= jauhMonster)) return t;
    }
    return null;
  }

  private asalKetukan(p: PemainSimulasi): Titik {
    const pintu = this.sim.ruangan.objek.filter((o) => o.jenis === 'pintu' && this.sim.tim.objek[o.id] && Math.hypot(o.x - p.gerak.x, o.z - p.gerak.z) < 18);
    if (pintu.length) return ambilAcak(this.acak, pintu);
    const s = this.acak() * Math.PI * 2;
    const r = TEROR.ketukan[0] + this.acak() * (TEROR.ketukan[1] - TEROR.ketukan[0]);
    return { x: p.gerak.x + Math.cos(s) * r, z: p.gerak.z + Math.sin(s) * r };
  }
}
