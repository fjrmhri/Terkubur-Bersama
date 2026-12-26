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
  latar: 'anginHutan' | 'apiUnggun' | null;
  langkah: IdBunyi;
  /** Bunyi sesekali tanpa bahaya, dengan jeda acak dalam detik. */
  sesekali: readonly IdBunyi[];
}

const HUTAN: RuangSuara = { gema: 0.9, gelap: 1.6, basahEfek: 0.16, basahVoice: 0.07, redamVoice: 3_600, latar: 'anginHutan', langkah: 'langkahTanah', sesekali: ['derit', 'burungHantu'] };

export const RUANG_WILAYAH: Record<NomorWilayah, RuangSuara> = {
  1: HUTAN,
  2: HUTAN,
  3: HUTAN,
  4: HUTAN,
  5: HUTAN,
};
export const RUANG_MARKAS: RuangSuara = { gema: 0.5, gelap: 1.4, basahEfek: 0.07, basahVoice: 0.03, redamVoice: 14_000, latar: 'apiUnggun', langkah: 'langkahTanah', sesekali: ['burungHantu'] };
export const RUANG_JUDUL: RuangSuara = { ...HUTAN, basahVoice: 0, redamVoice: 14_000 };
/** Voice hantu terdengar seperti bisikan. */
export const VOICE_HANTU = { batasBawah: 1_100, basah: 0.5 };
export const JEDA_SESEKALI = [9, 24] as const;
