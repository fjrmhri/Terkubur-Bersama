import type { HitunganTingkah } from './tingkah';
import type { JenisAdegan } from '../data/adegan';
import type { IdAnomali } from '../data/anomali';
import type { IdArmor } from '../data/armor';
import type { Hasil } from '../data/bahan';
import { SLOT_BEKAL, type IdBekal } from '../data/bekal';
import type { IdGabungan } from '../data/gabungan';
import type { IdKartu } from '../data/kartu';
import { HANTU } from '../data/karakter';
import type { IdSenjata, JenisStat, Rarity } from '../data/senjata';
import type { Tanda } from '../data/tanda';
import type { TingkatKutukan } from '../data/kutukan';
import type { NomorWilayah } from '../data/wilayah';
import { santaiKosong, type KeadaanSantai } from './santai';
import type { Markas } from './simpanan';
import type { Titik3 } from './suara';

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
  nama: string;
  senjata: Senjata | null;
  armor: Armor | null;
  kartu: IdKartu[];
  /** Pilihan pemain kalau tanda terbanyaknya seri. */
  pilihTanda: Tanda | null;
  bekal: (IdBekal | null)[];
  /** Penangkal yang sudah dipakai untuk dungeon ini. */
  penangkal: IdBekal[];
  /** Sudah gugur dan melayang sampai menemukan altar kebangkitan. */
  hantu: boolean;
  /** Datang di tengah dungeon, jadi menonton dulu sampai Ruang Persenjataan berikutnya. */
  terlambat: boolean;
  /** Batas stamina yang hilang karena perjalanan panjang. */
  lelah: number;
}

/** Bawaan pemain yang terputus, disimpan menurut nama sampai ekspedisi berakhir. */
export interface Absen {
  id: number;
  bawaan: Bawaan;
  /** Null berarti nyawanya tidak diketahui, jadi dianggap penuh. */
  nyawa: number | null;
  posisi: Titik3;
  /** Nomor tempat saat terputus. */
  ke: number;
}

export const adalahHantu = (b: Bawaan | undefined): boolean => !!b && (b.hantu || b.terlambat);

export const bawaanKosong = (nama = '', slot = SLOT_BEKAL.awal): Bawaan => ({
  nama, senjata: null, armor: null, kartu: [], pilihTanda: null, bekal: Array.from({ length: slot }, () => null), penangkal: [], hantu: false, terlambat: false, lelah: 0,
});

/** Tempat yang sedang ditempati tim. Setiap klien membangunnya sendiri dari data ini. */
export interface Tempat {
  /** Bertambah setiap kali tim berpindah. */
  ke: number;
  jenis: 'uji' | 'markas' | 'dungeon';
}

export type Babak = 'dungeon' | 'kartu' | 'peta' | 'hasil';
/** `putus` berarti yang tersisa hanya hantu karena teman yang masih hidup terputus. */
export type AkhirEkspedisi = 'pulang' | 'tamat' | 'gugur' | 'putus';

export const PULANG = -1;

export interface KeadaanEkspedisi {
  wilayah: NomorWilayah;
  seed: number;
  /** Wilayah yang bosnya sudah kalah, jadi berakhir dengan mini boss. */
  ulang: boolean;
  kutukan: TingkatKutukan;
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
  /** Tambahan nyawa dari makan bersama. */
  makan: number;
  /** Sisa kesempatan mengacak ulang meja. */
  lempar: number;
  /** Sisa kesempatan bangkit untuk pemain solo. */
  bangkit: number;
  /** Gelombang monster yang sudah datang di area panen. */
  gelombang: number;
  absen: Record<string, Absen>;
  /** Yang hilang karena seluruh tim gugur, untuk ditampilkan di layar hasil. */
  hilang: { hasil: Hasil; jiwa: number; bawaan: Bawaan[] } | null;
  akhir: AkhirEkspedisi | null;
  /** Yang benar-benar masuk gudang dan hasil panen markas, diisi saat pulang. */
  masuk: Hasil;
  panen: Hasil;
  /** Kebiasaan setiap pemain menurut nama, untuk catatan di layar hasil. */
  tingkah: Record<string, HitunganTingkah>;
}

export const ekspedisiBaru = (wilayah: NomorWilayah, seed: number, ubah: Partial<KeadaanEkspedisi> = {}): KeadaanEkspedisi => ({
  wilayah, seed, ulang: false, kutukan: 0, lapis: 1, jalur: [0], hasil: {}, xp: 0, jiwa: 0, anomali: [], berkatBulan: false, gabungan: [], kartuTim: [], tawaran: {}, pilihan: {}, suara: {},
  batas: 0, makan: 0, lempar: 0, bangkit: HANTU.bangkitSolo, gelombang: 0, absen: {}, hilang: null, akhir: null, masuk: {}, panen: {}, tingkah: {}, ...ubah,
});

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
  /** Data tim yang tersimpan online, atau null di ruangan uji. */
  markas: Markas | null;
  /** Nomor simpanan terakhir yang diterima server. */
  simpanKe: number;
  /** Host yang terakhir menjalankan tim ini. */
  pemegang: number;
  /** Wilayah yang dipilih host di Meja Peta. */
  tujuan: NomorWilayah;
  /** Tingkat Kutukan yang dipilih host di Meja Peta. */
  kutukan: TingkatKutukan;
  santai: KeadaanSantai;
  /** Cutscene yang sedang berjalan. */
  adegan: KeadaanAdegan | null;
}

export interface KeadaanAdegan {
  jenis: JenisAdegan;
  wilayah: NomorWilayah;
  /** Waktu mulai menurut jam simulasi, dalam milidetik. */
  mulai: number;
  /** Pemain yang setuju melewati. */
  lewati: number[];
}

export const timKosong = (): KeadaanTim => ({
  versi: 1, babak: 'dungeon', tempat: { ke: 0, jenis: 'uji' }, meja: [], pemain: {}, siap: [], objek: {}, ekspedisi: null, nomorBarang: 100,
  markas: null, simpanKe: 0, pemegang: 0, tujuan: 1, kutukan: 0, santai: santaiKosong(), adegan: null,
});
