import type { IdSenjata, JenisStat, Rarity } from '../data/senjata';
import type { Tanda } from '../data/tanda';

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
}

/** Keadaan yang jarang berubah. Dikirim utuh ke semua pemain setiap kali berubah. */
export interface KeadaanTim {
  versi: number;
  meja: Senjata[];
  pemain: Record<number, Bawaan>;
}
