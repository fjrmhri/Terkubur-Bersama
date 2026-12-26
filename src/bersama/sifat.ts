import { dataKartu, type IdKartu } from '../data/kartu';
import { CRITICAL, KARAKTER } from '../data/karakter';
import { DATA_JENIS, dataSenjata, type JenisSenjata, type JenisStat, type Khas } from '../data/senjata';
import type { Ubahan } from '../data/ubahan';
import { gabungKurang } from './damage';
import { bawaanKosong, type Bawaan, type KeadaanTim } from './perlengkapan';

/** Sifat yang memengaruhi gerak dan stamina. Dihitung sama di host dan di pemain. */
export interface SifatTubuh {
  jenis: JenisSenjata | null;
  kecepatan: number;
  staminaMaks: number;
  pulihStamina: number;
  biayaSerang: number;
  biayaTahan: number;
  biayaGerak: number;
  cooldown: number;
}

/** Semua angka turunan dari perlengkapan seorang pemain. */
export interface Sifat extends SifatTubuh {
  nyawaMaks: number;
  buffDamage: number;
  buffSerang: number;
  buffJurus: number;
  critical: number;
  buffElite: number;
  buffLemah: number;
  buffBelakang: number;
  /** Pengurang damage yang diterima, sudah dibatasi. */
  kurang: number;
  nyawaBunuh: number;
  nyawaMusuhMati: number;
  nyawaPerDetik: number;
  bayarJurus: number;
  sembuhBeri: number;
  sembuhTerima: number;
  langkah: number;
  suara: number;
  pandang: number;
  durasiIrama: number;
  lambatTahan: number;
  khas: Khas;
}

const jumlah = (daftar: readonly Ubahan[], kunci: keyof Ubahan) => daftar.reduce((n, u) => n + (u[kunci] ?? 0), 0);

/** Kartu senjata hanya aktif saat memegang senjata yang disebutnya. */
export function kartuAktif(id: IdKartu, jenis: JenisSenjata | null): boolean {
  const { senjata } = dataKartu(id);
  return !senjata || (!!jenis && senjata.includes(jenis));
}

export function hitungSifat(b: Bawaan, kartuTim: readonly IdKartu[] = [], lain: readonly Ubahan[] = []): Sifat {
  const s = b.senjata;
  const jenis = s ? dataSenjata(s.id).jenis : null;
  const stat = (j: JenisStat) => s?.stat.filter((t) => t.jenis === j).reduce((n, t) => n + t.nilai, 0) ?? 0;
  const ubah: Ubahan[] = [...[...b.kartu, ...kartuTim].filter((k) => kartuAktif(k, jenis)).map((k) => dataKartu(k).ubah), ...lain];
  const n = (kunci: keyof Ubahan) => jumlah(ubah, kunci);
  return {
    jenis,
    kecepatan: ((jenis && DATA_JENIS[jenis].kecepatanGerak) || 1) * (1 + n('kecepatan')),
    staminaMaks: Math.round(KARAKTER.stamina * (1 + n('stamina'))),
    pulihStamina: 1 + n('pulihStamina'),
    biayaSerang: 1 - stat('stamina'),
    biayaTahan: 1,
    biayaGerak: 1,
    cooldown: 1 - stat('cooldown') + n('cooldown'),
    nyawaMaks: Math.round(KARAKTER.nyawa * (1 + n('nyawaMaks'))),
    buffDamage: stat('damage') + n('damage'),
    buffSerang: n('damageSerang'),
    buffJurus: n('damageJurus'),
    critical: CRITICAL.peluang + stat('critical') + n('critical'),
    buffElite: stat('elite') + n('damageElite'),
    buffLemah: n('titikLemah'),
    buffBelakang: n('belakang'),
    kurang: gabungKurang(...ubah.map((u) => u.kurang ?? 0)),
    nyawaBunuh: stat('bunuh'),
    nyawaMusuhMati: n('nyawaMusuhMati'),
    nyawaPerDetik: n('nyawaPerDetik'),
    bayarJurus: n('bayarJurus'),
    sembuhBeri: 1 + n('sembuhBeri'),
    sembuhTerima: 1 + n('sembuhTerima'),
    langkah: 1 + n('langkah'),
    suara: 1 + n('suara'),
    pandang: 1 + n('pandang'),
    durasiIrama: 1 + n('durasiIrama'),
    lambatTahan: n('lambatTahan'),
    khas: s ? dataSenjata(s.id).khas : {},
  };
}

/** Kartu tim yang masih berlaku di lapis ini. */
export const kartuTimAktif = (tim: KeadaanTim): IdKartu[] => tim.ekspedisi?.kartuTim.filter((k) => k.sampai >= tim.ekspedisi!.lapis).map((k) => k.id) ?? [];

export function sifatPemain(tim: KeadaanTim, id: number): Sifat {
  return hitungSifat(tim.pemain[id] ?? bawaanKosong(), kartuTimAktif(tim));
}

export const SIFAT_BAWAAN: Sifat = hitungSifat(bawaanKosong());
