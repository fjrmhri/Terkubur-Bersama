import { dataKartu, ID_KARTU, TAWARAN_KARTU, type IdKartu } from '../data/kartu';
import type { JenisSenjata } from '../data/senjata';
import { ambilBerbobot, kocok, type Acak } from './acak';
import type { KeadaanEkspedisi } from './perlengkapan';

/**
 * Tiga kartu untuk satu pemain. Kartu pertama yang diambil selalu cocok dengan senjata yang dipegangnya,
 * lalu urutannya diacak supaya letaknya tidak bisa ditebak.
 */
export function tawarkanKartu(acak: Acak, jenis: JenisSenjata | null, dimiliki: readonly IdKartu[], kartuTim: readonly IdKartu[]): IdKartu[] {
  const sisa = ID_KARTU.filter((id) => !dimiliki.includes(id) && !kartuTim.includes(id));
  const hasil: IdKartu[] = [];
  const ambil = (calon: readonly IdKartu[]) => {
    if (!calon.length) return;
    const id = ambilBerbobot(acak, calon, (k) => {
      const { senjata } = dataKartu(k);
      return !senjata || (jenis && senjata.includes(jenis)) ? 1 : TAWARAN_KARTU.bobotTidakCocok;
    });
    hasil.push(id);
    sisa.splice(sisa.indexOf(id), 1);
  };
  // Kartu tim cocok untuk semua orang, jadi kartu pribadi didahulukan untuk jaminan peran.
  const cocok = sisa.filter((id) => jenis && dataKartu(id).cocok.includes(jenis));
  const pribadi = cocok.filter((id) => !dataKartu(id).tim);
  ambil(pribadi.length ? pribadi : cocok);
  while (hasil.length < TAWARAN_KARTU.banyak && sisa.length) ambil(sisa);
  return kocok(acak, hasil);
}

/** Kartu yang masih bisa diambil pemain ini. Kartu tim yang baru dipilih teman tidak bisa diambil dua kali. */
export function kartuTersedia(e: KeadaanEkspedisi, id: number): IdKartu[] {
  return (e.tawaran[id] ?? []).filter((k) => !e.kartuTim.some((t) => t.id === k));
}
