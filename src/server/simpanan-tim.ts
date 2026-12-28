import { periksaPotongan, type PotonganRingkas } from '../bersama/bangun';
import { bacaLanjutan } from '../bersama/lanjutan';
import type { Simpanan } from '../bersama/pesan';
import { naikkanBentuk, periksaMarkas, type Markas } from '../bersama/simpanan';
import { SIMPAN } from '../data/markas';

/** Bagian `ctx.storage.kv` yang dipakai, supaya bisa diganti di tes. */
export interface Penyimpanan {
  get<T>(kunci: string): T | undefined;
  put(kunci: string, isi: unknown): void;
}

/** Satu baris simpanan, isinya sebagai JSON. */
export interface BarisSimpanan {
  kunci: string;
  isi: string;
}

interface BarisMarkas {
  nomor: number;
  waktu: number;
  /** Nomor baris potongan yang berlaku saat simpanan ini dibuat. */
  potongan: number;
  data: Markas;
  /** Belum ada di simpanan lama. */
  pemegang?: number;
}

interface BarisPotongan {
  nomor: number;
  data: PotonganRingkas[];
}

/** Ekspedisi yang rusak dibuang, sedangkan markasnya tetap disimpan dan dimuat. */
const denganLanjutan = (data: unknown): unknown => (typeof data === 'object' && data !== null && 'lanjutan' in data ? { ...data, lanjutan: bacaLanjutan(data.lanjutan) } : data);

/**
 * Menyimpan data tim di tiga tempat yang dipakai bergiliran, jadi tiga simpanan terakhir selalu ada.
 * Potongan bangunan jauh lebih besar dan lebih jarang berubah, jadi barisnya terpisah.
 */
export class SimpananTim {
  constructor(private readonly kv: Penyimpanan) {}

  /** Simpanan terbaru yang masih utuh. */
  muat(): Simpanan | null {
    const baris = this.semua().sort((a, b) => b.nomor - a.nomor);
    for (const b of baris) {
      const markas = denganLanjutan(naikkanBentuk(b.data)) as Markas;
      const potongan = this.potongan(b.potongan);
      if (potongan && !periksaMarkas(markas) && !periksaPotongan(potongan.data, markas)) return { nomor: b.nomor, markas, potongan: potongan.data, pemegang: b.pemegang ?? 0 };
    }
    return null;
  }

  /** Mengembalikan nomor simpanan baru, atau alasan penolakan. */
  simpan(dari: unknown, potongan: unknown, waktu: number, pemegang = 0): number | string {
    const markas = denganLanjutan(dari);
    const alasan = periksaMarkas(markas);
    if (alasan) return alasan;
    const semua = this.semua();
    const akhir = semua.reduce<BarisMarkas | null>((a, b) => (!a || b.nomor > a.nomor ? b : a), null);
    const lama = akhir && this.potongan(akhir.potongan);
    if (potongan === undefined && !lama) return 'potongan';
    const data = potongan === undefined ? lama!.data : potongan;
    const alasanPotongan = periksaPotongan(data, markas as Markas);
    if (alasanPotongan) return alasanPotongan;

    let nomorPotongan = akhir?.potongan ?? 0;
    if (potongan !== undefined) {
      nomorPotongan++;
      this.kv.put(`potongan:${nomorPotongan % SIMPAN.cadangan}`, { nomor: nomorPotongan, data: data as PotonganRingkas[] } satisfies BarisPotongan);
    }
    const nomor = (akhir?.nomor ?? 0) + 1;
    this.kv.put(`markas:${nomor % SIMPAN.cadangan}`, { nomor, waktu, potongan: nomorPotongan, data: markas as Markas, pemegang } satisfies BarisMarkas);
    return nomor;
  }

  /** Semua baris simpanan, untuk dipindahkan ke kode tim yang baru. */
  salin(): BarisSimpanan[] {
    const kunci = Array.from({ length: SIMPAN.cadangan }, (_, i) => [`markas:${i}`, `potongan:${i}`]).flat();
    return kunci.flatMap((k): BarisSimpanan[] => {
      const isi = this.kv.get(k);
      return isi === undefined ? [] : [{ kunci: k, isi: JSON.stringify(isi) }];
    });
  }

  tempel(baris: readonly BarisSimpanan[]): void {
    for (const { kunci, isi } of baris) this.kv.put(kunci, JSON.parse(isi));
  }

  private semua(): BarisMarkas[] {
    return Array.from({ length: SIMPAN.cadangan }, (_, i) => this.kv.get<BarisMarkas>(`markas:${i}`)).filter((b) => b !== undefined);
  }

  private potongan(nomor: number): BarisPotongan | null {
    const b = this.kv.get<BarisPotongan>(`potongan:${nomor % SIMPAN.cadangan}`);
    return b?.nomor === nomor ? b : null;
  }
}
