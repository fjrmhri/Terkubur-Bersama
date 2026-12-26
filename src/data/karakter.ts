export const KARAKTER = {
  nyawa: 100,
  nyawaPerLevel: 5,
  stamina: 100,
  staminaPerLevel: 2,
  levelMaks: 20,
};

export const STAMINA = {
  pulihPerDetik: 18,
  jedaPulih: 0.8,
  lariPerDetik: 10,
  hindar: 20,
  tahan: 8,
  /** Setelah habis, pemain baru bisa berlari lagi di atas angka ini. */
  ambangLari: 12,
};

/** Kekuatan menahan serangan dari depan, 0 sampai 1. */
export const TAHAN = {
  perisai: 0.9,
  pedang: 0.6,
  lain: 0.4,
  sudut: 130,
  kecepatan: 0.55,
};

export const BATAS_BUFF = {
  damage: 0.5,
  kurangDamage: 0.6,
  critical: 0.5,
};

export const CRITICAL = { peluang: 0.05, pengali: 1.5 };
export const TITIK_LEMAH = { pengali: 1.5, /** Bagian atas tubuh monster yang dihitung kepala. */ tinggi: 0.78 };
/** Lama pemain tergeletak sebelum bangkit di tempat muncul. */
export const JATUH = { lama: 5 };
