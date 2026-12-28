import { beforeAll, describe, expect, it } from 'vitest';
import { bangunanAwal } from '../../bersama/bangun';
import { Fisika } from '../../bersama/gerak';
import { bacaLanjutan } from '../../bersama/lanjutan';
import { adalahArmor, PULANG } from '../../bersama/perlengkapan';
import { markasBaru, type Markas } from '../../bersama/simpanan';
import { petaTim, simpulKini } from '../../bersama/tempat';
import { SimpananTim } from '../../server/simpanan-tim';
import { Markas3d } from './markas-uji';

beforeAll(() => Fisika.siapkan());

/** Menyimpan ke server tiruan, lalu membukanya lagi di sesi yang benar-benar baru. */
function bukaLagi(t: Markas3d, nama: string[]): Markas3d {
  const isi = new Map<string, string>();
  const server = new SimpananTim({ get: (k) => (isi.has(k) ? JSON.parse(isi.get(k)!) : undefined), put: (k, v) => void isi.set(k, JSON.stringify(v)) });
  expect(server.simpan(JSON.parse(JSON.stringify(t.sim.markas.salinan())), bangunanAwal().ringkas(), 0)).toBe(1);
  return new Markas3d(nama, () => {}, server.muat()!.markas);
}
const gudang = (m: Markas) => ({ bahan: m.bahan, bekal: m.bekal, jiwa: m.jiwa });

describe('ekspedisi yang belum selesai', () => {
  it('tersimpan sejak berangkat, dan markas menunggu pilihan host', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat(false);
    const b = bukaLagi(t, ['Sari', 'Budi']);
    expect(b.sim.markas.aktif).toBe(true);
    expect(b.m.lanjutan).toMatchObject({ selesai: false, ekspedisi: { lapis: 1 } });
    // Hanya host yang memutuskan, dan ekspedisi baru tidak bisa dimulai sebelum itu.
    b.aksi(2, { a: 'lanjutan', terus: true });
    expect(b.sim.markas.aktif).toBe(true);
    b.berangkat(false);
    expect(b.sim.markas.aktif).toBe(true);
    b.aksi(1, { a: 'lanjutan', terus: true });
    expect(b.sim.tim.tempat.jenis).toBe('dungeon');
  });

  it('mengabarkan tersimpan hanya setelah titik simpannya diterima server', () => {
    const t = new Markas3d(['Sari']);
    t.berangkat(false);
    const { markas } = t.sim;
    markas.tersimpan(1);
    t.jalan(0.1);
    expect(t.kabar).not.toContain('Kemajuan tersimpan');
    markas.kotor = { data: false, potongan: false, segera: false };
    markas.tersimpan(2);
    t.jalan(0.1);
    expect(t.kabar.match(/Kemajuan tersimpan/g)).toHaveLength(1);
  });

  it('melanjutkan dungeon ketiga dengan peta, senjata, kartu, nyawa, dan hasil yang sama', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat();
    t.selesaikan();
    t.lanjut(simpulKini(t.sim.tim)!.ke[0]!);
    t.bukaPintu();
    t.sim.tim.ekspedisi!.hasil.bijih = 21;
    t.selesaikan();
    t.sim.pemain.get(2)!.nyawa = 37;
    t.lanjut(simpulKini(t.sim.tim)!.ke[0]!);
    const lama = structuredClone(t.sim.tim);
    expect(lama.ekspedisi!.lapis).toBe(3);

    // Urutan masuknya berbeda, jadi nomor pemainnya juga berbeda.
    const b = bukaLagi(t, ['Budi', 'Sari']);
    b.aksi(1, { a: 'lanjutan', terus: true });
    const { tim } = b.sim;
    expect(tim.ekspedisi).toMatchObject({ seed: lama.ekspedisi!.seed, lapis: 3, jalur: lama.ekspedisi!.jalur, hasil: lama.ekspedisi!.hasil, xp: lama.ekspedisi!.xp, absen: {} });
    expect(petaTim(tim)).toEqual(petaTim(lama));
    expect(b.sim.ruangan).toEqual(t.sim.ruangan);
    expect(tim.meja).toEqual(lama.meja);
    expect(tim.pemain[1]).toEqual(lama.pemain[2]);
    expect(tim.pemain[2]).toEqual(lama.pemain[1]);
    expect(b.sim.pemain.get(1)!.nyawa).toBeCloseTo(37, 0);
    // Kartu tim tetap milik orang yang memilihnya.
    const pemilik = (s: typeof lama) => s.ekspedisi!.kartuTim.map((k) => [k.id, s.pemain[k.oleh]!.nama]);
    expect(pemilik(tim)).toEqual(pemilik(lama));
    b.bukaPintu();
    b.selesaikan();
    expect(tim.babak).toBe('peta');
  });

  it('dungeon yang sudah selesai diteruskan dari pemilihan kartu', () => {
    const t = new Markas3d(['Sari']);
    t.berangkat();
    t.sim.bersihkanMonster();
    t.jalan(0.05);
    t.aksi(1, { a: 'pakai', id: t.dekatkan(1, 'gerbang') });
    expect(t.sim.tim.babak).toBe('kartu');
    const b = bukaLagi(t, ['Sari']);
    b.aksi(1, { a: 'lanjutan', terus: true });
    expect(b.sim.tim).toMatchObject({ babak: 'kartu', ekspedisi: { lapis: 1, xp: t.sim.tim.ekspedisi!.xp } });
    expect(b.sim.monster.size).toBe(0);
    const kartu = b.sim.tim.ekspedisi!.tawaran[1]![0]!;
    b.aksi(1, { a: 'kartu', id: kartu });
    b.jalan(0.1);
    b.lanjut(simpulKini(b.sim.tim)!.ke[0]!);
    expect(b.sim.tim).toMatchObject({ babak: 'dungeon', ekspedisi: { lapis: 2 } });
  });

  it('bawaan teman yang belum masuk menunggu sampai ia datang', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat();
    const senjata = t.sim.tim.pemain[2]!.senjata!;
    const nama = ['Sari'];
    const b = bukaLagi(t, nama);
    b.aksi(1, { a: 'lanjutan', terus: true });
    expect(b.sim.tim.ekspedisi!.absen).toHaveProperty('Budi');
    nama.push('Budi');
    b.sim.namaPemain = (id) => nama[id - 1]!;
    b.sim.tambah(2);
    expect(b.sim.tim.pemain[2]).toMatchObject({ nama: 'Budi', senjata, terlambat: false });
    expect(b.sim.tim.ekspedisi!.absen).toEqual({});
  });

  it('teman baru ikut dengan tangan kosong, dan mejanya cukup untuk semua', () => {
    const t = new Markas3d(['Sari']);
    t.berangkat(false);
    const b = bukaLagi(t, ['Sari', 'Budi', 'Cici', 'Dodi']);
    b.aksi(1, { a: 'lanjutan', terus: true });
    expect(b.sim.tim.meja.filter((x) => !adalahArmor(x)).length).toBeGreaterThanOrEqual(4);
    expect(Object.values(b.sim.tim.pemain).map((p) => p.nama)).toEqual(['Sari', 'Budi', 'Cici', 'Dodi']);
  });

  it('hantu menunggu temannya yang masih hidup sebelum bisa meneruskan', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat();
    t.sim.tempur.sakiti(t.sim.pemain.get(1)!, 9_999);
    t.jalan(8);
    expect(t.sim.tim.pemain[1]!.hantu).toBe(true);
    t.selesaikan();
    t.lanjut(simpulKini(t.sim.tim)!.ke[0]!);
    expect(t.m.lanjutan).toMatchObject({ ekspedisi: { lapis: 2 } });
    const sendiri = bukaLagi(t, ['Sari']);
    sendiri.aksi(1, { a: 'lanjutan', terus: true });
    expect(sendiri.sim.markas.aktif).toBe(true);
    const berdua = bukaLagi(t, ['Sari', 'Budi']);
    berdua.aksi(1, { a: 'lanjutan', terus: true });
    expect(berdua.sim.tim).toMatchObject({ babak: 'dungeon', pemain: { 1: { hantu: true }, 2: { hantu: false } } });
    expect(berdua.sim.berdiri.map((p) => p.id)).toEqual([2]);
    berdua.jalan(3);
    expect(berdua.sim.tim.babak).toBe('dungeon');
  });

  it('bekal tidak bertambah atau berkurang, baik diteruskan maupun diakhiri', () => {
    const t = new Markas3d(['Sari'], (m) => (m.bekal = { obor: 3 }));
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'muat', id: 'obor' });
    t.berangkat(false);
    expect(t.m.bekal.obor).toBe(2);
    const terus = bukaLagi(t, ['Sari']);
    // Bekal yang terlanjur diambil di markas kembali dulu ke gudang.
    terus.ke(1, 'mejaPeta');
    terus.aksi(1, { a: 'muat', id: 'obor' });
    terus.aksi(1, { a: 'lanjutan', terus: true });
    expect([terus.m.bekal.obor, terus.sim.tim.pemain[1]!.bekal.filter(Boolean)]).toEqual([2, ['obor']]);
    const akhir = bukaLagi(t, ['Sari']);
    akhir.aksi(1, { a: 'lanjutan', terus: false });
    expect(akhir.m).toMatchObject({ bekal: { obor: 3 }, lanjutan: null, perjalanan: null });
  });

  it('mengakhiri memasukkan hasil dungeon yang selesai satu kali saja', () => {
    const t = new Markas3d(['Sari']);
    t.berangkat();
    t.sim.tim.ekspedisi!.hasil = { bijih: 12 };
    t.selesaikan();
    const b = bukaLagi(t, ['Sari']);
    expect(b.m.bahan.bijih).toBe(0);
    b.aksi(1, { a: 'lanjutan', terus: false });
    expect(b.m).toMatchObject({ bahan: { bijih: 12 }, lanjutan: null, perjalanan: null, ekspedisi: 1 });
    const sesudah = structuredClone(gudang(b.m));
    b.aksi(1, { a: 'lanjutan', terus: false });
    expect(gudang(b.m)).toEqual(sesudah);
    expect(bukaLagi(b, ['Sari']).m.lanjutan).toBeNull();
  });

  it('pulang dan gugur menghapus titik simpannya', () => {
    const pulang = new Markas3d(['Sari']);
    pulang.berangkat();
    pulang.selesaikan();
    pulang.lanjut(PULANG);
    expect(pulang.m.lanjutan).toBeNull();
    const gugur = new Markas3d(['Sari', 'Budi']);
    gugur.berangkat();
    expect(gugur.m.lanjutan).not.toBeNull();
    for (const p of gugur.sim.pemain.values()) gugur.sim.tempur.sakiti(p, 9_999);
    gugur.jalan(8);
    expect(gugur.sim.tim.babak).toBe('hasil');
    expect(gugur.m.lanjutan).toBeNull();
  });
});

describe('data ekspedisi dari luar', () => {
  const sah = () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.berangkat();
    t.selesaikan();
    t.lanjut(simpulKini(t.sim.tim)!.ke[0]!);
    return JSON.parse(JSON.stringify(t.m.lanjutan));
  };

  it('yang wajar terbaca utuh', () => {
    const l = sah();
    expect(JSON.parse(JSON.stringify(bacaLanjutan(l)))).toEqual(l);
  });

  it.each([
    ['bukan objek', () => 'x'],
    ['senjata tidak dikenal', (l) => (l.pemain[0].bawaan.senjata.id = 'pedangCahaya')],
    ['kartu tidak dikenal', (l) => l.pemain[0].bawaan.kartu.push('x')],
    ['jalur tidak cocok dengan lapisnya', (l) => l.ekspedisi.jalur.pop()],
    ['hasil negatif', (l) => (l.ekspedisi.hasil = { kayu: -4 })],
    ['nama kotor', (l) => (l.pemain[0].bawaan.nama = '<b>\u0000')],
    ['nyawa bukan angka', (l) => (l.pemain[0].nyawa = 'penuh')],
    ['terlalu banyak pemain', (l) => (l.pemain = Array(13).fill(l.pemain[0]))],
    ['tanpa pemain', (l) => (l.pemain = [])],
  ] as [string, (l: any) => unknown][])('menolak %s', (_, ubah) => {
    const l = sah();
    const hasil = ubah(l);
    expect(bacaLanjutan(typeof hasil === 'string' && hasil === 'x' ? hasil : l)).toBeNull();
  });

  it('ekspedisi yang rusak tidak menggagalkan simpanan markasnya', () => {
    const isi = new Map<string, unknown>();
    const server = new SimpananTim({ get: (k) => isi.get(k) as never, put: (k, v) => void isi.set(k, v) });
    const m = { ...markasBaru(), jiwa: 9, lanjutan: { rusak: true } };
    expect(server.simpan(m, bangunanAwal().ringkas(), 0)).toBe(1);
    expect(server.muat()!.markas).toMatchObject({ jiwa: 9, lanjutan: null });
  });

  it('peta yang tidak dikenali lagi langsung diakhiri, dan hasilnya tetap masuk gudang', () => {
    const l = sah();
    l.ekspedisi.jalur[1] = 7;
    const t = new Markas3d(['Sari'], (m) => Object.assign(m, { lanjutan: bacaLanjutan(l), perjalanan: { hasil: { bijih: 5 }, xp: 10, jiwa: 0, anggota: ['Sari'], bekal: [] } }));
    expect(t.m).toMatchObject({ lanjutan: null, perjalanan: null, bahan: { bijih: 5 } });
  });
});
