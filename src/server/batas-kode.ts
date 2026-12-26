import { BATAS_KODE } from '../data/jaringan';

/** Menghitung percobaan kode salah dari satu alamat dalam satu jendela waktu. */
export interface CatatanSalah {
  mulai: number;
  jumlah: number;
}

export function sedangDibatasi(c: CatatanSalah | undefined, sekarang: number): boolean {
  return !!c && sekarang - c.mulai < BATAS_KODE.jendelaMs && c.jumlah >= BATAS_KODE.maksSalah;
}

export function tambahSalah(c: CatatanSalah | undefined, sekarang: number): CatatanSalah {
  if (!c || sekarang - c.mulai >= BATAS_KODE.jendelaMs) return { mulai: sekarang, jumlah: 1 };
  return { mulai: c.mulai, jumlah: c.jumlah + 1 };
}

/** Alamat IPv6 dikelompokkan per /64, karena satu orang biasanya memegang seluruh blok itu. */
export function kelompokAlamat(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [kiri = '', kanan] = ip.toLowerCase().split('::');
  const awal = kiri ? kiri.split(':') : [];
  const akhir = kanan ? kanan.split(':') : [];
  const isi = kanan === undefined ? awal : [...awal, ...Array<string>(Math.max(0, 8 - awal.length - akhir.length)).fill('0'), ...akhir];
  return isi.slice(0, 4).map((b) => b.replace(/^0+(?=.)/, '')).join(':');
}
