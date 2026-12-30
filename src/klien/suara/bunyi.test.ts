import { describe, expect, it } from 'vitest';
import { BUNYI_MONSTER, dataBunyi, ID_BUNYI } from '../../data/bunyi';
import { dataMonster, ID_MONSTER } from '../../data/monster';
import { MUAT_LAGU, type IdLagu } from '../../data/musik';
import { ALAT, type DataAlat } from './alat-musik';
import { bacaNada } from './not';
import { bentukBunyi, LATAR, type IdLatar } from './resep';
import { kerasTerdengar, LAJU, rapikan, saring, type Gelombang } from './sintesis';

const rata = (x: Gelombang) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);

/** Bagian energi di bawah 600 Hz dan di atas 1.500 Hz, serta banyaknya letupan bernada tinggi setiap detik. */
function periksaLatar(id: IdLatar): { rendah: number; tinggi: number; letupan: number } {
  const x = rapikan(LATAR[id](), 0.12);
  const semua = rata(x) ** 2;
  const y = saring(x, 'atas', 1_200);
  const lebar = Math.round(LAJU * 0.004);
  const potong = Array.from({ length: Math.floor(y.length / lebar) }, (_, i) => rata(y.slice(i * lebar, (i + 1) * lebar)));
  const tengah = [...potong].sort((a, b) => a - b)[potong.length >> 1]!;
  const letup = potong.filter((v, i) => i > 0 && v > tengah * 3 && v > potong[i - 1]! * 1.6).length;
  return { rendah: rata(saring(x, 'bawah', 600)) ** 2 / semua, tinggi: rata(saring(x, 'atas', 1_500)) ** 2 / semua, letupan: letup / (x.length / LAJU) };
}

describe('bunyi', () => {
  it('semua bunyi terbentuk, terdengar, dan tidak pecah', () => {
    for (const id of ID_BUNYI) {
      const x = bentukBunyi(id);
      expect(x.every(Number.isFinite), id).toBe(true);
      expect(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), id).toBeLessThanOrEqual(0.96);
      expect(kerasTerdengar(x), id).toBeGreaterThan(0.1);
      expect(kerasTerdengar(x), id).toBeLessThan(0.21);
      expect(x.length / LAJU, id).toBeLessThan(4);
      expect(Math.abs(x.at(-1)!), id).toBeLessThan(0.02);
    }
  }, 30_000);

  it('api unggun dan angin tidak terdengar seperti hujan', () => {
    const api = periksaLatar('apiUnggun');
    expect(api.rendah).toBeGreaterThan(0.5);
    expect(api.letupan).toBeGreaterThan(0.8);
    expect(api.letupan).toBeLessThan(6);
    for (const id of ['anginHutan', 'anginKota', 'apiUnggun'] as const) {
      const { tinggi, letupan } = periksaLatar(id);
      expect(tinggi, id).toBeLessThan(0.2);
      expect(letupan, id).toBeLessThan(6);
    }
  }, 30_000);

  it('monster yang bergerak punya bunyi khas bersubtitle dan bunyi untuk setiap serangannya', () => {
    for (const id of ID_MONSTER) {
      const { kecepatanKejar, gerakan } = dataMonster(id);
      if (!kecepatanKejar) continue;
      const b = BUNYI_MONSTER[id];
      expect(b, id).toBeDefined();
      expect(b!.serang.length, id).toBe(gerakan.length);
      const pengenal = [b!.khas?.id, b!.langkah?.id].filter((i) => i !== undefined);
      expect(pengenal.some((i) => dataBunyi(i).teks), id).toBe(true);
    }
  });
});

describe('musik', () => {
  it('baris nada dibaca dengan lama, kuat, akor, dan diam', () => {
    expect(bacaNada('D3:2 F3+A3@0.5 | -:1 C#4')).toEqual({
      panjang: 6,
      not: [{ mulai: 0, nada: 50, lama: 2, kuat: 1 }, { mulai: 2, nada: 53, lama: 2, kuat: 0.5 }, { mulai: 2, nada: 57, lama: 2, kuat: 0.5 }, { mulai: 5, nada: 61, lama: 1, kuat: 1 }],
    });
    expect(() => bacaNada('H3')).toThrow();
  });

  it('semua lagu bisa dibaca, dan nadanya dekat dengan contoh alatnya', async () => {
    for (const [id, muat] of Object.entries(MUAT_LAGU) as [IdLagu, () => Promise<{ default: import('../../data/musik/bentuk').Lagu }>][]) {
      const { default: lagu } = await muat();
      expect(lagu.lapis.tenang?.length, id).toBeGreaterThan(0);
      for (const s of Object.values(lagu.lapis).flat()) {
        const { not, panjang } = bacaNada(s.nada);
        expect(panjang, id).toBeGreaterThanOrEqual(2);
        const { contoh } = ALAT[s.alat] as DataAlat;
        for (const n of not) expect(Math.min(...contoh.map((c) => Math.abs(c - n.nada))), `${id} ${s.alat} ${n.nada}`).toBeLessThanOrEqual(9);
      }
    }
  });
});
