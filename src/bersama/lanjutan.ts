import { ID_ANOMALI } from '../data/anomali';
import { ID_ARMOR } from '../data/armor';
import { BAHAN, type Hasil } from '../data/bahan';
import { ID_BEKAL, SLOT_BEKAL } from '../data/bekal';
import { ID_GABUNGAN } from '../data/gabungan';
import { ID_KARTU } from '../data/kartu';
import { TINGKAT_KUTUKAN, type TingkatKutukan } from '../data/kutukan';
import { SIMPAN } from '../data/markas';
import { ID_SENJATA, JENIS_STAT, type Rarity } from '../data/senjata';
import { TANDA } from '../data/tanda';
import { TINGKAH } from '../data/tingkah';
import type { NomorWilayah } from '../data/wilayah';
import { adalahArmor, bawaanKosong, ekspedisiBaru, type Barang, type Bawaan, type KeadaanEkspedisi } from './perlengkapan';
import { bersihkanNama } from './teks';

/** Ekspedisi yang ditinggalkan, supaya bisa diteruskan di lain hari. Ditulis di setiap dungeon. */
export interface Lanjutan {
  /** Dungeon ini sudah bersih, jadi diteruskan dari pemilihan kartu. */
  selesai: boolean;
  /** Tanpa pilihan yang sedang berjalan dan tanpa daftar yang terputus. */
  ekspedisi: KeadaanEkspedisi;
  /** Semua yang berangkat, dengan nomor lamanya karena kartu tim menunjuk ke sana. */
  pemain: { id: number; nyawa: number | null; bawaan: Bawaan }[];
  /** Yang masih ada di meja Ruang Persenjataan. */
  meja: Barang[];
  nomorBarang: number;
}

/** Hantu tidak bisa meneruskan sendirian. Teman yang baru ikut dianggap hidup. */
export const bisaDiteruskan = ({ pemain }: Lanjutan, hadir: readonly string[]): boolean => hadir.some((nama) => !pemain.find((p) => p.bawaan.nama === nama)?.bawaan.hantu);

/** Bagian ekspedisi yang ikut disimpan. Pilihan kartu dan suara dimulai lagi saat dilanjutkan. */
export function ringkasEkspedisi(e: KeadaanEkspedisi): KeadaanEkspedisi {
  const { wilayah, seed, ulang, kutukan, lapis, jalur, hasil, xp, jiwa, anomali, berkatBulan, gabungan, kartuTim, makan, lempar, bangkit, tingkah } = e;
  return structuredClone(ekspedisiBaru(wilayah, seed, { ulang, kutukan, lapis, jalur, hasil, xp, jiwa, anomali, berkatBulan, gabungan, kartuTim, makan, lempar, bangkit, tingkah }));
}

type Isi = Record<string, unknown>;
const objek = (o: unknown): o is Isi => typeof o === 'object' && o !== null && !Array.isArray(o);
const bulat = (n: unknown, min: number, maks: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= maks;
const angka = (n: unknown, min: number, maks: number): n is number => typeof n === 'number' && n >= min && n <= maks;
const nama = (n: unknown): n is string => typeof n === 'string' && bersihkanNama(n) === n;
const daftar = <T>(d: unknown, maks: number, baca: (i: unknown) => T | null): T[] | null => {
  if (!Array.isArray(d) || d.length > maks) return null;
  const hasil = d.map(baca);
  return hasil.every((i) => i !== null) ? hasil : null;
};
const satuDari = <T extends string>(boleh: readonly T[]) => (i: unknown): T | null => (boleh.includes(i as T) ? (i as T) : null);

const { batas: BATAS } = SIMPAN;

function bacaBarang(o: unknown): Barang | null {
  if (!objek(o) || !bulat(o.n, 0, SIMPAN.maksDipakai) || !bulat(o.level, 1, BATAS.level) || !bulat(o.rarity, 0, 3)) return null;
  const tanda = satuDari(TANDA)(o.tanda);
  if (!tanda) return null;
  const umum = { n: o.n, level: o.level, rarity: o.rarity as Rarity, tanda };
  const armor = satuDari(ID_ARMOR)(o.id);
  if (armor) return angka(o.sisa, 0, BATAS.durability) ? { ...umum, id: armor, sisa: o.sisa } : null;
  const senjata = satuDari(ID_SENJATA)(o.id);
  const stat = daftar(o.stat, BATAS.stat, (s) => {
    const jenis = objek(s) && satuDari(JENIS_STAT)(s.jenis);
    return jenis && angka((s as Isi).nilai, -BATAS.nilaiStat, BATAS.nilaiStat) ? { jenis, nilai: (s as Isi).nilai as number } : null;
  });
  return senjata && stat ? { ...umum, id: senjata, stat } : null;
}

function bacaBawaan(o: unknown): Bawaan | null {
  if (!objek(o) || !nama(o.nama)) return null;
  const senjata = o.senjata === null ? null : bacaBarang(o.senjata);
  const armor = o.armor === null ? null : bacaBarang(o.armor);
  const kartu = daftar(o.kartu, BATAS.kartu, satuDari(ID_KARTU));
  const bekal = daftar(o.bekal, SLOT_BEKAL.maks, (b) => (b === null ? { b: null } : satuDari(ID_BEKAL)(b) && { b: satuDari(ID_BEKAL)(b) }));
  const penangkal = daftar(o.penangkal, SLOT_BEKAL.maks, satuDari(ID_BEKAL));
  const pilihTanda = o.pilihTanda === null ? null : satuDari(TANDA)(o.pilihTanda);
  if ((o.senjata !== null && (!senjata || adalahArmor(senjata))) || (o.armor !== null && (!armor || !adalahArmor(armor)))) return null;
  if (!kartu || !bekal || !penangkal || (o.pilihTanda !== null && !pilihTanda) || !angka(o.lelah, 0, BATAS.lelah)) return null;
  return {
    ...bawaanKosong(o.nama), senjata: senjata as Bawaan['senjata'], armor: armor as Bawaan['armor'], kartu, pilihTanda, bekal: bekal.map((b) => b.b), penangkal, hantu: o.hantu === true, lelah: o.lelah,
  };
}

function bacaHasil(o: unknown): Hasil | null {
  if (!objek(o) || !Object.entries(o).every(([b, n]) => (BAHAN as readonly string[]).includes(b) && bulat(n, 0, SIMPAN.maksDipakai))) return null;
  return { ...o } as Hasil;
}

function bacaTingkah(o: unknown): KeadaanEkspedisi['tingkah'] | null {
  if (!objek(o) || Object.keys(o).length > SIMPAN.maksAnggota) return null;
  const wajar = Object.entries(o).every(([n, isi]) => nama(n) && objek(isi) && Object.entries(isi).every(([t, j]) => (TINGKAH as readonly string[]).includes(t) && angka(j, 0, SIMPAN.maksXp)));
  return wajar ? (structuredClone(o) as KeadaanEkspedisi['tingkah']) : null;
}

function bacaEkspedisi(o: unknown): KeadaanEkspedisi | null {
  if (!objek(o) || !bulat(o.wilayah, 1, 5) || !bulat(o.seed, 0, 2 ** 32) || !bulat(o.lapis, 1, BATAS.lapis) || !TINGKAT_KUTUKAN.includes(o.kutukan as TingkatKutukan)) return null;
  const jalur = daftar(o.jalur, BATAS.lapis, (n) => (bulat(n, 0, BATAS.lapis) ? n : null));
  const hasil = bacaHasil(o.hasil);
  const anomali = daftar(o.anomali, ID_ANOMALI.length, satuDari(ID_ANOMALI));
  const gabungan = daftar(o.gabungan, ID_GABUNGAN.length, satuDari(ID_GABUNGAN));
  const kartuTim = daftar(o.kartuTim, BATAS.kartu, (k) => {
    const id = objek(k) && satuDari(ID_KARTU)(k.id);
    return id && bulat((k as Isi).sampai, 0, SIMPAN.maksDipakai) && bulat((k as Isi).oleh, -SIMPAN.maksDipakai, SIMPAN.maksDipakai) ? { id, sampai: (k as Isi).sampai as number, oleh: (k as Isi).oleh as number } : null;
  });
  const tingkah = bacaTingkah(o.tingkah);
  if (!jalur || jalur.length !== o.lapis || !hasil || !anomali || !gabungan || !kartuTim || !tingkah) return null;
  if (!bulat(o.xp, 0, SIMPAN.maksXp) || !bulat(o.jiwa, 0, SIMPAN.maksJiwa) || !angka(o.makan, 0, 1) || !bulat(o.lempar, 0, BATAS.sisa) || !bulat(o.bangkit, 0, BATAS.sisa)) return null;
  return ekspedisiBaru(o.wilayah as NomorWilayah, o.seed, {
    ulang: o.ulang === true, kutukan: o.kutukan as TingkatKutukan, lapis: o.lapis, jalur, hasil, xp: o.xp, jiwa: o.jiwa, anomali, berkatBulan: o.berkatBulan === true, gabungan, kartuTim, makan: o.makan, lempar: o.lempar, bangkit: o.bangkit, tingkah,
  });
}

/**
 * Membaca data dari luar. Yang tidak wajar menjadi null, sehingga hanya ekspedisinya yang tidak bisa diteruskan.
 * Markasnya tetap tersimpan, dan hasil dungeon yang sudah selesai tetap masuk gudang.
 */
export function bacaLanjutan(data: unknown): Lanjutan | null {
  if (!objek(data) || !bulat(data.nomorBarang, 0, SIMPAN.maksDipakai)) return null;
  const ekspedisi = bacaEkspedisi(data.ekspedisi);
  const meja = daftar(data.meja, BATAS.meja, bacaBarang);
  const pemain = daftar(data.pemain, BATAS.pemain, (p) => {
    const bawaan = objek(p) && bacaBawaan(p.bawaan);
    const { id, nyawa } = (p ?? {}) as Isi;
    return bawaan && bulat(id, -SIMPAN.maksDipakai, SIMPAN.maksDipakai) && (nyawa === null || angka(nyawa, 0, SIMPAN.maksXp)) ? { id, nyawa, bawaan } : null;
  });
  return ekspedisi && meja && pemain?.length ? { selesai: data.selesai === true, ekspedisi, pemain, meja, nomorBarang: data.nomorBarang } : null;
}
