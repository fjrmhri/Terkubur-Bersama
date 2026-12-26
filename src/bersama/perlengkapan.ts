import type { IdAnomali } from '../data/anomali';
import type { IdArmor } from '../data/armor';
import type { Hasil } from '../data/bahan';
import { BEKAL_AWAL, SLOT_BEKAL, type IdBekal } from '../data/bekal';
import type { IdGabungan } from '../data/gabungan';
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

export interface Armor {
  n: number;
  id: IdArmor;
  level: number;
  rarity: Rarity;
  tanda: Tanda;
  /** Sisa durability. Nol berarti hancur. */
  sisa: number;
}

export type Barang = Senjata | Armor;
export const adalahArmor = (b: Barang): b is Armor => 'sisa' in b;

export interface Bawaan {
  senjata: Senjata | null;
  armor: Armor | null;
  kartu: IdKartu[];
  /** Pilihan pemain kalau tanda terbanyaknya seri. */
  pilihTanda: Tanda | null;
  bekal: (IdBekal | null)[];
  /** Penangkal yang sudah dipakai untuk dungeon ini. */
  penangkal: IdBekal[];
}

export const bawaanKosong = (): Bawaan => ({
  senjata: null, armor: null, kartu: [], pilihTanda: null, bekal: Array.from({ length: SLOT_BEKAL.awal }, () => null), penangkal: [],
});

/** Bawaan setiap pemain di awal ekspedisi, juga untuk yang baru bergabung di tengahnya. */
export function bawaanAwal(): Bawaan {
  const b = bawaanKosong();
  BEKAL_AWAL.forEach((id, i) => (b.bekal[i] = id));
  return b;
}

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
  /** Anomali di tempat ini. */
  anomali: IdAnomali[];
  /** Bulan Darah di dungeon sebelumnya menaikkan rarity senjata di sini. */
  berkatBulan: boolean;
  /** Gabungan yang dipilih tim kalau yang tersedia lebih dari batasnya. */
  gabungan: IdGabungan[];
  /** Kartu tim beserta lapis terakhir kartu itu berlaku dan pemain yang memilihnya. */
  kartuTim: { id: IdKartu; sampai: number; oleh: number }[];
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
  meja: Barang[];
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
