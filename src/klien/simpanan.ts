import type { HasilKalibrasi } from '../bersama/suara';
import type { ModeBicara } from './suara/mikrofon';

interface Setelan {
  nama: string;
  mode: ModeBicara;
  kalibrasi: HasilKalibrasi | null;
}

const KUNCI = 'terkubur-bersama';

/** Setelan di browser ini saja. Kalau penyimpanan diblokir, setelan awal yang dipakai. */
export function bacaSetelan(): Setelan {
  const awal: Setelan = { nama: '', mode: 'terus', kalibrasi: null };
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) ?? '{}') as Partial<Setelan>;
    const k = s.kalibrasi;
    return {
      nama: typeof s.nama === 'string' ? s.nama : '',
      mode: s.mode === 'tekan' ? 'tekan' : 'terus',
      kalibrasi: k && k.penguatan > 0 && k.ambang > 0 ? k : null,
    };
  } catch {
    return awal;
  }
}

export function simpanSetelan(s: Setelan): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s));
  } catch {
    // Mode penyamaran tertentu menolak penyimpanan. Permainan tetap berjalan.
  }
}
