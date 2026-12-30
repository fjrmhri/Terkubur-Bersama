import { describe, expect, it } from 'vitest';
import { PENGATURAN_AWAL } from '../data/pengaturan';
import { GRAFIK, MUTU, PILIHAN, type NamaPilihan } from '../data/tampilan';
import { rapikanPengaturan } from './simpanan';

describe('pengaturan yang tersimpan', () => {
  it('nilai rusak kembali ke bawaan, dan bawaannya tidak ikut berubah', () => {
    const p = rapikanPengaturan({ musik: 9, mutu: 'dewa', kunciFps: 17, grafik: null, tombol: null } as never);
    expect(p).toEqual(PENGATURAN_AWAL);
    p.grafik.lampu = 1;
    expect(PENGATURAN_AWAL.grafik).toEqual(GRAFIK.sedang);
  });

  it('mutu bernama selalu memakai angka terbaru, bukan angka yang tersimpan', () => {
    const p = rapikanPengaturan({ mutu: 'ultra', grafik: { ...GRAFIK.rendah }, mutuOtomatis: false, kunciFps: 120 });
    expect([p.grafik, p.mutuOtomatis, p.kunciFps]).toEqual([GRAFIK.ultra, false, 120]);
  });

  it('pilihan khusus diperiksa satu per satu', () => {
    const p = rapikanPengaturan({ mutu: 'khusus', grafik: { ...GRAFIK.tinggi, resolusi: 0.7, lampu: 999, bayangan: 2048 } });
    expect(p.mutu).toBe('khusus');
    expect(p.grafik).toEqual({ ...GRAFIK.tinggi, resolusi: 0.7, lampu: GRAFIK.sedang.lampu, bayangan: 2048 });
  });

  it('setiap mutu bisa disusun dari pilihan yang tersedia', () => {
    for (const m of MUTU) for (const n of Object.keys(PILIHAN) as NamaPilihan[]) expect(PILIHAN[n].isi.map(([v]) => v), `${m} ${n}`).toContain(GRAFIK[m][n]);
  });
});
