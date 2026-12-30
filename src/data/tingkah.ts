/** Kebiasaan pemain yang dihitung selama ekspedisi untuk catatan di layar hasil. */
export const TINGKAH = ['bising', 'gugur', 'luka', 'tebas', 'sembuh', 'jongkok', 'isyarat'] as const;
export type Tingkah = (typeof TINGKAH)[number];

/** Angka terkecil yang pantas dicatat, dan kalimatnya. */
export const CATATAN_TINGKAH: Record<Tingkah, { min: number; teks: (nama: string, angka: number) => string }> = {
  bising: { min: 60, teks: (n) => `${n} paling berisik. Monster sudah hafal suaranya.` },
  gugur: { min: 1, teks: (n, a) => `${n} paling betah di dalam tanah: gugur ${a} kali.` },
  luka: { min: 40, teks: (n, a) => `${n} paling disukai monster: ${a} nyawa hilang.` },
  tebas: { min: 200, teks: (n, a) => `${n} paling rajin memukul: ${a} damage.` },
  sembuh: { min: 60, teks: (n, a) => `${n} paling boros perban: ${a} nyawa pulih.` },
  jongkok: { min: 40, teks: (n, a) => `${n} merangkak selama ${a} detik.` },
  isyarat: { min: 5, teks: (n, a) => `${n} melambaikan tangan ${a} kali. Ada yang melihat?` },
};
export const BANYAK_CATATAN = 3;
