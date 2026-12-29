import { sudutLayar } from './penunjuk-bunyi';
import { el } from './unsur';

const LAMA = 1.4;
const TERBANYAK = 4;

/** Busur merah di sekeliling titik bidik yang menunjuk ke penyerang, walau pemain sudah berputar. */
export class PenunjukLuka {
  readonly unsur = el('div', { class: 'lingkar-luka', 'aria-hidden': 'true' });
  private isi: { dx: number; dz: number; sisa: number; tanda: HTMLElement }[] = [];

  /** `arah` menuju korban, jadi penyerangnya berada di arah sebaliknya. */
  tambah([x, z]: readonly [number, number]): void {
    const tanda = el('i', {});
    this.unsur.append(tanda);
    this.isi.push({ dx: -x, dz: -z, sisa: LAMA, tanda });
    if (this.isi.length > TERBANYAK) this.isi.shift()!.tanda.remove();
  }

  gerak(dt: number, putar: number): void {
    this.isi = this.isi.filter((l) => {
      l.sisa -= dt;
      if (l.sisa <= 0) l.tanda.remove();
      l.tanda.style.rotate = `${sudutLayar(l.dx, l.dz, putar)}rad`;
      l.tanda.style.opacity = String(Math.min(1, (l.sisa / LAMA) * 1.6));
      return l.sisa > 0;
    });
  }

  kosongkan(): void {
    for (const l of this.isi) l.tanda.remove();
    this.isi = [];
  }
}
