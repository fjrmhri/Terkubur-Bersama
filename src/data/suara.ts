/** Jarak terdengar oleh monster, dalam meter. */
export const JARAK_SUARA = {
  jongkok: 2,
  bicaraPelan: 4,
  jalan: 5,
  bicaraNormal: 10,
  lari: 12,
  teriak: 24,
};

/** Volume 1 berarti bicara normal menurut hasil kalibrasi. */
export const VOLUME = {
  ambang: 0.1,
  pelan: 0.25,
  normal: 1,
  teriak: 4,
};

export const POTONGAN_DINDING = 0.4;

export const VOICE = {
  jarakPenuh: 1.5,
  jarakMaks: 20,
};

export const KALIBRASI = {
  lamaDiamMs: 2_000,
  lamaBicaraMs: 4_000,
  rmsNormal: 0.08,
  rmsDiamAwal: 0.004,
  rasioBicara: 2.5,
  penguatanMin: 0.2,
  penguatanMaks: 10,
  minCuplikanBicara: 10,
};
