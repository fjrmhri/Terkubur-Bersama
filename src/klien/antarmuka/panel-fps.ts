import { PANEL_FPS } from '../../data/tampilan';
import { angka } from './kartu-senjata';
import { StatistikBingkai } from './statistik-bingkai';
import { el } from './unsur';

export interface KeadaanGambar {
  /** Titik gambar yang benar-benar dihitung. */
  lebar: number;
  tinggi: number;
  kartu: string;
  gpu: number | null;
}

/** FPS, lama bingkai, dan kartu grafis di pojok kanan atas. */
export class PanelFps {
  private readonly angka = el('strong');
  private readonly rincian = el('span');
  private readonly kartu = el('span');
  readonly unsur = el('div', { class: 'panel-fps', hidden: true }, el('p', {}, this.angka, this.rincian), this.kartu);
  readonly statistik = new StatistikBingkai();
  private sejak = 0;

  tampilkan(ya: boolean): void {
    this.unsur.hidden = !ya;
    document.body.classList.toggle('ada-fps', ya);
  }

  gerak(dt: number, keadaan: () => KeadaanGambar): void {
    if (this.unsur.hidden) return;
    this.statistik.catat(dt);
    this.sejak += dt;
    if (this.sejak < PANEL_FPS.perbarui) return;
    this.sejak = 0;
    const r = this.statistik.ringkas();
    if (!r) return;
    const { lebar, tinggi, kartu, gpu } = keadaan();
    this.angka.textContent = `${Math.round(r.fps)} FPS`;
    this.rincian.textContent = [`${angka(r.ms, 1)} ms`, `terendah ${Math.round(r.terendah)}`, gpu === null ? '' : `GPU ${angka(gpu, 1)} ms`].filter(Boolean).join(' · ');
    this.kartu.textContent = `${kartu} · ${lebar} × ${tinggi}`;
  }
}
