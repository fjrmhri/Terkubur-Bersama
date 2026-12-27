import { PANEL_FPS } from '../../data/tampilan';

export interface RingkasanBingkai {
  fps: number;
  /** Rata-rata lama satu bingkai dalam milidetik. */
  ms: number;
  /** FPS pada satu persen bingkai yang paling lambat. */
  terendah: number;
}

/** Menyimpan lama bingkai terakhir untuk panel FPS. */
export class StatistikBingkai {
  private readonly lama: number[] = [];
  private jumlah = 0;

  /** `dt` dalam detik. Tab yang baru dibuka lagi tidak ikut dihitung. */
  catat(dt: number): void {
    if (dt <= 0 || dt > PANEL_FPS.jedaMaks) return;
    this.lama.push(dt);
    this.jumlah += dt;
    while (this.jumlah > PANEL_FPS.jendela && this.lama.length > 1) this.jumlah -= this.lama.shift()!;
  }

  ringkas(): RingkasanBingkai | null {
    if (!this.lama.length) return null;
    let [n, waktu] = [0, 0];
    for (let i = this.lama.length - 1; i >= 0 && waktu < PANEL_FPS.rata; i--, n++) waktu += this.lama[i]!;
    const lambat = [...this.lama].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(this.lama.length / 100)));
    return { fps: n / waktu, ms: (waktu / n) * 1000, terendah: lambat.length / lambat.reduce((a, b) => a + b, 0) };
  }
}
