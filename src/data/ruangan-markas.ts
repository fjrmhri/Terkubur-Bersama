import { buatAcak } from '../bersama/acak';
import type { Benda, Ruangan } from '../bersama/ruangan';
import { BANGUN } from './markas';

const SEED = 4207;
const TEPI = BANGUN.tepi + 4;

/** Hutan yang mengelilingi tanah lapang. Daerah bangun di tengahnya tetap kosong. */
function tepiHutan(): Benda[] {
  const a = buatAcak(SEED);
  const hasil: Benda[] = [];
  const tebal = 1;
  const panjang = TEPI * 2 + tebal * 2;
  for (const s of [-1, 1]) {
    hasil.push({ jenis: 'tepi', x: 0, z: s * (TEPI + tebal / 2), lebar: panjang, dalam: tebal, tinggi: 14 });
    hasil.push({ jenis: 'tepi', x: s * (TEPI + tebal / 2), z: 0, lebar: tebal, dalam: panjang, tinggi: 14 });
  }
  for (let i = 0; i < 56; i++) {
    const jauh = BANGUN.tepi + 1.4 + a() * 5.5;
    const s = (a() * 2 - 1) * (TEPI + 3);
    const [x, z] = ([[s, -jauh], [s, jauh], [-jauh, s], [jauh, s]] as const)[i % 4]!;
    const tebalPohon = 0.6 + a() * 0.5;
    hasil.push({ jenis: 'pohon', x, z, lebar: tebalPohon, dalam: tebalPohon, tinggi: 5.5 + a() * 3 });
  }
  for (let i = 0; i < 14; i++) {
    const s = (a() * 2 - 1) * BANGUN.tepi;
    const jauh = BANGUN.tepi + 1 + a() * 1.6;
    const [x, z] = ([[s, -jauh], [-jauh, s], [jauh, s]] as const)[i % 3]!;
    if (i % 2) hasil.push({ jenis: 'nisan', x, z, lebar: 0.7 + a() * 0.2, dalam: 0.25, tinggi: 0.8 + a() * 0.5, putar: a() * 6 });
    else hasil.push({ jenis: 'batu', x, z, lebar: 0.9 + a(), dalam: 0.9 + a(), tinggi: 0.4 + a() * 0.7, putar: a() * 3 });
  }
  return hasil;
}

export const RUANGAN_MARKAS: Ruangan = {
  seed: SEED,
  ukuran: TEPI * 2,
  benda: tepiHutan(),
  munculPemain: [{ x: -1.4, z: 15.4 }, { x: 1.4, z: 15.4 }, { x: -1.4, z: 17.4 }, { x: 1.4, z: 17.4 }],
  arahMuncul: 0,
  wilayah: 1,
  markas: true,
  bagian: [],
  lorong: [],
  objek: [],
  penghuni: [],
  lilin: [],
};
