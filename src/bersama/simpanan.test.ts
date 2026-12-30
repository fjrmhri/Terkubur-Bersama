import { describe, expect, it } from 'vitest';
import { ID_BANGUNAN, KAPASITAS, UPGRADE } from '../data/markas';
import { buatAcak } from './acak';
import { biayaTingkat, bayar, beliUpgrade, biayaLevel, catatPakai, cukup, daftarkan, denganPengumpul, kapasitas, levelDariXp, makanBersama, markasBaru, masakIkan, naikkanTingkat, naikLevel, naikRarity, periksaMarkas, racik, simpanBahan, terimaPulang, xpNaik, type Markas } from './simpanan';
import { isiArmor, isiMeja } from './tawaran';
import { buatPeta } from './peta';

const kaya = (ubah: Partial<Markas> = {}): Markas => {
  const m = markasBaru();
  for (const b of ID_BANGUNAN) m.bangunan[b] = 3;
  for (const b of Object.keys(m.bahan) as (keyof typeof m.bahan)[]) m.bahan[b] = 2000;
  return Object.assign(m, { jiwa: 100_000 }, ubah);
};

describe('bahan', () => {
  it('tidak melewati kapasitas gudang, dan hanya yang masuk yang dilaporkan', () => {
    const m = markasBaru();
    expect(kapasitas(m)).toBe(200);
    expect(simpanBahan(m, { kayu: 500, bijih: 30 })).toEqual({ kayu: 120, bijih: 30 });
    expect(m.bahan.kayu).toBe(200);
  });

  it('lima Serpihan Jantung bernilai satu Jantung Bos', () => {
    const m = markasBaru();
    Object.assign(m.bahan, { jantung: 1, serpihan: 9 });
    expect(cukup(m, { jantung: 3 })).toBe(false);
    expect(bayar(m, { jantung: 2 })).toBe(true);
    expect([m.bahan.jantung, m.bahan.serpihan]).toEqual([0, 4]);
    expect(bayar(m, { jantung: 1 })).toBe(false);
  });

  it('biaya yang tidak cukup tidak mengurangi apa pun', () => {
    const m = markasBaru();
    expect(bayar(m, { kayu: 10, batu: 999 })).toBe(false);
    expect(m.bahan.kayu).toBe(80);
  });
});

describe('level dan bangunan', () => {
  it('XP naik level sesuai rumus dan berhenti di level 20', () => {
    expect([xpNaik(1), xpNaik(2), xpNaik(19)]).toEqual([100, 140, 820]);
    expect(levelDariXp(99).level).toBe(1);
    expect(levelDariXp(240)).toEqual({ level: 3, sisa: 0, butuh: 180 });
    expect(levelDariXp(9e5).level).toBe(20);
  });

  it('tingkat 2 dan 3 memakai kelipatan biaya dan Bijih', () => {
    expect(biayaTingkat('dapur', 2)).toEqual({ kayu: 120, batu: 80, bijih: 40 });
    expect(biayaTingkat('dapur', 3)).toEqual({ kayu: 240, batu: 160, bijih: 100 });
    const m = kaya();
    m.bangunan.kebun = 0;
    expect(naikkanTingkat(m, 'kebun')).toBe(false);
    expect(naikkanTingkat(m, 'dapur')).toBe(false);
    m.bangunan.dapur = 1;
    expect(naikkanTingkat(m, 'dapur')).toBe(true);
    expect(m.bahan.bijih).toBe(1960);
  });

  it('bekal hanya bisa dibuat di bangunan dan tingkat yang benar', () => {
    const m = kaya();
    m.bangunan.alkimia = 1;
    expect(racik(m, 'potionAmarah')).toBe(false);
    expect(racik(m, 'potionNyawa', 3)).toBe(true);
    expect(m.bekal.potionNyawa).toBe(7);
    expect(m.bahan.herbal).toBe(1991);
    expect(racik(m, 'potionNyawa', -2)).toBe(false);
    expect(racik(m, 'potionNyawa', 1.5)).toBe(false);
  });

  it('makan bersama hanya sekali per ekspedisi, dan ikan menjadi bahan makanan', () => {
    const m = markasBaru();
    m.ikan = 3;
    for (let i = 0; i < 3; i++) expect(masakIkan(m)).toBe(true);
    expect(masakIkan(m)).toBe(false);
    expect(makanBersama(m)).toBe(true);
    expect(m.makan).toBe(0.05);
    m.bahan.makanan = 50;
    expect(makanBersama(m)).toBe(false);
  });

  it('harga upgrade permanen naik per tingkat dan dibatasi Altar Jiwa', () => {
    const m = kaya({ jiwa: 1500 });
    for (let i = 0; i < 5; i++) expect(beliUpgrade(m, 'tubuhKuat')).toBe(true);
    expect(m.jiwa).toBe(0);
    m.jiwa = 5000;
    expect(beliUpgrade(m, 'tubuhKuat')).toBe(false);
    m.bangunan.altarJiwa = 1;
    expect(beliUpgrade(m, 'tasBesar') && beliUpgrade(m, 'tasBesar')).toBe(true);
    expect(beliUpgrade(m, 'tasBesar')).toBe(false);
    expect(UPGRADE.tasBesar.maks).toBe(4);
  });

  it('hasil ekspedisi masuk gudang bersama XP dan panen', () => {
    const m = markasBaru();
    Object.assign(m.bangunan, { kebun: 1, kandang: 2 });
    m.upgrade.tanganPengumpul = 2;
    const hasil = denganPengumpul(m, { bijih: 30 });
    expect(hasil).toEqual({ bijih: 33 });
    m.perjalanan = { hasil, xp: 0, jiwa: 0, anggota: [], bekal: [] };
    const { panen } = terimaPulang(m, { hasil, xp: 250, jiwa: 40, anggota: ['Sari', 'Budi'], bekal: [] });
    expect(panen).toEqual({ herbal: 8, makanan: 26, kulit: 18 });
    expect(m).toMatchObject({ jiwa: 40, ekspedisi: 1, perjalanan: null, bahan: { bijih: 33, kulit: 18 }, anggota: { Sari: { xp: 250 }, Budi: { xp: 250 } } });
  });
});

describe('Arsip Perlengkapan', () => {
  it('mencatat pemakaian, dan rarity menuntut level tertentu', () => {
    const m = kaya();
    expect(naikLevel(m, 'janjiAlgojo')).toBe(false);
    catatPakai(m, 'janjiAlgojo');
    catatPakai(m, 'janjiAlgojo');
    expect(m.arsip.janjiAlgojo).toEqual({ level: 1, rarity: 0, dipakai: 2 });
    expect(biayaLevel('janjiAlgojo', 3)).toEqual({ bijih: 30, inti: 3 });
    expect(biayaLevel('zirahTulang', 3)).toEqual({ kulit: 24, inti: 3 });
    expect(naikRarity(m, 'janjiAlgojo')).toBe(false);
    for (let i = 0; i < 3; i++) naikLevel(m, 'janjiAlgojo');
    expect(naikRarity(m, 'janjiAlgojo')).toBe(true);
    m.bangunan.arsip = 1;
    expect(naikLevel(m, 'janjiAlgojo')).toBe(false);
  });

  it('upgrade muncul pada tawaran meja ekspedisi berikutnya, dan lebih sering keluar', () => {
    const simpul = Array.from({ length: 40 }, (_, i) => buatPeta(1, i).lapis.flat()).flat().find((s) => s.armor && s.jenis !== 'elite' && s.senjata.includes('pedang'))!;
    const arsip: Markas['arsip'] = { janjiAlgojo: { level: 6, rarity: 1, dipakai: 1 }, zirahTulang: { level: 5, rarity: 1, dipakai: 1 }, taringGerhana: { level: 1, rarity: 0, dipakai: 4 } };
    let [biasa, naik] = [0, 0];
    for (let seed = 1; seed <= 400; seed++) {
      const meja = isiMeja(buatAcak(seed), simpul, 1, 5, 1, 0, arsip);
      for (const s of meja) {
        if (s.id === 'janjiAlgojo') {
          naik++;
          expect(s.level).toBe(6);
          expect(s.rarity).toBeGreaterThanOrEqual(1);
        } else expect(s.level).toBe(1);
      }
      biasa += isiMeja(buatAcak(seed), simpul, 1, 5, 1).filter((s) => s.id === 'janjiAlgojo').length;
      for (const a of isiArmor(buatAcak(seed), simpul, 1, 4, 1, arsip)) if (a.id === 'zirahTulang') expect(a).toMatchObject({ level: 5 });
    }
    expect(naik).toBeGreaterThan(biasa * 1.2);
  });
});

describe('pemeriksaan simpanan', () => {
  const rusak = (ubah: (m: Markas) => void) => {
    const m = kaya();
    catatPakai(m, 'janjiAlgojo');
    daftarkan(m, 'Sari');
    ubah(m);
    return periksaMarkas(JSON.parse(JSON.stringify(m)));
  };

  it('menerima markas baru dan markas yang sudah penuh', () => {
    expect(periksaMarkas(markasBaru())).toBeNull();
    expect(rusak(() => {})).toBeNull();
    expect(rusak((m) => (m.perjalanan = { hasil: { kayu: 5 }, xp: 45, jiwa: 40, anggota: ['Sari'], bekal: [] }))).toBeNull();
  });

  it.each<[string, (m: Markas) => void]>([
    ['bahan', (m) => (m.bahan.kayu = -1)],
    ['bahan', (m) => (m.bahan.kayu = KAPASITAS[3] + 1)],
    ['bahan', (m) => (m.bahan.kayu = 1.5)],
    ['bahan', (m) => Object.assign(m.bahan, { emas: 1 })],
    ['jiwa', (m) => (m.jiwa = Number.NaN)],
    ['bangunan', (m) => (m.bangunan.gudang = 4)],
    ['bangunan', (m) => (m.bangunan.mejaPeta = 0)],
    ['arsip', (m) => (m.arsip.janjiAlgojo!.level = 11)],
    ['arsip', (m) => (m.arsip.janjiAlgojo!.rarity = 3)],
    ['arsip', (m) => Object.assign(m.arsip, { pedangDewa: { level: 1, rarity: 0, dipakai: 0 } })],
    ['upgrade', (m) => (m.upgrade.mataPandaiBesi = 2)],
    ['wilayah', (m) => (m.wilayah = 3)],
    ['makan', (m) => (m.makan = 0.5)],
    ['hadiah', (m) => (m.hiasan = ['panji', 'panji'])],
    ['anggota', (m) => (m.anggota['<b>x</b>'.repeat(4)] = { xp: 0, kostum: null })],
    ['anggota', (m) => (m.anggota.Sari!.kostum = 'algojo')],
    ['perjalanan', (m) => (m.perjalanan = { hasil: { kayu: 99_999 }, xp: 0, jiwa: 0, anggota: [], bekal: [] })],
    ['bentuk', (m) => (m.bentuk = 99)],
    ['bentuk', (m) => Object.assign(m, { curang: true })],
  ])('menolak %s yang tidak wajar', (alasan, ubah) => {
    expect(rusak(ubah)).toBe(alasan);
  });

  it.each([null, 1, 'x', [], {}])('menolak %j', (d) => expect(periksaMarkas(d)).toBe('bentuk'));
});
