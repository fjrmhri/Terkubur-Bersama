import { JARAK_SUARA } from '../../data/suara';

const NS = 'http://www.w3.org/2000/svg';

function bagian(tag: string, atribut: Record<string, string>): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atribut)) e.setAttribute(k, v);
  return e;
}

/** Ikon telinga: terlipat saat pemain diam, makin terbuka saat suaranya terdengar makin jauh. */
export class Telinga {
  readonly svg = bagian('svg', { viewBox: '0 0 64 64', role: 'img', 'aria-label': 'Jarak suaramu terdengar monster' }) as SVGSVGElement;
  private readonly daun = bagian('g', {});
  private readonly liang = bagian('path', { fill: 'currentColor', stroke: 'none' });
  private readonly gelombang: SVGElement[] = [];
  private buka = 0;

  constructor() {
    const garis = { fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const g = bagian('g', garis);
    this.liang.setAttribute('d', 'M33 27c6-3 10 2 8 7-2 4-6 4-6 9 0 3-4 4-5 1-2-6 0-13 3-17z');
    this.daun.append(
      bagian('path', { d: 'M24 25C23 13 32 7 41 9c10 2 14 12 10 21-3 7-8 9-9 16-1 8-10 11-14 4', fill: 'rgb(20 17 15 / 0.55)' }),
      bagian('path', { d: 'M30 24c1-7 8-10 13-6 4 3 4 8 2 12', 'stroke-width': '2.2' }),
      this.liang,
    );
    for (const d of ['M19 25c-3 5-3 10 0 15', 'M12.5 20.5c-5 8-5 16 0 24', 'M6 16c-7 11-7 22 0 33']) {
      const p = bagian('path', { d, 'stroke-width': '2.4' });
      this.gelombang.push(p);
      g.append(p);
    }
    g.append(this.daun);
    this.svg.append(g);
    this.atur(0, 1);
  }

  /** `jarak` adalah jarak suara terdengar monster dalam meter. */
  atur(jarak: number, dt: number): void {
    const sasaran = Math.sqrt(Math.min(1, jarak / JARAK_SUARA.teriak));
    const cepat = sasaran > this.buka ? 16 : 5;
    this.buka += (sasaran - this.buka) * Math.min(1, dt * cepat);
    const b = this.buka < 0.01 ? 0 : this.buka;
    const lebar = 0.52 + 0.48 * b;
    this.daun.setAttribute('transform', `translate(${38 * (1 - lebar)} 0) scale(${lebar} 1)`);
    this.liang.style.opacity = String(Math.min(1, b * 1.6));
    const setara = b * b * JARAK_SUARA.teriak;
    [JARAK_SUARA.jongkok * 0.8, JARAK_SUARA.bicaraNormal * 0.8, JARAK_SUARA.teriak * 0.75].forEach((batas, i) => {
      this.gelombang[i]!.style.opacity = setara >= batas ? '1' : '0';
    });
    this.svg.style.color = setara >= JARAK_SUARA.lari * 0.9 ? '#d8694f' : setara >= JARAK_SUARA.jalan * 0.8 ? 'var(--emas)' : 'var(--tulang)';
    this.svg.dataset.buka = b.toFixed(2);
  }
}
