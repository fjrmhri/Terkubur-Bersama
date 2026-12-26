import type { JenisSenjata } from './senjata';
import type { Tanda } from './tanda';
import type { Ubahan } from './ubahan';

export const KELAS_ARMOR = {
  ringan: { nama: 'Ringan', def: 10, durability: 40, kecepatan: 0 },
  sedang: { nama: 'Sedang', def: 18, durability: 60, kecepatan: -0.05 },
  berat: { nama: 'Berat', def: 28, durability: 80, kecepatan: -0.1 },
} as const;
export type KelasArmor = keyof typeof KELAS_ARMOR;

export interface DataArmor {
  nama: string;
  kelas: KelasArmor;
  /** Senjata yang menghidupkan efek keduanya, atau null untuk semua senjata. */
  untuk: JenisSenjata | null;
  /** Tanda `{}` diganti dengan angka setelah dikalikan rarity. */
  efek: string;
  /** Angka yang tertulis di `efek`, naik mengikuti rarity. */
  ubah: Ubahan;
  /** DEF tambahan yang ikut naik mengikuti rarity. */
  def?: number;
  /** Kerugian yang tidak berubah oleh rarity. */
  rugi?: Ubahan;
  tandaTetap?: Tanda;
}

export const ARMOR = {
  zirahAlgojo: { nama: 'Zirah Algojo', kelas: 'sedang', untuk: 'pedang', efek: 'Tebasan ketiga +{}% damage', ubah: { tebasan3: 0.2 } },
  jubahPemburuMalam: { nama: 'Jubah Pemburu Malam', kelas: 'ringan', untuk: 'busur', efek: 'Damage titik lemah +{}%', ubah: { titikLemah: 0.2 } },
  jubahAbu: { nama: 'Jubah Abu', kelas: 'ringan', untuk: 'mage', efek: 'Cooldown jurus −{}%', ubah: { cooldown: -0.15 }, tandaTetap: 'api' },
  togaPenyingkap: { nama: 'Toga Penyingkap', kelas: 'ringan', untuk: 'scholar', efek: 'Perisai sihir {}% lebih tebal', ubah: { tebalPerisai: 0.2 } },
  zirahBenteng: { nama: 'Zirah Benteng', kelas: 'berat', untuk: 'perisai', efek: 'Biaya stamina menahan −{}%', ubah: { biayaTahan: -0.2 } },
  jubahPeziarah: { nama: 'Jubah Peziarah', kelas: 'ringan', untuk: 'buku', efek: 'Penyembuhan +{}%', ubah: { sembuhBeri: 0.15 } },
  selendangLonceng: { nama: 'Selendang Lonceng', kelas: 'sedang', untuk: 'lonceng', efek: 'Irama bertahan {}% lebih lama', ubah: { durasiIrama: 0.2 } },
  kulitSerigala: { nama: 'Kulit Serigala', kelas: 'sedang', untuk: null, efek: 'Stamina pulih {}% lebih cepat', ubah: { pulihStamina: 0.1 } },
  mantelPengelana: { nama: 'Mantel Pengelana', kelas: 'ringan', untuk: null, efek: 'Suara langkah −{}%', ubah: { langkah: -0.25 } },
  zirahTulang: { nama: 'Zirah Tulang', kelas: 'berat', untuk: null, efek: 'DEF +{}, tetapi penyembuhan yang diterima −15%', ubah: {}, def: 6, rugi: { sembuhTerima: -0.15 } },
} as const satisfies Record<string, DataArmor>;

export type IdArmor = keyof typeof ARMOR;
export const ID_ARMOR = Object.keys(ARMOR) as IdArmor[];
export const dataArmor = (id: IdArmor): DataArmor => ARMOR[id];

/** Pengurangan damage = DEF ÷ (DEF + pembagi). */
export const DEF_PEMBAGI = 50;
/** Tambahan DEF dan durability setiap level. */
export const LEVEL_ARMOR = { perLevel: 0.05 };
/** Pengali efek kedua menurut rarity. */
export const PENGALI_EFEK_ARMOR = [1, 1.08, 1.16, 1.25] as const;
export const AUS_ARMOR = { biasa: 1, berat: 3 };
export const REPARASI_ARMOR = 20;
