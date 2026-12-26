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
  kiri: 'Ke kiri',
  kanan: 'Ke kanan',
  lari: 'Berlari',
  jongkok: 'Jongkok atau berdiri',
  lompat: 'Melompat',
  hindar: 'Menghindar',
  serang: 'Serangan dasar',
  tahan: 'Menahan serangan atau membidik',
  jurus: 'Jurus; tahan untuk memilih irama',
  palsu: 'Memasang suara palsu, dengan tanda Gema besar',
  interaksi: 'Mengambil, membuka, atau memakai',
  bicara: 'Tahan untuk bicara, di mode tekan',
  chat: 'Chat',
  isyarat: 'Tahan untuk memilih isyarat tangan',
  tim: 'Tahan untuk melihat tim, tanda, dan kartu',
  peta: 'Peta cabang',
  bangun: 'Mode bangun, di markas',
  putar: 'Memutar potongan bangunan, atau mengacak ulang meja senjata',
};

const NAMA_KODE: Record<string, string> = {
  Mouse0: 'Klik kiri', Mouse1: 'Klik tengah', Mouse2: 'Klik kanan', Space: 'Spasi', ShiftLeft: 'Shift', ShiftRight: 'Shift kanan',
  Tab: 'Tab', AltLeft: 'Alt', Quote: "'", Slash: '/', Comma: ',', Period: '.', Semicolon: ';', Backquote: '`',
};
export const namaKode = (kode: string): string => NAMA_KODE[kode] ?? kode.replace(/^(Key|Digit|Arrow)/, '');
