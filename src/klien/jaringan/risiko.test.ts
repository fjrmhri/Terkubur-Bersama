import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika } from '../../bersama/gerak';
import { PULANG, type Armor } from '../../bersama/perlengkapan';
import { sifatPemain } from '../../bersama/sifat';
import { markasBaru, periksaMarkas, type Markas } from '../../bersama/simpanan';
import { peredamHantu } from '../../bersama/suara';
import { ID_BEKAL, type IdBekal } from '../../data/bekal';
import { HANTU, JATUH } from '../../data/karakter';
import { UPGRADE } from '../../data/markas';
import { cabangBerikut } from '../../bersama/tempat';
import { Markas3d } from './markas-uji';
import { bacaPotret, tulisPotret } from './paket';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

const jatuhkan = (t: Markas3d, id: number) => t.sim.tempur.sakiti(t.sim.pemain.get(id)!, 9_999);
const ARMOR: Armor = { n: 5, id: 'zirahTulang', level: 1, rarity: 0, tanda: 'gema', sisa: 50 };

/** Host baru yang meneruskan dari potret dan keadaan tim terakhir, seperti di `Sesi`. */
function gantiHost(lama: Simulasi, pergi: number, host: number, nama: string[]): Simulasi {
  const potret = bacaPotret(tulisPotret(lama.potret()))!;
  const baru = new Simulasi(lama.ruangan, lama.fisika, { potret, tim: structuredClone(lama.tim), bangunan: lama.markas.bangunan });
  baru.idHost = host;
  baru.namaPemain = (id) => nama[id - 1]!;
  for (const id of baru.idTercatat) if (id === pergi) baru.hapus(id);
  return baru;
}

describe('semua pemain gugur', () => {
  it('kehilangan persis yang tertulis di tabel desain, dan sisanya aman', () => {
    const t = new Markas3d(['Sari', 'Budi'], (m) => {
      m.jiwa = 90;
      Object.assign(m.bahan, { kayu: 70, bijih: 12 });
      Object.assign(m.bangunan, { altarJiwa: 1, kebun: 1, arsip: 3 });
      Object.assign(m.upgrade, { tubuhKuat: 1, tasBesar: 1 });
      m.arsip.janjiAlgojo = { level: 4, rarity: 0, dipakai: 9 };
      m.anggota.Sari = { xp: 240, kostum: null };
    });
    const { sim, m } = t;
    t.ke(1, 'mejaPeta');
    for (const id of ['obor', 'potionNyawa'] as const) t.aksi(1, { a: 'muat', id });
    t.berangkat();
    Object.assign(sim.tim.ekspedisi!, { hasil: { bijih: 30, kulit: 5 } });
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    t.bukaPintu();
    sim.tim.pemain[2]!.armor = { ...ARMOR };
    const sebelum = structuredClone(m);
    expect(sebelum.perjalanan).toMatchObject({ hasil: { bijih: 30, kulit: 5 }, xp: 45, jiwa: 40, bekal: ['obor', 'potionNyawa'] });
    const bawaan = structuredClone(sim.tim.pemain);

    jatuhkan(t, 1);
    t.jalan(HANTU.jedaKalah + 2);
    expect(sim.tim.babak).toBe('dungeon');
    jatuhkan(t, 2);
    t.jalan(HANTU.jedaKalah + 0.2);
    const e = sim.tim.ekspedisi!;
    expect(sim.tim.babak).toBe('hasil');
    expect(e.akhir).toBe('gugur');

    // Hilang: bahan dari ekspedisi, senjata dan armor yang dipakai, semua kartu, sisa bekal.
    expect(e.hilang).toMatchObject({ hasil: { bijih: 30, kulit: 5 }, jiwa: 40 });
    expect(e.hilang!.bawaan.map((b) => [b.nama, b.senjata, b.armor, b.kartu, b.bekal])).toEqual(
      [1, 2].map((id) => [bawaan[id]!.nama, bawaan[id]!.senjata, bawaan[id]!.armor, bawaan[id]!.kartu, bawaan[id]!.bekal]),
    );
    for (const id of [1, 2]) {
      expect(sim.tim.pemain[id]).toMatchObject({ senjata: null, armor: null, kartu: [], hantu: false });
      expect(sim.tim.pemain[id]!.bekal.every((b) => b === null)).toBe(true);
    }
    expect(e.masuk).toEqual({});

    sim.markas.masuk();
    // Aman: level dan XP, Arsip Perlengkapan, isi gudang, bangunan, upgrade permanen.
    const { perjalanan, lanjutan, anggota, ekspedisi, ...sisa } = m;
    const { perjalanan: _, lanjutan: _titik, anggota: anggotaLama, ekspedisi: ke, ...sisaLama } = sebelum;
    expect([perjalanan, lanjutan]).toEqual([null, null]);
    expect(ekspedisi).toBe(ke + 1);
    // Kebun tetap panen, karena markas tidak ikut kalah.
    expect(sisa).toEqual({ ...sisaLama, bahan: { ...sisaLama.bahan, herbal: 8, makanan: 10 } });
    // XP dari dungeon yang sudah selesai ikut aman.
    expect(anggota.Sari!.xp).toBe(anggotaLama.Sari!.xp + 45);
    expect(periksaMarkas(m)).toBeNull();
    expect(m.bekal.obor).toBe(sebelum.bekal.obor);
  });

  it('pemain solo bangkit satu kali dengan setengah nyawa, lalu kalah di kali berikutnya', () => {
    const t = new Markas3d(['Sari']);
    const { sim } = t;
    t.berangkat();
    sim.bersihkanMonster();
    const p = sim.pemain.get(1)!;
    jatuhkan(t, 1);
    expect(sim.tim.pemain[1]!.hantu).toBe(false);
    expect(sim.tim.ekspedisi!.bangkit).toBe(0);
    t.jalan(JATUH.lama + 0.1);
    expect(p.nyawa).toBe(p.sifat.nyawaMaks * 0.5);
    jatuhkan(t, 1);
    expect(sim.tim.pemain[1]!.hantu).toBe(true);
    t.jalan(HANTU.jedaKalah + 0.2);
    expect(sim.tim.ekspedisi!.akhir).toBe('gugur');
  });
});

describe('hantu', () => {
  it('melayang menembus dinding, tidak diserang, tidak bersuara, dan tidak bisa menyentuh barang', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    const { sim } = t;
    t.berangkat();
    sim.bersihkanMonster();
    const p = sim.pemain.get(1)!;
    jatuhkan(t, 1);
    const dari = { ...p.gerak };
    t.jalan(2, { 1: { maju: 1, lari: true, angguk: 0.1, volume: 4, serang: true } });
    // Pintu ada di depannya. Pemain biasa berhenti, hantu lewat.
    expect(dari.z - p.gerak.z).toBeGreaterThan(HANTU.lari * 1.8);
    expect(p.gerak.y).toBeGreaterThan(0.5);
    expect(p.jarakSuara).toBe(0);
    t.jalan(20, { 1: { maju: 1, lari: true, lompat: true } });
    expect(p.gerak.y).toBe(HANTU.tinggiMaks);
    expect(p.gerak.z).toBeCloseTo(sim.fisika.tepi.z[0], 5);
    expect(sim.berdiri.map((q) => q.id)).toEqual([2]);
    const peti = sim.ruangan.objek.find((o) => o.jenis === 'peti' || o.jenis === 'sumber')!;
    Object.assign(p.gerak, { x: peti.x, z: peti.z });
    t.aksi(1, { a: 'pakai', id: peti.id });
    expect(sim.tim.objek[peti.id]).toBeUndefined();
    expect(p.kerja).toBeNull();
    sim.tempur.lukai(p, null, 50, false, 0, 1);
    expect(sim.tempur.sembuhkan(p, 50)).toBe(0);
    expect(sim.potret().pemain[0]).toMatchObject({ hantu: true, jatuh: false, nyawa: 0 });
  });

  it('suaranya hanya terdengar teman sampai lima meter', () => {
    expect(peredamHantu(0)).toBe(1);
    expect(peredamHantu(4.9)).toBeGreaterThan(0);
    expect(peredamHantu(5)).toBe(0);
  });

  it('hidup kembali dengan setengah nyawa di altar, dan ikut ke dungeon berikutnya kalau belum menemukannya', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    const { sim } = t;
    t.berangkat();
    sim.bersihkanMonster();
    jatuhkan(t, 2);
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    expect(sim.tim.pemain[2]!.hantu).toBe(true);
    // Hantu tidak memilih senjata, jadi pintunya tidak menunggu dia.
    t.bukaPintu();
    expect(sim.ekspedisi.tertidur).toBe(false);
    sim.ruangan.objek.push({ ...sim.ruangan.objek[0]!, id: 901, jenis: 'altar', x: 0, z: 0 });
    const [a, b] = [sim.pemain.get(1)!, sim.pemain.get(2)!];
    a.nyawa = 10;
    t.aksi(1, { a: 'pakai', id: t.dekatkan(1, 'altar') });
    expect(a.nyawa).toBe(a.sifat.nyawaMaks);
    expect(sim.tim.pemain[2]!.hantu).toBe(false);
    expect(b.nyawa).toBe(b.sifat.nyawaMaks * 0.5);
    expect(Math.hypot(b.gerak.x - a.gerak.x, b.gerak.z - a.gerak.z)).toBeLessThan(0.01);
    expect(sim.berdiri).toHaveLength(2);
  });
});

describe('teman terlambat dan pemain terputus', () => {
  it('teman yang datang setelah pintu terbuka menonton dulu, lalu ikut di Ruang Persenjataan berikutnya', () => {
    const t = new Markas3d(['Sari', 'Budi', 'Tono']);
    const { sim } = t;
    sim.hapus(2);
    sim.hapus(3);
    t.berangkat(false);
    sim.tambah(2);
    expect(sim.tim.pemain[2]!.terlambat).toBe(false);
    t.bukaPintu();
    sim.bersihkanMonster();
    sim.tambah(3);
    expect(sim.tim.pemain[3]!.terlambat).toBe(true);
    expect(sim.potret().pemain.find((p) => p.id === 3)!.hantu).toBe(true);
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    expect(sim.tim.pemain[3]!.terlambat).toBe(false);
    expect(sim.berdiri).toHaveLength(3);
    t.bukaPintu();
    expect(sim.tim.pemain[3]!.senjata).not.toBeNull();
    expect(sim.ekspedisi.tertidur).toBe(false);
  });

  it('pemain terputus kembali dengan bawaan, nyawa, dan letak yang sama walau nomornya berubah', () => {
    const t = new Markas3d(['Sari', 'Budi', 'Budi']);
    const { sim } = t;
    sim.hapus(3);
    t.ke(2, 'mejaPeta');
    t.aksi(2, { a: 'muat', id: 'potionNyawa' });
    t.berangkat();
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    t.bukaPintu();
    sim.bersihkanMonster();
    const p = sim.pemain.get(2)!;
    p.nyawa = 37;
    Object.assign(p.gerak, { x: p.gerak.x + 1, z: p.gerak.z });
    sim.tim.pemain[2]!.kartu = ['kulitSalju'];
    sim.tim.ekspedisi!.kartuTim = [{ id: 'napasBeku', sampai: 99, oleh: 2 }];
    const lama = structuredClone(sim.tim.pemain[2]!);
    const di = { ...p.gerak };
    const meja = sim.tim.meja.length;
    expect(lama).toMatchObject({ bekal: ['potionNyawa', null, null, null, null, null], lelah: 5 });
    expect(lama.senjata).not.toBeNull();
    sim.hapus(2);
    expect(Object.keys(sim.tim.ekspedisi!.absen)).toEqual(['Budi']);
    expect(sim.tim.meja).toHaveLength(meja);
    t.jalan(3);
    sim.tambah(3);
    expect(sim.tim.pemain[3]).toEqual(lama);
    expect(sim.tim.ekspedisi!.kartuTim[0]!.oleh).toBe(3);
    expect(sim.tim.ekspedisi!.absen).toEqual({});
    const q = sim.pemain.get(3)!;
    expect(q.nyawa).toBe(37);
    expect(q.gerak).toMatchObject({ x: di.x, z: di.z });

    // Tersambung lagi sebelum karakter lamanya dianggap pergi.
    sim.tambah(2);
    expect(sim.tim.pemain[2]!.terlambat).toBe(true);
    sim.hapus(3);
    expect(sim.tim.pemain[2]).toEqual(lama);
    expect(sim.pemain.get(2)!.nyawa).toBe(37);
  });

  it('gangguan jaringan tidak dihitung kalah: yang tersisa membawa hasil dungeon terakhir', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    const { sim, m } = t;
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'muat', id: 'obor' });
    t.berangkat();
    sim.tim.ekspedisi!.hasil = { bijih: 30 };
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    t.bukaPintu();
    sim.bersihkanMonster();
    sim.tim.ekspedisi!.hasil = { bijih: 44 };
    jatuhkan(t, 1);
    sim.hapus(2);
    t.jalan(HANTU.tungguPutus - 1);
    expect(sim.tim.babak).toBe('dungeon');
    t.jalan(1.5);
    expect(sim.tim.ekspedisi).toMatchObject({ akhir: 'putus', hasil: { bijih: 30 }, masuk: { bijih: 30 }, hilang: null });
    expect(m).toMatchObject({ bahan: { bijih: 30 }, jiwa: 40, perjalanan: null, anggota: { Sari: { xp: 45 }, Budi: { xp: 45 } } });
    sim.markas.masuk();
    expect(m.bekal.obor).toBe(markasBaru().bekal.obor);
  });
});

describe('pergantian host', () => {
  it('melanjutkan pertarungan yang sama, dan host lama kembali dengan bawaannya', () => {
    const nama = ['Sari', 'Budi', 'Sari'];
    const t = new Markas3d(nama.slice(0, 2));
    t.berangkat();
    const { sim } = t;
    sim.tim.pemain[1]!.armor = { ...ARMOR };
    sim.pemain.get(1)!.nyawa = 61;
    const m = [...sim.monster.values()][0]!;
    m.nyawa = 23;
    const lama = structuredClone(sim.tim.pemain[1]!);
    const baru = gantiHost(sim, 1, 2, nama);
    expect(baru.monster.size).toBe(sim.monster.size);
    expect(baru.monster.get(m.id)!.nyawa).toBe(23);
    expect(baru.idPemain).toEqual([2]);
    expect(baru.tim.pemain[2]!.senjata).toEqual(sim.tim.pemain[2]!.senjata);
    expect(baru.ekspedisi.tertidur).toBe(false);
    for (let i = 0; i < 20; i++) baru.langkah();
    baru.tambah(3);
    expect(baru.tim.pemain[3]).toEqual(lama);
    expect(baru.pemain.get(3)!.nyawa).toBe(61);
    expect(baru.berdiri).toHaveLength(2);
  });

  it('hantu dan potion yang bekerja ikut diteruskan', () => {
    const t = new Markas3d(['Sari', 'Budi', 'Tono']);
    t.berangkat();
    t.sim.bersihkanMonster();
    jatuhkan(t, 2);
    t.sim.pemain.get(3)!.ramuan.potionAmarah = 20;
    const baru = gantiHost(t.sim, 1, 2, ['Sari', 'Budi', 'Tono']);
    expect(baru.berdiri.map((p) => p.id)).toEqual([3]);
    expect(baru.pemain.get(3)!.ramuan.potionAmarah).toBeGreaterThan(0);
  });

  it('kalau host baru belum punya keadaan tim, markas dibuka, dan ekspedisinya bisa diakhiri dengan hasil dungeon terakhir', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'muat', id: 'obor' });
    t.berangkat();
    // Belum satu dungeon pun selesai: hanya bekal yang kembali, tanpa panen.
    const awal = structuredClone(t.sim.markas.salinan());
    const a = new Markas3d(['Budi'], () => {}, awal);
    a.aksi(1, { a: 'lanjutan', terus: false });
    expect(a.m).toMatchObject({ perjalanan: null, ekspedisi: 0, bekal: { obor: markasBaru().bekal.obor } });
    t.sim.tim.ekspedisi!.hasil = { bijih: 30 };
    t.selesaikan();
    t.lanjut(cabangBerikut(t.sim.tim)[0]!.nomor);
    t.sim.tim.ekspedisi!.hasil = { bijih: 99 };
    const tersimpan: Markas = t.sim.markas.salinan();
    expect(periksaMarkas(tersimpan)).toBeNull();
    const b = new Markas3d(['Budi'], () => {}, structuredClone(tersimpan));
    expect(b.sim.tim).toMatchObject({ tempat: { jenis: 'markas' }, ekspedisi: null });
    expect(b.m).toMatchObject({ bahan: { bijih: 0 }, lanjutan: { ekspedisi: { lapis: 2 } } });
    b.aksi(1, { a: 'lanjutan', terus: false });
    expect(b.m).toMatchObject({ perjalanan: null, bahan: { bijih: 30 }, jiwa: 40, ekspedisi: 1, bekal: { obor: markasBaru().bekal.obor } });
    expect(b.kabar + b.sim.ambilKejadian().map((k) => (k.j === 'kabar' ? k.teks : '')).join()).toContain('diselamatkan');
  });
});

describe('bekal', () => {
  const siapkan = () => {
    const t = new Markas3d(['Sari']);
    t.berangkat();
    t.sim.bersihkanMonster();
    return { t, sim: t.sim, p: t.sim.pemain.get(1)! };
  };
  const pakai = (t: Markas3d, id: IdBekal): boolean => {
    const b = t.sim.tim.pemain[1]!;
    b.bekal[2] = id;
    t.aksi(1, { a: 'bekal', slot: 2 });
    return t.sim.tim.pemain[1]!.bekal[2] === null;
  };

  it('setiap bekal hanya habis kalau ada gunanya', () => {
    const { t } = siapkan();
    expect(ID_BEKAL.filter((id) => pakai(t, id))).toEqual(['potionSenyap', 'potionAmarah']);
  });

  it('Potion Nyawa, Penawar, Roti Asap, Sup Tulang, dan Kit Reparasi memulihkan sesuai tabel', () => {
    const { t, sim, p } = siapkan();
    p.nyawa = 20;
    p.debuff.racun = 9;
    p.debuff.membeku = 9;
    p.gerak.stamina = 30;
    sim.tim.pemain[1]!.lelah = 15;
    sim.tim.pemain[1]!.armor = { ...ARMOR };
    sim.hitungSemua();
    expect(p.sifat.staminaMaks).toBe(85);
    expect(pakai(t, 'penawar')).toBe(true);
    expect(p.debuff).toEqual({ membeku: 9 });
    expect(pakai(t, 'potionNyawa')).toBe(true);
    // Tanda senjata bisa mengubah penyembuhan yang diterima.
    expect(p.nyawa).toBeCloseTo(20 + 35 * p.sifat.sembuhTerima);
    expect(pakai(t, 'rotiAsap')).toBe(true);
    expect(p.gerak.stamina).toBe(70);
    expect(pakai(t, 'supTulang')).toBe(true);
    expect(p.sifat.staminaMaks).toBe(100);
    expect(pakai(t, 'kitReparasi')).toBe(true);
    expect(sim.tim.pemain[1]!.armor!.sisa).toBe(70);
  });

  it('Potion Senyap mengurangi semua suara, dan Potion Amarah menambah damage selama 60 detik', () => {
    const { t, sim, p } = siapkan();
    t.jalan(0.5, { 1: { maju: 1, lari: true, putar: 0.4 } });
    const biasa = p.jarakSuara;
    pakai(t, 'potionSenyap');
    t.jalan(0.5, { 1: { maju: 1, lari: true, putar: 0.4 } });
    expect(p.jarakSuara).toBeCloseTo(biasa / 2);
    pakai(t, 'potionAmarah');
    expect(sim.potret().pemain[0]!.ramuan).toBe(3);
    t.jalan(46);
    expect(p.ramuan.potionSenyap).toBeUndefined();
    t.jalan(15);
    expect(p.ramuan).toEqual({});
  });

  it('paling banyak tiga buff sementara, dan yang paling cepat habis digeser', () => {
    const { t, sim, p } = siapkan();
    const irama = (sisa: number) => ({ sisa, kuat: 0.1, pulih: 0, langkah: 0, oleh: 9 });
    p.irama = { serang: irama(3), bertahan: irama(8) };
    pakai(t, 'potionAmarah');
    pakai(t, 'potionSenyap');
    expect(Object.keys(p.irama)).toEqual(['bertahan']);
    expect(Object.keys(p.ramuan).sort()).toEqual(['potionAmarah', 'potionSenyap']);
    expect(sim.tim.pemain[1]!.bekal[2]).toBeNull();
  });

  it('batas stamina turun lima setiap dungeon selesai', () => {
    const { t, sim } = siapkan();
    t.selesaikan();
    t.lanjut(cabangBerikut(sim.tim)[0]!.nomor);
    expect(sim.pemain.get(1)!.sifat.staminaMaks).toBe(95);
    t.bukaPintu();
    t.selesaikan();
    t.lanjut(PULANG);
    sim.markas.masuk();
    expect(sim.pemain.get(1)!.sifat.staminaMaks).toBe(100);
  });
});

describe('enam upgrade permanen', () => {
  it('semuanya terasa di dalam ekspedisi', () => {
    const t = new Markas3d(['Sari', 'Budi'], (m) => {
      m.bangunan.altarJiwa = 3;
      Object.assign(m.upgrade, { tubuhKuat: 2, napasPanjang: 2, tasBesar: 2, tanganPengumpul: 2, mataPandaiBesi: 2, lemparUlang: 2 });
    });
    const { sim, m } = t;
    expect(Object.keys(UPGRADE)).toHaveLength(6);
    const dasar = new Markas3d(['Sari', 'Budi']);
    t.berangkat(false);
    dasar.berangkat(false);
    const [kuat, biasa] = [sifatPemain(sim.tim, 1), sifatPemain(dasar.sim.tim, 1)];
    expect(kuat.nyawaMaks).toBe(106);
    expect(kuat.staminaMaks).toBeGreaterThan(biasa.staminaMaks);
    expect(sim.tim.pemain[1]!.bekal.length).toBeGreaterThan(dasar.sim.tim.pemain[1]!.bekal.length);
    expect(sim.tim.meja.length).toBe(dasar.sim.tim.meja.length + 2);
    expect(sim.tim.ekspedisi!.lempar).toBe(2);
    t.bukaPintu();
    sim.tim.ekspedisi!.hasil = { bijih: 100 };
    t.selesaikan();
    t.lanjut(PULANG);
    expect(m.bahan.bijih).toBeGreaterThan(100);
  });
});

