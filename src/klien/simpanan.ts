import type { HasilKalibrasi } from '../bersama/suara';
import { GESER, PENGATURAN_AWAL, SAKELAR, type NamaGeser, type NamaSakelar, type Pengaturan } from '../data/pengaturan';
import { BATAS_RESOLUSI, GRAFIK, KUNCI_FPS, MUTU, PILIHAN, type NamaPilihan } from '../data/tampilan';
import { TOMBOL, type NamaTombol } from '../data/kontrol';
import type { ModeBicara } from './suara/mikrofon';
import { bacaDaftarTim, type TimTersimpan } from './tim-tersimpan';

interface Setelan {
  nama: string;
  mode: ModeBicara;
  kalibrasi: HasilKalibrasi | null;
  /** Tim yang pernah dimainkan, yang terakhir di urutan pertama. */
  tim: TimTersimpan[];
  /** Kunci untuk mengganti kode, hanya untuk tim yang dibuat di browser ini. */
  kunci: Record<string, string>;
  pengaturan: Pengaturan;
  /** Petunjuk pemain baru yang sudah pernah tampil. */
  petunjuk: string[];
  /** Mutu grafik sudah pernah dipilihkan untuk komputer ini. */
  grafikDiukur: boolean;
}

const KUNCI = 'terkubur-bersama';

/** Nilai yang hilang atau di luar batas kembali ke bawaan. */
export function rapikanPengaturan(p: Partial<Pengaturan> | undefined): Pengaturan {
  const hasil: Pengaturan = { ...PENGATURAN_AWAL, grafik: { ...PENGATURAN_AWAL.grafik }, tombol: { ...TOMBOL } };
  if (!p || typeof p !== 'object') return hasil;
  for (const [n, g] of Object.entries(GESER) as [NamaGeser, (typeof GESER)[NamaGeser]][]) {
    const nilai = p[n];
    if (typeof nilai === 'number' && nilai >= g.min && nilai <= g.maks) hasil[n] = nilai;
  }
  for (const n of Object.keys(SAKELAR) as NamaSakelar[]) if (typeof p[n] === 'boolean') hasil[n] = p[n];
  for (const n of Object.keys(TOMBOL) as NamaTombol[]) if (typeof p.tombol?.[n] === 'string') hasil.tombol[n] = p.tombol[n];
  if (typeof p.mutuOtomatis === 'boolean') hasil.mutuOtomatis = p.mutuOtomatis;
  if ((KUNCI_FPS as readonly number[]).includes(p.kunciFps!)) hasil.kunciFps = p.kunciFps!;
  const mutu = MUTU.find((m) => m === p.mutu);
  if (mutu) Object.assign(hasil, { mutu, grafik: { ...GRAFIK[mutu] } });
  else if (p.mutu === 'khusus' && p.grafik && typeof p.grafik === 'object') {
    const g = p.grafik;
    hasil.mutu = 'khusus';
    for (const n of Object.keys(PILIHAN) as NamaPilihan[]) if (PILIHAN[n].isi.some(([nilai]) => nilai === g[n])) hasil.grafik[n] = g[n];
    if (g.resolusi >= BATAS_RESOLUSI.min && g.resolusi <= BATAS_RESOLUSI.maks) hasil.grafik.resolusi = g.resolusi;
    if (MUTU.some((m) => GRAFIK[m].rasioMaks === g.rasioMaks)) hasil.grafik.rasioMaks = g.rasioMaks;
    if (typeof g.efekLayar === 'boolean') hasil.grafik.efekLayar = g.efekLayar;
  }
  return hasil;
}

/** Setelan di browser ini saja. Kalau penyimpanan diblokir, setelan awal yang dipakai. */
export function bacaSetelan(): Setelan {
  const awal: Setelan = { nama: '', mode: 'terus', kalibrasi: null, tim: [], kunci: {}, pengaturan: rapikanPengaturan(undefined), petunjuk: [], grafikDiukur: false };
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Partial<Setelan> & { kode?: string };
    const k = s.kalibrasi;
    const nama = typeof s.nama === 'string' ? s.nama : '';
    const kunci = s.kunci && typeof s.kunci === 'object' ? s.kunci : {};
    return {
      nama,
      mode: s.mode === 'tekan' ? 'tekan' : 'terus',
      tim: bacaDaftarTim(s.tim, { nama, kunci, kode: String(s.kode ?? '') }),
      kunci,
      kalibrasi: k && k.penguatan > 0 && k.ambang > 0 ? k : null,
      pengaturan: rapikanPengaturan(s.pengaturan),
      petunjuk: Array.isArray(s.petunjuk) ? s.petunjuk.filter((p) => typeof p === 'string') : [],
      grafikDiukur: s.grafikDiukur === true,
    };
  } catch {
    return awal;
  }
}

export function simpanSetelan(s: Setelan): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    // Mode penyamaran tertentu menolak penyimpanan. Permainan tetap berjalan.
  }
}
