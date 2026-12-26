import type { Ruangan } from '../bersama/ruangan';

export const TINGGI_UNDAKAN = 0.22;

export const RUANGAN_UJI: Ruangan = {
  seed: 1897,
  ukuran: 28,
  benda: [
    { jenis: 'meja', x: -4.8, z: 12.9, lebar: 3.6, dalam: 0.9, tinggi: 0.85 },
    { jenis: 'dinding', x: 0, z: -14.5, lebar: 30, dalam: 1, tinggi: 5 },
    { jenis: 'dinding', x: 0, z: 14.5, lebar: 30, dalam: 1, tinggi: 5 },
    { jenis: 'dinding', x: -14.5, z: 0, lebar: 1, dalam: 30, tinggi: 5 },
    { jenis: 'dinding', x: 14.5, z: 0, lebar: 1, dalam: 30, tinggi: 5 },

    { jenis: 'dinding', x: -6.5, z: -5.5, lebar: 7, dalam: 0.7, tinggi: 3.2 },
    { jenis: 'dinding', x: -9.65, z: -2.6, lebar: 0.7, dalam: 5.2, tinggi: 2.7 },
    { jenis: 'dinding', x: 8, z: 3.6, lebar: 6, dalam: 0.7, tinggi: 3 },
    { jenis: 'dinding', x: 8, z: 6.8, lebar: 0.7, dalam: 5.8, tinggi: 2.6 },
    { jenis: 'dinding', x: 6.2, z: -7.6, lebar: 0.7, dalam: 5.6, tinggi: 3.3 },
    { jenis: 'dinding', x: -6.4, z: 7.6, lebar: 5.6, dalam: 0.7, tinggi: 2.8 },

    { jenis: 'undakan', x: 0, z: 0, lebar: 5.4, dalam: 6.4, tinggi: TINGGI_UNDAKAN },
    { jenis: 'sarkofagus', x: 0, z: 0, lebar: 1.6, dalam: 3, tinggi: 0.95, dasar: TINGGI_UNDAKAN },

    { jenis: 'pilar', x: -3.8, z: -3.9, lebar: 0.9, dalam: 0.9, tinggi: 4.6 },
    { jenis: 'pilar', x: 3.8, z: -3.9, lebar: 0.9, dalam: 0.9, tinggi: 2.2 },
    { jenis: 'pilar', x: 3.8, z: 3.9, lebar: 0.9, dalam: 0.9, tinggi: 4.6 },
    { jenis: 'pilar', x: -3.8, z: 3.9, lebar: 0.9, dalam: 0.9, tinggi: 1.3 },

    { jenis: 'balok', x: 11, z: -3, lebar: 5.4, dalam: 0.7, tinggi: 0.7, dasar: 1.3, putar: 0.08 },
    { jenis: 'batu', x: 9, z: -2.9, lebar: 1, dalam: 1.2, tinggi: 1.3, putar: 0.3 },
    { jenis: 'batu', x: 13, z: -3.2, lebar: 1.2, dalam: 1.2, tinggi: 1.3, putar: 0.9 },

    { jenis: 'batu', x: -10.6, z: 5.4, lebar: 1.5, dalam: 1.4, tinggi: 0.5, putar: 0.4 },
    { jenis: 'batu', x: -11.8, z: 6.1, lebar: 1.6, dalam: 1.7, tinggi: 1, putar: 0.9 },
    { jenis: 'batu', x: 2.4, z: 9.2, lebar: 1.1, dalam: 0.9, tinggi: 0.6, putar: 0.2 },

    { jenis: 'pohon', x: -11.6, z: -11.2, lebar: 0.8, dalam: 0.8, tinggi: 6.4 },
    { jenis: 'pohon', x: 11.2, z: -11.8, lebar: 0.9, dalam: 0.9, tinggi: 7 },
    { jenis: 'pohon', x: -12.2, z: 11.4, lebar: 0.8, dalam: 0.8, tinggi: 6 },
    { jenis: 'pohon', x: 12.1, z: 10.9, lebar: 0.7, dalam: 0.7, tinggi: 5.6 },
    { jenis: 'pohon', x: 1.6, z: -11.9, lebar: 0.8, dalam: 0.8, tinggi: 6.8 },
    { jenis: 'pohon', x: -12.4, z: 1.6, lebar: 0.7, dalam: 0.7, tinggi: 5.4 },

    { jenis: 'nisan', x: -9.2, z: -8.2, lebar: 0.8, dalam: 0.25, tinggi: 1.1, putar: 0.08 },
    { jenis: 'nisan', x: -6.9, z: -8.4, lebar: 0.7, dalam: 0.25, tinggi: 0.9, putar: -0.12 },
    { jenis: 'nisan', x: -4.6, z: -8.1, lebar: 0.8, dalam: 0.25, tinggi: 1.2, putar: 0.05 },
    { jenis: 'nisan', x: -9, z: -11.4, lebar: 0.7, dalam: 0.25, tinggi: 1, putar: -0.2 },
    { jenis: 'nisan', x: -6.6, z: -11.6, lebar: 0.9, dalam: 0.25, tinggi: 1.3, putar: 0.1 },
    { jenis: 'nisan', x: -4.1, z: -11.3, lebar: 0.7, dalam: 0.25, tinggi: 0.8, putar: 0.24 },
    { jenis: 'nisan', x: 11.6, z: 0.8, lebar: 0.8, dalam: 0.25, tinggi: 1.1, putar: 1.4 },
    { jenis: 'nisan', x: 5.2, z: 9.6, lebar: 0.7, dalam: 0.25, tinggi: 1, putar: 0.3 },
    { jenis: 'nisan', x: -3.4, z: 10.4, lebar: 0.8, dalam: 0.25, tinggi: 1.1, putar: -0.3 },
    { jenis: 'nisan', x: -8.6, z: 11, lebar: 0.7, dalam: 0.25, tinggi: 0.9, putar: 0.5 },
  ],
  munculPemain: [
    { x: -1.2, z: 12 },
    { x: 1.2, z: 12 },
    { x: 3.4, z: 12.2 },
    { x: 0, z: 10.4 },
  ],
  arahMuncul: 0,
  wilayah: 1,
  bagian: [],
  lorong: [],
  objek: [{ id: 1, jenis: 'meja', x: -4.8, y: 0.85, z: 12.9, putar: 0, bagian: 0 }],
  penghuni: [
    {
      jenis: 'siTelinga',
      bagian: 0,
      patroli: [
        { x: -5.6, z: -9.9 },
        { x: 0.6, z: -8.6 },
        { x: 3.4, z: -11.6 },
        { x: 9.6, z: -8.4 },
        { x: 7.4, z: -1.2 },
        { x: 0, z: -5.4 },
      ],
    },
    { jenis: 'perayapAkar', bagian: 0, patroli: [{ x: -8, z: 0 }, { x: -6, z: 4 }] },
    { jenis: 'perayapAkar', bagian: 0, patroli: [{ x: -7, z: 1.5 }, { x: -11, z: 2 }] },
    { jenis: 'perayapAkar', bagian: 0, patroli: [{ x: -9, z: 3 }, { x: -6, z: 1 }] },
    { jenis: 'rusaTanpaKulit', bagian: 0, patroli: [{ x: 10.5, z: 8 }, { x: 12, z: 5.5 }, { x: 6, z: 1 }] },
  ],
  lilin: [
    { x: -6.4, y: 0, z: 6.9 },
    { x: 7.2, y: 0, z: 2.9 },
    { x: -7.4, y: 0, z: -6.2 },
    { x: 5.6, y: 0, z: -10.2 },
  ],
};
