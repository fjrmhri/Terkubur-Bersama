import { LAMA_ADEGAN, type JenisAdegan } from '../../data/adegan';
import type { IdCerita } from '../../bersama/simpanan';
import type { NomorWilayah } from '../../data/wilayah';
import type { Simulasi } from './simulasi';

/** Cutscene menurut jam host. Selama berjalan, monster dan pemain berhenti, tetapi voice tetap menyala. */
export class PengaturAdegan {
  constructor(private readonly sim: Simulasi) {}

  get berjalan(): boolean {
    return !!this.sim.tim.adegan;
  }

  putar(jenis: JenisAdegan, wilayah: NomorWilayah): void {
    this.sim.tim.adegan = { jenis, wilayah, mulai: this.sim.waktu, lewati: [] };
    this.sim.tim.versi++;
  }

  /** Cutscene cerita hanya diputar sekali untuk setiap tim. */
  putarSekali(jenis: JenisAdegan, cerita: IdCerita, wilayah: NomorWilayah): void {
    const { markas } = this.sim.tim;
    if (!markas || markas.cerita.includes(cerita)) return;
    markas.cerita.push(cerita);
    this.sim.markas.tandai(true);
    this.putar(jenis, wilayah);
  }

  lewati(id: number): void {
    const { adegan } = this.sim.tim;
    if (!adegan || adegan.lewati.includes(id)) return;
    adegan.lewati.push(id);
    this.sim.tim.versi++;
  }

  langkah(): void {
    const { adegan } = this.sim.tim;
    if (!adegan) return;
    // Jam host baru bisa mundur kalau ia belum pernah menerima potret.
    adegan.mulai = Math.min(adegan.mulai, this.sim.waktu);
    const habis = this.sim.waktu - adegan.mulai >= LAMA_ADEGAN[adegan.jenis] * 1000;
    const setuju = this.sim.pemain.size > 0 && this.sim.idPemain.every((i) => adegan.lewati.includes(i));
    if (!habis && !setuju) return;
    this.sim.tim.adegan = null;
    this.sim.tim.versi++;
  }
}
