import { armorCocok, defArmor, durabilityMaks, kurangDariDef, teksEfekArmor } from '../../bersama/armor';
import { adalahArmor, type Armor, type Barang } from '../../bersama/perlengkapan';
import { dataArmor, KELAS_ARMOR } from '../../data/armor';
import { DATA_JENIS, RARITY, type JenisSenjata } from '../../data/senjata';
import { NAMA_TANDA } from '../../data/tanda';
import { ikonTanda } from './ikon';
import { angka, kartuSenjata } from './kartu-senjata';
import { el } from './unsur';

/** Syarat efek kedua, ditulis menurut senjata yang sedang dipegang. */
export function syaratArmor(a: Armor, jenis: JenisSenjata | null): string {
  const { untuk } = dataArmor(a.id);
  if (!untuk) return 'Aktif dengan semua senjata';
  const nama = DATA_JENIS[untuk].nama;
  return armorCocok(dataArmor(a.id), jenis) ? `Aktif karena kamu memegang ${nama}` : `Hanya aktif saat memegang ${nama}`;
}

export function kartuArmor(a: Armor, jenis: JenisSenjata | null, kaki: Node | null = null): HTMLElement {
  const data = dataArmor(a.id);
  const kelas = KELAS_ARMOR[data.kelas];
  const r = RARITY[a.rarity];
  const def = defArmor(a);
  return el('article', { class: 'kartu-senjata', style: `--rarity:${r.warna}` },
    el('h3', {}, data.nama),
    el('p', { class: 'rarity' }, `${r.nama}, level ${a.level}`),
    el('p', { class: 'redup' }, `Armor ${kelas.nama.toLowerCase()}`),
    el('dl', { class: 'angka' },
      el('dt', {}, 'DEF'), el('dd', {}, angka(def)),
      el('dt', {}, 'Damage diterima'), el('dd', {}, `−${angka(kurangDariDef(def) * 100, 0)}%`),
      el('dt', {}, 'Durability'), el('dd', {}, `${a.sisa}/${durabilityMaks(a)}`),
      ...(kelas.kecepatan ? [el('dt', {}, 'Gerak'), el('dd', {}, `−${angka(-kelas.kecepatan * 100, 0)}%`)] : []),
    ),
    el('p', { class: `khas ${armorCocok(data, jenis) ? '' : 'mati'}` }, teksEfekArmor(a.id, a.rarity)),
    el('p', { class: 'redup kecil' }, syaratArmor(a, jenis)),
    el('p', { class: 'baris-tanda' }, ikonTanda(a.tanda), `Tanda ${NAMA_TANDA[a.tanda]}`),
    kaki,
  );
}

export const kartuBarang = (b: Barang, jenis: JenisSenjata | null, kaki: Node | null = null): HTMLElement =>
  adalahArmor(b) ? kartuArmor(b, jenis, kaki) : kartuSenjata(b, kaki);
