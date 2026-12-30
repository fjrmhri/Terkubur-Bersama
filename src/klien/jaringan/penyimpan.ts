import type { PesanKeServer } from '../../bersama/pesan';
import { SIMPAN } from '../../data/markas';
import type { PengaturMarkas } from './markas';

/** Mengatur kapan host mengirim data tim ke server, supaya jatah tulis tidak cepat habis. */
export class Penyimpan {
  private lalu = -Infinity;
  /** Pertama kali perubahan yang belum tersimpan terlihat. */
  private sejak: number | null = null;
  private menunggu: { potongan: boolean; sejak: number } | null = null;
  private sudahMengeluh = false;

  constructor(private readonly markas: PengaturMarkas, private readonly kirim: (p: PesanKeServer) => void) {}

  detak(kini: number): void {
    if (this.menunggu) {
      if (kini - this.menunggu.sejak < SIMPAN.tungguMs) return;
      this.ulangi();
    }
    const { kotor } = this.markas;
    if (!kotor.data) return;
    this.sejak ??= kini;
    if (kini - this.lalu < SIMPAN.jedaMs || (!kotor.segera && kini - this.sejak < SIMPAN.gabungMs)) return;
    this.simpan(kini);
  }

  /** Dipanggil saat pemain keluar atau menutup halaman. */
  sekarang(kini: number): void {
    if (this.menunggu) this.ulangi();
    if (this.markas.kotor.data) this.simpan(kini);
  }

  tersimpan(nomor: number): void {
    this.menunggu = null;
    this.sudahMengeluh = false;
    this.markas.tersimpan(nomor);
  }

  ditolak(alasan: string): void {
    this.ulangi();
    if (alasan === 'giliran' || this.sudahMengeluh) return;
    this.sudahMengeluh = true;
    console.error('Simpanan ditolak server:', alasan);
    this.markas.kabar('Markas belum bisa disimpan. Permainan akan mencoba lagi.');
  }

  private ulangi(): void {
    const { menunggu } = this;
    this.menunggu = null;
    if (menunggu) this.markas.tandai(false, menunggu.potongan);
  }

  private simpan(kini: number): void {
    const { markas } = this;
    const { potongan } = markas.kotor;
    markas.kotor = { data: false, potongan: false, segera: false };
    this.sejak = null;
    this.lalu = kini;
    this.menunggu = { potongan, sejak: kini };
    this.kirim({ j: 'simpan', markas: markas.salinan(), ...(potongan && { potongan: markas.bangunan.ringkas() }) });
  }
}
