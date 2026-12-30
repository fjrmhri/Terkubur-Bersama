import type { Tanda } from './tanda';

export interface DataGabungan {
  tanda: readonly [Tanda, Tanda];
  efek: string;
}

/** Dua tanda aktif yang berbeda di dalam tim menghidupkan satu gabungan. */
export const GABUNGAN = {
  uap: { tanda: ['api', 'es'], efek: 'Musuh beku yang terbakar mengeluarkan uap yang menyembunyikan tim selama 3 detik' },
  abuHangat: { tanda: ['api', 'darah'], efek: 'Musuh yang mati saat terbakar memulihkan 3 nyawa untuk tim' },
  obor: { tanda: ['api', 'cahaya'], efek: 'Musuh yang terbakar menerangi ruangan dan menerima +10% damage' },
  dentangBara: { tanda: ['api', 'gema'], efek: 'Serangan pemilik Gema ikut membakar musuh yang kena' },
  asap: { tanda: ['api', 'bayangan'], efek: 'Musuh yang terbakar kehilangan jejak pemain Bayangan selama 2 detik' },
  jantungBeku: { tanda: ['es', 'darah'], efek: 'Musuh yang mati saat beku menjatuhkan bola yang memulihkan 5 nyawa' },
  perisaiEs: { tanda: ['es', 'cahaya'], efek: 'Teman yang disembuhkan mendapat perisai es sebesar 10% nyawanya' },
  jeritanBeku: { tanda: ['es', 'gema'], efek: 'Berteriak lewat voice memperlambat musuh dalam 5 meter, sekali setiap 20 detik' },
  belatiEs: { tanda: ['es', 'bayangan'], efek: 'Serangan dari belakang ke musuh beku +25% damage' },
  berkatMeluap: { tanda: ['darah', 'cahaya'], efek: 'Setengah penyembuhan yang berlebih berubah menjadi perisai sementara' },
  denyutNadi: { tanda: ['darah', 'gema'], efek: 'Musuh yang berdarah terlihat di balik dinding' },
  tikaman: { tanda: ['darah', 'bayangan'], efek: 'Serangan dari belakang membuat musuh berdarah' },
  doaMerambat: { tanda: ['cahaya', 'gema'], efek: 'Penyembuhan menjangkau teman sejauh 20 meter dengan setengah kekuatan' },
  kerudung: { tanda: ['cahaya', 'bayangan'], efek: 'Teman yang baru disembuhkan tidak terlihat monster selama 2 detik' },
  bisikan: { tanda: ['gema', 'bayangan'], efek: 'Jarak monster mendengar voice tim −25%' },
} as const satisfies Record<string, DataGabungan>;

export type IdGabungan = keyof typeof GABUNGAN;
export const ID_GABUNGAN = Object.keys(GABUNGAN) as IdGabungan[];
export const dataGabungan = (id: IdGabungan): DataGabungan => GABUNGAN[id];

export const MAKS_GABUNGAN = 2;

export const ANGKA_GABUNGAN = {
  uap: { lama: 3 },
  abuHangat: { nyawa: 3 },
  obor: { damage: 0.1 },
  asap: { lama: 2 },
  jantungBeku: { nyawa: 5, lama: 20, jarak: 1.3 },
  perisaiEs: { bagian: 0.1, lama: 8 },
  jeritanBeku: { volume: 2.5, jarak: 5, kuat: 0.3, lama: 4, jeda: 20 },
  belatiEs: { damage: 0.25 },
  berkatMeluap: { bagian: 0.5, maks: 0.25, lama: 8 },
  doaMerambat: { jarak: 20, bagian: 0.5 },
  kerudung: { lama: 2 },
  bisikan: { voice: -0.25 },
};
