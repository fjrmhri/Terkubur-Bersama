import { bacaKode } from '../bersama/kode';
import type { HasilKalibrasi } from '../bersama/suara';
import { GESER, PENGATURAN_AWAL, SAKELAR, type NamaGeser, type NamaSakelar, type Pengaturan } from '../data/pengaturan';
import { TOMBOL, type NamaTombol } from '../data/kontrol';
import type { ModeBicara } from './suara/mikrofon';

interface Setelan {
  nama: string;
  mode: ModeBicara;
  kalibrasi: HasilKalibrasi | null;
  /** Tim terakhir yang dimasuki. */
  kode: string;
  /** Kunci untuk mengganti kode, hanya untuk tim yang dibuat di browser ini. */
  kunci: Record<string, string>;
  pengaturan: Pengaturan;
  /** Petunjuk pemain baru yang sudah pernah tampil. */
  petunjuk: string[];
}

const KUNCI = 'terkubur-bersama';

/** Nilai yang hilang atau di luar batas kembali ke bawaan. */
export function rapikanPengaturan(p: Partial<Pengaturan> | undefined): Pengaturan {
  const hasil: Pengaturan = { ...PENGATURAN_AWAL, tombol: { ...TOMBOL } };
  if (!p || typeof p !== 'object') return hasil;
  for (const [n, g] of Object.entries(GESER) as [NamaGeser, (typeof GESER)[NamaGeser]][]) {
    const nilai = p[n];
    if (typeof nilai === 'number' && nilai >= g.min && nilai <= g.maks) hasil[n] = nilai;
  }
  for (const n of Object.keys(SAKELAR) as NamaSakelar[]) if (typeof p[n] === 'boolean') hasil[n] = p[n];
  for (const n of Object.keys(TOMBOL) as NamaTombol[]) if (typeof p.tombol?.[n] === 'string') hasil.tombol[n] = p.tombol[n];
  return hasil;
}

/** Setelan di browser ini saja. Kalau penyimpanan diblokir, setelan awal yang dipakai. */
export function bacaSetelan(): Setelan {
  const awal: Setelan = { nama: '', mode: 'terus', kalibrasi: null, kode: '', kunci: {}, pengaturan: { ...PENGATURAN_AWAL, tombol: { ...TOMBOL } }, petunjuk: [] };
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Partial<Setelan>;
    const k = s.kalibrasi;
    return {
      nama: typeof s.nama === 'string' ? s.nama : '',
      mode: s.mode === 'tekan' ? 'tekan' : 'terus',
      kode: bacaKode(String(s.kode ?? '')) ?? '',
      kunci: s.kunci && typeof s.kunci === 'object' ? s.kunci : {},
      kalibrasi: k && k.penguatan > 0 && k.ambang > 0 ? k : null,
      pengaturan: rapikanPengaturan(s.pengaturan),
      petunjuk: Array.isArray(s.petunjuk) ? s.petunjuk.filter((p) => typeof p === 'string') : [],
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
