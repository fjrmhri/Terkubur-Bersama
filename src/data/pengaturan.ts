import { TOMBOL, type NamaTombol } from './kontrol';
import { GRAFIK, type Mutu, type PilihanGrafik } from './tampilan';

/** Pilihan kenyamanan di perangkat ini. Tidak memengaruhi pemain lain. */
export interface Pengaturan {
  /** Pengali ukuran teks. */
  teks: number;
  /** Sudut pandang vertikal dalam derajat. */
  pandang: number;
  kepekaan: number;
  musik: number;
  efek: number;
  voice: number;
  /** 1 berarti penuh, 0 berarti mati. */
  guncangan: number;
  kilatan: number;
  /** `khusus` berarti salah satu pilihannya diubah sendiri. */
  mutu: Mutu | 'khusus';
  grafik: PilihanGrafik;
  /** Mutunya masih dipilih permainan, jadi boleh diturunkan sendiri. */
  mutuOtomatis: boolean;
  /** Nol mengikuti kecepatan layar. */
  kunciFps: number;
  /** Menurunkan resolusi gambar saat komputer kewalahan. */
  ketajamanOtomatis: boolean;
  /** Angka FPS dan kartu grafis di pojok layar. */
  panelFps: boolean;
  gore: boolean;
  /** Bintik halus seperti film, di efek layar. */
  butirFilm: boolean;
  /** Suara mendadak yang keras. */
  kejutan: boolean;
  subtitle: boolean;
  penunjukSuara: boolean;
  /** Petunjuk singkat untuk pemain baru. */
  petunjuk: boolean;
  tombol: Record<NamaTombol, string>;
}

export const PENGATURAN_AWAL: Pengaturan = {
  teks: 1, pandang: 74, kepekaan: 1, musik: 0.6, efek: 0.9, voice: 1, guncangan: 1, kilatan: 1,
  mutu: 'sedang', grafik: { ...GRAFIK.sedang }, mutuOtomatis: true, kunciFps: 0,
  ketajamanOtomatis: true, panelFps: false, gore: true, butirFilm: true, kejutan: true, subtitle: true, penunjukSuara: true, petunjuk: true, tombol: { ...TOMBOL },
};

export type NamaGeser = 'teks' | 'pandang' | 'kepekaan' | 'musik' | 'efek' | 'voice' | 'guncangan' | 'kilatan';
export type NamaSakelar = 'ketajamanOtomatis' | 'panelFps' | 'gore' | 'butirFilm' | 'kejutan' | 'subtitle' | 'penunjukSuara' | 'petunjuk';

export const GESER: Record<NamaGeser, { nama: string; min: number; maks: number; langkah: number; satuan: 'persen' | 'derajat' }> = {
  teks: { nama: 'Ukuran teks', min: 0.85, maks: 1.4, langkah: 0.05, satuan: 'persen' },
  pandang: { nama: 'Sudut pandang', min: 60, maks: 95, langkah: 1, satuan: 'derajat' },
  kepekaan: { nama: 'Kepekaan mouse', min: 0.2, maks: 3, langkah: 0.05, satuan: 'persen' },
  musik: { nama: 'Musik', min: 0, maks: 1, langkah: 0.05, satuan: 'persen' },
  efek: { nama: 'Efek suara', min: 0, maks: 1, langkah: 0.05, satuan: 'persen' },
  voice: { nama: 'Voice teman', min: 0, maks: 2, langkah: 0.05, satuan: 'persen' },
  guncangan: { nama: 'Guncangan kamera', min: 0, maks: 1, langkah: 0.1, satuan: 'persen' },
  kilatan: { nama: 'Kilatan cahaya', min: 0, maks: 1, langkah: 0.1, satuan: 'persen' },
};

export const SAKELAR: Record<NamaSakelar, { nama: string; keterangan: string }> = {
  ketajamanOtomatis: { nama: 'Ketajaman otomatis', keterangan: 'Sedikit kabur saat berat, supaya tetap mulus' },
  panelFps: { nama: 'Tampilkan FPS', keterangan: 'Angka FPS dan kartu grafis di pojok layar' },
  gore: { nama: 'Darah', keterangan: 'Kalau mati, diganti debu' },
  butirFilm: { nama: 'Butir film', keterangan: 'Bintik halus di gambar, untuk mutu Tinggi ke atas' },
  kejutan: { nama: 'Suara mengejutkan', keterangan: 'Kalau mati, bunyi mendadak dipelankan' },
  subtitle: { nama: 'Subtitle bunyi', keterangan: 'Bunyi penting ditulis di layar' },
  penunjukSuara: { nama: 'Penunjuk arah suara', keterangan: 'Tanda asal bunyi di sekitar titik bidik' },
  petunjuk: { nama: 'Petunjuk pemain baru', keterangan: 'Penjelasan singkat saat menemui hal baru' },
};

export type NamaTab = 'grafik' | 'suara' | 'kenyamanan' | 'tombol';
/** Isi setiap tab di layar Pengaturan. Tab tombol disusun dari `KELOMPOK_TOMBOL`. */
export const TAB: Record<NamaTab, { nama: string; geser: readonly NamaGeser[]; sakelar: readonly NamaSakelar[] }> = {
  grafik: { nama: 'Grafik', geser: ['pandang'], sakelar: ['ketajamanOtomatis', 'panelFps'] },
  suara: { nama: 'Suara', geser: ['musik', 'efek', 'voice'], sakelar: ['kejutan', 'subtitle', 'penunjukSuara'] },
  kenyamanan: { nama: 'Kenyamanan', geser: ['teks', 'kepekaan', 'guncangan', 'kilatan'], sakelar: ['gore', 'butirFilm', 'petunjuk'] },
  tombol: { nama: 'Tombol', geser: [], sakelar: [] },
};
