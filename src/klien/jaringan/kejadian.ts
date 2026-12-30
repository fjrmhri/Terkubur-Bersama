import type { IdAnomali } from '../../data/anomali';
import type { IdBunyi } from '../../data/bunyi';
import type { Debuff } from '../../data/debuff';
import type { Isyarat } from '../../data/isyarat';
import type { LapisMonster } from '../../data/monster';
import type { JenisSenjata } from '../../data/senjata';
import type { JenisTeror } from '../../data/teror';

export type JenisPeluru = 'panah' | 'bola' | 'tanda' | 'cahaya' | 'kapak';
export type JenisArea = 'api' | 'panah' | 'cahaya' | 'ledakan' | 'doa' | 'irama' | 'pancingan' | 'perisai' | 'uap' | 'jeritan' | 'umpan' | 'tunjuk' | 'racun' | 'asap';

/** Bahaya bertanda di lantai sebelum mengenai pemain. */
export type JenisBahaya = 'akar' | 'sulur' | 'tumbuh' | 'teriakan' | 'racun' | 'air' | 'batu' | 'getar' | 'bara';
export type TandaBos = 'fase' | 'ikat' | 'semburan' | 'panggil' | 'teriak' | 'padam' | 'runtuh' | 'salin';

/** Hal sesaat yang ditampilkan dan dibunyikan setiap klien. */
export type Kejadian =
  /** Pemain terkena serangan. */
  /** `arah` adalah arah satuan dari penyerang ke korbannya. */
  | { j: 'luka'; id: number; hasil: 'kena' | 'tahan' | 'tangkis'; berat: boolean; jumlah: number; arah?: readonly [x: number, z: number] }
  /** `sebab` melanjutkan kata gugur, misalnya "oleh Mandor". */
  | { j: 'jatuh'; id: number; sebab?: string }
  | { j: 'bangkit'; id: number }
  | { j: 'sembuh'; id: number; jumlah: number }
  | { j: 'serang'; id: number; kombo: number }
  | { j: 'jurus'; id: number; jenis: JenisSenjata }
  | { j: 'kena'; m: number; oleh: number; jumlah: number; keras: boolean; x: number; y: number; z: number }
  | { j: 'mati'; m: number; x: number; z: number }
  | { j: 'peluru'; n: number; jenis: JenisPeluru; oleh: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; laju: number }
  | { j: 'habis'; n: number; x: number; y: number; z: number }
  | { j: 'area'; jenis: JenisArea; x: number; y: number; z: number; r: number; lama: number }
  /** Bola nyawa dari musuh yang mati beku. */
  | { j: 'bola'; n: number; x: number; z: number; lama: number }
  | { j: 'bolaHabis'; n: number }
  | { j: 'debuff'; id: number; jenis: Debuff }
  | { j: 'armorHancur'; id: number }
  /** Pemberitahuan singkat untuk seluruh tim, atau untuk satu pemain. */
  | { j: 'kabar'; teks: string; id?: number; bunyi?: IdBunyi }
  | { j: 'isyarat'; id: number; jenis: Isyarat }
  | { j: 'bahaya'; jenis: JenisBahaya; x: number; z: number; r: number; lama: number }
  /** Bos mulai memakai satu mekanik. */
  | { j: 'bos'; m: number; tanda: TandaBos; lama: number }
  /** Voice seluruh tim tertutup. */
  | { j: 'bungkam'; lama: number }
  /** Lilin padam setelah `ancang` detik, selama `lama` detik. Lama nol berarti batal. */
  | { j: 'padam'; ancang: number; lama: number }
  /** Atap jatuh setelah `lama` detik, kecuali dalam jarak `r` dari titik ini. Lama nol berarti batal. */
  | { j: 'runtuh'; x: number; z: number; r: number; lama: number }
  /** Kembaran bos yang tumbang akan bangkit setelah `lama` detik. Lama nol berarti sudah bangkit atau batal. */
  | { j: 'kembar'; m: number; lama: number }
  /** Anomali arena berganti di tengah pertarungan. */
  | { j: 'anomali'; anomali: IdAnomali }
  /** Salinan pemain muncul setelah `ancang` detik, selama `lama` detik. Ancang nol berarti waktunya terpotong, dan lama nol berarti selesai. */
  | { j: 'salin'; ancang: number; lama: number }
  /** Penyamaran sebuah monster terbuka. */
  | { j: 'terbongkar'; m: number; x: number; z: number }
  /** Lapisan pelindung monster pecah. */
  | { j: 'pecah'; m: number; jenis: LapisMonster['jenis']; x: number; z: number }
  /** Kejadian ganjil saat sepi. `id` adalah pemain yang diganggu. */
  | { j: 'teror'; jenis: JenisTeror; id: number; x: number; z: number; lama: number }
  | { j: 'petir'; dari: [number, number, number]; ke: [number, number, number] };
