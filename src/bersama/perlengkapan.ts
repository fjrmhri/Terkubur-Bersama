import type { Hasil } from '../data/bahan';
import type { IdKartu } from '../data/kartu';
import type { IdSenjata, JenisStat, Rarity } from '../data/senjata';
import type { Tanda } from '../data/tanda';
import type { NomorWilayah } from '../data/wilayah';

/** Satu senjata yang muncul di meja atau dipegang pemain. */
export interface Senjata {
  /** Nomor barang, unik di seluruh ekspedisi. */
  n: number;
  id: IdSenjata;
  level: number;
  rarity: Rarity;
  stat: { jenis: JenisStat; nilai: number }[];
  tanda: Tanda;
}

export interface Bawaan {
  senjata: Senjata | null;
  kartu: IdKartu[];
}

export const bawaanKosong = (): Bawaan => ({ senjata: null, kartu: [] });

/** Tempat yang sedang ditempati tim. Setiap klien membangunnya sendiri dari data ini. */
export interface Tempat {
  /** Bertambah setiap kali tim berpindah. */
  ke: number;
  jenis: 'uji' | 'dungeon';
}

export type Babak = 'dungeon' | 'kartu' | 'peta' | 'hasil';
export type AkhirEkspedisi = 'pulang' | 'tamat';

export const PULANG = -1;

export interface KeadaanEkspedisi {
  wilayah: NomorWilayah;
  seed: number;
  /** Lapis yang sedang dijalani, mulai dari 1. */
  lapis: number;
  /** Nomor simpul yang dipilih di setiap lapis. */
  jalur: number[];
  hasil: Hasil;
  xp: number;
  jiwa: number;
  /** Kartu tim beserta lapis terakhir kartu itu berlaku. */
  kartuTim: { id: IdKartu; sampai: number }[];
  tawaran: Record<number, IdKartu[]>;
  pilihan: Record<number, IdKartu>;
  /** Pilihan cabang setiap pemain, atau `PULANG`. */
  suara: Record<number, number>;
  /** Batas waktu memilih menurut jam simulasi, dalam milidetik. */
  batas: number;
  akhir: AkhirEkspedisi | null;
}

/** Keadaan yang jarang berubah. Dikirim utuh ke semua pemain setiap kali berubah. */
export interface KeadaanTim {
  versi: number;
  babak: Babak;
  tempat: Tempat;
  meja: Senjata[];
  pemain: Record<number, Bawaan>;
  /** Pemain yang sudah siap membuka pintu dungeon. */
  siap: number[];
  /** Benda yang keadaannya sudah berubah: pintu tertutup, peti terbuka, atau titik panen habis. */
  objek: Record<number, 1>;
  ekspedisi: KeadaanEkspedisi | null;
  nomorBarang: number;
}

export const timKosong = (): KeadaanTim => ({
  versi: 1, babak: 'dungeon', tempat: { ke: 0, jenis: 'uji' }, meja: [], pemain: {}, siap: [], objek: {}, ekspedisi: null, nomorBarang: 100,
});
