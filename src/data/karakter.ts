export const KARAKTER = {
  nyawa: 100,
  nyawaPerLevel: 5,
  stamina: 100,
  staminaPerLevel: 2,
  levelMaks: 20,
  /** XP untuk naik dari level 1, dan tambahannya setiap level berikutnya. */
  xpAwal: 100,
  xpTambah: 40,
  /** Batas stamina turun sebanyak ini setiap satu dungeon selesai. */
  lelahPerDungeon: 5,
  /** Damage monster naik sebanyak ini untuk setiap level di bawah saran. */
  kurangLevel: { perLevel: 0.1, maks: 0.5 },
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
  /** Banyaknya buff sementara dari potion dan irama. */
  sementara: 3,
};

export const CRITICAL = { peluang: 0.05, pengali: 1.5 };
export const TITIK_LEMAH = { pengali: 1.5, /** Bagian atas tubuh monster yang dihitung kepala. */ tinggi: 0.78 };
/** Lama pemain tergeletak sebelum bangkit di tempat muncul. Dipakai pemain solo dan ruangan uji. */
export const JATUH = { lama: 5 };

export const HANTU = {
  /** Kecepatan terbang dalam meter per detik. */
  jalan: 4.5,
  lari: 8,
  tinggiMaks: 4,
  /** Jarak voice hantu terdengar oleh teman. */
  suara: 5,
  /** Bagian nyawa saat hidup kembali. */
  nyawaBangkit: 0.5,
  /** Berapa kali pemain solo bisa bangkit dalam satu ekspedisi. */
  bangkitSolo: 1,
  /** Jeda setelah pemain terakhir gugur sebelum ekspedisi berakhir. */
  jedaKalah: 4,
  /** Lama tim menunggu pemain terputus yang masih hidup kalau yang lain sudah gugur. */
  tungguPutus: 30,
};
