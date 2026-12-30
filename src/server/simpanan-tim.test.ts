import { beforeEach, describe, expect, it } from 'vitest';
import { bangunanAwal, tempelKisi, totalIsi } from '../bersama/bangun';
import { markasBaru } from '../bersama/simpanan';
import { SimpananTim, type Penyimpanan } from './simpanan-tim';

class Palsu implements Penyimpanan {
  readonly isi = new Map<string, string>();
  tulis = 0;
  get<T>(kunci: string): T | undefined {
    const n = this.isi.get(kunci);
    return n === undefined ? undefined : (JSON.parse(n) as T);
  }
  put(kunci: string, isi: unknown): void {
    this.tulis++;
    this.isi.set(kunci, JSON.stringify(isi));
  }
}

let kv: Palsu;
let s: SimpananTim;
beforeEach(() => {
  kv = new Palsu();
  s = new SimpananTim(kv);
});
const markas = (kayu: number) => {
  const m = markasBaru();
  m.bahan.kayu = kayu;
  return m;
};
const awal = bangunanAwal().ringkas();

describe('simpanan tim', () => {
  it('kosong untuk tim baru, lalu memuat simpanan terakhir', () => {
    expect(s.muat()).toBeNull();
    expect(s.simpan(markas(1), awal, 5)).toBe(1);
    expect(s.simpan(markas(2), undefined, 6)).toBe(2);
    expect(new SimpananTim(kv).muat()).toMatchObject({ nomor: 2, markas: { bahan: { kayu: 2 } }, potongan: awal });
  });

  it('menyimpan tiga cadangan, dan mundur ke yang masih utuh kalau yang terbaru rusak', () => {
    s.simpan(markas(1), awal, 0);
    for (let i = 2; i <= 7; i++) expect(s.simpan(markas(i), undefined, i)).toBe(i);
    expect([...kv.isi.keys()].filter((k) => k.startsWith('markas:'))).toHaveLength(3);
    kv.put('markas:1', { nomor: 7, waktu: 0, potongan: 1, data: { bahan: 'rusak' } });
    expect(s.muat()).toMatchObject({ nomor: 6, markas: { bahan: { kayu: 6 } } });
    kv.put('markas:0', { nomor: 6, waktu: 0, potongan: 99, data: markas(6) });
    expect(s.muat()).toMatchObject({ nomor: 5 });
  });

  it.each([1, 2, 3])('membuka simpanan bentuk %i dari versi lama tanpa kehilangan isinya', (bentuk) => {
    const m = markas(33);
    Object.assign(m, { jiwa: 70, anggota: { Sari: { xp: 240, kostum: null } } });
    const { lanjutan: _, cerita, ...lama } = m;
    const perjalanan = { hasil: { bijih: 4 }, xp: 45, jiwa: 5, anggota: ['Sari'], ...(bentuk > 1 && { bekal: ['obor'] }) };
    kv.put('potongan:1', { nomor: 1, data: awal });
    kv.put('markas:1', { nomor: 1, waktu: 0, potongan: 1, pemegang: 0, data: { ...lama, bentuk, perjalanan, ...(bentuk > 2 && { cerita }) } });
    const dibuka = s.muat()!;
    expect(dibuka).toMatchObject({ nomor: 1, markas: { bahan: { kayu: 33 }, jiwa: 70, lanjutan: null, anggota: { Sari: { xp: 240 } }, perjalanan: { hasil: { bijih: 4 }, bekal: bentuk > 1 ? ['obor'] : [] } } });
    expect(s.simpan(dibuka.markas, undefined, 9)).toBe(2);
  });

  it('setiap cadangan memakai potongan yang berlaku saat itu', () => {
    const b = bangunanAwal();
    for (let i = 1; i <= 5; i++) {
      b.pasang({ jenis: 'pagar', isi: 0, ...tempelKisi('pagar', { x: -10 + i * 2, z: -10.9 }, 0, 0) });
      expect(s.simpan(markas(i), b.ringkas(), i)).toBe(i);
    }
    kv.put('markas:2', { nomor: 5, rusak: true, data: null, potongan: 5 });
    expect(s.muat()!.potongan).toHaveLength(awal.length + 4);
  });

  it('bisa dipindahkan utuh ke tim dengan kode baru', () => {
    for (let i = 1; i <= 4; i++) s.simpan(markas(i), i === 1 ? awal : undefined, i);
    const baru = new SimpananTim(new Palsu());
    baru.tempel(s.salin());
    expect(baru.muat()).toEqual(s.muat());
    expect(baru.simpan(markas(9), undefined, 9)).toBe(5);
  });

  it('menolak data yang tidak wajar tanpa menulis apa pun', () => {
    s.simpan(markas(1), awal, 0);
    const tulis = kv.tulis;
    expect(s.simpan(markas(-5), undefined, 1)).toBe('bahan');
    expect(s.simpan({ ...markas(5), jiwa: 1e12 }, undefined, 1)).toBe('jiwa');
    expect(s.simpan('x', awal, 1)).toBe('bentuk');
    expect(s.simpan(markas(5), [...awal, awal[0]], 1)).toBe('potongan bertumpuk');
    // Bangunan yang tidak pernah berdiri tidak boleh punya tingkat.
    const m = markas(5);
    m.bangunan.gudang = 3;
    expect(s.simpan(m, undefined, 1)).toBe('bangunan');
    expect(kv.tulis).toBe(tulis);
    expect(s.muat()!.nomor).toBe(1);
  });

  it('simpanan pertama wajib menyertakan potongan, dan 1.500 potongan masih muat dalam satu pesan', () => {
    expect(s.simpan(markas(1), undefined, 0)).toBe('potongan');
    const b = bangunanAwal();
    for (let i = 0; b.semua.size < 1500; i++) b.pasang({ jenis: 'obor', isi: totalIsi('obor'), putar: 23, x: -26.95 + (i % 53), y: 9, z: -20.15 + Math.floor(i / 53) });
    const pesan = JSON.stringify({ j: 'simpan', markas: markas(1), potongan: b.ringkas() });
    expect(pesan.length).toBeLessThan(65_536);
    expect(s.simpan(markas(1), b.ringkas(), 0)).toBe(1);
  });
});
