import { ID_ARMOR, type IdArmor } from '../data/armor';
import { BAHAN, type Bahan, type Hasil } from '../data/bahan';
import { dataBekal, ID_BEKAL, SLOT_BEKAL, type IdBekal } from '../data/bekal';
import { ID_KOSTUM, type IdKostum } from '../data/hadiah';
import { KUTUKAN } from '../data/kutukan';
import { KARAKTER } from '../data/karakter';
import {
  ANGKA_UPGRADE, BANGUNAN, BATAS_ALTAR, BIAYA_TINGKAT, HIASAN_HADIAH, ID_BANGUNAN, ID_UPGRADE, IKAN_JADI_MAKANAN, KAPASITAS, LEVEL_ARSIP, MAKAN_BERSAMA, MODAL_AWAL,
  PRODUKSI, SERPIHAN_PER_JANTUNG, SIMPAN, TINGKAT_MAKS, UPGRADE, UPGRADE_ARSIP, type IdBangunan, type IdHiasan, type IdUpgrade,
} from '../data/markas';
import { ID_SENJATA, type IdSenjata, type Rarity } from '../data/senjata';
import type { NomorWilayah } from '../data/wilayah';
import type { Lanjutan } from './lanjutan';
import { bersihkanNama } from './teks';

/** Dinaikkan kalau bentuk simpanan berubah. Simpanan lama diubah oleh `naikkanBentuk`. */
export const BENTUK_SIMPANAN = 4;

export const ID_CERITA = ['pembukaan', 'wilayah1', 'wilayah2', 'wilayah3', 'wilayah4', 'wilayah5'] as const;
export type IdCerita = (typeof ID_CERITA)[number];

export type IdPerlengkapan = IdSenjata | IdArmor;
export interface CatatanArsip {
  level: number;
  rarity: Rarity;
  /** Berapa kali dipakai masuk dungeon. */
  dipakai: number;
}

export interface DataAnggota {
  xp: number;
  kostum: IdKostum | null;
}

/** Yang diselamatkan kalau room terputus sebelum tim pulang. Ditulis saat berangkat dan setiap dungeon selesai. */
export interface Perjalanan {
  hasil: Hasil;
  xp: number;
  jiwa: number;
  anggota: string[];
  /** Bekal yang masih dibawa. */
  bekal: IdBekal[];
}

/** Data tim yang tersimpan di server, selain potongan bangunannya. */
export interface Markas {
  bentuk: number;
  bahan: Record<Bahan, number>;
  jiwa: number;
  ikan: number;
  bekal: Partial<Record<IdBekal, number>>;
  /** Tingkat setiap bangunan, atau nol kalau belum berdiri. */
  bangunan: Record<IdBangunan, number>;
  arsip: Partial<Record<IdPerlengkapan, CatatanArsip>>;
  upgrade: Record<IdUpgrade, number>;
  /** Wilayah terjauh yang sudah terbuka. */
  wilayah: NomorWilayah;
  /** Wilayah terakhir yang bosnya sudah dikalahkan. */
  tamat: number;
  ekspedisi: number;
  /** Tambahan nyawa dari makan bersama untuk ekspedisi berikutnya. */
  makan: number;
  hiasan: IdHiasan[];
  kostum: IdKostum[];
  anggota: Record<string, DataAnggota>;
  perjalanan: Perjalanan | null;
  /** Ekspedisi yang bisa diteruskan. Isinya diperiksa terpisah oleh `bacaLanjutan`, supaya yang rusak tidak menggagalkan simpanan markas. */
  lanjutan: Lanjutan | null;
  /** Cutscene yang sudah ditonton tim. */
  cerita: IdCerita[];
}

const nol = <K extends string>(kunci: readonly K[]) => Object.fromEntries(kunci.map((k) => [k, 0])) as Record<K, number>;

export function markasBaru(): Markas {
  return {
    bentuk: BENTUK_SIMPANAN,
    bahan: { ...nol(BAHAN), ...MODAL_AWAL.bahan },
    jiwa: 0,
    ikan: 0,
    bekal: { ...MODAL_AWAL.bekal },
    bangunan: Object.fromEntries(ID_BANGUNAN.map((b) => [b, BANGUNAN[b].awal ? 1 : 0])) as Record<IdBangunan, number>,
    arsip: {},
    upgrade: nol(ID_UPGRADE),
    wilayah: 1,
    tamat: 0,
    ekspedisi: 0,
    makan: 0,
    hiasan: [],
    kostum: [],
    anggota: {},
    perjalanan: null,
    lanjutan: null,
    cerita: [],
  };
}

export const kapasitas = (m: Markas): number => KAPASITAS[m.bangunan.gudang as 0 | 1 | 2 | 3];

const daftarHasil = (h: Hasil) => BAHAN.filter((b) => h[b]).map((b) => [b, h[b]!] as const);

/** Jantung Bos yang bisa dipakai. Lima Serpihan Jantung bernilai satu Jantung Bos. */
const milik = (m: Markas, b: Bahan): number => (b === 'jantung' ? m.bahan.jantung + Math.floor(m.bahan.serpihan / SERPIHAN_PER_JANTUNG) : m.bahan[b]);

export const cukup = (m: Markas, biaya: Hasil, kali = 1): boolean => daftarHasil(biaya).every(([b, n]) => milik(m, b) >= n * kali);

export function bayar(m: Markas, biaya: Hasil, kali = 1): boolean {
  if (!cukup(m, biaya, kali)) return false;
  for (const [b, n] of daftarHasil(biaya)) {
    let sisa = n * kali;
    const dipakai = Math.min(sisa, m.bahan[b]);
    m.bahan[b] -= dipakai;
    sisa -= dipakai;
    if (sisa && b === 'jantung') m.bahan.serpihan -= sisa * SERPIHAN_PER_JANTUNG;
  }
  return true;
}

/** Menyimpan bahan sampai batas gudang. Mengembalikan yang benar-benar masuk. */
export function simpanBahan(m: Markas, hasil: Hasil): Hasil {
  const masuk: Hasil = {};
  const batas = kapasitas(m);
  for (const [b, n] of daftarHasil(hasil)) {
    const jadi = Math.max(0, Math.min(n, batas - m.bahan[b]));
    m.bahan[b] += jadi;
    if (jadi) masuk[b] = jadi;
  }
  return masuk;
}

// Level dan XP

/** XP untuk naik dari `level` ke level berikutnya. */
export const xpNaik = (level: number): number => KARAKTER.xpAwal + KARAKTER.xpTambah * (level - 1);

export function levelDariXp(xp: number): { level: number; sisa: number; butuh: number } {
  let level = 1;
  let sisa = xp;
  while (level < KARAKTER.levelMaks && sisa >= xpNaik(level)) sisa -= xpNaik(level++);
  return { level, sisa: level >= KARAKTER.levelMaks ? 0 : sisa, butuh: level >= KARAKTER.levelMaks ? 0 : xpNaik(level) };
}

export const levelAnggota = (m: Markas | null, nama: string | undefined): number => levelDariXp((nama && m?.anggota[nama]?.xp) || 0).level;

/** Mendaftarkan nama yang baru pertama kali masuk. Nama terlama yang belum punya XP diganti kalau daftarnya penuh. */
export function daftarkan(m: Markas, nama: string): boolean {
  if (!nama || m.anggota[nama]) return false;
  const semua = Object.keys(m.anggota);
  if (semua.length >= SIMPAN.maksAnggota) {
    const buang = [...semua].sort((a, b) => m.anggota[a]!.xp - m.anggota[b]!.xp)[0]!;
    delete m.anggota[buang];
  }
  m.anggota[nama] = { xp: 0, kostum: null };
  return true;
}

// Bangunan

export function biayaTingkat(id: IdBangunan, tingkat: number): Hasil {
  const dasar: Hasil = BANGUNAN[id].biaya;
  if (tingkat === 1) return dasar;
  const { kali, bijih } = BIAYA_TINGKAT[tingkat as 2 | 3];
  return { ...Object.fromEntries(daftarHasil(dasar).map(([b, n]) => [b, n * kali])), bijih };
}

export function naikkanTingkat(m: Markas, id: IdBangunan): boolean {
  const kini = m.bangunan[id];
  if (kini < 1 || kini >= TINGKAT_MAKS || !bayar(m, biayaTingkat(id, kini + 1))) return false;
  m.bangunan[id]++;
  return true;
}

// Bekal, makanan, dan upgrade permanen

export const bisaBuat = (m: Markas, id: IdBekal): boolean => m.bangunan[dataBekal(id).buat.di] >= dataBekal(id).buat.tingkat;

export function racik(m: Markas, id: IdBekal, banyak = 1): boolean {
  const punya = m.bekal[id] ?? 0;
  if (!Number.isInteger(banyak) || banyak < 1 || punya + banyak > SIMPAN.maksBekal || !bisaBuat(m, id) || !bayar(m, dataBekal(id).resep, banyak)) return false;
  m.bekal[id] = punya + banyak;
  return true;
}

export function masakIkan(m: Markas): boolean {
  if (m.ikan < 1 || m.bangunan.dapur < 1 || m.bahan.makanan + IKAN_JADI_MAKANAN > kapasitas(m)) return false;
  m.ikan--;
  m.bahan.makanan += IKAN_JADI_MAKANAN;
  return true;
}

export function makanBersama(m: Markas): boolean {
  const tambahan = MAKAN_BERSAMA.nyawa[m.bangunan.dapur]!;
  if (!tambahan || m.makan >= tambahan || !bayar(m, MAKAN_BERSAMA.biaya)) return false;
  m.makan = tambahan;
  return true;
}

export const hargaUpgrade = (id: IdUpgrade, tingkat: number): number => UPGRADE[id].harga * (UPGRADE[id].naik ? tingkat : 1);
export const batasUpgrade = (m: Markas, id: IdUpgrade): number => Math.min(UPGRADE[id].maks, BATAS_ALTAR[m.bangunan.altarJiwa as 0 | 1 | 2 | 3]);

export function beliUpgrade(m: Markas, id: IdUpgrade): boolean {
  const berikut = m.upgrade[id] + 1;
  const harga = hargaUpgrade(id, berikut);
  if (berikut > batasUpgrade(m, id) || m.jiwa < harga) return false;
  m.jiwa -= harga;
  m.upgrade[id] = berikut;
  return true;
}

export const slotBekal = (m: Markas | null): number => Math.min(SLOT_BEKAL.maks, SLOT_BEKAL.awal + (m?.upgrade.tasBesar ?? 0));

/** Bahan setelah upgrade Tangan Pengumpul. */
export function denganPengumpul(m: Markas | null, hasil: Hasil): Hasil {
  const kali = 1 + (m?.upgrade.tanganPengumpul ?? 0) * ANGKA_UPGRADE.bahan;
  return Object.fromEntries(daftarHasil(hasil).map(([b, n]) => [b, Math.round(n * kali)]));
}

// Arsip Perlengkapan

export const adalahIdArmor = (id: IdPerlengkapan): id is IdArmor => (ID_ARMOR as readonly string[]).includes(id);
export const ID_PERLENGKAPAN: readonly IdPerlengkapan[] = [...ID_SENJATA, ...ID_ARMOR];

export function catatPakai(m: Markas, id: IdPerlengkapan): void {
  const c = (m.arsip[id] ??= { level: 1, rarity: 0, dipakai: 0 });
  c.dipakai = Math.min(SIMPAN.maksDipakai, c.dipakai + 1);
}

export function biayaLevel(id: IdPerlengkapan, level: number): Hasil {
  const { bahan, kali } = adalahIdArmor(id) ? UPGRADE_ARSIP.armor : UPGRADE_ARSIP.senjata;
  return { [bahan]: kali * level, inti: UPGRADE_ARSIP.intiKali * level };
}

export const batasLevelArsip = (m: Markas): number => LEVEL_ARSIP[m.bangunan.arsip as 0 | 1 | 2 | 3];

export function naikLevel(m: Markas, id: IdPerlengkapan): boolean {
  const c = m.arsip[id];
  if (!c || c.level >= batasLevelArsip(m) || !bayar(m, biayaLevel(id, c.level))) return false;
  c.level++;
  return true;
}

export function naikRarity(m: Markas, id: IdPerlengkapan): boolean {
  const c = m.arsip[id];
  if (!c || c.rarity >= 3) return false;
  const berikut = UPGRADE_ARSIP.rarity[c.rarity + 1]!;
  if (c.level < berikut.level || !bayar(m, berikut.biaya)) return false;
  c.rarity++;
  return true;
}

export const sudahNaik = (c: CatatanArsip | undefined): boolean => !!c && (c.level > 1 || c.rarity > 0);

// Pulang dari ekspedisi

/** Memasukkan hasil ekspedisi. Produksi kebun dan kandang dihitung di sini, bukan menurut jam nyata. */
export function terimaPulang(m: Markas, { hasil, xp, jiwa, anggota, bekal }: Perjalanan): { masuk: Hasil; panen: Hasil } {
  const masuk = simpanBahan(m, hasil);
  m.jiwa = Math.min(SIMPAN.maksJiwa, m.jiwa + jiwa);
  terimaXp(m, xp, anggota);
  kembalikanBekal(m, bekal);
  m.perjalanan = null;
  m.lanjutan = null;
  // Ekspedisi yang terputus sebelum satu dungeon pun selesai tidak menghasilkan panen.
  return { masuk, panen: xp ? selesaiEkspedisi(m) : {} };
}

export function kembalikanBekal(m: Markas, bekal: readonly (IdBekal | null)[]): void {
  for (const id of bekal) if (id) m.bekal[id] = Math.min(SIMPAN.maksBekal, (m.bekal[id] ?? 0) + 1);
}

export function terimaXp(m: Markas, xp: number, anggota: readonly string[]): void {
  for (const nama of new Set(anggota)) {
    daftarkan(m, nama);
    const a = m.anggota[nama];
    if (a) a.xp = Math.min(SIMPAN.maksXp, a.xp + xp);
  }
}

export function selesaiEkspedisi(m: Markas): Hasil {
  m.ekspedisi++;
  const panen: Hasil = {};
  for (const b of ['kebun', 'kandang'] as const) {
    for (const [bahan, n] of daftarHasil(simpanBahan(m, PRODUKSI[b][m.bangunan[b]]!))) panen[bahan] = (panen[bahan] ?? 0) + n;
  }
  return panen;
}

// Pemeriksaan data dari luar

const bulat = (n: unknown, min: number, maks: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= maks;
const objek = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);
const daftarUnik = (d: unknown, boleh: readonly string[]): boolean => Array.isArray(d) && new Set(d).size === d.length && d.every((i) => boleh.includes(i as string));
const kunciPas = (o: Record<string, unknown>, boleh: readonly string[]): boolean => Object.keys(o).every((k) => boleh.includes(k));

function periksaHasil(o: unknown, maks: number): boolean {
  return objek(o) && kunciPas(o, BAHAN) && Object.values(o).every((n) => bulat(n, 0, maks));
}

const KUNCI_MARKAS = Object.keys(markasBaru());

/** Mengembalikan alasan penolakan, atau null kalau seluruh datanya wajar. */
export function periksaMarkas(data: unknown): string | null {
  if (!objek(data) || !kunciPas(data, KUNCI_MARKAS) || !KUNCI_MARKAS.every((k) => k in data)) return 'bentuk';
  const m = data as unknown as Markas;
  if (m.bentuk !== BENTUK_SIMPANAN) return 'bentuk';
  if (!objek(m.bangunan) || !kunciPas(m.bangunan, ID_BANGUNAN)) return 'bangunan';
  if (!ID_BANGUNAN.every((b) => bulat(m.bangunan[b], BANGUNAN[b].awal ? 1 : 0, TINGKAT_MAKS))) return 'bangunan';
  if (!periksaHasil(m.bahan, kapasitas(m)) || !BAHAN.every((b) => b in m.bahan)) return 'bahan';
  if (!bulat(m.jiwa, 0, SIMPAN.maksJiwa)) return 'jiwa';
  if (!bulat(m.ikan, 0, SIMPAN.maksBekal)) return 'ikan';
  if (!objek(m.bekal) || !kunciPas(m.bekal, ID_BEKAL) || !Object.values(m.bekal).every((n) => bulat(n, 0, SIMPAN.maksBekal))) return 'bekal';
  if (!objek(m.arsip) || !kunciPas(m.arsip, ID_PERLENGKAPAN)) return 'arsip';
  for (const c of Object.values(m.arsip)) {
    if (!objek(c) || !bulat(c.level, 1, batasLevelArsip(m)) || !bulat(c.rarity, 0, 3) || !bulat(c.dipakai, 0, SIMPAN.maksDipakai)) return 'arsip';
    if (c.level < UPGRADE_ARSIP.rarity[c.rarity]!.level) return 'arsip';
  }
  if (!objek(m.upgrade) || !kunciPas(m.upgrade, ID_UPGRADE) || !ID_UPGRADE.every((u) => bulat(m.upgrade[u], 0, batasUpgrade(m, u)))) return 'upgrade';
  if (!bulat(m.wilayah, 1, 5) || !bulat(m.tamat, 0, 5) || m.wilayah > m.tamat + 1) return 'wilayah';
  if (!bulat(m.ekspedisi, 0, SIMPAN.maksDipakai)) return 'ekspedisi';
  if (!MAKAN_BERSAMA.nyawa.slice(0, m.bangunan.dapur + 1).includes(m.makan)) return 'makan';
  if (!daftarUnik(m.hiasan, HIASAN_HADIAH) || !daftarUnik(m.kostum, ID_KOSTUM)) return 'hadiah';
  if (!daftarUnik(m.cerita, ID_CERITA)) return 'cerita';
  if (!objek(m.anggota) || Object.keys(m.anggota).length > SIMPAN.maksAnggota) return 'anggota';
  for (const [nama, a] of Object.entries(m.anggota)) {
    if (!nama || bersihkanNama(nama) !== nama || !objek(a) || !bulat(a.xp, 0, SIMPAN.maksXp) || (a.kostum !== null && !m.kostum.includes(a.kostum as IdKostum))) return 'anggota';
  }
  if (m.perjalanan !== null) {
    const p = m.perjalanan;
    if (!objek(p) || !periksaHasil(p.hasil, KAPASITAS[3]) || !bulat(p.xp, 0, SIMPAN.maksXp) || !bulat(p.jiwa, 0, SIMPAN.maksJiwa)) return 'perjalanan';
    if (!Array.isArray(p.bekal) || p.bekal.length > SIMPAN.maksBekal || !p.bekal.every((b) => ID_BEKAL.includes(b))) return 'perjalanan';
    if (!Array.isArray(p.anggota) || p.anggota.length > SIMPAN.maksAnggota || !p.anggota.every((n) => typeof n === 'string' && bersihkanNama(n) === n)) return 'perjalanan';
  }
  return null;
}

/** Mengubah simpanan dari bentuk lama. Bentuk 2 menambahkan bekal ke `perjalanan`, bentuk 3 menambahkan `cerita`, dan bentuk 4 menambahkan `lanjutan`. */
export function naikkanBentuk(data: unknown): unknown {
  if (!objek(data)) return data;
  let m = data;
  if (m.bentuk === 1) m = { ...m, bentuk: 2, perjalanan: objek(m.perjalanan) ? { ...m.perjalanan, bekal: [] } : null };
  if (m.bentuk === 2) m = { ...m, bentuk: 3, cerita: [] };
  if (m.bentuk === 3) m = { ...m, bentuk: 4, lanjutan: null };
  return m;
}

/** Tingkat Kutukan terbuka setelah Raja yang Dikubur kalah. */
export const bisaDikutuk = (m: Markas): boolean => m.tamat >= KUTUKAN.setelah;
