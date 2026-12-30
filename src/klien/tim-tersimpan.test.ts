import { describe, expect, it } from 'vitest';
import { markasBaru } from '../bersama/simpanan';
import { TIM_DIINGAT } from '../data/jaringan';
import { bacaDaftarTim, catatTim, kapanMain, lupakanTim, ringkasTim, type TimTersimpan } from './tim-tersimpan';

const tim = (kode: string, main = 1): TimTersimpan => ({ kode, nama: 'Sari', main, ringkas: null });
const KODE = ['AAAA2222', 'BBBB3333', 'CCCC4444', 'DDDD5555', 'EEEE6666', 'FFFF7777', 'GGGG8888'];

describe('daftar tim di halaman awal', () => {
  it('tim yang baru dimainkan naik ke urutan pertama tanpa menjadi ganda', () => {
    const daftar = catatTim([tim(KODE[0]!), tim(KODE[1]!)], tim(KODE[1]!, 9));
    expect(daftar.map((t) => [t.kode, t.main])).toEqual([[KODE[1], 9], [KODE[0], 1]]);
  });

  it('ringkasan lama dipakai sampai markasnya terbuka lagi', () => {
    const m = markasBaru();
    m.anggota = { Sari: { xp: 0, kostum: null }, Budi: { xp: 0, kostum: null } };
    const ringkas = ringkasTim(m, 'Sari');
    expect(ringkas).toEqual({ wilayah: 1, level: 1, ekspedisi: 0, lanjut: 0, teman: ['Budi'] });
    expect(catatTim([{ ...tim(KODE[0]!), ringkas }], tim(KODE[0]!, 5))).toEqual([{ ...tim(KODE[0]!, 5), ringkas }]);
  });

  it('hanya mengingat beberapa tim, dan bisa dilupakan', () => {
    const penuh = KODE.reduce<TimTersimpan[]>((d, k) => catatTim(d, tim(k)), []);
    expect(penuh).toHaveLength(TIM_DIINGAT.banyak);
    expect(penuh[0]!.kode).toBe(KODE.at(-1));
    expect(lupakanTim(penuh, KODE.at(-1)!).map((t) => t.kode)).not.toContain(KODE.at(-1));
  });

  it('setelan versi lama menampilkan tim terakhir dan tim yang dibuat di sini', () => {
    const lama = { nama: 'Sari', kode: KODE[1]!, kunci: { [KODE[0]!]: 'x', [KODE[1]!]: 'y', rusak: 'z' } };
    expect(bacaDaftarTim(undefined, lama).map((t) => t.kode)).toEqual([KODE[1], KODE[0]]);
    // Tim yang sudah dilupakan tidak muncul lagi.
    expect(bacaDaftarTim([], lama)).toEqual([]);
  });

  it('isi yang rusak dibuang', () => {
    const lama = { nama: '', kode: '', kunci: {} };
    expect(bacaDaftarTim([null, { kode: 'x' }, { kode: KODE[0], nama: 4, main: 'x', ringkas: { wilayah: 9 } }], lama)).toEqual([{ kode: KODE[0], nama: '', main: 0, ringkas: null }]);
  });

  it('menyebut kapan terakhir dimainkan menurut tanggal', () => {
    const kini = new Date(2026, 11, 28, 1).getTime();
    expect(kapanMain(new Date(2026, 11, 28, 0).getTime(), kini)).toBe('hari ini');
    expect(kapanMain(new Date(2026, 11, 27, 23).getTime(), kini)).toBe('kemarin');
    expect(kapanMain(new Date(2026, 11, 23).getTime(), kini)).toBe('5 hari yang lalu');
  });
});
