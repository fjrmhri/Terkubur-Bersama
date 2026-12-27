import type { NomorWilayah } from '../wilayah';
import type { PotonganWilayah } from './bentuk';
import { BIARA } from './biara';
import { HUTAN } from './hutan';
import { KOTA } from './kota';
import { TAKHTA } from './takhta';
import { TAMBANG } from './tambang';

export * from './bentuk';

export const POTONGAN: Record<NomorWilayah, PotonganWilayah> = { 1: HUTAN, 2: BIARA, 3: TAMBANG, 4: KOTA, 5: TAKHTA };
