import type { NomorWilayah } from '../wilayah';
import type { Lagu } from './bentuk';

export type IdLagu = 'judul' | 'markas' | `wilayah${NomorWilayah}`;

/** Setiap lagu menjadi berkas tersendiri, dan baru diunduh saat dibutuhkan. */
export const MUAT_LAGU: Record<IdLagu, () => Promise<{ default: Lagu }>> = {
  judul: () => import('./judul'),
  markas: () => import('./markas'),
  wilayah1: () => import('./hutan'),
  wilayah2: () => import('./biara'),
  wilayah3: () => import('./tambang'),
  wilayah4: () => import('./kota'),
  wilayah5: () => import('./takhta'),
};
