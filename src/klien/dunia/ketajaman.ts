import { KETAJAMAN } from '../../data/tampilan';

/** Memilih resolusi gambar dari lama setiap bingkai. */
export class Ketajaman {
  /** Bagian dari resolusi penuh. */
  skala = 1;
  private jumlah = 0;
  private bingkai = 0;
  private lancar = 0;
  private istirahat: number = KETAJAMAN.setelahPindah;
  private tungguNaik: number = KETAJAMAN.tungguNaik;
  private baruNaik = false;
  /** Waktu per bingkai sebelum resolusinya mulai diturunkan. */
  private semula = 0;
  /** Resolusi terkecil pun belum cukup lancar. */
  kewalahan = false;

  /** Dipanggil saat tempat berganti. */
  tunda(): void {
    this.istirahat = KETAJAMAN.setelahPindah;
    this.jumlah = this.bingkai = 0;
    this.kewalahan = false;
  }

  /** Mengembalikan true kalau resolusinya berubah. `sasaran` adalah FPS yang dikejar. */
  catat(dt: number, sasaran: number = KETAJAMAN.sasaran): boolean {
    if (this.istirahat > 0) {
      this.istirahat -= dt;
      return false;
    }
    // Tab yang sempat disembunyikan bukan tanda komputernya lambat.
    if (dt > 0.25) {
      this.jumlah = this.bingkai = 0;
      return false;
    }
    this.jumlah += dt;
    this.bingkai++;
    if (this.jumlah < KETAJAMAN.jendela) return false;
    const rata = this.jumlah / this.bingkai;
    const lama = this.jumlah;
    this.jumlah = this.bingkai = 0;
    const awal = this.skala;
    if (rata * sasaran > 1 / KETAJAMAN.berat) this.turunkan(rata);
    else if (rata * sasaran < 1 / KETAJAMAN.ringan && this.skala < 1) {
      this.lancar += lama;
      if (this.lancar >= this.tungguNaik) {
        this.skala = Math.min(1, this.skala / KETAJAMAN.turun);
        this.lancar = 0;
        this.baruNaik = true;
      }
    } else this.lancar = 0;
    return this.skala !== awal;
  }

  private turunkan(rata: number): void {
    this.lancar = 0;
    if (this.baruNaik) this.tungguNaik = Math.min(KETAJAMAN.tungguMaks, this.tungguNaik * 2);
    this.baruNaik = false;
    if (this.skala === 1) this.semula = rata;
    if (this.skala > KETAJAMAN.min) this.skala = Math.max(KETAJAMAN.min, this.skala * KETAJAMAN.turun);
    else this.kewalahan = true;
    if (this.kewalahan && rata > this.semula * (1 - KETAJAMAN.bantuanMin)) {
      // Mengaburkan gambar tidak menolong, jadi ketajamannya dikembalikan.
      this.skala = 1;
      this.istirahat = KETAJAMAN.tungguMaks;
    }
  }
}
