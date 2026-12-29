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
  batasSambungMs: 15_000,
  jedaSambungUlangMs: 1_500,
};

/** Umur kredensial harus lebih lama dari satu sesi bermain. */
export const RELAY = {
  umurDetik: 43_200,
  simpanMs: 3_600_000,
  batasMintaMs: 3_000,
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
  /** Cukup untuk 1.500 potongan beserta data tim. */
  pesanSimpan: 131_072,
};

/** Dinaikkan setiap kali bentuk pesan atau aturan simulasi berubah. */
/** Tim yang diingat halaman awal, dan nama teman yang ikut ditampilkan. */
export const TIM_DIINGAT = { banyak: 6, teman: 3 };

export const VERSI_PERMAINAN = '16';
