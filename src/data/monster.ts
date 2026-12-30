import type { Debuff } from './debuff';
import { DUEL } from './hadiah';

export interface GerakanMonster {
  /** `pukul` mengenai satu sasaran di depan, `seruduk` menerjang lurus. */
  jenis: 'pukul' | 'seruduk';
  damage: number;
  /** Serangan berat mengurangi durability armor lebih banyak dan mendorong pemain. */
  berat: boolean;
  dari: number;
  sampai: number;
  ancang: number;
  /** Lama terjangan. Nol untuk pukulan. */
  lama: number;
  laju: number;
  pulih: number;
  jeda: number;
  /** Debuff untuk pemain yang kena dan tidak menahannya. */
  debuff?: Debuff;
  /** Baru dipakai mulai fase bos ini. */
  fase?: number;
  /** Durability armor yang ikut terkikis selain aus biasa. */
  aus?: number;
}

/** Cara serangan mengenai lapisan: titik lemah, jurus, palu, lonceng, atau yang lain. */
export type JenisHantam = 'lemah' | 'jurus' | 'palu' | 'lonceng' | 'lain';

/** Lapisan yang melindungi monster sampai pecah. */
export interface LapisMonster {
  jenis: 'lonceng' | 'es';
  nyawa: number;
  /** Pengali damage ke lapisan dan ke badan selama lapisannya utuh. */
  kena: Readonly<Record<JenisHantam, readonly [lapis: number, badan: number]>>;
  /** Pengali kecepatan setelah pecah. */
  marah?: number;
}

export interface DataMonster {
  nama: string;
  wilayah: number;
  kelas: 'kecil' | 'sedang' | 'elite' | 'bos';
  /** Poin dari jatah monster di satu ruangan. */
  poin: number;
  nyawa: number;
  kecepatanPatroli: number;
  kecepatanCuriga: number;
  kecepatanKejar: number;
  buta: boolean;
  jarakPandang: number;
  sudutPandang: number;
  pandangJongkok: number;
  tinggiTelinga: number;
  jariJari: number;
  tinggi: number;
  /** Tertanam di tanah dan tidak bisa digeser. */
  tetap?: boolean;
  gerakan: GerakanMonster[];
  /** Meledak sesaat setelah mati, lalu meninggalkan awan racun. */
  ledakMati?: { jeda: number; r: number; damage: number; awan: number };
  /** Pukulannya menempel di badan pemain sampai dilepas. */
  hisap?: boolean;
  lapis?: LapisMonster;
  terkubur?: DataKubur;
  kuatkan?: DataKuat;
  asap?: DataAsap;
  samar?: DataSamar;
  /** Memburu satu pemain sampai mati: yang pertama dilihat, atau yang terakhir memukulnya. */
  buru?: 'lihat' | 'penyerang';
}

/** Berwujud asap yang tidak bisa dipukul, lalu memadat di dekat pemain. */
export interface DataAsap {
  /** Sedekat ini dari pemain, asapnya memadat. */
  jarak: number;
  /** Lama memadat, saat ia sudah bisa dipukul tetapi belum menyerang. */
  ancang: number;
  /** Lama berwujud sebelum larut dan pindah ke sisi lain. */
  muncul: number;
  laju: number;
  /** Damage berkurang ke pemain yang punya teman sedekat `r`. */
  kawan: { r: number; kali: number };
}

/** Menyamar sebagai salah satu pemain. Tidak pernah bicara, memberi isyarat, atau menulis. */
export interface DataSamar {
  /** Mulai mengikuti pemain dari jarak ini. */
  sadar: number;
  /** Jarak yang dijaga selama masih berpura-pura. */
  jaga: number;
  /** Lama berpura-pura sebelum menyerang, dari paling cepat sampai paling lama. */
  lama: readonly [number, number];
  laju: number;
  /** Lama terhuyung kalau penyamarannya dibongkar lebih dulu. */
  terbongkar: number;
  /** Berhenti dan menoleh selama ini saat dipanggil dari jarak sekian. */
  dipanggil: { r: number; lama: number; jeda: number };
}

/** Bergerak di bawah lantai mengikuti getaran langkah, lalu menyembul di bawah kaki pemain. */
export interface DataKubur {
  /** Sedekat ini dari pemain, lantainya mulai bergetar. */
  jarak: number;
  r: number;
  ancang: number;
  damage: number;
  /** Lama di atas lantai sebelum menggali lagi. */
  muncul: number;
  /** Lama terhuyung kalau semua orang di lingkarannya diam. */
  bingung: number;
  /** Setelah `lama` detik mencari sedekat `r` dari pemain yang tidak bersuara, ia menemukannya. */
  endus: { r: number; lama: number };
  /** Pengali kecepatan selama di atas lantai. */
  cepat: number;
}

/** Menguatkan semua monster lain di sekitarnya. */
export interface DataKuat {
  r: number;
  damage: number;
  /** Bagian damage yang tidak sampai ke badannya. */
  tahan: number;
  cepat: number;
}

const INDRA = { buta: false, jarakPandang: 12, sudutPandang: 100, pandangJongkok: 0.5 };

const INDRA_BOS = { buta: false, jarakPandang: 40, sudutPandang: 360, pandangJongkok: 1 };
/** Lapisan es di seluruh badan: paling cepat pecah oleh palu. */
const ES = { jenis: 'es', kena: { lemah: [0.5, 0.4], jurus: [1, 0.4], palu: [3.5, 0.6], lonceng: [1, 0.4], lain: [0.5, 0.4] } } as const;
/** Lonceng di atas kepala: hanya rusak kalau dibidik, atau oleh jurus dan gema lonceng lain. */
const LONCENG = { jenis: 'lonceng', kena: { lemah: [1, 0.5], jurus: [0.6, 1], palu: [0, 1], lonceng: [1, 1], lain: [0, 1] } } as const;

/** Cara berjalan dan reaksi yang sama untuk semua yang menyamar. */
const SAMAR = { jaga: 3.2, laju: 3.6, terbongkar: 2.2, dipanggil: { r: 9, lama: 1.4, jeda: 5 } };

export const MONSTER = {
  perayapAkar: {
    nama: 'Perayap Akar', wilayah: 1, kelas: 'kecil', poin: 1, nyawa: 40, ...INDRA,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3.5,
    tinggiTelinga: 0.4, jariJari: 0.35, tinggi: 0.7,
    gerakan: [{ jenis: 'pukul', damage: 6, berat: false, dari: 0, sampai: 1.5, ancang: 0.4, lama: 0, laju: 0, pulih: 0.35, jeda: 1.3 }],
  },
  rusaTanpaKulit: {
    nama: 'Rusa Tanpa Kulit', wilayah: 1, kelas: 'sedang', poin: 2, nyawa: 130, ...INDRA,
    kecepatanPatroli: 1.3, kecepatanCuriga: 2.4, kecepatanKejar: 3,
    tinggiTelinga: 1.7, jariJari: 0.55, tinggi: 2,
    gerakan: [
      { jenis: 'seruduk', damage: 22, berat: true, dari: 3.5, sampai: 11, ancang: 0.9, lama: 1.5, laju: 8, pulih: 1.3, jeda: 4, debuff: 'berdarah' },
      { jenis: 'pukul', damage: 14, berat: false, dari: 0, sampai: 1.9, ancang: 0.55, lama: 0, laju: 0, pulih: 0.5, jeda: 1.8 },
    ],
  },
  siTelinga: {
    nama: 'Si Telinga', wilayah: 1, kelas: 'elite', poin: 6, nyawa: 420, ...INDRA, buta: true,
    kecepatanPatroli: 1.4, kecepatanCuriga: 2.8, kecepatanKejar: 5,
    tinggiTelinga: 2, jariJari: 0.5, tinggi: 2.4,
    gerakan: [{ jenis: 'pukul', damage: 28, berat: true, dari: 0, sampai: 1.8, ancang: 0.55, lama: 0, laju: 0, pulih: 0.6, jeda: 1.8, debuff: 'tuli' }],
  },
  ibuAkar: {
    nama: 'Ibu Akar', wilayah: 1, kelas: 'bos', poin: 0, nyawa: 6000, buta: false, jarakPandang: 40, sudutPandang: 360, pandangJongkok: 1,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.6,
    tinggiTelinga: 3, jariJari: 1.2, tinggi: 4.2,
    gerakan: [
      { jenis: 'seruduk', damage: 34, berat: true, dari: 5, sampai: 14, ancang: 1.1, lama: 1.6, laju: 8.5, pulih: 1.8, jeda: 9, fase: 2 },
      { jenis: 'pukul', damage: 30, berat: true, dari: 0, sampai: 3, ancang: 1.05, lama: 0, laju: 0, pulih: 1.1, jeda: 3.6 },
    ],
  },
  sisaIbuAkar: {
    nama: 'Sisa Ibu Akar', wilayah: 1, kelas: 'bos', poin: 0, nyawa: 3000, buta: false, jarakPandang: 40, sudutPandang: 360, pandangJongkok: 1,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.8,
    tinggiTelinga: 2, jariJari: 0.9, tinggi: 3,
    gerakan: [{ jenis: 'pukul', damage: 24, berat: true, dari: 0, sampai: 2.5, ancang: 0.95, lama: 0, laju: 0, pulih: 1, jeda: 3.2 }],
  },
  telingaRaksasa: {
    nama: 'Telinga Raksasa', wilayah: 1, kelas: 'bos', poin: 0, nyawa: 3000, ...INDRA, buta: true,
    kecepatanPatroli: 1.5, kecepatanCuriga: 3, kecepatanKejar: 4.4,
    tinggiTelinga: 3, jariJari: 0.8, tinggi: 3.6,
    gerakan: [{ jenis: 'pukul', damage: 26, berat: true, dari: 0, sampai: 2.4, ancang: 0.8, lama: 0, laju: 0, pulih: 1, jeda: 3, debuff: 'tuli' }],
  },
  lintahDoa: {
    nama: 'Lintah Doa', wilayah: 2, kelas: 'kecil', poin: 1, nyawa: 110, ...INDRA,
    kecepatanPatroli: 1.3, kecepatanCuriga: 2.2, kecepatanKejar: 3,
    tinggiTelinga: 0.4, jariJari: 0.32, tinggi: 0.6,
    gerakan: [{ jenis: 'pukul', damage: 12, berat: false, dari: 0, sampai: 1.7, ancang: 0.55, lama: 0, laju: 0, pulih: 0.6, jeda: 2.2 }],
    hisap: true,
  },
  biarawanKembung: {
    nama: 'Biarawan Kembung', wilayah: 2, kelas: 'sedang', poin: 2, nyawa: 150, ...INDRA,
    kecepatanPatroli: 0.9, kecepatanCuriga: 1.8, kecepatanKejar: 2.5,
    tinggiTelinga: 1.6, jariJari: 0.55, tinggi: 1.8,
    gerakan: [{ jenis: 'pukul', damage: 14, berat: false, dari: 0, sampai: 1.8, ancang: 0.7, lama: 0, laju: 0, pulih: 0.6, jeda: 1.9 }],
    ledakMati: { jeda: 0.8, r: 2.8, damage: 25, awan: 6 },
  },
  penjagaLonceng: {
    nama: 'Penjaga Lonceng', wilayah: 2, kelas: 'elite', poin: 6, nyawa: 900, ...INDRA, jarakPandang: 14,
    kecepatanPatroli: 1.1, kecepatanCuriga: 2.2, kecepatanKejar: 3,
    tinggiTelinga: 1.9, jariJari: 0.6, tinggi: 2.6,
    gerakan: [{ jenis: 'pukul', damage: 32, berat: true, dari: 0, sampai: 2.3, ancang: 0.85, lama: 0, laju: 0, pulih: 0.9, jeda: 2.4 }],
    lapis: { ...LONCENG, nyawa: 260 },
  },
  kepalaBiara: {
    nama: 'Kepala Biara', wilayah: 2, kelas: 'bos', poin: 0, nyawa: 5600, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.6,
    tinggiTelinga: 2.8, jariJari: 0.9, tinggi: 3.8,
    gerakan: [
      { jenis: 'seruduk', damage: 36, berat: true, dari: 5, sampai: 13, ancang: 1.1, lama: 1.3, laju: 9, pulih: 1.6, jeda: 9, fase: 2 },
      { jenis: 'pukul', damage: 38, berat: true, dari: 0, sampai: 3.2, ancang: 1.05, lama: 0, laju: 0, pulih: 1.1, jeda: 3.4 },
    ],
  },
  sisaKepalaBiara: {
    nama: 'Sisa Kepala Biara', wilayah: 2, kelas: 'bos', poin: 0, nyawa: 3000, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.8,
    tinggiTelinga: 2, jariJari: 0.75, tinggi: 2.9,
    gerakan: [{ jenis: 'pukul', damage: 30, berat: true, dari: 0, sampai: 2.6, ancang: 0.95, lama: 0, laju: 0, pulih: 1, jeda: 3.1 }],
  },
  loncengBerjalan: {
    nama: 'Lonceng Berjalan', wilayah: 2, kelas: 'bos', poin: 0, nyawa: 2300, ...INDRA_BOS,
    kecepatanPatroli: 1.1, kecepatanCuriga: 2, kecepatanKejar: 2.7,
    tinggiTelinga: 2.4, jariJari: 1, tinggi: 3.6,
    gerakan: [{ jenis: 'pukul', damage: 28, berat: true, dari: 0, sampai: 2.7, ancang: 1, lama: 0, laju: 0, pulih: 1, jeda: 3 }],
    lapis: { ...LONCENG, nyawa: 600, marah: 1.35 },
  },
  kelabangBijih: {
    nama: 'Kelabang Bijih', wilayah: 3, kelas: 'kecil', poin: 2, nyawa: 230, ...INDRA, buta: true,
    kecepatanPatroli: 1.6, kecepatanCuriga: 3, kecepatanKejar: 6,
    tinggiTelinga: 0.3, jariJari: 0.45, tinggi: 0.9,
    gerakan: [{ jenis: 'pukul', damage: 26, berat: false, dari: 0, sampai: 1.8, ancang: 0.5, lama: 0, laju: 0, pulih: 0.5, jeda: 1.9, debuff: 'berdarah' }],
    terkubur: { jarak: 1.2, r: 1.5, ancang: 1, damage: 26, muncul: 6, bingung: 2.5, endus: { r: 3, lama: 1.5 }, cepat: 0.6 },
  },
  pekerjaBeku: {
    nama: 'Pekerja Beku', wilayah: 3, kelas: 'sedang', poin: 2, nyawa: 300, ...INDRA,
    kecepatanPatroli: 0.8, kecepatanCuriga: 1.4, kecepatanKejar: 2,
    tinggiTelinga: 1.6, jariJari: 0.5, tinggi: 1.9,
    gerakan: [{ jenis: 'pukul', damage: 28, berat: true, dari: 0, sampai: 2, ancang: 0.9, lama: 0, laju: 0, pulih: 0.8, jeda: 2.3, debuff: 'membeku' }],
    lapis: { ...ES, nyawa: 130 },
  },
  mandor: {
    nama: 'Mandor', wilayah: 3, kelas: 'elite', poin: 6, nyawa: 1300, ...INDRA, jarakPandang: 14,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3.5,
    tinggiTelinga: 1.9, jariJari: 0.55, tinggi: 2.5,
    gerakan: [{ jenis: 'pukul', damage: 38, berat: true, dari: 0, sampai: 2.8, ancang: 0.8, lama: 0, laju: 0, pulih: 0.8, jeda: 2.4 }],
    kuatkan: { r: 9, damage: 0.3, tahan: 0.3, cepat: 0.25 },
  },
  siPenggali: {
    nama: 'Si Penggali', wilayah: 3, kelas: 'bos', poin: 0, nyawa: 5600, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.7,
    tinggiTelinga: 2.8, jariJari: 1.1, tinggi: 4,
    gerakan: [
      { jenis: 'seruduk', damage: 40, berat: true, dari: 5, sampai: 14, ancang: 1.1, lama: 1.4, laju: 9, pulih: 1.8, jeda: 10, fase: 2, aus: 3 },
      { jenis: 'pukul', damage: 40, berat: true, dari: 0, sampai: 3.2, ancang: 1.1, lama: 0, laju: 0, pulih: 1.2, jeda: 3.7, aus: 3 },
    ],
  },
  sisaSiPenggali: {
    nama: 'Sisa Si Penggali', wilayah: 3, kelas: 'bos', poin: 0, nyawa: 3300, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.2, kecepatanKejar: 2.8,
    tinggiTelinga: 2, jariJari: 0.8, tinggi: 2.9,
    gerakan: [{ jenis: 'pukul', damage: 36, berat: true, dari: 0, sampai: 2.6, ancang: 1, lama: 0, laju: 0, pulih: 1, jeda: 3.2, aus: 4 }],
  },
  mandorKembar: {
    nama: 'Mandor Kembar', wilayah: 3, kelas: 'bos', poin: 0, nyawa: 1500, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3,
    tinggiTelinga: 2, jariJari: 0.65, tinggi: 2.8,
    gerakan: [{ jenis: 'pukul', damage: 28, berat: true, dari: 0, sampai: 2.8, ancang: 0.95, lama: 0, laju: 0, pulih: 1, jeda: 3.8 }],
    kuatkan: { r: 6.5, damage: 0.15, tahan: 0.4, cepat: 0.15 },
  },
  anakJelaga: {
    nama: 'Anak Jelaga', wilayah: 4, kelas: 'kecil', poin: 2, nyawa: 240, ...INDRA,
    kecepatanPatroli: 1.8, kecepatanCuriga: 3.4, kecepatanKejar: 6,
    tinggiTelinga: 0.9, jariJari: 0.32, tinggi: 1.2,
    gerakan: [{ jenis: 'pukul', damage: 26, berat: false, dari: 0, sampai: 1.5, ancang: 0.42, lama: 0, laju: 0, pulih: 0.35, jeda: 1.6 }],
    asap: { jarak: 2.8, ancang: 0.7, muncul: 4.5, laju: 9, kawan: { r: 4, kali: 0.55 } },
  },
  peniru: {
    nama: 'Peniru', wilayah: 4, kelas: 'sedang', poin: 3, nyawa: 480, ...INDRA, jarakPandang: 14,
    kecepatanPatroli: 1.6, kecepatanCuriga: 3, kecepatanKejar: 4.5,
    tinggiTelinga: 1.6, jariJari: 0.35, tinggi: 1.8,
    gerakan: [{ jenis: 'pukul', damage: 42, berat: true, dari: 0, sampai: 1.9, ancang: 0.6, lama: 0, laju: 0, pulih: 0.7, jeda: 2, debuff: 'terkutuk' }],
    samar: { ...SAMAR, sadar: 13, lama: [9, 15] },
  },
  algojoAbu: {
    nama: 'Algojo Abu', wilayah: 4, kelas: 'elite', poin: 7, nyawa: 2300, ...INDRA, jarakPandang: 14,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 4,
    tinggiTelinga: 2.1, jariJari: 0.6, tinggi: 2.6,
    gerakan: [
      { jenis: 'seruduk', damage: 44, berat: true, dari: 4.5, sampai: 9, ancang: 1, lama: 0.9, laju: 8.5, pulih: 1.5, jeda: 8 },
      { jenis: 'pukul', damage: 52, berat: true, dari: 0, sampai: 2.5, ancang: 0.95, lama: 0, laju: 0, pulih: 1, jeda: 2.8, debuff: 'berdarah' },
    ],
    buru: 'lihat',
  },
  ratuJelaga: {
    nama: 'Ratu Jelaga', wilayah: 4, kelas: 'bos', poin: 0, nyawa: 7800, ...INDRA_BOS,
    kecepatanPatroli: 1.3, kecepatanCuriga: 2.4, kecepatanKejar: 3,
    tinggiTelinga: 2.6, jariJari: 0.8, tinggi: 3.4,
    gerakan: [
      { jenis: 'seruduk', damage: 42, berat: true, dari: 5, sampai: 13, ancang: 1, lama: 1.2, laju: 10, pulih: 1.6, jeda: 9, fase: 2 },
      { jenis: 'pukul', damage: 46, berat: true, dari: 0, sampai: 3, ancang: 1.05, lama: 0, laju: 0, pulih: 1.1, jeda: 3.7 },
    ],
  },
  sisaRatuJelaga: {
    nama: 'Sisa Ratu Jelaga', wilayah: 4, kelas: 'bos', poin: 0, nyawa: 4500, ...INDRA_BOS,
    kecepatanPatroli: 1.3, kecepatanCuriga: 2.4, kecepatanKejar: 3,
    tinggiTelinga: 2, jariJari: 0.65, tinggi: 2.6,
    gerakan: [{ jenis: 'pukul', damage: 42, berat: true, dari: 0, sampai: 2.5, ancang: 0.95, lama: 0, laju: 0, pulih: 1, jeda: 3.1 }],
  },
  algojoTanpaKepala: {
    nama: 'Algojo Tanpa Kepala', wilayah: 4, kelas: 'bos', poin: 0, nyawa: 4500, ...INDRA_BOS, buta: true,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3.8,
    tinggiTelinga: 2.2, jariJari: 0.75, tinggi: 2.9,
    gerakan: [
      { jenis: 'seruduk', damage: 40, berat: true, dari: 5, sampai: 11, ancang: 1.05, lama: 1.1, laju: 9, pulih: 1.6, jeda: 9 },
      { jenis: 'pukul', damage: 46, berat: true, dari: 0, sampai: 2.8, ancang: 1, lama: 0, laju: 0, pulih: 1.1, jeda: 3.1, debuff: 'berdarah' },
    ],
    buru: 'penyerang',
  },
  /** Salinan pemain dari abu, dibuat Ratu Jelaga. */
  rajaTerkubur: {
    nama: 'Raja yang Dikubur', wilayah: 5, kelas: 'bos', poin: 0, nyawa: 10500, ...INDRA_BOS,
    kecepatanPatroli: 1.2, kecepatanCuriga: 2.4, kecepatanKejar: 3.1,
    tinggiTelinga: 3, jariJari: 0.9, tinggi: 3.8,
    gerakan: [
      { jenis: 'seruduk', damage: 46, berat: true, dari: 5.5, sampai: 14, ancang: 1.1, lama: 1.2, laju: 10, pulih: 1.8, jeda: 11, fase: 2 },
      { jenis: 'pukul', damage: 54, berat: true, dari: 0, sampai: 3.3, ancang: 1.15, lama: 0, laju: 0, pulih: 1.2, jeda: 4 },
    ],
  },
  salinanAbu: {
    nama: 'Salinan Abu', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: 220, ...INDRA_BOS,
    kecepatanPatroli: 1.6, kecepatanCuriga: 3, kecepatanKejar: 4.5,
    tinggiTelinga: 1.6, jariJari: 0.35, tinggi: 1.8,
    gerakan: [{ jenis: 'pukul', damage: 30, berat: true, dari: 0, sampai: 1.9, ancang: 0.65, lama: 0, laju: 0, pulih: 0.8, jeda: 2.4 }],
    samar: { ...SAMAR, sadar: 60, lama: [8, 13], terbongkar: 1.4 },
  },
  /** Akar yang mengikat satu pemain sampai dipotong. */
  akarIkat: {
    nama: 'Akar Pengikat', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: 55, ...INDRA, buta: true, tetap: true,
    kecepatanPatroli: 0, kecepatanCuriga: 0, kecepatanKejar: 0,
    tinggiTelinga: 0.5, jariJari: 0.45, tinggi: 1.5, gerakan: [],
  },
  /** Sasaran latihan di Arena Latihan. */
  boneka: {
    nama: 'Boneka Jerami', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: DUEL.nyawaBoneka, ...INDRA,
    kecepatanPatroli: 0, kecepatanCuriga: 0, kecepatanKejar: 0,
    tinggiTelinga: 1.6, jariJari: 0.35, tinggi: 1.9, gerakan: [],
  },
  /** Wakil pemain lawan selama duel. Tidak pernah digambar. */
  lawan: {
    nama: 'Lawan', wilayah: 0, kelas: 'sedang', poin: 0, nyawa: 1, ...INDRA,
    kecepatanPatroli: 0, kecepatanCuriga: 0, kecepatanKejar: 0,
    tinggiTelinga: 1.6, jariJari: 0.3, tinggi: 1.8, gerakan: [],
  },
} as const satisfies Record<string, DataMonster>;

export type IdMonster = keyof typeof MONSTER;
export const ID_MONSTER = Object.keys(MONSTER) as IdMonster[];
export const dataMonster = (id: IdMonster): DataMonster => MONSTER[id];

export const PENGALI_NYAWA_PEMAIN = [1, 1.6, 2.2, 2.8] as const;

/** Lama setiap keadaan dalam detik, berlaku untuk semua monster. */
export const PERILAKU = {
  lamaCuriga: 6,
  lamaHilang: 3,
  lamaMencari: 8,
  jedaDengar: 1,
  lamaSekilas: 0.4,
  jedaPatroli: 1.5,
  jedaPeriksa: 2,
  radiusPeriksa: 3.5,
  /** Berdiri diam menyimak suara pertama sebelum mendatanginya. */
  lamaSimak: 1.1,
  /** Sejauh ini monster menebak ke mana pemain lari setelah jejaknya hilang, dalam meter. */
  jarakCegat: 5,
};

/** Kerja sama monster kecil dan sedang. Elite dan bos tidak pernah menunggu giliran. */
export const KAWANAN = {
  /** Penyerang bersamaan terhadap satu pemain. Sisanya mengepung sambil menunggu. */
  penyerang: 2,
  /** Jarak menunggu dari pemain, dan jarak mulai ikut mengepung. */
  jarak: 3.4,
  mulai: 12,
  /** Tempat menunggu selalu digeser sejauh ini dari sudutnya sekarang, dalam radian, jadi mereka terus beringsut memutar. */
  putar: 0.3,
  /** Sedekat ini dari tempatnya, ia melangkah pelan sambil menatap pemain. */
  jarakPelan: 2.2,
  /** Yang pertama melihat pemain memanggil kawan seruangan sejauh ini, setelah `ancang` detik. */
  panggil: { r: 9, ancang: 0.7, jeda: 12 },
};

/** Memanggil monster lain. `banyak` menurut jumlah pemain yang berdiri. */
export interface Panggilan {
  monster: readonly IdMonster[];
  banyak: readonly [number, number, number, number];
  /** Panggilan terbanyak yang hidup bersamaan. */
  maks: number;
  /** Hanya selama lapisannya masih utuh. */
  perluLapis?: boolean;
}

/** Monster biasa yang memanggil bantuan selama mengejar. */
export const PEMANGGIL: Partial<Record<IdMonster, Panggilan & { awal: number; jeda: number }>> = {
  penjagaLonceng: { awal: 3, jeda: 14, monster: ['lintahDoa', 'biarawanKembung'], banyak: [2, 2, 3, 3], maks: 4, perluLapis: true },
};
