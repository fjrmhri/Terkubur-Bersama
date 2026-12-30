import { bacaKode } from '../bersama/kode';
import { levelAnggota, type Markas } from '../bersama/simpanan';
import { TIM_DIINGAT } from '../data/jaringan';
import { WILAYAH, type NomorWilayah } from '../data/wilayah';

/** Tim yang pernah dimainkan di browser ini. Isinya sendiri tersimpan di server menurut kodenya. */
export interface TimTersimpan {
  kode: string;
  /** Nama yang dipakai di tim itu, karena level dan bawaan tersimpan menurut nama. */
  nama: string;
  /** Terakhir dimainkan, dalam milidetik. Nol berarti tidak diketahui. */
  main: number;
  /** Null kalau belum sempat membuka markasnya. */
  ringkas: RingkasTim | null;
}
export interface RingkasTim {
  wilayah: NomorWilayah;
  level: number;
  ekspedisi: number;
  /** Dungeon ke berapa dari ekspedisi yang belum selesai, atau 0. */
  lanjut: number;
  teman: string[];
}

export function ringkasTim(m: Markas, nama: string): RingkasTim {
  return {
    wilayah: m.wilayah, level: levelAnggota(m, nama), ekspedisi: m.ekspedisi, lanjut: m.lanjutan?.ekspedisi.lapis ?? 0,
    teman: Object.keys(m.anggota).filter((n) => n !== nama).slice(0, TIM_DIINGAT.teman),
  };
}

/** Tim yang baru dimainkan pindah ke urutan pertama. Ringkasan lamanya dipakai sampai ada yang baru. */
export function catatTim(daftar: readonly TimTersimpan[], baru: TimTersimpan): TimTersimpan[] {
  const lama = daftar.find((t) => t.kode === baru.kode);
  return [{ ...baru, ringkas: baru.ringkas ?? lama?.ringkas ?? null }, ...daftar.filter((t) => t !== lama)].slice(0, TIM_DIINGAT.banyak);
}

export const lupakanTim = (daftar: readonly TimTersimpan[], kode: string): TimTersimpan[] => daftar.filter((t) => t.kode !== kode);

/** Membaca daftar dari browser. Setelan versi lama belum punya daftar, jadi diisi dari kode yang diketahuinya. */
export function bacaDaftarTim(isi: unknown, lama: { nama: string; kode: string; kunci: Record<string, string> }): TimTersimpan[] {
  const kosong = (kode: string): TimTersimpan => ({ kode, nama: lama.nama, main: 0, ringkas: null });
  if (!Array.isArray(isi)) return [...new Set([lama.kode, ...Object.keys(lama.kunci).reverse()])].filter((k) => bacaKode(k) === k).slice(0, TIM_DIINGAT.banyak).map(kosong);
  return (isi as Partial<TimTersimpan>[]).flatMap((t) => {
    const kode = bacaKode(String(t?.kode ?? ''));
    if (!kode) return [];
    const r = t.ringkas;
    const angka = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
    const wajar = !!r && r.wilayah in WILAYAH && angka(r.level) && angka(r.ekspedisi) && angka(r.lanjut) && Array.isArray(r.teman) && r.teman.every((n) => typeof n === 'string');
    return [{ kode, nama: typeof t.nama === 'string' ? t.nama : '', main: angka(t.main) ? t.main : 0, ringkas: wajar ? r : null }];
  }).slice(0, TIM_DIINGAT.banyak);
}

const HARI = 86_400_000;
/** Misalnya "hari ini" atau "3 hari yang lalu", dihitung menurut tanggal. */
export function kapanMain(main: number, kini: number): string {
  const tanggal = (w: number) => Math.floor((w - new Date(w).getTimezoneOffset() * 60_000) / HARI);
  return new Intl.RelativeTimeFormat('id', { numeric: 'auto' }).format(Math.min(0, tanggal(main) - tanggal(kini)), 'day');
}
