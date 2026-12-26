import { STAMINA, TAHAN } from '../data/karakter';
import { BUSUR, DATA_JENIS, URUTAN } from '../data/senjata';
import type { Masukan } from './gerak';
import type { SifatTubuh } from './sifat';

/** Stamina, jeda serangan, dan jurus. Bagian dari keadaan gerak karena ikut diprediksi pemain. */
export interface KeadaanTubuh {
  stamina: number;
  jedaStamina: number;
  jedaSerang: number;
  jedaJurus: number;
  /** Lama tali busur sudah ditarik. */
  tarik: number;
  kombo: number;
  sisaKombo: number;
  /** Sisa ancang-ancang jurus sebelum efeknya keluar. */
  sisaAncang: number;
  sisaTangkis: number;
  menahan: boolean;
  /** Stamina pernah habis dan belum cukup pulih untuk berlari. */
  lelah: boolean;
  /** Tombol serang dan jurus di langkah sebelumnya. */
  serangLalu: boolean;
  jurusLalu: boolean;
}

export type Aksi = { j: 'serang'; kombo: number; kuat: number } | { j: 'jurus'; irama: number };

export function tubuhAwal(stamina = 100): KeadaanTubuh {
  return {
    stamina,
    jedaStamina: 0,
    jedaSerang: 0,
    jedaJurus: 0,
    tarik: 0,
    kombo: 0,
    sisaKombo: 0,
    sisaAncang: 0,
    sisaTangkis: 0,
    menahan: false,
    lelah: false,
    serangLalu: false,
    jurusLalu: false,
  };
}

export function pakaiStamina(k: KeadaanTubuh, banyak: number): void {
  k.stamina = Math.max(0, k.stamina - banyak);
  k.jedaStamina = STAMINA.jedaPulih;
  if (k.stamina <= 0) k.lelah = true;
}

export const bolehLari = (m: Masukan, k: KeadaanTubuh) => m.lari && m.maju > 0 && !k.lelah && !k.menahan && k.sisaAncang <= 0 && k.tarik <= 0;

interface GerakTubuh {
  hindar: boolean;
  lari: boolean;
  pengali: number;
}

/** Mengubah `k` langsung, lalu melaporkan gerak yang diizinkan stamina. */
export function langkahTubuh(
  k: KeadaanTubuh & { jedaHindar: number; sisaHindar: number; sisaDorong: number; menapak: boolean; jongkok: boolean },
  m: Masukan,
  dt: number,
  s: SifatTubuh,
  bergerak: boolean,
  aksi: Aksi[],
): GerakTubuh {
  for (const j of ['jedaStamina', 'jedaSerang', 'jedaJurus', 'sisaKombo', 'sisaTangkis'] as const) k[j] = Math.max(0, k[j] - dt);
  const bebas = s.kecepatan > 0;
  const terlempar = k.sisaDorong > 0;
  const hindar = m.hindar && bebas && k.jedaHindar <= 0 && k.menapak && !terlempar && k.stamina >= STAMINA.hindar * s.biayaGerak;
  if (hindar) {
    pakaiStamina(k, STAMINA.hindar * s.biayaGerak);
    k.sisaAncang = 0;
    k.tarik = 0;
  }
  const sibuk = hindar || k.sisaHindar > 0 || terlempar;
  const data = s.jenis && DATA_JENIS[s.jenis];

  if (data && k.sisaAncang > 0) {
    k.sisaAncang = Math.max(0, k.sisaAncang - dt);
    if (k.sisaAncang <= 0) {
      k.jedaJurus = data.jurus.cooldown * s.cooldown;
      aksi.push({ j: 'jurus', irama: m.irama });
    }
  } else if (data && m.jurus && !k.jurusLalu && k.jedaJurus <= 0 && !sibuk) {
    k.tarik = 0;
    if (s.jenis === 'pedang') {
      k.sisaTangkis = data.jurus.lama;
      k.jedaJurus = data.jurus.cooldown * s.cooldown;
      aksi.push({ j: 'jurus', irama: 0 });
    } else k.sisaAncang = data.jurus.lama;
  }
  k.jurusLalu = m.jurus;

  k.menahan = !!data && s.jenis !== 'busur' && m.tahan && !k.lelah && !sibuk && k.sisaAncang <= 0;

  const boleh = !!data && !sibuk && k.sisaAncang <= 0 && !k.menahan;
  if (data && s.jenis === 'busur') {
    if (boleh && m.serang && k.stamina >= data.stamina * s.biayaSerang) k.tarik = Math.min(BUSUR.lamaTarik, k.tarik + dt);
    else {
      if (boleh && k.tarik >= BUSUR.tarikanMin && k.jedaSerang <= 0) {
        const kuat = BUSUR.damageMin + (1 - BUSUR.damageMin) * (k.tarik / BUSUR.lamaTarik);
        serang(k, data.stamina * s.biayaSerang, data.jeda, k.tarik >= BUSUR.lamaTarik ? 1 : kuat, aksi);
      }
      k.tarik = 0;
    }
  } else if (data && boleh && m.serang && k.jedaSerang <= 0 && k.stamina >= data.stamina * s.biayaSerang) {
    serang(k, data.stamina * s.biayaSerang, data.jeda, 1, aksi);
  }
  k.serangLalu = m.serang;

  const lari = bergerak && bolehLari(m, k) && !k.jongkok && !sibuk;
  if (lari) pakaiStamina(k, STAMINA.lariPerDetik * s.biayaGerak * dt);
  if (k.jedaStamina <= 0) k.stamina = Math.min(s.staminaMaks, k.stamina + STAMINA.pulihPerDetik * s.pulihStamina * dt);
  if (k.lelah && k.stamina >= STAMINA.ambangLari) k.lelah = false;
  k.stamina = Math.min(k.stamina, s.staminaMaks);

  const beban = k.menahan ? TAHAN.kecepatan : k.sisaAncang > 0 || k.tarik > 0 ? 0.6 : 1;
  return { hindar, lari, pengali: s.kecepatan * beban };
}

function serang(k: KeadaanTubuh, biaya: number, jeda: number, kuat: number, aksi: Aksi[]): void {
  pakaiStamina(k, biaya);
  k.jedaSerang = jeda;
  k.kombo = k.sisaKombo > 0 ? (k.kombo % URUTAN.banyak) + 1 : 1;
  k.sisaKombo = URUTAN.batasDetik;
  aksi.push({ j: 'serang', kombo: k.kombo, kuat });
}
