import { armorCocok, defArmor, durabilityMaks, kurangDariDef, teksEfekArmor } from '../../bersama/armor';
import { adalahArmor, type Armor, type Barang } from '../../bersama/perlengkapan';
import { dataArmor, KELAS_ARMOR } from '../../data/armor';
import { DATA_JENIS, RARITY, type JenisSenjata } from '../../data/senjata';
import { angka, daftarAngka, kartuSenjata, uraianTanda } from './kartu-senjata';
import { barisMutu, kalimat, uraian } from './uraian';
import { el } from './unsur';

/** Syarat efek kedua, ditulis menurut senjata yang sedang dipegang. */
export function syaratArmor(a: Armor, jenis: JenisSenjata | null): string {
  const { untuk } = dataArmor(a.id);
  if (!untuk) return 'Aktif dengan semua senjata';
  const nama = DATA_JENIS[untuk].nama;
  return armorCocok(dataArmor(a.id), jenis) ? `Aktif karena kamu memegang ${nama}` : `Hanya aktif saat memegang ${nama}`;
}

export function angkaArmor(a: Armor): [string, string][] {
  const def = defArmor(a);
  return [['DEF', angka(def)], ['Damage yang diterima', `−${angka(kurangDariDef(def) * 100, 0)}%`]];
}

export function kartuArmor(a: Armor, jenis: JenisSenjata | null, kaki: Node | null = null): HTMLElement {
  const data = dataArmor(a.id);
  const kelas = KELAS_ARMOR[data.kelas];
  const r = RARITY[a.rarity];
  return el('article', { class: 'kartu-senjata', style: `--rarity:${r.warna}` },
    el('h3', {}, data.nama),
    barisMutu(a.rarity, a.level, `Armor ${kelas.nama}`),
    daftarAngka([...angkaArmor(a), ['Durability', `${a.sisa}/${durabilityMaks(a)}`], ...(kelas.kecepatan ? [['Kecepatan gerak', `−${angka(-kelas.kecepatan * 100, 0)}%`] as const] : [])]),
    uraian('Efek khas', el('p', { class: armorCocok(data, jenis) ? '' : 'mati' }, kalimat(teksEfekArmor(a.id, a.rarity))), el('p', { class: 'redup' }, kalimat(syaratArmor(a, jenis)))),
    uraianTanda(a.tanda),
    kaki,
  );
}

export const kartuBarang = (b: Barang, jenis: JenisSenjata | null, kaki: Node | null = null): HTMLElement =>
  adalahArmor(b) ? kartuArmor(b, jenis, kaki) : kartuSenjata(b, kaki);
