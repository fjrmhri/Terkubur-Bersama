import { el } from './unsur';

const NS = 'http://www.w3.org/2000/svg';
const DASAR = 92;
const PENUH = 62;

/** Lilin yang meleleh sesuai sisa nyawa atau stamina. */
export class Lilin {
  readonly unsur: HTMLElement;
  private readonly batang = document.createElementNS(NS, 'path');
  private readonly hantu = document.createElementNS(NS, 'path');
  private readonly api = document.createElementNS(NS, 'path');
  private readonly angka = el('span', { class: 'jumlah' });
  private kini = 1;
  private bekas = 1;

  constructor(readonly nama: string, warna: string) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 34 100');
    s.setAttribute('aria-hidden', 'true');
    const piring = document.createElementNS(NS, 'path');
    piring.setAttribute('d', 'M3 92h28l-4 6H7z');
    piring.setAttribute('fill', '#4a4038');
    this.hantu.setAttribute('fill', 'rgb(230 220 200 / 0.35)');
    this.batang.setAttribute('fill', warna);
    this.api.setAttribute('fill', '#ffbe5c');
    this.api.setAttribute('d', 'M17 -17c3.6 4.6 4.6 6.8 4.6 9.5a4.6 4.6 0 0 1-9.2 0c0-2.7 1-4.9 4.6-9.5z');
    s.append(piring, this.hantu, this.batang, this.api);
    this.unsur = el('div', { class: 'lilin', role: 'meter', 'aria-label': nama, 'aria-valuemin': '0' }, s, this.angka);
    this.atur(1, 1, 1, 0);
  }

  atur(nilai: number, maks: number, dt: number, waktu: number, tambahan = 0): void {
    const bagian = Math.min(1, Math.max(0, nilai / maks));
    this.kini += (bagian - this.kini) * Math.min(1, dt * 18);
    this.bekas = Math.max(this.kini, this.bekas - dt * 0.45);
    this.batang.setAttribute('d', bentuk(this.kini));
    this.hantu.setAttribute('d', bentuk(this.bekas));
    const y = DASAR - PENUH * this.kini;
    const kedip = 1 + 0.08 * Math.sin(waktu * 13) + (bagian < 0.3 ? 0.18 * Math.sin(waktu * 31) : 0);
    this.api.setAttribute('transform', `translate(0 ${y.toFixed(1)}) translate(17 0) scale(1 ${kedip.toFixed(3)}) translate(-17 0)`);
    this.api.style.opacity = bagian > 0 ? '1' : '0';
    const teks = tambahan > 0 ? `${Math.ceil(nilai)}+${Math.ceil(tambahan)}` : String(Math.ceil(nilai));
    if (this.angka.textContent !== teks) this.angka.textContent = teks;
    this.unsur.setAttribute('aria-valuemax', String(maks));
    this.unsur.setAttribute('aria-valuenow', String(Math.ceil(nilai)));
  }
}

function bentuk(n: number): string {
  const y = DASAR - PENUH * n;
  const l = (t: number) => Math.min(DASAR, y + t).toFixed(1);
  // Tepi atas miring dan lelehan di kedua sisi.
  return `M8 ${DASAR}V${l(1)}Q10 ${y.toFixed(1)} 17 ${l(1.5)}T26 ${l(0)}V${l(9)}q2 2 1.5 6V${DASAR}zM8 ${l(12)}q-2.5 3 -1.5 8V${DASAR}h2z`;
}
