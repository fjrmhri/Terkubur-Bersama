import { bernilai, isiPotongan, selesai, totalIsi, type Bangunan, type Potongan } from '../../bersama/bangun';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import { jumlahKapak } from '../../bersama/santai';
import type { Titik } from '../../bersama/ruangan';
import { KAPAK } from '../../data/hadiah';
import { adalahKursi, BANGUN, BANGUNAN, dataPotongan, golongan, ID_BANGUNAN, ID_SANTAI, SANTAI, type IdBangunan, type IdSantai } from '../../data/markas';
import { diPotongan } from '../jaringan/markas';
import { teksBahan } from './biaya';
import type { Petunjuk } from './petunjuk';

/** Kursi rendah sulit dibidik tepat, jadi cukup dekat dan berada di depan pemain. */
function kursiDepan(b: Bangunan, p: Titik, arah: Titik): Potongan | null {
  let [pilih, terdekat]: [Potongan | null, number] = [null, BANGUN.jangkauKursi];
  for (const q of b.semua.values()) {
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    const d = Math.hypot(dx, dz);
    if (d >= terdekat || !adalahKursi(q.jenis) || !selesai(q)) continue;
    if (d > 0.6 && (dx * arah.x + dz * arah.z) / (d * Math.hypot(arah.x, arah.z)) < 0.75) continue;
    [pilih, terdekat] = [q, d];
  }
  return pilih;
}

/** Bangunan yang sudah jadi dan bisa dipakai dari tempat pemain berdiri. */
export function bangunanDipakai(b: Bangunan, dibidik: Potongan | null, p: Titik, arah: Titik): Potongan | null {
  const bisa = (q: Potongan) => (adalahKursi(q.jenis) || (golongan(q.jenis) !== 'struktur' && golongan(q.jenis) !== 'hiasan')) && selesai(q) && diPotongan(q, p, BANGUN.jangkauPakai);
  if (dibidik && bisa(dibidik)) return dibidik;
  const kursi = kursiDepan(b, p, arah);
  if (kursi) return kursi;
  for (const j of [...ID_SANTAI, ...ID_BANGUNAN]) {
    const q = b.cari(j);
    // Di dalam arena, kedai, atau kebun, pemain tidak perlu membidik bendanya.
    if (q && bisa(q) && diPotongan(q, p)) return q;
  }
  return null;
}

export function petunjukRancangan(q: Potongan, tim: KeadaanTim, kerja: number): Petunjuk {
  const kurang = totalIsi(q.jenis) - q.isi;
  const ada = Object.values(tim.markas!.bahan).some((n) => n > 0);
  return { bisa: ada, tahan: true, kerja, teks: `Isi bahan ${dataPotongan(q.jenis).nama}. Kurang ${kurang}` };
}

export function petunjukBongkar(q: Potongan): string {
  if ((golongan(q.jenis) === 'bangunan' && selesai(q)) || q.jenis === 'apiUnggun') return `${dataPotongan(q.jenis).nama} hanya bisa dipindahkan`;
  return bernilai(isiPotongan(q)) ? `${dataPotongan(q.jenis).nama}. Bongkar mengembalikan ${teksBahan(isiPotongan(q))}` : `Rancangan ${dataPotongan(q.jenis).nama}`;
}

/** Petunjuk untuk bangunan yang sedang dilihat. */
export function petunjukBangunan(q: Potongan, tim: KeadaanTim, id: number, duduk: boolean): Petunjuk | null {
  const { santai } = tim;
  const { duel } = santai;
  if (adalahKursi(q.jenis)) return { bisa: true, teks: duduk ? 'Berdiri' : `Duduk di ${dataPotongan(q.jenis).nama.toLowerCase()}` };
  switch (q.jenis) {
    case 'apiUnggun':
      return { bisa: true, teks: duduk ? 'Berdiri' : 'Duduk di dekat api' };
    case 'kolam': {
      const p = santai.pancing[id];
      return { bisa: true, teks: !p ? 'Melempar kail' : p.keadaan === 'gigit' ? 'Tarik sekarang!' : 'Menarik kail. Tunggu sampai pelampungnya tenggelam' };
    }
    case 'papanKapak': {
      const k = santai.kapak;
      if (k && k.lemparan.length < KAPAK.lemparan) return k.id === id ? null : { bisa: false, teks: `${tim.pemain[k.id]?.nama ?? 'Temanmu'} sedang melempar` };
      return { bisa: true, teks: `Melempar ${KAPAK.lemparan} kapak` };
    }
    case 'arena': {
      if (duel.babak === 'pilih') return { bisa: true, teks: 'Memilih perlengkapan duel' };
      if (!duel.peserta[id]) return { bisa: false, teks: 'Duel sedang berlangsung' };
      return latihan(tim) ? { bisa: true, teks: 'Mengakhiri latihan' } : null;
    }
    default: {
      const data = q.jenis in BANGUNAN ? BANGUNAN[q.jenis as IdBangunan] : SANTAI[q.jenis as IdSantai];
      return { bisa: true, teks: data.nama };
    }
  }
}

export const latihan = (tim: KeadaanTim): boolean => new Set(Object.values(tim.santai.duel.peserta).map((p) => p.regu)).size < 2;

/** Baris keadaan mini game yang sedang diikuti pemain ini. */
export function teksPermainan(tim: KeadaanTim, id: number, waktu: number): string {
  const { duel, kapak } = tim.santai;
  if (duel.babak !== 'pilih' && duel.peserta[id]) {
    const sisa = Math.max(0, Math.ceil((duel.sampai - waktu) / 1000));
    if (duel.babak === 'hitung') return `${latihan(tim) ? 'Latihan' : 'Duel'} mulai dalam ${Math.max(1, sisa)}`;
    return `${latihan(tim) ? 'Latihan' : 'Duel'}, sisa ${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`;
  }
  if (kapak?.id === id) return kapak.lemparan.length < KAPAK.lemparan ? `Lemparan ${kapak.lemparan.length + 1} dari ${KAPAK.lemparan}, nilai ${jumlahKapak(kapak)}. Klik kiri untuk melempar.` : '';
  return '';
}
