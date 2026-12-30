import type { IdBunyi } from './bunyi';
import type { NomorWilayah } from './wilayah';

export interface RuangSuara {
  /** Lama gema dalam detik, dan seberapa cepat gema itu menjadi gelap. */
  gema: number;
  gelap: number;
  /** Kuat gema untuk efek dan voice. */
  basahEfek: number;
  basahVoice: number;
  /** Batas nada tinggi voice, dalam hertz. */
  redamVoice: number;
  latar: 'anginHutan' | 'apiUnggun' | 'airBiara' | 'anginTambang' | 'anginKota' | 'balairung' | null;
  langkah: IdBunyi;
  /** Bunyi saat sesuatu akan muncul dari lantai. */
  tumbuh: IdBunyi;
  /** Bunyi sesekali tanpa bahaya, dengan jeda acak dalam detik. */
  sesekali: readonly IdBunyi[];
}

const HUTAN: RuangSuara = { gema: 0.9, gelap: 1.6, basahEfek: 0.16, basahVoice: 0.07, redamVoice: 3_600, latar: 'anginHutan', langkah: 'langkahTanah', tumbuh: 'akarNaik', sesekali: ['derit', 'burungHantu'] };
const BIARA: RuangSuara = { gema: 2.9, gelap: 0.9, basahEfek: 0.36, basahVoice: 0.24, redamVoice: 6_500, latar: 'airBiara', langkah: 'langkahAir', tumbuh: 'airNaik', sesekali: ['tetes', 'nyanyianJauh', 'derit'] };
const TAMBANG: RuangSuara = { gema: 2, gelap: 0.7, basahEfek: 0.3, basahVoice: 0.2, redamVoice: 9_000, latar: 'anginTambang', langkah: 'langkahEs', tumbuh: 'lantaiRetak', sesekali: ['beliungJauh', 'tetes', 'derit'] };
const KOTA: RuangSuara = { gema: 1.3, gelap: 1.5, basahEfek: 0.2, basahVoice: 0.11, redamVoice: 4_600, latar: 'anginKota', langkah: 'langkahAbu', tumbuh: 'baraMendesis', sesekali: ['kotakMusikJauh', 'derit'] };
const TAKHTA: RuangSuara = { gema: 3.2, gelap: 1.1, basahEfek: 0.34, basahVoice: 0.22, redamVoice: 7_000, latar: 'balairung', langkah: 'langkahMarmer', tumbuh: 'lantaiRetak', sesekali: ['genderangJauh', 'detakRaja', 'derit'] };

export const RUANG_WILAYAH: Record<NomorWilayah, RuangSuara> = {
  1: HUTAN,
  2: BIARA,
  3: TAMBANG,
  4: KOTA,
  5: TAKHTA,
};
export const RUANG_MARKAS: RuangSuara = { gema: 0.5, gelap: 1.4, basahEfek: 0.07, basahVoice: 0.03, redamVoice: 14_000, latar: 'apiUnggun', langkah: 'langkahTanah', tumbuh: 'akarNaik', sesekali: ['burungHantu'] };
export const RUANG_JUDUL: RuangSuara = { ...HUTAN, basahVoice: 0, redamVoice: 14_000 };
/** Voice hantu terdengar seperti bisikan. */
export const VOICE_HANTU = { batasBawah: 1_100, basah: 0.5 };
export const JEDA_SESEKALI = [9, 24] as const;
