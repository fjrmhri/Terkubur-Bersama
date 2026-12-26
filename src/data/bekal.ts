export interface DataBekal {
  nama: string;
  efek: string;
}

/** Barang yang dipakai dengan tombol 1 sampai 0. */
export const BEKAL = {
  obor: { nama: 'Obor', efek: 'Jarak pandang 10 meter saat Gelap Total' },
  masker: { nama: 'Masker herbal', efek: 'Kebal Kabut Racun' },
  sepatuBot: { nama: 'Sepatu bot', efek: 'Gerak normal dan tanpa jejak di Rawa Darah' },
  loncengPengalih: { nama: 'Lonceng pengalih', efek: 'Voice terdengar normal di antara Dinding Bertelinga' },
  minyakPelapis: { nama: 'Minyak pelapis', efek: 'Armor aus dengan kecepatan normal saat Karat' },
  jubahBulu: { nama: 'Jubah bulu', efek: 'Stamina pulih normal saat Beku' },
  jimat: { nama: 'Jimat', efek: 'Siluet palsu Cermin Terkutuk tembus pandang' },
} as const satisfies Record<string, DataBekal>;

export type IdBekal = keyof typeof BEKAL;
export const ID_BEKAL = Object.keys(BEKAL) as IdBekal[];
export const dataBekal = (id: IdBekal): DataBekal => BEKAL[id];

export const SLOT_BEKAL = { awal: 6, maks: 10 };

/** Penangkal yang dibawa setiap pemain dari awal ekspedisi. */
export const BEKAL_AWAL: readonly IdBekal[] = ['obor', 'masker'];
