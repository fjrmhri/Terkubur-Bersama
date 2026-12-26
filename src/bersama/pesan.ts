import type { PotonganRingkas } from './bangun';
import type { Markas } from './simpanan';

export interface Anggota {
  /** Nomor urut masuk. Anggota dengan nomor terkecil menjadi host. */
  id: number;
  nama: string;
  /** Tempat 0 sampai 3 yang menentukan warna. */
  tempat: number;
  /** Sudah menekan tombol siap di lobi. */
  siap: boolean;
}

export type Sinyal = { sdp: { type: 'offer' | 'answer'; sdp: string } } | { ice: unknown } | { ulang: true };

/** Server TURN beserta kredensialnya, dalam bentuk yang diterima RTCPeerConnection. */
export interface ServerRelay {
  urls: string[];
  username: string;
  credential: string;
}

export type PesanKeServer =
  | { j: 'sinyal'; ke: number; isi: Sinyal }
  | { j: 'chat'; teks: string }
  | { j: 'hilang'; id: number }
  | { j: 'siap'; siap: boolean }
  | { j: 'mulai' }
  /** Hanya dari host. Potongan disertakan kalau bangunannya berubah. */
  | { j: 'simpan'; markas: Markas; potongan?: PotonganRingkas[] };

/** Data tim yang dibaca dari server. */
export interface Simpanan {
  nomor: number;
  markas: Markas;
  potongan: PotonganRingkas[];
  /** Host yang menyimpannya. */
  pemegang: number;
}

export type PesanDariServer =
  | { j: 'masuk'; id: number; kode: string; anggota: Anggota[]; relay: ServerRelay[]; bermain: boolean; simpanan: Simpanan | null }
  | { j: 'tersimpan'; nomor: number }
  | { j: 'tolakSimpan'; alasan: string }
  /** `simpanan` hanya untuk host yang baru menggantikan. */
  | { j: 'anggota'; anggota: Anggota[]; simpanan?: Simpanan | null }
  | { j: 'mulai' }
  | { j: 'sinyal'; dari: number; isi: Sinyal }
  | { j: 'chat'; dari: number; nama: string; teks: string };

/** Kode penutupan WebSocket yang dipakai server untuk menolak. */
export const TOLAK = {
  versi: 4400,
  tidakAda: 4404,
  hilang: 4408,
  penuh: 4409,
  diganti: 4410,
  nama: 4422,
  dibatasi: 4429,
} as const;

export const ALASAN_TOLAK: Record<number, string> = {
  [TOLAK.versi]: 'Versi permainanmu berbeda dengan server. Muat ulang halaman ini.',
  [TOLAK.tidakAda]: 'Tidak ada tim dengan kode itu. Periksa lagi hurufnya.',
  [TOLAK.penuh]: 'Tim ini sudah berisi empat orang.',
  [TOLAK.diganti]: 'Kode tim baru saja diganti. Minta kode baru ke pembuat tim.',
  [TOLAK.nama]: 'Nama tidak boleh kosong.',
  [TOLAK.dibatasi]: 'Terlalu banyak kode salah. Tunggu satu menit, lalu coba lagi.',
};

/** Host hanya bisa memulai setelah semua anggota lain siap. */
export function bolehMulai(anggota: readonly Anggota[], id: number): boolean {
  return pilihHost(anggota) === id && anggota.every((a) => a.siap || a.id === id);
}

export function pilihHost(anggota: readonly Anggota[]): number | null {
  return anggota.length ? Math.min(...anggota.map((a) => a.id)) : null;
}
