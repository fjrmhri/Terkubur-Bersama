import type { IdBunyi } from '../../data/bunyi';
import type { IdAlat } from '../../data/musik/bentuk';
import { bentukAlat } from './alat-musik';
import { bentukBunyi, bentukGema, LATAR, type IdLatar } from './resep';
import { rapikan, type Gelombang } from './sintesis';

export type Pesanan =
  | { jenis: 'bunyi'; id: IdBunyi }
  | { jenis: 'latar'; id: IdLatar }
  | { jenis: 'alat'; id: IdAlat; contoh: number }
  | { jenis: 'gema'; lama: number; gelap: number };

function bentuk(p: Pesanan): Gelombang[] {
  switch (p.jenis) {
    case 'bunyi': return [bentukBunyi(p.id)];
    case 'latar': return [rapikan(LATAR[p.id](), 0.12)];
    case 'alat': return [bentukAlat(p.id, p.contoh)];
    case 'gema': return [bentukGema(p.lama, p.gelap, 901), bentukGema(p.lama, p.gelap, 951)];
  }
}

/** Bunyi dihitung di luar halaman utama, supaya gambar tidak tersendat. */
self.onmessage = (e: MessageEvent<{ kunci: string; pesanan: Pesanan }>) => {
  const isi = bentuk(e.data.pesanan);
  (self as unknown as Worker).postMessage({ kunci: e.data.kunci, isi }, isi.map((x) => x.buffer));
};
