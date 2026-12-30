/**
 * Potongan ruangan digambar dengan huruf. Satu huruf mewakili 2 × 2 meter.
 *
 * `.` kosong        `#` tembok tebal     `=` tembok mendatar   `!` tembok tegak
 * `-` tembok rendah mendatar             `|` tembok rendah tegak
 * `P` pilar         `p` pilar patah      `T` pohon atau tiang  `n` nisan atau perabot
 * `b` batu          `S` makam (ujung kiri atas dari 2 × 2 huruf; sisanya `s`)
 * `l` lilin         `m` titik jaga monster                     `x` peti
 * `h` titik panen   `A` altar            `D` pedagang          `B` bos
 * `M` meja senjata  `u` tempat muncul pemain
 */
export interface Potongan {
  nama: string;
  peta: readonly string[];
  /** Punya jalan memutar untuk menyelinap. */
  memutar?: boolean;
}

export interface PotonganWilayah {
  umum: readonly Potongan[];
  bos: Potongan;
  /** Tidak ada di Takhta Kosong. */
  panen?: readonly Potongan[];
  altar?: Potongan;
  pedagang?: Potongan;
  perabot: UkuranPerabot;
}

/** Ukuran perabot huruf `n`. Yang rapi berjajar lurus dengan ruangannya. */
export interface UkuranPerabot {
  lebar: readonly [number, number];
  dalam: number;
  tinggi: readonly [number, number];
  rapi: boolean;
}
export const NISAN: UkuranPerabot = { lebar: [0.7, 0.9], dalam: 0.25, tinggi: [0.8, 1.3], rapi: false };

export const PERSENJATAAN: Potongan = {
  nama: 'Ruang Persenjataan',
  peta: [
    'l....l',
    '......',
    '..uu..',
    '.u..u.',
    'l.MM.l',
  ],
};
