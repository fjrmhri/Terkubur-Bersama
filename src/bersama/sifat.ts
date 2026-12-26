import { CRITICAL, KARAKTER } from '../data/karakter';
import { DATA_JENIS, dataSenjata, type JenisSenjata, type JenisStat, type Khas } from '../data/senjata';
import type { Bawaan } from './perlengkapan';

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
  critical: number;
  buffElite: number;
  nyawaBunuh: number;
  khas: Khas;
}

export function hitungSifat(b: Bawaan): Sifat {
  const s = b.senjata;
  const jenis = s ? dataSenjata(s.id).jenis : null;
  const stat = (j: JenisStat) => s?.stat.filter((t) => t.jenis === j).reduce((n, t) => n + t.nilai, 0) ?? 0;
  return {
    jenis,
    kecepatan: (jenis && DATA_JENIS[jenis].kecepatanGerak) || 1,
    staminaMaks: KARAKTER.stamina,
    pulihStamina: 1,
    biayaSerang: 1 - stat('stamina'),
    biayaTahan: 1,
    biayaGerak: 1,
    cooldown: 1 - stat('cooldown'),
    nyawaMaks: KARAKTER.nyawa,
    buffDamage: stat('damage'),
    critical: CRITICAL.peluang + stat('critical'),
    buffElite: stat('elite'),
    nyawaBunuh: stat('bunuh'),
    khas: s ? dataSenjata(s.id).khas : {},
  };
}

export const SIFAT_BAWAAN: Sifat = hitungSifat({ senjata: null });
