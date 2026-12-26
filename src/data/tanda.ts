import type { JenisSenjata } from './senjata';

export const TANDA = ['api', 'es', 'darah', 'cahaya', 'gema', 'bayangan'] as const;
export type Tanda = (typeof TANDA)[number];

/** Tanda yang boleh dimiliki setiap jenis senjata, sesuai perannya. */
export const TANDA_JENIS: Record<JenisSenjata, readonly Tanda[]> = {
  pedang: ['api', 'darah', 'bayangan'],
  busur: ['es', 'cahaya', 'bayangan'],
  mage: ['api', 'es', 'gema'],
  scholar: ['cahaya', 'es', 'bayangan'],
  perisai: ['es', 'darah', 'gema'],
  buku: ['cahaya', 'darah', 'gema'],
  lonceng: ['es', 'gema', 'bayangan'],
};

export const NAMA_TANDA: Record<Tanda, string> = {
  api: 'Api',
  es: 'Es',
  darah: 'Darah',
  cahaya: 'Cahaya',
  gema: 'Gema',
  bayangan: 'Bayangan',
};

export const WARNA_TANDA: Record<Tanda, string> = {
  api: '#E8803A',
  es: '#7CC4E8',
  darah: '#D2473A',
  cahaya: '#F0CE6A',
  gema: '#B08AE0',
  bayangan: '#A9A69E',
};
