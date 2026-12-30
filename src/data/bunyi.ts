import type { IdMonster } from './monster';

export interface DataBunyi {
  /** Jarak bunyi masih terdengar, dalam meter. Tanpa jarak berarti selalu terdengar penuh. */
  jauh?: number;
  kuat: number;
  /** Subtitle dan penunjuk arah. Bunyi tanpa teks tidak penting untuk bertahan hidup. */
  teks?: string;
  /** Keras dan mendadak, jadi dipelankan kalau suara mengejutkan dimatikan. */
  kejut?: boolean;
}

export const BUNYI = {
  // Langkah
  langkahTanah: { jauh: 16, kuat: 0.32 },
  langkahBatu: { jauh: 18, kuat: 0.3 },
  mendarat: { jauh: 16, kuat: 0.4 },
  // Senjata menurut jenis
  pedang: { jauh: 22, kuat: 0.5 },
  busur: { jauh: 22, kuat: 0.55 },
  mage: { jauh: 22, kuat: 0.5 },
  scholar: { jauh: 20, kuat: 0.4 },
  perisai: { jauh: 20, kuat: 0.5 },
  buku: { jauh: 18, kuat: 0.4 },
  lonceng: { jauh: 30, kuat: 0.45 },
  jurus: { jauh: 24, kuat: 0.4 },
  kapak: { jauh: 20, kuat: 0.5 },
  benturan: { jauh: 22, kuat: 0.45 },
  // Lapisan tanda di atas bunyi senjata
  tandaApi: { jauh: 20, kuat: 0.35 },
  tandaEs: { jauh: 20, kuat: 0.25 },
  tandaDarah: { jauh: 16, kuat: 0.35 },
  tandaCahaya: { jauh: 20, kuat: 0.22 },
  tandaGema: { jauh: 24, kuat: 0.25 },
  tandaBayangan: { jauh: 16, kuat: 0.3 },
  // Kena dan bertahan
  kena: { jauh: 24, kuat: 0.5 },
  kenaKeras: { jauh: 26, kuat: 0.65 },
  luka: { jauh: 20, kuat: 0.7 },
  tahan: { jauh: 22, kuat: 0.6 },
  tangkis: { jauh: 26, kuat: 0.55 },
  gugur: { jauh: 30, kuat: 0.7, teks: 'Temanmu roboh' },
  bangkit: { jauh: 26, kuat: 0.5 },
  sembuh: { jauh: 18, kuat: 0.35 },
  debuff: { kuat: 0.4 },
  armorRetak: { kuat: 0.45, teks: 'Armormu hampir hancur' },
  armorHancur: { jauh: 26, kuat: 0.7, teks: 'Armor pecah' },
  jantung: { kuat: 0.55, teks: 'Jantungmu berdebar kencang' },
  napas: { kuat: 0.3, teks: 'Napasmu habis' },
  // Area
  api: { jauh: 24, kuat: 0.45 },
  ledakan: { jauh: 36, kuat: 0.75, kejut: true },
  cahaya: { jauh: 20, kuat: 0.3 },
  petir: { jauh: 34, kuat: 0.6, kejut: true },
  uap: { jauh: 20, kuat: 0.4 },
  jeritan: { jauh: 30, kuat: 0.5 },
  umpan: { jauh: 30, kuat: 0.35 },
  bola: { jauh: 12, kuat: 0.3 },
  // Benda
  pintu: { jauh: 40, kuat: 0.6, teks: 'Pintu bergeser' },
  peti: { jauh: 20, kuat: 0.5 },
  panen: { jauh: 14, kuat: 0.4 },
  altar: { jauh: 40, kuat: 0.5 },
  gelombang: { kuat: 0.6, teks: 'Terompet jauh. Gelombang monster datang' },
  // Monster
  gesekAkar: { jauh: 17, kuat: 0.5, teks: 'Akar bergesekan di tanah' },
  serangAkar: { jauh: 18, kuat: 0.5 },
  hentakKaki: { jauh: 24, kuat: 0.5, teks: 'Hentakan kaki' },
  serudukRusa: { jauh: 28, kuat: 0.7, teks: 'Rusa menyeruduk', kejut: true },
  dengusRusa: { jauh: 20, kuat: 0.45 },
  decak: { jauh: 22, kuat: 0.45, teks: 'Decak pelan' },
  langkahTelinga: { jauh: 14, kuat: 0.3 },
  serangTelinga: { jauh: 24, kuat: 0.65, teks: 'Si Telinga menerkam', kejut: true },
  curiga: { jauh: 20, kuat: 0.4, teks: 'Sesuatu mendengarmu' },
  sergap: { jauh: 26, kuat: 0.6, teks: 'Monster menemukan mangsanya', kejut: true },
  matiKecil: { jauh: 20, kuat: 0.45 },
  matiBesar: { jauh: 32, kuat: 0.65 },
  // Bos
  langkahRaksasa: { jauh: 40, kuat: 0.6, teks: 'Tanah bergetar' },
  raungIbuAkar: { jauh: 60, kuat: 0.85, teks: 'Ibu Akar meraung', kejut: true },
  raungBesar: { jauh: 60, kuat: 0.8, teks: 'Raungan', kejut: true },
  ayunBesar: { jauh: 34, kuat: 0.6, teks: 'Lengan besar terayun' },
  akarNaik: { jauh: 26, kuat: 0.55, teks: 'Akar merayap di bawah kakimu' },
  letusTanah: { jauh: 34, kuat: 0.7 },
  semburan: { jauh: 40, kuat: 0.6, teks: 'Sulur menyembur' },
  panggilan: { jauh: 60, kuat: 0.7, teks: 'Panggilan dari dalam tanah' },
  teriakan: { jauh: 60, kuat: 0.85, teks: 'Teriakan yang menulikan', kejut: true },
  // Biara Tenggelam
  langkahAir: { jauh: 20, kuat: 0.34 },
  perutBergolak: { jauh: 18, kuat: 0.5, teks: 'Perut bergolak' },
  muntah: { jauh: 20, kuat: 0.55 },
  ledakBasah: { jauh: 34, kuat: 0.75, teks: 'Tubuh kembung meledak', kejut: true },
  bisikDoa: { jauh: 18, kuat: 0.42, teks: 'Bisikan doa dari langit-langit' },
  isap: { jauh: 18, kuat: 0.55 },
  merayapBasah: { jauh: 12, kuat: 0.3 },
  loncengKecil: { jauh: 26, kuat: 0.42, teks: 'Lonceng kecil berdentang' },
  loncengBesar: { jauh: 50, kuat: 0.65, teks: 'Lonceng besar memanggil' },
  loncengPadam: { jauh: 60, kuat: 0.8, teks: 'Lonceng berdentang. Semua lilin padam' },
  loncengPecah: { jauh: 50, kuat: 0.8, teks: 'Lonceng pecah' },
  airNaik: { jauh: 26, kuat: 0.55, teks: 'Air bergolak di bawah kakimu' },
  letusAir: { jauh: 34, kuat: 0.65 },
  doaAbas: { jauh: 40, kuat: 0.5, teks: 'Doa yang digumamkan' },
  raungAbas: { jauh: 60, kuat: 0.85, teks: 'Kepala Biara melolong', kejut: true },
  // Tambang Beku
  langkahEs: { jauh: 18, kuat: 0.32 },
  esRetak: { jauh: 20, kuat: 0.5, teks: 'Es retak' },
  esPecah: { jauh: 34, kuat: 0.75, teks: 'Lapisan es rontok' },
  beliung: { jauh: 26, kuat: 0.55 },
  galiBawah: { jauh: 18, kuat: 0.55, teks: 'Sesuatu menggali di bawah lantai' },
  gigitBesi: { jauh: 20, kuat: 0.55 },
  peluit: { jauh: 40, kuat: 0.5, teks: 'Peluit pendek' },
  cambuk: { jauh: 30, kuat: 0.6, teks: 'Rantai dilecutkan', kejut: true },
  lantaiRetak: { jauh: 26, kuat: 0.55, teks: 'Batu menyembul di bawah kakimu' },
  atapRetak: { jauh: 60, kuat: 0.75, teks: 'Atap retak. Lari ke pilar yang bercahaya' },
  atapRuntuh: { jauh: 60, kuat: 0.95, kejut: true },
  raungPenggali: { jauh: 60, kuat: 0.85, teks: 'Si Penggali meraung', kejut: true },
  // Kota Abu
  langkahAbu: { jauh: 15, kuat: 0.32 },
  batukKecil: { jauh: 20, kuat: 0.45, teks: 'Batuk kecil dari dalam asap' },
  asapPindah: { jauh: 16, kuat: 0.35 },
  /** Yang menyamar tidak pernah membunyikannya. */
  napasTeman: { jauh: 6, kuat: 0.16 },
  wajahLepas: { jauh: 30, kuat: 0.7, teks: 'Penyamaran terbuka', kejut: true },
  gigitPeniru: { jauh: 22, kuat: 0.55, teks: 'Mulut terbuka lebar' },
  kapakSeret: { jauh: 34, kuat: 0.5, teks: 'Kapak diseret di batu' },
  kapakAyun: { jauh: 30, kuat: 0.65, teks: 'Kapak diangkat' },
  baraMendesis: { jauh: 26, kuat: 0.55, teks: 'Lantai membara di bawah kakimu' },
  letusBara: { jauh: 34, kuat: 0.7 },
  larutAbu: { jauh: 60, kuat: 0.75, teks: 'Abu berputar. Ada yang memakai wajah kalian' },
  tawaRatu: { jauh: 60, kuat: 0.55, teks: 'Tawa dari balik kerudung' },
  raungRatu: { jauh: 60, kuat: 0.85, teks: 'Ratu Jelaga menjerit', kejut: true },
  langkahMarmer: { jauh: 16, kuat: 0.34 },
  napasKubur: { jauh: 50, kuat: 0.6, teks: 'Napas dari dalam tanah' },
  raungRaja: { jauh: 60, kuat: 0.95, teks: 'Raja meraung', kejut: true },
  langkahRaja: { jauh: 34, kuat: 0.55 },
  sekopAyun: { jauh: 34, kuat: 0.7, teks: 'Sekop diangkat' },
  dindingGeser: { jauh: 80, kuat: 0.8, teks: 'Dinding bergeser. Ruangannya berubah' },
  // Kejadian ganjil saat sepi
  langkahIkut: { jauh: 12, kuat: 0.5, teks: 'Langkah di belakangmu' },
  bisikTelinga: { jauh: 6, kuat: 0.5, teks: 'Sesuatu berbisik di telingamu' },
  sunyiMendadak: { kuat: 0.35, teks: 'Semuanya mendadak sunyi' },
  apiMeredup: { kuat: 0.4, teks: 'Semua api meredup' },
  ketukanJauh: { jauh: 26, kuat: 0.6, teks: 'Ada yang mengetuk dari sebelah sana' },
  nadaSosok: { jauh: 30, kuat: 0.3 },
  // Suasana sesekali
  detakRaja: { jauh: 60, kuat: 0.3 },
  genderangJauh: { jauh: 60, kuat: 0.22 },
  kotakMusikJauh: { jauh: 60, kuat: 0.18 },
  beliungJauh: { jauh: 60, kuat: 0.2 },
  tetes: { jauh: 40, kuat: 0.25 },
  nyanyianJauh: { jauh: 60, kuat: 0.16 },
  derit: { jauh: 40, kuat: 0.25 },
  burungHantu: { jauh: 60, kuat: 0.2 },
  // Antarmuka
  kertas: { kuat: 0.28 },
  kayu: { kuat: 0.25 },
  lilin: { kuat: 0.3 },
  besi: { kuat: 0.3 },
} as const satisfies Record<string, DataBunyi>;

export type IdBunyi = keyof typeof BUNYI;
export const ID_BUNYI = Object.keys(BUNYI) as IdBunyi[];
export const dataBunyi = (id: IdBunyi): DataBunyi => BUNYI[id];

export interface BunyiMonster {
  /** Bunyi yang mengenalkan monster sebelum terlihat, dengan jeda acak dalam detik. */
  khas?: { id: IdBunyi; jeda: readonly [number, number]; /** Hanya saat bergerak. */ gerak?: boolean; /** Berhenti begitu mendengar sesuatu. */ heningSaatCuriga?: boolean; /** Tinggi asal bunyinya dari lantai, kalau bukan dari badannya. */ tinggi?: number };
  /** Jarak satu langkah dalam meter. */
  langkah?: { id: IdBunyi; tiap: number };
  /** Bunyi ancang-ancang setiap gerakan, sesuai urutan di data monster. */
  serang: readonly IdBunyi[];
  mati: IdBunyi;
  /** Pengali kecepatan putar, jadi makhluk besar bersuara lebih rendah. */
  laju?: number;
  /** Pengganti bunyi tanda bos yang umum. */
  tanda?: { fase?: IdBunyi; semburan?: IdBunyi; panggil?: IdBunyi; teriak?: IdBunyi };
}

export const BUNYI_MONSTER: Partial<Record<IdMonster, BunyiMonster>> = {
  perayapAkar: { khas: { id: 'gesekAkar', jeda: [0.9, 1.8], gerak: true }, serang: ['serangAkar'], mati: 'matiKecil' },
  rusaTanpaKulit: { khas: { id: 'dengusRusa', jeda: [4, 8] }, langkah: { id: 'hentakKaki', tiap: 1.1 }, serang: ['serudukRusa', 'dengusRusa'], mati: 'matiBesar' },
  siTelinga: { khas: { id: 'decak', jeda: [1.4, 3.2], heningSaatCuriga: true }, langkah: { id: 'langkahTelinga', tiap: 1 }, serang: ['serangTelinga'], mati: 'matiBesar' },
  ibuAkar: { khas: { id: 'derit', jeda: [2, 4] }, langkah: { id: 'langkahRaksasa', tiap: 1.7 }, serang: ['raungBesar', 'ayunBesar'], mati: 'raungIbuAkar', laju: 0.8, tanda: { fase: 'raungIbuAkar', panggil: 'panggilan' } },
  sisaIbuAkar: { khas: { id: 'derit', jeda: [2, 4] }, langkah: { id: 'langkahRaksasa', tiap: 1.4 }, serang: ['ayunBesar'], mati: 'matiBesar' },
  telingaRaksasa: { khas: { id: 'decak', jeda: [1.2, 2.6], heningSaatCuriga: true }, langkah: { id: 'langkahRaksasa', tiap: 1.5 }, serang: ['serangTelinga'], mati: 'matiBesar', laju: 0.72 },
  akarIkat: { serang: [], mati: 'matiKecil' },
  biarawanKembung: { khas: { id: 'perutBergolak', jeda: [2.2, 4.5] }, langkah: { id: 'langkahAir', tiap: 1 }, serang: ['muntah'], mati: 'muntah', laju: 0.9 },
  lintahDoa: { khas: { id: 'bisikDoa', jeda: [2.6, 5], tinggi: 3.6 }, langkah: { id: 'merayapBasah', tiap: 1.2 }, serang: ['isap'], mati: 'matiKecil' },
  penjagaLonceng: { langkah: { id: 'loncengKecil', tiap: 1.3 }, serang: ['ayunBesar'], mati: 'matiBesar', tanda: { panggil: 'loncengBesar' } },
  kepalaBiara: { khas: { id: 'doaAbas', jeda: [6, 10] }, langkah: { id: 'langkahRaksasa', tiap: 1.7 }, serang: ['ayunBesar', 'raungAbas'], mati: 'raungAbas', tanda: { fase: 'raungAbas', semburan: 'doaAbas', panggil: 'loncengBesar' } },
  sisaKepalaBiara: { khas: { id: 'doaAbas', jeda: [6, 10] }, langkah: { id: 'langkahRaksasa', tiap: 1.4 }, serang: ['ayunBesar'], mati: 'raungAbas', laju: 1.15, tanda: { panggil: 'loncengBesar' } },
  kelabangBijih: { khas: { id: 'galiBawah', jeda: [0.9, 1.7], gerak: true }, serang: ['gigitBesi'], mati: 'matiKecil' },
  pekerjaBeku: { khas: { id: 'esRetak', jeda: [2, 4.5] }, langkah: { id: 'langkahEs', tiap: 0.9 }, serang: ['beliung'], mati: 'matiBesar' },
  mandor: { khas: { id: 'peluit', jeda: [4, 8] }, langkah: { id: 'hentakKaki', tiap: 1.3 }, serang: ['cambuk'], mati: 'matiBesar', laju: 0.95 },
  siPenggali: { khas: { id: 'beliung', jeda: [5, 9] }, langkah: { id: 'langkahRaksasa', tiap: 1.8 }, serang: ['raungPenggali', 'ayunBesar'], mati: 'raungPenggali', laju: 0.8, tanda: { fase: 'raungPenggali', semburan: 'beliung', panggil: 'raungPenggali' } },
  sisaSiPenggali: { khas: { id: 'beliung', jeda: [4, 8] }, langkah: { id: 'langkahRaksasa', tiap: 1.4 }, serang: ['ayunBesar'], mati: 'raungPenggali', tanda: { semburan: 'beliung', panggil: 'raungPenggali' } },
  mandorKembar: { khas: { id: 'peluit', jeda: [3.5, 7] }, langkah: { id: 'hentakKaki', tiap: 1.3 }, serang: ['cambuk'], mati: 'matiBesar', laju: 0.85, tanda: { semburan: 'beliung', panggil: 'peluit' } },
  anakJelaga: { khas: { id: 'batukKecil', jeda: [2, 4.5] }, serang: ['serangAkar'], mati: 'matiKecil', laju: 1.15 },
  peniru: { khas: { id: 'gigitPeniru', jeda: [4, 8] }, langkah: { id: 'langkahAbu', tiap: 1.2 }, serang: ['gigitPeniru'], mati: 'matiKecil' },
  algojoAbu: { khas: { id: 'kapakSeret', jeda: [2.2, 4], gerak: true }, langkah: { id: 'hentakKaki', tiap: 1.4 }, serang: ['kapakSeret', 'kapakAyun'], mati: 'matiBesar', laju: 0.92 },
  ratuJelaga: { khas: { id: 'tawaRatu', jeda: [9, 16] }, serang: ['raungRatu', 'ayunBesar'], mati: 'raungRatu', tanda: { fase: 'raungRatu', semburan: 'tawaRatu', panggil: 'raungRatu' } },
  sisaRatuJelaga: { khas: { id: 'tawaRatu', jeda: [8, 14] }, serang: ['ayunBesar'], mati: 'raungRatu', laju: 1.08, tanda: { semburan: 'tawaRatu', panggil: 'raungRatu' } },
  algojoTanpaKepala: { khas: { id: 'kapakSeret', jeda: [1.8, 3.4], gerak: true }, langkah: { id: 'langkahRaksasa', tiap: 1.6 }, serang: ['kapakSeret', 'kapakAyun'], mati: 'matiBesar', laju: 0.8, tanda: { panggil: 'batukKecil', teriak: 'kapakAyun' } },
  rajaTerkubur: { khas: { id: 'napasKubur', jeda: [7, 13] }, langkah: { id: 'langkahRaja', tiap: 1.7 }, serang: ['raungRaja', 'sekopAyun'], mati: 'raungRaja', tanda: { fase: 'raungRaja', semburan: 'napasKubur', panggil: 'raungRaja' } },
  salinanAbu: { khas: { id: 'gigitPeniru', jeda: [4, 8] }, serang: ['gigitPeniru'], mati: 'matiKecil', laju: 1.1 },
  loncengBerjalan: { langkah: { id: 'loncengBesar', tiap: 2.4 }, serang: ['ayunBesar'], mati: 'matiBesar', laju: 0.8, tanda: { panggil: 'loncengBesar', teriak: 'loncengPadam' } },
};

export const ATURAN_BUNYI = {
  /** Bunyi terbanyak pada saat yang sama. */
  serentak: 26,
  /** Bunyi sergapan paling sering sekali dalam sekian detik, supaya gerombolan tidak bersahutan. */
  jedaSergap: 6,
  /** Pengali bunyi mendadak kalau suara mengejutkan dimatikan. */
  kejutLembut: 0.3,
  /** Volume musik selama ada yang berbicara. */
  musikSaatBicara: 0.35,
  /** Subtitle yang sama tidak diulang lebih cepat dari ini, dalam detik. */
  jedaTeks: 5,
  lamaTeks: 3,
  nyawaRendah: 0.3,
  staminaHabis: 0.12,
  armorRendah: 0.25,
  /** Jarak langkah pemain dalam meter. */
  langkahPemain: 1.9,
  /** Jeda napas teman yang terdengar dari dekat, dalam detik. */
  jedaNapasTeman: [3.2, 5.5],
  /** Monster yang mengejar sampai jarak ini memicu lapis musik bertarung. */
  jarakTarung: 16,
  jarakWaspada: 22,
} as const;
