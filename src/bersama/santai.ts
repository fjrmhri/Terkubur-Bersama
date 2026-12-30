import { KAPAK } from '../data/hadiah';
import { ambilAcak, kocok, type Acak } from './acak';

/** Lawan buatan di kedai kalau tidak ada teman yang ikut. */
export const BOT = -1;

export interface PesertaMeja {
  id: number;
  nama: string;
}

// Dadu: gulung sesukamu, tetapi angka 1 menghanguskan tumpukan giliran ini.

export const DADU = { target: 50, hangus: 1, simpanBot: 18 };

export interface MejaDadu {
  jenis: 'dadu';
  pemain: PesertaMeja[];
  skor: number[];
  giliran: number;
  tumpuk: number;
  mata: number | null;
  menang: number | null;
}

export const daduBaru = (pemain: PesertaMeja[]): MejaDadu => ({ jenis: 'dadu', pemain, skor: pemain.map(() => 0), giliran: 0, tumpuk: 0, mata: null, menang: null });

export function mainDadu(m: MejaDadu, id: number, langkah: 'gulung' | 'simpan', acak: Acak): boolean {
  if (m.menang !== null || m.pemain[m.giliran]?.id !== id) return false;
  const berikut = () => {
    m.tumpuk = 0;
    m.giliran = (m.giliran + 1) % m.pemain.length;
  };
  if (langkah === 'simpan') {
    if (!m.tumpuk) return false;
    m.skor[m.giliran]! += m.tumpuk;
    if (m.skor[m.giliran]! >= DADU.target) m.menang = id;
    else berikut();
    return true;
  }
  m.mata = 1 + Math.floor(acak() * 6);
  if (m.mata === DADU.hangus) berikut();
  else m.tumpuk += m.mata;
  return true;
}

export const langkahBotDadu = (m: MejaDadu): 'gulung' | 'simpan' =>
  m.tumpuk && (m.tumpuk >= DADU.simpanBot || m.skor[m.giliran]! + m.tumpuk >= DADU.target) ? 'simpan' : 'gulung';

// Cangkulan: ikuti jenis kartu pertama, atau cangkul dari tumpukan sampai dapat.

export const JENIS_KARTU_REMI = ['♠', '♥', '♣', '♦'] as const;
export const NILAI_KARTU_REMI = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export const jenisRemi = (k: number): number => Math.floor(k / 13);
export const nilaiRemi = (k: number): number => k % 13;
const KARTU_AWAL = 5;

export interface MejaCangkul {
  jenis: 'cangkulan';
  pemain: PesertaMeja[];
  tangan: number[][];
  tumpukan: number[];
  /** Kartu di meja pada putaran ini, menurut nomor kursi. */
  meja: { kursi: number; kartu: number }[];
  giliran: number;
  menang: number | null;
}

export function cangkulanBaru(pemain: PesertaMeja[], acak: Acak): MejaCangkul {
  const dek = kocok(acak, Array.from({ length: 52 }, (_, i) => i));
  return { jenis: 'cangkulan', pemain, tangan: pemain.map(() => dek.splice(0, KARTU_AWAL)), tumpukan: dek, meja: [], giliran: 0, menang: null };
}

export function kartuBoleh(m: MejaCangkul, kursi: number): number[] {
  const pertama = m.meja[0]?.kartu;
  const tangan = m.tangan[kursi]!;
  return pertama === undefined ? tangan : tangan.filter((k) => jenisRemi(k) === jenisRemi(pertama));
}

export function mainCangkul(m: MejaCangkul, id: number, kartu: number | 'cangkul'): boolean {
  const kursi = m.giliran;
  if (m.menang !== null || m.pemain[kursi]?.id !== id) return false;
  const boleh = kartuBoleh(m, kursi);
  const tangan = m.tangan[kursi]!;
  if (kartu === 'cangkul') {
    if (boleh.length) return false;
    const ambil = m.tumpukan.pop();
    if (ambil !== undefined) {
      tangan.push(ambil);
      return true;
    }
    // Tumpukan habis: ambil semua kartu di meja, lalu pemain berikutnya memulai putaran.
    tangan.push(...m.meja.map((k) => k.kartu));
    m.meja = [];
    m.giliran = (kursi + 1) % m.pemain.length;
    return true;
  }
  if (!boleh.includes(kartu)) return false;
  tangan.splice(tangan.indexOf(kartu), 1);
  m.meja.push({ kursi, kartu });
  if (!tangan.length) {
    m.menang = id;
    return true;
  }
  if (m.meja.length < m.pemain.length) {
    m.giliran = (kursi + 1) % m.pemain.length;
    return true;
  }
  const jenis = jenisRemi(m.meja[0]!.kartu);
  const tertinggi = m.meja.filter((k) => jenisRemi(k.kartu) === jenis).reduce((a, b) => (nilaiRemi(b.kartu) > nilaiRemi(a.kartu) ? b : a));
  m.giliran = tertinggi.kursi;
  m.meja = [];
  return true;
}

export function langkahBotCangkul(m: MejaCangkul): number | 'cangkul' {
  const boleh = kartuBoleh(m, m.giliran);
  return boleh.length ? boleh.reduce((a, b) => (nilaiRemi(b) > nilaiRemi(a) ? b : a)) : 'cangkul';
}

export type MejaKedai = MejaDadu | MejaCangkul;

// Lempar kapak

export interface PapanKapak {
  id: number;
  lemparan: { x: number; y: number; nilai: number }[];
}

/** Ayunan bidikan yang sama di host dan di layar pemain. Hasilnya dalam radian. */
export function goyangKapak(waktu: number): { x: number; y: number } {
  const t = waktu / 1000;
  return { x: (Math.sin(t * 1.7) + 0.6 * Math.sin(t * 2.9 + 1)) * KAPAK.goyang, y: (Math.sin(t * 2.3 + 2) + 0.5 * Math.sin(t * 3.7)) * KAPAK.goyang * 0.8 };
}

export const nilaiKapak = (x: number, y: number): number => KAPAK.cincin.find((c) => Math.hypot(x, y) <= c.r)?.nilai ?? 0;
export const jumlahKapak = (p: PapanKapak): number => p.lemparan.reduce((n, l) => n + l.nilai, 0);

/** Hadiah yang belum dimiliki, atau null kalau tidak beruntung. */
export function undiHadiah<T extends string>(acak: Acak, semua: readonly T[], punya: readonly string[], peluang: number): T | null {
  const sisa = semua.filter((h) => !punya.includes(h));
  if (!sisa.length) return null;
  return sisa.length === semua.length || acak() < peluang ? ambilAcak(acak, sisa) : null;
}

export interface Pancingan {
  /** `tunggu` sampai ikan menggigit, lalu `gigit` selama jendela waktu yang pendek. */
  keadaan: 'tunggu' | 'gigit';
}

export type Regu = 0 | 1;
export interface PesertaDuel {
  regu: Regu;
  siap: boolean;
  senjata: string | null;
  armor: string | null;
  tanda: string | null;
}

export interface KeadaanDuel {
  /** `pilih` selama menyusun perlengkapan, `hitung` sebelum mulai, lalu `tanding`. */
  babak: 'pilih' | 'hitung' | 'tanding';
  peserta: Record<number, PesertaDuel>;
  /** Waktu simulasi saat babak ini berakhir. */
  sampai: number;
}

export interface KeadaanSantai {
  kedai: { kursi: PesertaMeja[]; main: MejaKedai | null };
  kapak: PapanKapak | null;
  pancing: Record<number, Pancingan>;
  duel: KeadaanDuel;
}

export const santaiKosong = (): KeadaanSantai => ({ kedai: { kursi: [], main: null }, kapak: null, pancing: {}, duel: { babak: 'pilih', peserta: {}, sampai: 0 } });
