import { buatAcak } from '../../src/bersama/acak';
import { durabilityMaks } from '../../src/bersama/armor';
import { Fisika } from '../../src/bersama/gerak';
import { bawaanKosong, type Bawaan, type Senjata } from '../../src/bersama/perlengkapan';
import type { Penghuni, Ruangan } from '../../src/bersama/ruangan';
import { ID_ARMOR, dataArmor } from '../../src/data/armor';
import { dataMonster, ID_MONSTER, type IdMonster } from '../../src/data/monster';
import { RUANGAN_UJI } from '../../src/data/ruangan-uji';
import { dataSenjata, type IdSenjata } from '../../src/data/senjata';
import { TANDA_JENIS, type Tanda } from '../../src/data/tanda';
import { WILAYAH, type NomorWilayah } from '../../src/data/wilayah';
import { Bot } from '../../src/klien/jaringan/bot';
import { Simulasi } from '../../src/klien/jaringan/simulasi';

/** Simulasi keseimbangan: pemain buatan membersihkan ruangan berpilar berisi monster satu wilayah. */

const TITIK = [[-9, -9], [9, -9], [0, -10], [-11, 1], [11, 0], [-4, -7], [5, -11], [-7, -11], [10, 9], [-10, 9]] as const;
const BATAS_DETIK = 300;
/** Sekitar dua derajat, jadi sebagian tembakan jauh meleset. */
const GALAT_BIDIK = 0.035;

function ruangan(wilayah: NomorWilayah, seed: number): Ruangan {
  const acak = buatAcak(seed);
  const jenis = (kelas: 'biasa' | 'elite') => ID_MONSTER.filter((id) => dataMonster(id).wilayah === wilayah && (dataMonster(id).kelas === 'elite') === (kelas === 'elite') && dataMonster(id).kelas !== 'bos');
  const biasa = jenis('biasa');
  const pilihan: IdMonster[] = [...jenis('elite').slice(0, 1), ...Array.from({ length: 9 }, (_, i) => biasa[i % biasa.length]!)];
  const penghuni: Penghuni[] = pilihan.map((j, i) => {
    const [x, z] = TITIK[i]!;
    return { jenis: j, bagian: 0, patroli: [{ x: x + acak() * 2 - 1, z: z + acak() * 2 - 1 }] };
  });
  return { ...RUANGAN_UJI, seed, wilayah, penghuni };
}

export interface HasilUkur {
  /** Detik sampai ruangan kosong. */
  lama: number;
  jatuh: number;
  /** Nyawa seluruh tim yang hilang. */
  luka: number;
  /** Damage setiap pemain. */
  damage: number[];
}

export const alat = (id: IdSenjata, wilayah: NomorWilayah, tanda: Tanda = TANDA_JENIS[dataSenjata(id).jenis][0]!): Senjata => ({
  n: 1, id, level: WILAYAH[wilayah].levelSenjata, rarity: 1, stat: [], tanda: dataSenjata(id).tandaTetap ?? tanda,
});

const ZIRAH = ID_ARMOR.find((id) => !dataArmor(id).untuk && !dataArmor(id).tandaTetap)!;
/** Armor yang sama untuk semua, hanya tandanya yang berbeda. */
export const zirah = (wilayah: NomorWilayah, tanda: Tanda): NonNullable<Bawaan['armor']> => {
  const a = { n: 2, id: ZIRAH, level: WILAYAH[wilayah].levelSenjata, rarity: 0 as const, tanda, sisa: 0 };
  return { ...a, sisa: durabilityMaks(a) };
};

export function ukur(tim: readonly Partial<Bawaan>[], wilayah: NomorWilayah, seed: number, atur?: (sim: Simulasi) => void): HasilUkur {
  const r = ruangan(wilayah, seed);
  const sim = new Simulasi(r, new Fisika(r));
  tim.forEach((b, i) => {
    sim.tambah(i + 1, { x: -2 + i * 1.3, y: 0, z: 11.5 });
    sim.aturBawaan(i + 1, { ...bawaanKosong(`P${i + 1}`), ...structuredClone(b) });
  });
  // Ruangan ini di luar ekspedisi, jadi bantuan solonya dinyalakan di sini.
  Object.defineProperty(sim, 'sendirian', { value: tim.length === 1 });
  atur?.(sim);
  sim.hitungSemua();
  const bot = tim.map((_, i) => new Bot(sim, i + 1, buatAcak(seed * 31 + i), GALAT_BIDIK));
  const hasil: HasilUkur = { lama: BATAS_DETIK, jatuh: 0, luka: 0, damage: tim.map(() => 0) };
  for (let t = 0; t < 20 * BATAS_DETIK; t++) {
    for (let k = 0; k < (t % 2 ? 1 : 2); k++) for (const b of bot) sim.terima(b.id, [b.masukan()]);
    // Penghuni yang bersembunyi atau berpatroli jauh didatangkan, karena pemain buatan tidak menyisir ruangan ini.
    if (t % 100 === 99) {
      for (const m of sim.monster.values()) {
        if (t > 20 * 30) m.menyamar = false;
        if (!m.sadar) m.datangi(sim.berdiri[0]?.gerak ?? { x: 0, z: 8 });
      }
    }
    sim.langkah();
    for (const k of sim.ambilKejadian()) {
      if (k.j === 'jatuh') hasil.jatuh++;
      if (k.j === 'luka') hasil.luka += k.jumlah;
      if (k.j === 'kena' && k.oleh) hasil.damage[k.oleh - 1]! += k.jumlah;
    }
    if (!sim.monster.size) {
      hasil.lama = t / 20;
      break;
    }
  }
  return hasil;
}
