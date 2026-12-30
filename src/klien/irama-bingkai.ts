import { IRAMA_BINGKAI } from '../data/tampilan';

/** Menentukan bingkai layar mana yang digambar, supaya FPS mengikuti kuncinya dengan jeda yang rata. */
export class IramaBingkai {
  private lalu = -Infinity;
  private layarLalu = 0;
  private ke = 0;
  private readonly jeda: number[] = [];
  /** Kecepatan layar dalam hertz, atau nol sebelum diketahui. */
  layar = 0;

  /** `kini` dalam milidetik, dan `kunci` nol berarti mengikuti layar. */
  boleh(kini: number, kunci: number): boolean {
    this.amati(kini);
    this.ke++;
    const kelipatan = kunci && this.layar ? this.pembagi(kunci) : 1;
    // Layar yang tidak lebih cepat dari kuncinya tidak perlu dilewati.
    if (!kunci || (this.layar && this.layar <= kunci * (1 + IRAMA_BINGKAI.toleransi))) return this.gambar(kini);
    if (kelipatan) return this.ke >= kelipatan && this.gambar(kini);
    const jeda = 1000 / kunci;
    const lewat = kini - this.lalu;
    if (lewat < jeda - 1) return false;
    // Fasenya dipertahankan supaya rata-ratanya tepat walau jeda antar bingkai tidak sama.
    this.ke = 0;
    this.lalu = lewat > jeda * 2 ? kini : this.lalu + jeda;
    return true;
  }

  /** Kuncinya tidak membagi rata kecepatan layar, jadi jeda antar bingkai tidak sama. */
  kurangMulus(kunci: number): boolean {
    return !!kunci && !!this.layar && this.layar > kunci * (1 + IRAMA_BINGKAI.toleransi) && !this.pembagi(kunci);
  }

  private gambar(kini: number): true {
    this.ke = 0;
    this.lalu = kini;
    return true;
  }

  private pembagi(kunci: number): number {
    const n = Math.max(1, Math.round(this.layar / kunci));
    return Math.abs(this.layar / n / kunci - 1) <= IRAMA_BINGKAI.toleransi ? n : 0;
  }

  /** Bingkai yang terlambat membuat jeda memanjang, jadi yang dipakai adalah jeda yang pendek. */
  private amati(kini: number): void {
    const jeda = kini - this.layarLalu;
    this.layarLalu = kini;
    if (jeda < 2 || jeda > 100) return;
    this.jeda.push(jeda);
    if (this.jeda.length < IRAMA_BINGKAI.contoh) return;
    const urut = this.jeda.splice(0).sort((a, b) => a - b);
    this.layar = 1000 / urut[Math.floor(urut.length * 0.2)]!;
  }
}
