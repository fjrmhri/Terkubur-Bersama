import { IKATAN } from './bos';

export const DEBUFF = ['berdarah', 'racun', 'membeku', 'terkutuk', 'tuli', 'terikat', 'dihisap'] as const;
export type Debuff = (typeof DEBUFF)[number];

export interface DataDebuff {
  nama: string;
  efek: string;
  lama: number;
  nyawaPerDetik?: number;
  kecepatan?: number;
  sembuhTerima?: number;
}

export const DATA_DEBUFF: Record<Debuff, DataDebuff> = {
  berdarah: { nama: 'Berdarah', efek: 'Kehilangan 2 nyawa per detik', lama: 6, nyawaPerDetik: -2 },
  racun: { nama: 'Racun', efek: 'Kehilangan 1 nyawa per detik', lama: 12, nyawaPerDetik: -1 },
  membeku: { nama: 'Membeku', efek: 'Gerak −25%', lama: 4, kecepatan: -0.25 },
  terkutuk: { nama: 'Terkutuk', efek: 'Penyembuhan yang diterima −25%', lama: 20, sembuhTerima: -0.25 },
  tuli: { nama: 'Tuli', efek: 'Suara teman teredam', lama: 10 },
  terikat: { nama: 'Terikat', efek: 'Tidak bisa bergerak sampai akarnya dipotong', lama: 14, kecepatan: -1, nyawaPerDetik: IKATAN.nyawaPerDetik },
  dihisap: { nama: 'Dihisap', efek: 'Teman harus memukul lintahnya. Kalau sendirian, menghindar melepasnya', lama: 10, kecepatan: -0.15, nyawaPerDetik: -4 },
};
/** Kelanjutan kata gugur untuk debuff yang mengurangi nyawa. */
export const SEBAB_DEBUFF: Partial<Record<Debuff, string>> = { berdarah: 'kehabisan darah', racun: 'karena racun', terikat: 'dicekik akar', dihisap: 'dihisap lintah' };
/** Penguat voice teman selama Tuli. */
export const VOICE_TULI = 0.2;
