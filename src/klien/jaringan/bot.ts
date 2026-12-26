import { MASUKAN_DIAM, tinggiMata, type Masukan } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import { dataSenjata, DATA_JENIS, type JenisSenjata } from '../../data/senjata';
import type { Simulasi } from './simulasi';

const DEKAT: ReadonlySet<JenisSenjata> = new Set(['pedang', 'perisai', 'lonceng']);

/** Pemain buatan untuk tes dan simulasi keseimbangan. Membaca simulasi langsung dan bermain sewajarnya. */
export class Bot {
  private nomor = 0;
  private jalur: { x: number; z: number }[] = [];
  private umurJalur = 0;
  private tahanTarik = 0;
  private arahPutar = 1;
  private jurusLalu = false;

  constructor(private readonly sim: Simulasi, readonly id: number, private readonly acak: () => number) {}

  masukan(): Masukan {
    const p = this.sim.pemain.get(this.id)!;
    const m: Masukan = { ...MASUKAN_DIAM, nomor: ++this.nomor, putar: p.terakhir.putar };
    const senjata = this.sim.tim.pemain[this.id]?.senjata;
    const musuh = this.pilih();
    if (!musuh || !senjata || p.sisaJatuh > 0) return m;
    const jenis = dataSenjata(senjata.id).jenis;
    const data = DATA_JENIS[jenis];
    const { x, z } = p.gerak;
    const mata = { x, y: p.gerak.y + tinggiMata(false), z };
    const jarak = Math.hypot(musuh.x - x, musuh.z - z);
    const terlihat = !this.sim.fisika.terhalang(mata, { x: musuh.x, y: musuh.data.tinggi * 0.7, z: musuh.z });
    const bidikY = musuh.data.tinggi * (DEKAT.has(jenis) ? 0.6 : 0.65);
    m.putar = Math.atan2(x - musuh.x, z - musuh.z);
    m.angguk = Math.atan2(bidikY - mata.y, Math.max(0.3, jarak));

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

    m.jurus = !this.jurusLalu && p.gerak.jedaJurus <= 0 && this.mauJurus(jenis, p.nyawa / p.sifat.nyawaMaks, jarak);
    this.jurusLalu = m.jurus;
    if (jenis === 'busur') {
      // Lepaskan tali setelah tarikan penuh.
      this.tahanTarik = p.gerak.tarik >= 1 && p.gerak.jedaSerang <= 0 ? 0 : this.tahanTarik + 1;
      m.serang = this.tahanTarik > 1;
    } else m.serang = true;
    return m;
  }

  private mauJurus(jenis: JenisSenjata, bagianNyawa: number, jarak: number): boolean {
    if (jenis === 'pedang') return false;
    if (jenis === 'buku') return bagianNyawa < 0.7;
    if (jenis === 'lonceng') return true;
    if (jenis === 'mage') return jarak > 3;
    return true;
  }

  /** Musuh yang memburu didahulukan, lalu yang terdekat. */
  private pilih(): Monster | null {
    const { x, z } = this.sim.pemain.get(this.id)!.gerak;
    let terbaik: Monster | null = null;
    let nilai = Infinity;
    for (const m of this.sim.monster.values()) {
      const n = Math.hypot(m.x - x, m.z - z) - (m.sadar ? 6 : 0);
      if (n < nilai) {
        nilai = n;
        terbaik = m;
      }
    }
    return terbaik;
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

  private menuju(m: Masukan, ke: Monster, dari: { x: number; z: number }): void {
    if (this.umurJalur-- <= 0 || !this.jalur.length) {
      this.jalur = this.sim.cariJalan(dari, ke);
      this.umurJalur = 10;
    }
    while (this.jalur.length > 1 && Math.hypot(this.jalur[0]!.x - dari.x, this.jalur[0]!.z - dari.z) < 0.5) this.jalur.shift();
    const t = this.jalur[0];
    if (!t) return;
    m.putar = Math.atan2(dari.x - t.x, dari.z - t.z);
    m.maju = 1;
  }
}
