import type { NomorWilayah } from '../wilayah';
import type { PotonganWilayah } from './bentuk';
import { BIARA } from './biara';
import { HUTAN } from './hutan';
import { KOTA } from './kota';
import { TAMBANG } from './tambang';

export * from './bentuk';

/** Wilayah yang potongannya belum dibuat tidak bisa dipilih. */
export const POTONGAN: Partial<Record<NomorWilayah, PotonganWilayah>> = { 1: HUTAN, 2: BIARA, 3: TAMBANG, 4: KOTA };
