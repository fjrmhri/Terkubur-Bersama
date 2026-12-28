import type { Hasil } from './bahan';

export const BANGUNAN = {
  mejaPeta: { nama: 'Meja Peta', fungsi: 'Memilih wilayah dan berangkat', biaya: { kayu: 60, batu: 40 }, tingkat: ['Melihat 1 lapis cabang', 'Melihat 2 lapis cabang', 'Melihat 3 lapis cabang'], awal: true },
  arsip: { nama: 'Arsip Perlengkapan', fungsi: 'Histori dan upgrade senjata serta armor', biaya: { kayu: 60, batu: 40 }, tingkat: ['Upgrade sampai level 4', 'Upgrade sampai level 7', 'Upgrade sampai level 10'], awal: true },
  dapur: { nama: 'Dapur', fungsi: 'Memasak dan makan bersama', biaya: { kayu: 60, batu: 40 }, tingkat: ['Membuka Roti Asap. Makan bersama +5%', 'Membuka Sup Tulang. Makan bersama +8%', 'Makan bersama +10%'], awal: true },
  alkimia: { nama: 'Meja Alkimia', fungsi: 'Meracik potion dan penawar', biaya: { kayu: 60, batu: 30 }, tingkat: ['Membuka Potion Nyawa dan Penawar', 'Membuka Potion Senyap', 'Membuka Potion Amarah'], awal: false },
  bengkel: { nama: 'Bengkel Perkakas', fungsi: 'Membuat penangkal anomali dan Kit Reparasi', biaya: { kayu: 60, batu: 40 }, tingkat: ['Membuka Kit Reparasi, dan penangkal wilayah 1 dan 2', 'Membuka penangkal wilayah 3', 'Membuka penangkal wilayah 4'], awal: false },
  kebun: { nama: 'Kebun', fungsi: 'Herbal dan bahan makanan setiap ekspedisi selesai', biaya: { kayu: 50, batu: 20 }, tingkat: ['8 Herbal dan 10 Bahan Makanan', '14 Herbal dan 16 Bahan Makanan', '20 Herbal dan 24 Bahan Makanan'], awal: false },
  kandang: { nama: 'Kandang', fungsi: 'Kulit dan bahan makanan setiap ekspedisi selesai', biaya: { kayu: 80, batu: 20 }, tingkat: ['10 Kulit dan 10 Bahan Makanan', '18 Kulit dan 16 Bahan Makanan', '28 Kulit dan 24 Bahan Makanan'], awal: false },
  gudang: { nama: 'Gudang', fungsi: 'Menambah kapasitas setiap bahan', biaya: { kayu: 80, batu: 40 }, tingkat: ['Kapasitas 400', 'Kapasitas 900', 'Kapasitas 2.000'], awal: false },
  altarJiwa: { nama: 'Altar Jiwa', fungsi: 'Upgrade permanen untuk seluruh tim', biaya: { kayu: 40, batu: 80 }, tingkat: ['Upgrade sampai tingkat 2', 'Upgrade sampai tingkat 4', 'Upgrade sampai tingkat 5'], awal: false },
} as const satisfies Record<string, DataBangunan>;

export interface DataBangunan {
  nama: string;
  fungsi: string;
  biaya: Hasil;
  /** Keterangan tingkat 1 sampai 3. */
  tingkat: readonly [string, string, string];
  /** Sudah berdiri di markas baru. */
  awal: boolean;
}

export type IdBangunan = keyof typeof BANGUNAN;
export const ID_BANGUNAN = Object.keys(BANGUNAN) as IdBangunan[];
export const TINGKAT_MAKS = 3;
/** Tingkat 2 dan 3 dihitung dari biaya tingkat 1, lalu ditambah Bijih. */
export const BIAYA_TINGKAT = { 2: { kali: 2, bijih: 40 }, 3: { kali: 4, bijih: 100 } } as const;

/** Batas setiap bahan menurut tingkat Gudang. Nol berarti belum ada Gudang. */
export const KAPASITAS = [200, 400, 900, 2000] as const;
export const PRODUKSI: Record<'kebun' | 'kandang', readonly Hasil[]> = {
  kebun: [{}, { herbal: 8, makanan: 10 }, { herbal: 14, makanan: 16 }, { herbal: 20, makanan: 24 }],
  kandang: [{}, { kulit: 10, makanan: 10 }, { kulit: 18, makanan: 16 }, { kulit: 28, makanan: 24 }],
};
/** Tambahan nyawa dari makan bersama untuk satu ekspedisi, menurut tingkat dapur. */
export const MAKAN_BERSAMA = { nyawa: [0, 0.05, 0.08, 0.1], biaya: { makanan: 8 } as Hasil };
/** Bahan makanan dari satu ikan. */
export const IKAN_JADI_MAKANAN = 3;
/** Level tertinggi di arsip menurut tingkat bangunannya. */
export const LEVEL_ARSIP = [0, 4, 7, 10] as const;
/** Tingkat upgrade permanen tertinggi menurut tingkat Altar Jiwa. */
export const BATAS_ALTAR = [0, 2, 4, 5] as const;

export const SANTAI = {
  apiUnggun: { nama: 'Api Unggun', fungsi: 'Duduk bersama', biaya: { kayu: 60, batu: 20 }, awal: true },
  arena: { nama: 'Arena Latihan', fungsi: 'Duel dan mencoba susunan perlengkapan', biaya: { kayu: 60, batu: 20 }, awal: false },
  kedai: { nama: 'Kedai', fungsi: 'Permainan kartu dan dadu', biaya: { kayu: 60, batu: 20 }, awal: false },
  papanKapak: { nama: 'Papan Lempar Kapak', fungsi: 'Lomba mengenai sasaran', biaya: { kayu: 60, batu: 20 }, awal: false },
  kolam: { nama: 'Kolam', fungsi: 'Memancing', biaya: { kayu: 60, batu: 20 }, awal: false },
} as const satisfies Record<string, { nama: string; fungsi: string; biaya: Hasil; awal: boolean }>;
export type IdSantai = keyof typeof SANTAI;
export const ID_SANTAI = Object.keys(SANTAI) as IdSantai[];

export const STRUKTUR = {
  fondasi: { nama: 'Fondasi', biaya: { batu: 2 } },
  lantai: { nama: 'Lantai', biaya: { kayu: 2 } },
  dinding: { nama: 'Dinding', biaya: { kayu: 2 } },
  pintu: { nama: 'Pintu', biaya: { kayu: 2 } },
  jendela: { nama: 'Jendela', biaya: { kayu: 2 } },
  tangga: { nama: 'Tangga', biaya: { kayu: 4 } },
  atap: { nama: 'Atap', biaya: { kayu: 2 } },
  pagar: { nama: 'Pagar', biaya: { kayu: 1 } },
} as const satisfies Record<string, { nama: string; biaya: Hasil }>;
export type IdStruktur = keyof typeof STRUKTUR;
export const ID_STRUKTUR = Object.keys(STRUKTUR) as IdStruktur[];

export interface DataHiasan {
  nama: string;
  biaya: Hasil;
  /** Hanya bisa ditaruh setelah dimenangkan di tempat santai. */
  hadiah?: 'kedai' | 'papanKapak' | 'kolam';
  /** Ukuran tabrakan: lebar, tinggi, dan dalam. Tanpa ini, pemain bisa lewat. */
  padat?: readonly [number, number, number];
}

/** Hiasan bisa ditaruh bebas tanpa kisi. */
export const HIASAN = {
  bangku: { nama: 'Bangku', biaya: { kayu: 1 }, padat: [1.3, 0.45, 0.4] },
  meja: { nama: 'Meja Kecil', biaya: { kayu: 2 }, padat: [1.1, 0.75, 0.7] },
  tong: { nama: 'Tong', biaya: { kayu: 1 }, padat: [0.7, 0.95, 0.7] },
  peti: { nama: 'Peti Kayu', biaya: { kayu: 1 }, padat: [0.8, 0.6, 0.6] },
  obor: { nama: 'Obor Tiang', biaya: { kayu: 1 }, padat: [0.2, 1.7, 0.2] },
  lilin: { nama: 'Lilin', biaya: { kayu: 1 } },
  tikar: { nama: 'Tikar', biaya: { kayu: 1 } },
  rak: { nama: 'Rak Buku', biaya: { kayu: 2 }, padat: [1.2, 2, 0.4] },
  dipan: { nama: 'Dipan', biaya: { kayu: 2 }, padat: [1, 0.5, 2] },
  jemuran: { nama: 'Jemuran Herbal', biaya: { kayu: 1 }, padat: [1.8, 2, 0.2] },
  panji: { nama: 'Panji Raja', biaya: { kayu: 1 }, hadiah: 'kedai', padat: [0.2, 2.6, 0.2] },
  catur: { nama: 'Papan Catur Tulang', biaya: { kayu: 1 }, hadiah: 'kedai', padat: [0.8, 0.7, 0.8] },
  tengkorakRusa: { nama: 'Tengkorak Rusa', biaya: { kayu: 1 }, hadiah: 'papanKapak', padat: [0.3, 1.8, 0.3] },
  rakKapak: { nama: 'Rak Kapak', biaya: { kayu: 1 }, hadiah: 'papanKapak', padat: [1.4, 1.4, 0.4] },
  ikanAwetan: { nama: 'Ikan Awetan', biaya: { kayu: 1 }, hadiah: 'kolam', padat: [1.2, 1.5, 0.3] },
  perahu: { nama: 'Perahu Tua', biaya: { kayu: 1 }, hadiah: 'kolam', padat: [1.1, 0.6, 2.8] },
} as const satisfies Record<string, DataHiasan>;
export type IdHiasan = keyof typeof HIASAN;
export const ID_HIASAN = Object.keys(HIASAN) as IdHiasan[];
export const dataHiasan = (id: IdHiasan): DataHiasan => HIASAN[id];
export const HIASAN_HADIAH = ID_HIASAN.filter((id) => dataHiasan(id).hadiah);

/**
 * Hiasan yang bisa diduduki. `titik` adalah tempat kaki orang yang duduk di sisi depan (+z) dalam meter,
 * dan sisi belakangnya adalah cerminannya. `tinggi` adalah tinggi dudukannya.
 */
export const KURSI = {
  bangku: { tinggi: 0.45, titik: [[-0.33, 0.52], [0.33, 0.52]], jauh: 0 },
  dipan: { tinggi: 0.5, titik: [[-0.5, 0.82], [0.5, 0.82]], jauh: Math.PI / 2 },
  peti: { tinggi: 0.6, titik: [[0, 0.62]], jauh: 0 },
  tikar: { tinggi: 0, titik: [[-0.4, 0], [0.4, 0]], jauh: 0 },
  perahu: { tinggi: 0.5, titik: [[-0.7, 0.87], [0.7, 0.87]], jauh: Math.PI / 2 },
} as const satisfies Partial<Record<IdHiasan, { tinggi: number; titik: readonly (readonly [number, number])[]; /** Putaran sisi duduknya terhadap hiasannya. */ jauh: number }>>;
export type IdKursi = keyof typeof KURSI;
export const adalahKursi = (id: string): id is IdKursi => id in KURSI;

export type IdPotongan = IdStruktur | IdBangunan | IdSantai | IdHiasan;
/** Urutannya dipakai di simpanan, jadi hanya boleh ditambah di belakang. */
export const ID_POTONGAN: readonly IdPotongan[] = [...ID_STRUKTUR, ...ID_BANGUNAN, ...ID_SANTAI, ...ID_HIASAN];

export type GolonganPotongan = 'struktur' | 'bangunan' | 'santai' | 'hiasan';
export function golongan(id: IdPotongan): GolonganPotongan {
  if (id in STRUKTUR) return 'struktur';
  if (id in BANGUNAN) return 'bangunan';
  return id in SANTAI ? 'santai' : 'hiasan';
}
export function dataPotongan(id: IdPotongan): { nama: string; biaya: Hasil } {
  return ({ ...STRUKTUR, ...BANGUNAN, ...SANTAI, ...HIASAN } as Record<IdPotongan, { nama: string; biaya: Hasil }>)[id];
}

/** Lebar dan dalam tapak dalam meter untuk bangunan dan tempat santai. */
export const TAPAK: Record<IdBangunan | IdSantai, readonly [number, number]> = {
  mejaPeta: [2, 2], arsip: [2, 2], dapur: [2, 2], alkimia: [2, 2], bengkel: [2, 2], gudang: [2, 2], altarJiwa: [2, 2],
  kebun: [6, 6], kandang: [6, 6], apiUnggun: [2, 2], arena: [14, 14], kedai: [6, 6], papanKapak: [2, 6], kolam: [6, 6],
};

export const BANGUN = {
  kisi: 2,
  tinggiLantai: 3,
  /** Lantai dasar ditambah tiga lantai di atasnya. */
  lantaiMaks: 3,
  /** Setengah sisi daerah yang boleh dibangun. */
  tepi: 28,
  maksPotongan: 1500,
  /** Bahan yang masuk setiap kali E selesai ditahan. */
  isiSekali: 10,
  lamaIsi: 0.5,
  jangkau: 7,
  /** Jarak dari tepi potongan untuk mengisi bahan dan memakai bangunan. */
  jangkauIsi: 4,
  jangkauPakai: 2.2,
  /** Jarak ke tengah kursi supaya bisa diduduki, dalam meter. */
  jangkauKursi: 1.9,
  /** Daerah muncul pemain yang harus tetap kosong. */
  muncul: { x: 0, z: 16, lebar: 6, dalam: 6 },
  /** Putaran bebas hiasan dibulatkan ke seperdua puluh empat lingkaran. */
  putaran: 24,
};

export const UPGRADE = {
  tubuhKuat: { nama: 'Tubuh Kuat', efek: 'Nyawa +3%', maks: 5, harga: 100, naik: true },
  napasPanjang: { nama: 'Napas Panjang', efek: 'Stamina +3%', maks: 5, harga: 80, naik: true },
  tasBesar: { nama: 'Tas Besar', efek: 'Slot bekal +1', maks: 4, harga: 250, naik: true },
  mataPandaiBesi: { nama: 'Mata Pandai Besi', efek: 'Senjata di meja +1', maks: 1, harga: 1200, naik: false },
  lemparUlang: { nama: 'Lempar Ulang', efek: 'Acak ulang isi meja +1 kali per ekspedisi', maks: 3, harga: 300, naik: true },
  tanganPengumpul: { nama: 'Tangan Pengumpul', efek: 'Bahan yang didapat +5%', maks: 5, harga: 100, naik: true },
} as const satisfies Record<string, { nama: string; efek: string; maks: number; harga: number; naik: boolean }>;
export type IdUpgrade = keyof typeof UPGRADE;
export const ID_UPGRADE = Object.keys(UPGRADE) as IdUpgrade[];
export const ANGKA_UPGRADE = { nyawa: 0.03, stamina: 0.03, bahan: 0.05 };

export const UPGRADE_ARSIP = {
  levelMaks: 10,
  senjata: { bahan: 'bijih', kali: 10 },
  armor: { bahan: 'kulit', kali: 8 },
  intiKali: 1,
  /** Syarat level dan bahan untuk naik ke rarity 1 sampai 3. */
  rarity: [
    { level: 1, biaya: {} },
    { level: 4, biaya: { kristal: 3 } },
    { level: 7, biaya: { kristal: 8, jantung: 1 } },
    { level: 10, biaya: { kristal: 15, jantung: 3 } },
  ] as readonly { level: number; biaya: Hasil }[],
  /** Perlengkapan yang sudah di-upgrade muncul lebih sering di meja. */
  bobotMuncul: 2,
} as const;
export const SERPIHAN_PER_JANTUNG = 5;

/** Isi gudang tim baru. */
export const MODAL_AWAL = { bahan: { kayu: 80, batu: 40 } as Hasil, bekal: { potionNyawa: 4, rotiAsap: 4, obor: 4 } as const };

export const SIMPAN = {
  cadangan: 3,
  /** Perubahan bangunan digabung selama ini sebelum dikirim ke server. */
  gabungMs: 10_000,
  /** Jarak terpendek antara dua simpanan, di perangkat host dan di server. */
  jedaMs: 1_500,
  jedaServerMs: 1_000,
  /** Simpanan yang tidak dijawab server dalam waktu ini dikirim ulang. */
  tungguMs: 8_000,
  maksAnggota: 24,
  maksBekal: 999,
  maksJiwa: 1_000_000,
  maksXp: 1_000_000,
  maksDipakai: 1_000_000,
  /** Batas wajar isi ekspedisi yang belum selesai. */
  batas: { pemain: 12, lapis: 8, meja: 40, kartu: 40, level: 20, stat: 6, nilaiStat: 1_000, durability: 1_000, lelah: 1_000, sisa: 20 },
};
