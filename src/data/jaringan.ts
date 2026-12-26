export const JARINGAN = {
  maksPemain: 4,
  simulasiPerDetik: 20,
  keadaanPerDetik: 15,
  masukanPerDetik: 30,
  penghalusanMs: 100,
  masukanCadangan: 3,
  maksAntreanMasukan: 15,
  stun: 'stun:stun.cloudflare.com:3478',
  bitrateVoice: 32_000,
  pingMs: 3_000,
  pingBasiMs: 6_000,
  laporHilangMs: 7_000,
  batasPutusMs: 10_000,
  jedaSambungUlangMs: 1_500,
};

export const BATAS_KODE = {
  panjang: 8,
  maksSalah: 10,
  jendelaMs: 60_000,
};

export const BATAS_TEKS = {
  nama: 16,
  chat: 200,
  pesanServer: 16_384,
};

/** Dinaikkan setiap kali bentuk pesan atau aturan simulasi berubah. */
export const VERSI_PERMAINAN = '1';
