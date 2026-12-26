import { DurableObject } from 'cloudflare:workers';
import { bacaKode } from '../bersama/kode';
import { BATAS_KODE } from '../data/jaringan';
import { sedangDibatasi, tambahSalah, type CatatanSalah } from './batas-kode';

/** Satu objek per alamat pemain. Mencegah kode tim ditebak berulang-ulang. */
export class PenjagaKode extends DurableObject<Env> {
  private sedangDiperiksa = 0;

  async periksa(teks: string): Promise<'boleh' | 'salah' | 'dibatasi'> {
    const simpanan = this.ctx.storage.kv;
    const catatan = simpanan.get<CatatanSalah>('salah');
    const jumlah = (catatan?.jumlah ?? 0) + this.sedangDiperiksa;
    if (sedangDibatasi(catatan && { ...catatan, jumlah }, Date.now()) || this.sedangDiperiksa >= BATAS_KODE.maksSalah) {
      return 'dibatasi';
    }

    const kode = bacaKode(teks);
    this.sedangDiperiksa++;
    try {
      if (kode && (await this.env.RUANG.getByName(kode).ada())) return 'boleh';
    } finally {
      this.sedangDiperiksa--;
    }
    simpanan.put('salah', tambahSalah(simpanan.get<CatatanSalah>('salah'), Date.now()));
    await this.ctx.storage.setAlarm(Date.now() + BATAS_KODE.jendelaMs);
    return 'salah';
  }

  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
