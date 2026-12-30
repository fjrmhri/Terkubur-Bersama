import type { IdBekal } from './bekal';
import type { Ubahan } from './ubahan';
import type { NomorWilayah } from './wilayah';

export interface DataAnomali {
  nama: string;
  efek: string;
  penangkal: IdBekal | null;
  /** Perubahan sifat selama tidak memakai penangkal. */
  ubah: Ubahan;
  mulai: NomorWilayah;
}

export const ANOMALI = {
  gelapTotal: { nama: 'Gelap Total', efek: 'Jarak pandang tinggal 3 meter', penangkal: 'obor', ubah: {}, mulai: 1 },
  kabutRacun: { nama: 'Kabut Racun', efek: 'Kehilangan 1 nyawa setiap 3 detik di luar ruangan aman', penangkal: 'masker', ubah: {}, mulai: 1 },
  rawaDarah: { nama: 'Rawa Darah', efek: 'Gerak −20%, dan monster mengikuti jejakmu', penangkal: 'sepatuBot', ubah: { kecepatan: -0.2 }, mulai: 2 },
  dindingBertelinga: { nama: 'Dinding Bertelinga', efek: 'Monster mendengar voice dua kali lebih jauh', penangkal: 'loncengPengalih', ubah: { voice: 1 }, mulai: 2 },
  karat: { nama: 'Karat', efek: 'Armor aus dua kali lebih cepat', penangkal: 'minyakPelapis', ubah: {}, mulai: 3 },
  beku: { nama: 'Beku', efek: 'Stamina pulih setengah kecepatan biasa', penangkal: 'jubahBulu', ubah: {}, mulai: 3 },
  cerminTerkutuk: { nama: 'Cermin Terkutuk', efek: 'Dua siluet palsu menyerupai teman berkeliaran', penangkal: 'jimat', ubah: {}, mulai: 4 },
  bulanDarah: { nama: 'Bulan Darah', efek: 'Nyawa dan damage monster +20%. Senjata di dungeon berikutnya berpeluang 50% naik satu rarity', penangkal: null, ubah: {}, mulai: 4 },
} as const satisfies Record<string, DataAnomali>;

export type IdAnomali = keyof typeof ANOMALI;
export const ID_ANOMALI = Object.keys(ANOMALI) as IdAnomali[];
export const dataAnomali = (id: IdAnomali): DataAnomali => ANOMALI[id];

export const ANGKA_ANOMALI = {
  gelapTotal: { pandang: 3, denganObor: 10 },
  kabutRacun: { jeda: 3, nyawa: 1 },
  rawaDarah: { lamaJejak: 30, jarakJejak: 1.2, jarakCium: 4 },
  karat: { pengali: 2 },
  beku: { pulih: 0.5 },
  cerminTerkutuk: { siluet: 2 },
  bulanDarah: { nyawa: 0.2, damage: 0.2, peluangRarity: 0.5 },
};

/** Peluang sebuah lokasi beranomali, dan banyaknya paling banyak menurut wilayah. */
export const PELUANG_ANOMALI = 0.45;
/** Peluang setiap anomali berikutnya, selama batasnya belum tercapai. */
export const PELUANG_ANOMALI_TAMBAHAN = 0.35;
export const MAKS_ANOMALI: Record<NomorWilayah, number> = { 1: 1, 2: 1, 3: 2, 4: 2, 5: 2 };
