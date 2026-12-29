import { ATURAN_BUNYI, dataBunyi } from '../../data/bunyi';
import type { Pengaturan } from '../../data/pengaturan';
import type { Pendengar, Terdengar } from '../suara/tata-suara';
import { el } from './unsur';

interface Baris extends Terdengar {
  sisa: number;
  teksUnsur: HTMLElement;
  arahUnsur: HTMLElement;
  tanda: HTMLElement | null;
}

const ARAH = ['depan', 'kanan depan', 'kanan', 'kanan belakang', 'belakang', 'kiri belakang', 'kiri', 'kiri depan'];
const TERBANYAK = 4;

/** Sudut di layar menuju sebuah arah dunia. Nol berarti lurus ke depan, dan positif berarti ke kanan. */
export function sudutLayar(dx: number, dz: number, putar: number): number {
  const [c, s] = [Math.cos(putar), Math.sin(putar)];
  return Math.atan2(dx * c - dz * s, -(dx * s + dz * c));
}

/** Subtitle bunyi penting, dan tanda di sekeliling titik bidik yang menunjuk ke asalnya. */
export class PenunjukBunyi {
  readonly teks = el('ul', { class: 'subtitle', role: 'log', 'aria-label': 'Bunyi' });
  readonly lingkar = el('div', { class: 'lingkar-bunyi', 'aria-hidden': 'true' });
  private baris: Baris[] = [];

  tambah(t: Terdengar, aturan: Pengaturan): void {
    if (!aturan.subtitle && !aturan.penunjukSuara) return;
    const arahUnsur = el('small', {});
    const teksUnsur = el('li', { hidden: !aturan.subtitle }, el('span', {}, t.teks), arahUnsur);
    const tanda = t.di && aturan.penunjukSuara ? el('i', { class: dataBunyi(t.id).kejut ? 'keras' : '' }) : null;
    this.teks.append(teksUnsur);
    if (tanda) this.lingkar.append(tanda);
    this.baris.push({ ...t, sisa: ATURAN_BUNYI.lamaTeks, teksUnsur, arahUnsur, tanda });
    while (this.baris.length > TERBANYAK) this.buang(this.baris[0]!);
  }

  gerak(dt: number, telinga: Pendengar): void {
    for (const b of [...this.baris]) {
      b.sisa -= dt;
      if (b.sisa <= 0) {
        this.buang(b);
        continue;
      }
      const pudar = String(Math.min(1, b.sisa * 1.6));
      b.teksUnsur.style.opacity = pudar;
      if (!b.di) continue;
      const [dx, dz] = [b.di.x - telinga.x, b.di.z - telinga.z];
      const sudut = sudutLayar(dx, dz, telinga.putar);
      const d = Math.hypot(dx, dz);
      const teks = `${ARAH[(Math.round(sudut / (Math.PI / 4)) + 8) % 8]}, ${Math.max(1, Math.round(d))} m`;
      if (b.arahUnsur.textContent !== teks) b.arahUnsur.textContent = teks;
      if (!b.tanda) continue;
      b.tanda.style.rotate = `${sudut}rad`;
      b.tanda.style.opacity = pudar;
      b.tanda.style.setProperty('--dekat', String(Math.max(0.35, 1 - d / 26)));
    }
  }

  kosongkan(): void {
    for (const b of [...this.baris]) this.buang(b);
  }

  private buang(b: Baris): void {
    b.teksUnsur.remove();
    b.tanda?.remove();
    this.baris = this.baris.filter((c) => c !== b);
  }
}
