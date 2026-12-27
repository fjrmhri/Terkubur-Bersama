/** Tombol bawaan. Nilainya kode papan ketik, atau `Mouse0` dan `Mouse2` untuk klik kiri dan kanan. */
export const TOMBOL = {
  maju: 'KeyW',
  mundur: 'KeyS',
  kiri: 'KeyA',
  kanan: 'KeyD',
  lari: 'ShiftLeft',
  jongkok: 'KeyC',
  lompat: 'Space',
  hindar: 'KeyF',
  serang: 'Mouse0',
  tahan: 'Mouse2',
  jurus: 'KeyQ',
  palsu: 'KeyX',
  interaksi: 'KeyE',
  bicara: 'KeyV',
  chat: 'KeyT',
  isyarat: 'KeyG',
  tim: 'Tab',
  peta: 'KeyM',
  bangun: 'KeyB',
  putar: 'KeyR',
};
export type NamaTombol = keyof typeof TOMBOL;

export const KETERANGAN_TOMBOL: Record<NamaTombol, string> = {
  maju: 'Maju',
  mundur: 'Mundur',
  kiri: 'Kiri',
  kanan: 'Kanan',
  lari: 'Lari',
  jongkok: 'Jongkok',
  lompat: 'Lompat',
  hindar: 'Hindar',
  serang: 'Serang',
  tahan: 'Tahan / bidik',
  jurus: 'Jurus',
  palsu: 'Suara palsu',
  interaksi: 'Pakai / ambil',
  bicara: 'Bicara',
  chat: 'Chat',
  isyarat: 'Isyarat',
  tim: 'Info tim',
  peta: 'Peta',
  bangun: 'Mode bangun',
  putar: 'Putar / acak meja',
};

/** Tombol yang ditahan, bukan ditekan sekali. */
export const DITAHAN: ReadonlySet<NamaTombol> = new Set(['bicara', 'isyarat', 'tim']);
export const KELOMPOK_TOMBOL: readonly { nama: string; isi: readonly NamaTombol[] }[] = [
  { nama: 'Gerak', isi: ['maju', 'kiri', 'mundur', 'kanan', 'lari', 'jongkok', 'lompat', 'hindar'] },
  { nama: 'Tempur', isi: ['serang', 'tahan', 'jurus', 'palsu', 'interaksi'] },
  { nama: 'Tim', isi: ['bicara', 'chat', 'isyarat', 'tim', 'peta'] },
  { nama: 'Markas', isi: ['bangun', 'putar'] },
];

const NAMA_KODE: Record<string, string> = {
  Mouse0: 'Klik kiri', Mouse1: 'Klik tengah', Mouse2: 'Klik kanan', Space: 'Spasi', ShiftLeft: 'Shift', ShiftRight: 'Shift kanan',
  Tab: 'Tab', AltLeft: 'Alt', Quote: "'", Slash: '/', Comma: ',', Period: '.', Semicolon: ';', Backquote: '`',
};
export const namaKode = (kode: string): string => NAMA_KODE[kode] ?? kode.replace(/^(Key|Digit|Arrow)/, '');
