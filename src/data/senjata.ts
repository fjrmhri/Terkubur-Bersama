import type { Tanda } from './tanda';

export const JENIS_SENJATA = ['pedang', 'busur', 'mage', 'scholar', 'perisai', 'buku', 'lonceng'] as const;
export type JenisSenjata = (typeof JENIS_SENJATA)[number];

export interface DataJenis {
  nama: string;
  peran: string;
  damage: number;
  /** Jeda serangan dalam detik. */
  jeda: number;
  stamina: number;
  jangkauan: number;
  /** Sudut ayunan untuk senjata jarak dekat, dalam derajat. */
  sudut?: number;
  /** Kecepatan peluru dalam meter per detik. */
  lajuPeluru?: number;
  kecepatanGerak?: number;
  /** Jarak bunyi serangan terdengar monster. */
  suara: number;
  jurus: { nama: string; keterangan: string; cooldown: number; /** Lama ancang-ancang atau jendela jurus. */ lama: number };
}

const SUARA_BERTARUNG = 15;

export const DATA_JENIS: Record<JenisSenjata, DataJenis> = {
  pedang: {
    nama: 'Pedang', peran: 'Penyerang jarak dekat', damage: 20, jeda: 0.6, stamina: 6, jangkauan: 2.5, sudut: 110, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Tangkis dan Balas', keterangan: 'Menangkis serangan berikutnya, lalu membalas 50 damage', cooldown: 6, lama: 0.6 },
  },
  busur: {
    nama: 'Busur', peran: 'Penyerang jarak jauh', damage: 32, jeda: 1.2, stamina: 9, jangkauan: 40, lajuPeluru: 42, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Hujan Panah', keterangan: 'Total 90 damage di area yang dibidik', cooldown: 14, lama: 0.35 },
  },
  mage: {
    nama: 'Staff Mage', peran: 'Sihir serang', damage: 20, jeda: 0.9, stamina: 8, jangkauan: 20, lajuPeluru: 20, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Ledakan', keterangan: '75 damage dalam 4 meter. Batal kalau kamu terkena serangan', cooldown: 12, lama: 0.8 },
  },
  scholar: {
    nama: 'Staff Scholar', peran: 'Sihir strategi', damage: 16, jeda: 0.9, stamina: 6, jangkauan: 20, lajuPeluru: 24, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Perisai Sihir', keterangan: 'Menahan 40 damage untuk tim selama 8 detik', cooldown: 15, lama: 0.4 },
  },
  perisai: {
    nama: 'Perisai dan Palu', peran: 'Penahan', damage: 26, jeda: 1.2, stamina: 9, jangkauan: 2.5, sudut: 90, kecepatanGerak: 0.92, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Pancingan', keterangan: 'Musuh dalam 10 meter menyerangmu selama 6 detik', cooldown: 14, lama: 0.3 },
  },
  buku: {
    nama: 'Buku', peran: 'Penyembuh', damage: 15, jeda: 0.9, stamina: 5, jangkauan: 20, lajuPeluru: 26, suara: SUARA_BERTARUNG,
    jurus: { nama: 'Doa Penyembuh', keterangan: 'Memulihkan 35 nyawa dalam 8 meter', cooldown: 10, lama: 0.5 },
  },
  lonceng: {
    nama: 'Bell Tree', peran: 'Pemberi buff', damage: 14, jeda: 0.9, stamina: 5, jangkauan: 3, sudut: 360, suara: 18,
    jurus: { nama: 'Irama', keterangan: 'Serang, bertahan, atau lari selama 20 detik dalam 12 meter', cooldown: 4, lama: 0.25 },
  },
};

export const JURUS = {
  balasan: { damage: 50, tangkisSempurna: 0.25 },
  hujanPanah: { damage: 90, radius: 4, lama: 3, pukulan: 6, jangkauan: 40 },
  ledakan: { damage: 75, radius: 4, jangkauan: 20, /** Cooldown kalau ancang-ancangnya terputus. */ jedaBatal: 3 },
  perisaiSihir: { nyawa: 40, lama: 8, radius: 12 },
  pancingan: { radius: 10, lama: 6 },
  doa: { nyawa: 35, radius: 8, suara: 8 },
  irama: { lama: 20, radius: 12 },
  tandaScholar: { damage: 0.15, lama: 6 },
};

/** Pengali untuk ekspedisi sendirian. Busur dan Mage tidak dibantu, karena jaraknya sudah melindungi mereka. */
export const BANTUAN_SOLO: Partial<Record<JenisSenjata, { damage: number; terima: number }>> = {
  pedang: { damage: 1.25, terima: 0.7 },
  perisai: { damage: 1.25, terima: 0.7 },
  lonceng: { damage: 1.7, terima: 0.7 },
  scholar: { damage: 1.4, terima: 1 },
  buku: { damage: 1.5, terima: 1 },
};

export const IRAMA = ['serang', 'bertahan', 'lari'] as const;
export type Irama = (typeof IRAMA)[number];
export const EFEK_IRAMA: Record<Irama, number> = { serang: 0.15, bertahan: 0.15, lari: 0.15 };
export const NAMA_IRAMA: Record<Irama, string> = { serang: 'Irama serang', bertahan: 'Irama bertahan', lari: 'Irama lari' };

export const BUSUR = { lamaTarik: 1, tarikanMin: 0.25, damageMin: 0.35 };
export const URUTAN = { banyak: 3, batasDetik: 1.4 };

export const RARITY = [
  { nama: 'Biasa', warna: '#B3A891', damage: 1, level: 1 },
  { nama: 'Langka', warna: '#7FB2D9', damage: 1.15, level: 4 },
  { nama: 'Epik', warna: '#B98BE0', damage: 1.3, level: 7 },
  { nama: 'Legendaris', warna: '#E3B04B', damage: 1.5, level: 10 },
] as const;
export type Rarity = 0 | 1 | 2 | 3;

export const LEVEL_SENJATA = { maks: 10, damagePerLevel: 0.08 };

export const JENIS_STAT = ['damage', 'critical', 'stamina', 'cooldown', 'bunuh', 'elite'] as const;
export type JenisStat = (typeof JENIS_STAT)[number];
export const DATA_STAT: Record<JenisStat, { min: number; maks: number; langkah: number; teks: string }> = {
  damage: { min: 0.05, maks: 0.15, langkah: 0.01, teks: 'Damage +{}%' },
  critical: { min: 0.03, maks: 0.1, langkah: 0.01, teks: 'Peluang critical +{}%' },
  stamina: { min: 0.05, maks: 0.15, langkah: 0.01, teks: 'Biaya stamina −{}%' },
  cooldown: { min: 0.05, maks: 0.15, langkah: 0.01, teks: 'Cooldown jurus −{}%' },
  bunuh: { min: 2, maks: 5, langkah: 1, teks: '+{} nyawa per musuh yang dibunuh' },
  elite: { min: 0.05, maks: 0.15, langkah: 0.01, teks: 'Damage ke elite dan bos +{}%' },
};

/** Angka efek khas. Kunci yang tidak ada berarti senjata itu tidak punya efeknya. */
export interface Khas {
  darahTebasan3?: boolean;
  algojo?: { damage: number; batasNyawa: number };
  tangkisStamina?: number;
  tembus?: number;
  tandaiPenuh?: { damage: number; lama: number };
  senyap?: boolean;
  /** Api di lantai membakar seperti serangan sebesar `damage` bagian dari pemicunya. */
  apiLantai?: { lama: number; radius: number; damage: number };
  petir?: { target: number; jarak: number; damage: number };
  tandaMenyebar?: { target: number; jarak: number };
  pantulPerisai?: number;
  tahanTeman?: { jarak: number };
  robohkanBesar?: boolean;
  pantulTahan?: number;
  sembuhKritis?: { tambahan: number; batasNyawa: number };
  cahayaDoa?: { lama: number; radius: number };
  hapusDebuff?: number;
  iramaSerang?: number;
  iramaPulih?: number;
  suaraLonceng?: number;
}

export interface DataSenjata {
  nama: string;
  jenis: JenisSenjata;
  efek: string;
  khas: Khas;
  tandaTetap?: Tanda;
}

export const SENJATA = {
  taringGerhana: { nama: 'Taring Gerhana', jenis: 'pedang', efek: 'Tebasan ketiga membuat musuh berdarah', khas: { darahTebasan3: true } },
  janjiAlgojo: { nama: 'Janji Algojo', jenis: 'pedang', efek: 'Damage +20% ke musuh dengan nyawa di bawah 30%', khas: { algojo: { damage: 0.2, batasNyawa: 0.3 } } },
  duaSumpah: { nama: 'Dua Sumpah', jenis: 'pedang', efek: 'Tangkisan sempurna memulihkan 15 stamina', khas: { tangkisStamina: 15 } },
  uratBangkai: { nama: 'Urat Bangkai', jenis: 'busur', efek: 'Panah menembus satu musuh', khas: { tembus: 1 } },
  mataPemburu: { nama: 'Mata Pemburu', jenis: 'busur', efek: 'Bidikan penuh menandai musuh untuk seluruh tim', khas: { tandaiPenuh: { damage: 0.15, lama: 6 } } },
  busurSunyi: { nama: 'Busur Sunyi', jenis: 'busur', efek: 'Tembakan tidak terdengar monster', khas: { senyap: true }, tandaTetap: 'bayangan' },
  tongkatBara: { nama: 'Tongkat Bara', jenis: 'mage', efek: 'Api tertinggal di lantai selama 2 detik', khas: { apiLantai: { lama: 2, radius: 1.4, damage: 0.5 } }, tandaTetap: 'api' },
  tongkatBadai: { nama: 'Tongkat Badai', jenis: 'mage', efek: 'Petir menyambar ke dua musuh lain', khas: { petir: { target: 2, jarak: 7, damage: 0.4 } } },
  tongkatNaskah: { nama: 'Tongkat Naskah', jenis: 'scholar', efek: 'Tanda menyebar ke satu musuh terdekat', khas: { tandaMenyebar: { target: 1, jarak: 8 } } },
  tongkatPerjanjian: { nama: 'Tongkat Perjanjian', jenis: 'scholar', efek: 'Perisai sihir memantulkan 10% damage', khas: { pantulPerisai: 0.1 } },
  gerbangBesi: { nama: 'Gerbang Besi', jenis: 'perisai', efek: 'Menahan serangan juga melindungi teman di belakang', khas: { tahanTeman: { jarak: 3.5 } } },
  penyesalan: { nama: 'Penyesalan', jenis: 'perisai', efek: 'Hantaman penuh merobohkan musuh besar', khas: { robohkanBesar: true } },
  dindingDuri: { nama: 'Dinding Duri', jenis: 'perisai', efek: 'Memantulkan 15% damage saat menahan', khas: { pantulTahan: 0.15 } },
  kitabLuka: { nama: 'Kitab Luka', jenis: 'buku', efek: 'Penyembuhan +25% untuk teman dengan nyawa di bawah 30%', khas: { sembuhKritis: { tambahan: 0.25, batasNyawa: 0.3 } } },
  kitabLilin: { nama: 'Kitab Lilin', jenis: 'buku', efek: 'Cahaya dari penyembuhan area bertahan 30 detik', khas: { cahayaDoa: { lama: 30, radius: 8 } }, tandaTetap: 'cahaya' },
  kitabRatapan: { nama: 'Kitab Ratapan', jenis: 'buku', efek: 'Penyembuhan area menghapus satu debuff', khas: { hapusDebuff: 1 } },
  pohonDuka: { nama: 'Pohon Duka', jenis: 'lonceng', efek: 'Irama serang menjadi +20% damage', khas: { iramaSerang: 0.2 } },
  pohonFajar: { nama: 'Pohon Fajar', jenis: 'lonceng', efek: 'Irama bertahan memulihkan 2 nyawa per detik', khas: { iramaPulih: 2 } },
  pohonBisu: { nama: 'Pohon Bisu', jenis: 'lonceng', efek: 'Bunyinya terdengar setengah jarak biasa', khas: { suaraLonceng: 0.5 } },
} as const satisfies Record<string, DataSenjata>;

export type IdSenjata = keyof typeof SENJATA;
export const ID_SENJATA = Object.keys(SENJATA) as IdSenjata[];
export const dataSenjata = (id: IdSenjata): DataSenjata => SENJATA[id];
