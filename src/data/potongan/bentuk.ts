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
  panen: readonly Potongan[];
  altar: Potongan;
  pedagang: Potongan;
  bos: Potongan;
}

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
