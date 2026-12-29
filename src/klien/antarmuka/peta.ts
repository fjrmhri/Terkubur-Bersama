import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Simpul } from '../../bersama/peta';
import { cabangBerikut, petaTim, simpulKini } from '../../bersama/tempat';
import { dataAnomali } from '../../data/anomali';
import { BAHAN, NAMA_BAHAN } from '../../data/bahan';
import { dataBos } from '../../data/bos';
import { dataBekal } from '../../data/bekal';
import { LOKASI, type JenisLokasi } from '../../data/lokasi';
import { DATA_JENIS } from '../../data/senjata';
import { ikonAnomali, svg } from './ikon';
import { el } from './unsur';

const NS = 'http://www.w3.org/2000/svg';

const JALUR_LOKASI: Record<JenisLokasi, string> = {
  tempur: 'M4 3l7 7 1-1 1 1 7-7h1v2l-7 7 2 2 2-1 1 1-2 2 3 3-2 2-3-3-2 2-1-1 1-2-2-2-2 2 1 2-1 1-2-2-3 3-2-2 3-3-2-2 1-1 2 1 2-2-7-7V3z',
  panen: 'M12 2c3 2 4 5 3 8 2-2 4-2 6-1-1 4-4 6-8 6v7h-2v-7c-4 0-7-2-8-6 2-1 4-1 6 1-1-3 0-6 3-8z',
  zirah: 'M8 2l4 2 4-2 5 3-1 5-2-1v12H6V9l-2 1-1-5z',
  elite: 'M3 6l4 4 5-7 5 7 4-4-2 12H5zM5 20h14v2H5z',
  altar: 'M12 1.5c2 2.5 2.7 3.8 2.7 5.2a2.7 2.7 0 0 1-5.4 0c0-1.4.7-2.7 2.7-5.2zM4 11h16v3h-2v6h2v2H4v-2h2v-6H4z',
  pedagang: 'M9 2h6l-1.5 4C18 8 20 12 20 16c0 4-3 6-8 6s-8-2-8-6c0-4 2-8 6.5-10z',
  bos: 'M12 2c5 0 9 3.5 9 8.5 0 3-1.5 5-3.5 6.5V21h-3v-2h-1.5v2h-2v-2H9.5v2h-3v-4C4.5 15.5 3 13.5 3 10.5 3 5.5 7 2 12 2zM8.5 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
};

export const ikonLokasi = (j: JenisLokasi) => svg(JALUR_LOKASI[j]);

/** Gambar seluruh peta ekspedisi: jalan yang sudah dilewati, tempat sekarang, dan semua cabang. */
export function gambarPeta(tim: KeadaanTim): HTMLElement {
  const peta = petaTim(tim)!;
  const e = tim.ekspedisi!;
  const kini = simpulKini(tim)!;
  const boleh = new Set(tim.babak === 'dungeon' ? [] : cabangBerikut(tim));
  const kolom = peta.lapis.length;
  const letak = (s: Simpul) => ({ x: ((s.lapis - 0.5) / kolom) * 100, y: peta.lapis[s.lapis - 1]!.length === 1 ? 50 : 17 + s.nomor * 33 });
  /** Lapis terjauh yang terlihat, menurut tingkat Meja Peta. Cabang berikutnya selalu terlihat. */
  const terlihat = e.lapis + Math.max(1, tim.markas?.bangunan.mejaPeta ?? kolom);
  const garis = document.createElementNS(NS, 'svg');
  garis.setAttribute('viewBox', '0 0 100 100');
  garis.setAttribute('preserveAspectRatio', 'none');
  garis.setAttribute('aria-hidden', 'true');
  const titik: HTMLElement[] = [];
  const dilewati = (s: Simpul) => e.jalur[s.lapis - 1] === s.nomor && s.lapis <= e.lapis;
  for (const s of peta.lapis.flat()) {
    const a = letak(s);
    if (s.lapis > terlihat) {
      titik.push(el('span', { class: 'cap gelap', style: `left:${a.x}%;top:${a.y}%`, title: 'Belum terlihat. Tingkatkan Meja Peta.' }, '?'));
      continue;
    }
    for (const k of s.lapis < terlihat ? s.ke : []) {
      const t = peta.lapis[s.lapis]![k]!;
      const b = letak(t);
      const g = document.createElementNS(NS, 'line');
      for (const [n, v] of Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })) g.setAttribute(n, String(v));
      if (dilewati(s) && dilewati(t)) g.classList.add('lewat');
      else if (s === kini) g.classList.add('buka');
      garis.append(g);
    }
    const kelas = ['cap', dilewati(s) && 'lewat', s === kini && 'kini', boleh.has(s) && 'boleh', s.lapis <= e.lapis && !dilewati(s) && 'terlewat'].filter(Boolean).join(' ');
    titik.push(el('span', { class: kelas, style: `left:${a.x}%;top:${a.y}%`, title: LOKASI[s.jenis].nama },
      ikonLokasi(s.jenis), el('small', {}, LOKASI[s.jenis].nama), s.anomali.length > 0 && el('span', { class: 'cap-anomali' }, ...s.anomali.map(ikonAnomali))));
  }
  return el('div', { class: 'gambar-peta' }, garis as unknown as Node, ...titik);
}

/** Tempat yang dilewati selama ekspedisi. Tempat terakhir ditandai kalau tim gugur di sana. */
export function jejakPeta(tim: KeadaanTim, gugur: boolean): HTMLElement {
  const e = tim.ekspedisi!;
  const lewat = petaTim(tim)!.lapis.slice(0, e.lapis).map((l, i) => l[e.jalur[i] ?? 0]!);
  return el('ol', { class: 'jejak', 'aria-label': 'Tempat yang dilewati' }, ...lewat.map((s, i) => el('li', { class: gugur && i === lewat.length - 1 ? 'gugur-di-sini' : '' }, ikonLokasi(s.jenis), el('small', {}, LOKASI[s.jenis].nama))));
}

const nilai = (ada: boolean, teks: string) => el('dd', { class: ada ? '' : 'kosong' }, teks);

/** Semua isi satu cabang. Yang tertulis di sini dipakai langsung untuk membangun dungeonnya. */
export function isiCabang(s: Simpul): HTMLElement {
  const data = LOKASI[s.jenis];
  const bahan = BAHAN.filter((b) => s.hasil[b]);
  const bos = s.bos && dataBos(s.bos);
  return el('div', { class: 'isi-cabang' },
    el('h3', {}, ikonLokasi(s.jenis), bos ? bos.nama : data.nama),
    bos && el('p', { class: 'redup' }, bos.julukan),
    el('p', { class: 'redup' }, `Level ${s.level} · `, el('span', { class: `risiko-${data.risiko.toLowerCase().replaceAll(' ', '-')}` }, `Risiko ${data.risiko.toLowerCase()}`)),
    el('p', { class: 'kecil' }, bos ? bos.petunjuk : data.keterangan),
    el('dl', { class: 'rincian' },
      el('dt', {}, 'Hasil'), nilai(bahan.length > 0, bahan.length ? bahan.map((b) => `${s.hasil[b]} ${NAMA_BAHAN[b]}`).join(', ') : 'Tidak ada bahan'),
      el('dt', {}, 'Senjata'), nilai(s.senjata.length > 0, !s.senjata.length ? 'Tetap yang dipegang' : s.senjata.length === Object.keys(DATA_JENIS).length ? 'Semua jenis' : s.senjata.map((j) => DATA_JENIS[j].nama).join(', ')),
      el('dt', {}, 'Armor'), nilai(s.armor, s.armor ? 'Ada' : 'Tidak ada'),
      el('dt', {}, 'Anomali'), nilai(s.anomali.length > 0, s.anomali.length ? s.anomali.map((a) => dataAnomali(a).nama).join(', ') : 'Tidak ada'),
      el('dt', {}, 'Altar'), nilai(s.jenis === 'altar', s.jenis === 'altar' ? 'Ada' : 'Tidak ada'),
    ),
    ...s.anomali.map((a) => {
      const { efek, penangkal } = dataAnomali(a);
      return el('p', { class: 'anomali-cabang kecil' }, ikonAnomali(a), el('span', {}, `${efek}. ${penangkal ? `Penangkal: ${dataBekal(penangkal).nama}.` : 'Tidak ada penangkalnya.'}`));
    }),
  );
}
