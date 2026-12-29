import type { IdBekal } from './bekal';
import type { IdPotongan } from './markas';

export const MUTU = ['rendah', 'sedang', 'tinggi', 'ultra'] as const;
export type Mutu = (typeof MUTU)[number];
export const NAMA_MUTU: Record<Mutu | 'khusus', string> = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', ultra: 'Ultra', khusus: 'Khusus' };

/** Semua yang boleh berbeda antar komputer. Jarak kabut, letak monster, dan tanda bahaya selalu sama supaya adil. */
export interface PilihanGrafik {
  /** Bagian dari resolusi layar. */
  resolusi: number;
  /** Titik gambar per titik halaman paling banyak, untuk layar beresolusi tinggi. */
  rasioMaks: number;
  /** Cuplikan penghalus tepi. */
  tepi: number;
  /** Lampu yang dihitung sekaligus, termasuk lentera semua pemain. */
  lampu: number;
  /** Sisi peta bayangan bulan. Nol menggantinya dengan bulatan gelap di kaki. */
  bayangan: number;
  /** Api yang ikut menjatuhkan bayangan. */
  bayanganApi: number;
  /** Lapisan kabut rendah. */
  kabut: number;
  /** 0 polos, 1 bertekstur, 2 bertepi bulat dan berkilau, 3 berelief rinci dan memantulkan langit. */
  permukaan: number;
  percikan: number;
  /** Pendaran, sudut gelap, cahaya yang menyebar di kabut, dan gradasi warna. */
  efekLayar: boolean;
}

export const GRAFIK: Record<Mutu, PilihanGrafik> = {
  rendah: { resolusi: 0.8, rasioMaks: 1, tepi: 0, lampu: 6, bayangan: 0, bayanganApi: 0, kabut: 1, permukaan: 0, percikan: 120, efekLayar: false },
  sedang: { resolusi: 1, rasioMaks: 1.25, tepi: 2, lampu: 8, bayangan: 1024, bayanganApi: 0, kabut: 2, permukaan: 1, percikan: 260, efekLayar: false },
  tinggi: { resolusi: 1, rasioMaks: 1.5, tepi: 4, lampu: 12, bayangan: 1536, bayanganApi: 1, kabut: 3, permukaan: 2, percikan: 600, efekLayar: true },
  ultra: { resolusi: 1, rasioMaks: 2, tepi: 4, lampu: 12, bayangan: 2048, bayanganApi: 2, kabut: 3, permukaan: 3, percikan: 1200, efekLayar: true },
};

/** Peta bayangan bulan sampai ukuran ini dibaca sekali saja, bukan lima kali. */
export const PETA_BAYANG_RINGAN = 1024;

export type NamaPilihan = 'tepi' | 'lampu' | 'bayangan' | 'bayanganApi' | 'kabut' | 'permukaan' | 'percikan';
export const PILIHAN: Record<NamaPilihan, { nama: string; isi: readonly (readonly [nilai: number, nama: string])[] }> = {
  tepi: { nama: 'Penghalus tepi', isi: [[0, 'Mati'], [2, '2x'], [4, '4x']] },
  lampu: { nama: 'Cahaya', isi: [[6, 'Sedikit'], [8, 'Sedang'], [12, 'Banyak']] },
  bayangan: { nama: 'Bayangan bulan', isi: [[0, 'Mati'], [1024, 'Rendah'], [1536, 'Sedang'], [2048, 'Tinggi']] },
  bayanganApi: { nama: 'Bayangan api', isi: [[0, 'Mati'], [1, '1 api'], [2, '2 api']] },
  kabut: { nama: 'Kabut rendah', isi: [[1, 'Tipis'], [2, 'Sedang'], [3, 'Tebal']] },
  permukaan: { nama: 'Permukaan', isi: [[0, 'Polos'], [1, 'Tekstur'], [2, 'Kilau'], [3, 'Penuh']] },
  percikan: { nama: 'Percikan', isi: [[120, 'Sedikit'], [260, 'Sedang'], [600, 'Banyak'], [1200, 'Penuh']] },
};
export const BATAS_RESOLUSI = { min: 0.5, maks: 1.5, langkah: 0.05 } as const;

/** Lampu yang selalu ada: lentera sendiri dan kilat efek. */
export const LAMPU_TETAP = 2;
export const LAMPU_DUNIA = { min: 2, maks: 8 } as const;

/** Memakai bangunan: kamera mendekat dulu, baru tulisannya muncul. */
export const MENDEKAT = { lama: 0.6, kembali: 0.35 } as const;
/**
 * Letak mata dan titik yang dilihat, dalam koordinat bangunannya. Sisi depannya +z.
 * Meja yang bisa didatangi dari dua arah memakai sisi tempat pemain berdiri.
 * `redup` mengurangi cahaya lentera, karena kertas di dekat mata terlalu silau.
 */
export const PANDANG_BANGUNAN: Partial<Record<IdPotongan, { mata: Titik; lihat: Titik; redup: number; duaSisi?: true }>> = {
  mejaPeta: { mata: [0, 2.05, 0.5], lihat: [0, 0.9, 0.02], redup: 0.8, duaSisi: true },
  arsip: { mata: [0, 1.95, 1.05], lihat: [0, 1.04, 0.3], redup: 0.8 },
  dapur: { mata: [-0.2, 2.12, 0.86], lihat: [-0.2, 1.22, -0.16], redup: 0.1 },
  alkimia: { mata: [-0.2, 1.78, 0.95], lihat: [-0.2, 1.52, -0.1], redup: 0.25 },
  bengkel: { mata: [-0.3, 1.95, 1.05], lihat: [-0.3, 1.55, 0], redup: 0.05 },
  altarJiwa: { mata: [0, 1.95, 1.7], lihat: [0, 1.86, 0], redup: 0.2 },
  gudang: { mata: [0, 2.3, 2.7], lihat: [0, 1.75, 0], redup: 0 },
  kebun: { mata: [0, 3.6, 6], lihat: [0, 2.1, 0], redup: 0, duaSisi: true },
  kandang: { mata: [0, 3.6, 6.2], lihat: [0, 2.3, 0], redup: 0 },
};
type Titik = readonly [x: number, y: number, z: number];

/** Tempat bahan masuk, dalam koordinat bangunannya, lebar isinya, dan warna awalnya. */
export const TITIK_OLAH = {
  dapur: { titik: [-0.35, 1.2, -0.16], jari: 0.3, warna: 0x7a4a2c },
  alkimia: { titik: [-0.5, 1.45, -0.1], jari: 0.176, warna: 0x9fc3a0 },
  bengkel: { titik: [-0.45, 1.27, 0.05], jari: 0.1, warna: 0 },
  altarJiwa: { titik: [0, 1.24, 0], jari: 0.2, warna: 0 },
} as const satisfies Partial<Record<IdPotongan, { titik: Titik; jari: number; warna: number }>>;
export type TempatOlah = keyof typeof TITIK_OLAH;
/** Letak kamera di depan lapak Pedagang, diukur dari gerobaknya. Penjualnya di kiri, supaya dagangannya muat di kanan. */
export const KAMERA_LAPAK = { mata: [1.2, 1.62, 2.5], lihat: [2, 1.5, 0], redup: 0.35 } as const;
/** Warna kuah atau ramuan saat bekal ini dibuat. */
export const WARNA_BEKAL: Record<IdBekal, number> = {
  potionNyawa: 0xb5332a, potionSenyap: 0x4a6a9a, potionAmarah: 0xd07a28, penawar: 0x6f9a4a, rotiAsap: 0xc08a4a, supTulang: 0xc9b98a,
  kitReparasi: 0x8a8f96, obor: 0xd08a3a, masker: 0x6a8a5a, sepatuBot: 0x7a5234, loncengPengalih: 0xb08a3a, minyakPelapis: 0x9a8a3a, jubahBulu: 0x9a8a78, jimat: 0x9a4fd0,
};

/** Bara dan debu di sekitar api. Hanya tampil kalau jatah percikannya cukup, supaya efek tempur tidak tergusur. */
export const UDARA_API = {
  percikanMin: 600,
  jauh: 13,
  /** Api seterang ini melontarkan bara. */
  terangBara: 5,
  baraPerDetik: 2.2,
  debuPerDetik: 3,
} as const;

/** Nol mengikuti kecepatan layar. */
export const KUNCI_FPS = [0, 30, 60, 90, 120, 144] as const;
export const IRAMA_BINGKAI = {
  /** Judul, menu, dan layar bangunan tidak butuh lebih dari ini. */
  hemat: 30,
  /** Selisih yang masih dianggap pembagi kecepatan layar. */
  toleransi: 0.08,
  /** Bingkai yang diamati untuk menebak kecepatan layar. */
  contoh: 90,
} as const;

/** Menyiapkan shader dan bentuk selama layar masih gelap, dalam milidetik. */
export const PERSIAPAN = {
  gelapMin: 700,
  /** Monster dan teman baru ada setelah potret pertama dari host. */
  tungguMonster: 300,
  /** Komputer yang lambat tidak ditahan lebih lama dari ini. */
  maks: 6_000,
  /** Bangunan dihitung selama ini, lalu jaringan dan simulasi mendapat giliran. */
  cicilan: 8,
  /** Banyak benda yang dikirim ke kartu grafis dalam satu bingkai. */
  bendaPerBingkai: 24,
  /** Pengganti satu bingkai layar di tab yang tidak terlihat. */
  tungguBingkai: 250,
} as const;

/** Memilih mutu saat permainan pertama kali dibuka, dari lama menggambar latar judul. */
export const PILIH_OTOMATIS = {
  /** Ukuran gambar percobaan. */
  lebar: 1280,
  tinggi: 720,
  ulang: 4,
  /** Dungeon lebih berat daripada latar judul. */
  dungeon: 1.7,
  /** Perbandingan biaya setiap mutu terhadap Sedang, dari `uji/performa.mjs`. */
  biaya: { sedang: 1, tinggi: 3.4 },
  /** Milidetik per bingkai yang boleh dipakai. Sisanya untuk monster, efek, dan browser. */
  jatah: 10,
} as const;

/** Resolusi gambar turun saat komputer kewalahan, lalu naik lagi setelah lancar. Waktu dalam detik. */
export const KETAJAMAN = {
  /** Bagian terkecil dari resolusi yang dipilih. */
  min: 0.55,
  turun: 0.86,
  /** Lama pengukuran sebelum memutuskan. */
  jendela: 1.2,
  /** FPS yang dikejar kalau kuncinya mengikuti layar. */
  sasaran: 60,
  /** Bagian dari FPS sasaran. Di bawah `berat` resolusinya turun, di atas `ringan` boleh naik. */
  berat: 0.9,
  ringan: 0.95,
  /** Lama lancar sebelum mencoba naik. Berlipat setiap kali percobaannya gagal. */
  tungguNaik: 8,
  tungguMaks: 120,
  /** Setelah pindah tempat, bingkai pertama selalu lambat dan tidak dihitung. */
  setelahPindah: 3,
  /** Kalau resolusi terkecil tidak mempercepat sebanyak ini, penyebabnya bukan resolusi. */
  bantuanMin: 0.08,
} as const;

/** Efek layar mutu Tinggi ke atas. */
export const EFEK_LAYAR = {
  /** Kuat pendaran, dan terang yang mulai berpendar. */
  pijar: 0.55,
  ambang: 0.75,
  /** Jangkauan sudut gelap dalam meter, kuatnya, dan banyak cuplikannya. */
  sudut: { jangkau: 0.55, kuat: 0.85, cuplikan: 10 },
  /** Kuat cahaya api yang menyebar di kabut, inti lembutnya dalam meter persegi, dan seberapa cepat habis menurut jarak. */
  sebar: 0.0034,
  inti: 0.5,
  pudar: 0.16,
  /** Makin besar, makin cepat sebaran dari banyak api mencapai batasnya. */
  redamSebar: 20,
  /** Gelap di tepi layar. */
  tepiGelap: 0.26,
  /** Kejenuhan warna, dan terang keseluruhan. */
  jenuh: 1.1,
  terang: 1.02,
  /** Kuat butir film, kalau tidak dimatikan pemain. */
  butir: 0.022,
} as const;

/** Panel FPS. Waktu dalam detik. */
export const PANEL_FPS = {
  /** Jeda memperbarui tulisannya, supaya masih bisa dibaca. */
  perbarui: 0.5,
  /** Rentang untuk angka FPS, dan untuk FPS terendah satu persen. */
  rata: 1,
  jendela: 20,
  /** Bingkai yang lebih lama dari ini berarti tabnya sempat disembunyikan. */
  jedaMaks: 0.5,
} as const;

/** Senjata dan armor yang melayang di atas meja bersama. Jarak dalam meter. */
export const SENJATA_MELAYANG = {
  /** Titik tengahnya dari permukaan meja. */
  tinggi: 0.56,
  ayun: 0.035,
  /** Kecepatan naik turun, dan putaran dalam radian per detik. */
  laju: 1.5,
  putar: 0.5,
  /** Yang sedang dilihat maju ke pemain. */
  maju: 0.2,
  terang: 4.5,
  /** Lebih jauh dari ini tandanya tidak memancar. */
  jauhPancar: 14,
} as const;
