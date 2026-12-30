import type { Monster } from '../../bersama/monster';
import { KAWANAN } from '../../data/monster';
import type { PemainSimulasi, Simulasi } from './simulasi';

const PUTARAN = Math.PI * 2;
const sudutDari = (p: PemainSimulasi, m: Monster) => Math.atan2(m.z - p.gerak.z, m.x - p.gerak.x);

/** Kerja sama antarmonster: memanggil kawan, mengepung, dan bergiliran menyerang. */
export class PengaturKawanan {
  /** Monster yang sudah sadar pada langkah sebelumnya. */
  private readonly sadar = new Set<number>();
  /** Yang sedang memanggil, beserta sisa waktunya. */
  private readonly memanggil = new Map<number, number>();
  /** Sisa jeda panggilan setiap ruangan. */
  private readonly jeda = new Map<number, number>();

  constructor(private readonly sim: Simulasi) {}

  kosongkan(): void {
    for (const d of [this.sadar, this.memanggil, this.jeda]) d.clear();
  }

  langkah(dt: number): void {
    this.panggil(dt);
    for (const m of this.sim.monster.values()) {
      m.giliran = true;
      m.tempatKepung = null;
    }
    for (const p of this.sim.berdiri) this.kepung(p);
  }

  /** Ikut menunggu giliran. Yang punya cara menyerang sendiri tidak diatur. */
  private bergiliran(m: Monster): boolean {
    return !m.besar && !m.pemilik && !m.data.tetap && !m.data.terkubur && !m.data.asap && !m.data.samar && !m.menempel;
  }

  private kepung(p: PemainSimulasi): void {
    const { sim } = this;
    const jarak = (m: Monster) => Math.hypot(m.x - p.gerak.x, m.z - p.gerak.z);
    const semua = [...sim.monster.values()].filter((m) => m.sadar && m.sasaranId === p.id && this.bergiliran(m) && jarak(m) <= KAWANAN.mulai);
    if (semua.length <= KAWANAN.penyerang) return;
    const urut = semua.sort((a, b) => Number(b.gerakanKe >= 0) - Number(a.gerakanKe >= 0) || jarak(a) - jarak(b));
    const menunggu = urut.slice(KAWANAN.penyerang).sort((a, b) => sudutDari(p, a) - sudutDari(p, b));
    // Urutan sudutnya dipertahankan, jadi mereka menyebar tanpa saling menyilang.
    const awal = sudutDari(p, menunggu[0]!) + KAWANAN.putar;
    menunggu.forEach((m, i) => {
      if (m.gerakanKe >= 0) return;
      m.giliran = false;
      const s = awal + (i / menunggu.length) * PUTARAN;
      const t = { x: p.gerak.x + Math.cos(s) * KAWANAN.jarak, z: p.gerak.z + Math.sin(s) * KAWANAN.jarak };
      // Di lorong atau di balik tembok tidak ada tempat mengepung, jadi ia tetap mendekat.
      if (sim.titikBebas(t) && sim.terhubung(p.gerak, t)) m.tempatKepung = t;
    });
  }

  /** Yang pertama menemukan pemain memanggil kawan di ruangannya yang belum tahu. */
  private panggil(dt: number): void {
    const { sim } = this;
    for (const [b, sisa] of this.jeda) {
      if (sisa <= dt) this.jeda.delete(b);
      else this.jeda.set(b, sisa - dt);
    }
    for (const id of this.sadar) if (!sim.monster.get(id)?.sadar) this.sadar.delete(id);
    for (const m of sim.monster.values()) {
      if (!m.sadar || this.sadar.has(m.id)) continue;
      this.sadar.add(m.id);
      if (m.data.kelas === 'bos' || m.menyamar || m.pemilik || m.data.tetap || this.jeda.has(m.bagian)) continue;
      this.jeda.set(m.bagian, KAWANAN.panggil.jeda);
      this.memanggil.set(m.id, KAWANAN.panggil.ancang);
    }
    for (const [id, sisa] of this.memanggil) {
      const m = sim.monster.get(id);
      const p = m && sim.pemain.get(m.sasaranId ?? 0);
      // Dibunuh, dibekukan, atau dibuat oleng sebelum sempat memanggil.
      if (!m || !p || !m.sadar || m.sisaBeku > 0 || m.sisaOleng > 0) this.memanggil.delete(id);
      else if (sisa > dt) this.memanggil.set(id, sisa - dt);
      else {
        this.memanggil.delete(id);
        for (const n of sim.monster.values()) {
          if (n === m || n.sadar || n.tidur || n.menyamar || n.pemilik || n.data.tetap || n.bagian !== m.bagian) continue;
          if (Math.hypot(n.x - m.x, n.z - m.z) <= KAWANAN.panggil.r) n.datangi(p.gerak);
        }
      }
    }
  }
}
