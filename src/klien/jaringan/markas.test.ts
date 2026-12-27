import { beforeAll, describe, expect, it } from 'vitest';
import { Bangunan, selesai, uraikan } from '../../bersama/bangun';
import { Fisika } from '../../bersama/gerak';
import { adalahArmor } from '../../bersama/perlengkapan';
import type { PesanKeServer } from '../../bersama/pesan';
import { BOT, cangkulanBaru, daduBaru, goyangKapak, kartuBoleh, langkahBotCangkul, langkahBotDadu, mainCangkul, mainDadu } from '../../bersama/santai';
import { catatPakai } from '../../bersama/simpanan';
import { buatAcak } from '../../bersama/acak';
import { DUEL, KAPAK } from '../../data/hadiah';
import { SIMPAN } from '../../data/markas';
import { SimpananTim, type Penyimpanan } from '../../server/simpanan-tim';
import { Markas3d } from './markas-uji';
import { Penyimpan } from './penyimpan';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

describe('membuka markas', () => {
  it('memindahkan tim ke markas, dan semua nama tercatat', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    expect(t.sim.tim.tempat).toMatchObject({ jenis: 'markas', ke: 1 });
    expect(Object.keys(t.m.anggota)).toEqual(['Sari', 'Budi']);
    expect(t.sim.monster.size).toBe(0);
    t.jalan(0.5);
    expect(t.sim.pemain.get(1)!.gerak.y).toBeCloseTo(0, 1);
  });

  it('simpanan pertama tim baru diterima server tanpa ada yang membangun', () => {
    const isi = new Map<string, unknown>();
    const server = new SimpananTim({ get: <T>(k: string) => isi.get(k) as T | undefined, put: (k, v) => isi.set(k, v) });
    const hasil: (number | string)[] = [];
    const t = new Markas3d(['Sari']);
    const p = new Penyimpan(t.sim.markas, (k) => k.j === 'simpan' && hasil.push(server.simpan(k.markas, k.potongan, 0)));
    p.sekarang(0);
    expect(hasil).toEqual([1]);
  });

  it('hasil perjalanan yang terputus dimasukkan ke gudang', () => {
    const t = new Markas3d(['Sari'], (m) => (m.perjalanan = { hasil: { bijih: 30 }, xp: 120, jiwa: 40, anggota: ['Sari'], bekal: [] }));
    expect(t.m).toMatchObject({ jiwa: 40, perjalanan: null, bahan: { bijih: 30 }, anggota: { Sari: { xp: 120 } } });
    expect(t.sim.markas.kotor.segera).toBe(true);
  });
});

describe('membangun', () => {
  it('rancangan diisi bersama, tidak bertabrakan sebelum selesai, dan bahannya kembali saat dibongkar', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    const [a, b] = [t.sim.pemain.get(1)!, t.sim.pemain.get(2)!];
    Object.assign(a.gerak, { x: 10, z: 2.2 });
    Object.assign(b.gerak, { x: 11.4, z: 2.2 });
    t.aksi(1, { a: 'rancang', jenis: 'gudang', x: 10.3, z: -0.2, lantai: 0, putar: 0 });
    const p = t.sim.markas.bangunan.cari('gudang')!;
    expect(p).toMatchObject({ x: 10, z: 0, isi: 0 });
    // Selama masih rancangan, pemain bisa berjalan menembusnya.
    t.jalan(1.2, { 1: { maju: 1 } });
    expect(a.gerak.z).toBeLessThan(-1);
    Object.assign(a.gerak, { x: 10, z: 2.2 });
    Object.assign(t.m.bahan, { kayu: 200, batu: 200 });
    for (const id of [1, 2]) t.aksi(id, { a: 'isi', n: p.n });
    t.jalan(3.4, { 1: { interaksi: true }, 2: { interaksi: true } });
    const jadi = t.sim.markas.bangunan.cari('gudang')!;
    expect(selesai(jadi)).toBe(true);
    expect(t.m).toMatchObject({ bahan: { kayu: 120, batu: 160 }, bangunan: { gudang: 1 } });
    t.jalan(1.2, { 1: { maju: 1 } });
    expect(a.gerak.z).toBeGreaterThan(0.9);
    t.aksi(1, { a: 'bongkar', n: jadi.n });
    expect(t.sim.markas.bangunan.semua.has(jadi.n)).toBe(true);
  });

  it('berhenti kalau bahan habis atau tombol dilepas, dan potongan yang menimpa pemain tidak diselesaikan', () => {
    const t = new Markas3d(['Sari'], (m) => (m.bahan.kayu = 5));
    const p = t.sim.pemain.get(1)!;
    const n = t.bangun('alkimia', 10, 0, 0);
    Object.assign(p.gerak, { x: 10, z: 2 });
    t.aksi(1, { a: 'isi', n });
    t.jalan(2, { 1: { interaksi: true } });
    expect(t.sim.markas.bangunan.semua.get(n)!.isi).toBe(5);
    expect(t.m.bahan.kayu).toBe(0);
    const dinding = t.bangun('dinding', 14, 1, 0);
    t.m.bahan.kayu = 50;
    Object.assign(p.gerak, { x: 14, z: 1 });
    t.aksi(1, { a: 'isi', n: dinding });
    t.jalan(1, { 1: { interaksi: true } });
    expect(t.sim.markas.bangunan.semua.get(dinding)!.isi).toBe(0);
    expect(t.kabar).toMatch(/Mundur/);
    t.aksi(1, { a: 'bongkar', n: dinding });
    expect(t.sim.markas.bangunan.semua.has(dinding)).toBe(false);
  });

  it('bangunan yang sudah berdiri bisa dipindah tanpa biaya, tetapi tidak dari jauh', () => {
    const t = new Markas3d(['Sari']);
    Object.assign(t.sim.pemain.get(1)!.gerak, { x: 0, z: 3 });
    t.aksi(1, { a: 'rancang', jenis: 'mejaPeta', x: 20, z: 20, lantai: 0, putar: 0 });
    expect(t.sim.markas.bangunan.cari('mejaPeta')).toMatchObject({ x: 0, z: 0 });
    t.aksi(1, { a: 'rancang', jenis: 'mejaPeta', x: 4, z: -2, lantai: 0, putar: 6 });
    expect(t.sim.markas.bangunan.cari('mejaPeta')).toMatchObject({ x: 4, z: -2, putar: 6, isi: 100 });
    expect(t.m.bahan.kayu).toBe(80);
    expect([...t.sim.markas.bangunan.semua.values()].filter((p) => p.jenis === 'mejaPeta')).toHaveLength(1);
  });

  it('200 potongan berturut-turut menulis kurang dari 100 baris', () => {
    const t = new Markas3d(['Sari']);
    const isi = new Map<string, unknown>();
    let tulis = 0;
    const kv: Penyimpanan = { get: <T>(k: string) => structuredClone(isi.get(k)) as T | undefined, put: (k, v) => (tulis++, isi.set(k, structuredClone(v))) };
    const server = new SimpananTim(kv);
    let kini = 0;
    let ditolak = 0;
    const penyimpan: Penyimpan = new Penyimpan(t.sim.markas, (p: PesanKeServer) => {
      if (p.j !== 'simpan') return;
      const hasil = server.simpan(JSON.parse(JSON.stringify(p.markas)), p.potongan && JSON.parse(JSON.stringify(p.potongan)), kini);
      if (typeof hasil === 'number') penyimpan.tersimpan(hasil);
      else ditolak++;
    });
    const orang = t.sim.pemain.get(1)!;
    let taruh = 0;
    // Menaruh dan mengisi satu potongan setiap dua detik.
    for (let i = 0; taruh < 200; i++) {
      const [x, z] = [-24 + (i % 24) * 2, -24 + Math.floor(i / 24) * 2];
      Object.assign(orang.gerak, { x, y: 0, z: z + 2.5 });
      t.m.bahan.kayu = 100;
      t.aksi(1, { a: 'rancang', jenis: 'lantai', x, z, lantai: 0, putar: 0 });
      t.aksi(1, { a: 'isi', n: [...t.sim.markas.bangunan.semua.keys()].at(-1)! });
      for (let d = 0; d < 4; d++) {
        t.jalan(0.5, { 1: { interaksi: true } });
        penyimpan.detak((kini += 500));
      }
      taruh++;
    }
    penyimpan.sekarang((kini += 2_000));
    expect(ditolak).toBe(0);
    expect(tulis).toBeLessThan(100);
    const { potongan } = server.muat()!;
    expect(potongan).toHaveLength(204);
    expect(potongan.every((r) => selesai(uraikan(r)))).toBe(true);
  }, 30_000);

  it('simpanan yang tidak dijawab server dikirim ulang bersama potongannya', () => {
    const t = new Markas3d(['Sari']);
    const kirim: Extract<PesanKeServer, { j: 'simpan' }>[] = [];
    const p = new Penyimpan(t.sim.markas, (k) => k.j === 'simpan' && kirim.push(k));
    t.sim.markas.tandai(true, true);
    p.detak(0);
    expect(kirim).toHaveLength(1);
    p.detak(1_000);
    p.detak(SIMPAN.tungguMs + 1);
    p.detak(SIMPAN.tungguMs + 1 + SIMPAN.gabungMs);
    expect(kirim).toHaveLength(2);
    expect(kirim[1]!.potongan).toHaveLength(4);
  });
});

describe('berangkat dan pulang', () => {
  it('hanya host yang memberangkatkan, setelah semua siap dan di dekat Meja Peta', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    const { sim } = t;
    for (const id of [1, 2]) t.ke(id, 'mejaPeta');
    t.aksi(2, { a: 'siap' });
    t.aksi(2, { a: 'berangkat' });
    expect(sim.tim.ekspedisi).toBeNull();
    t.aksi(2, { a: 'siap' });
    t.aksi(1, { a: 'berangkat' });
    expect(sim.tim.ekspedisi).toBeNull();
    t.aksi(2, { a: 'siap' });
    t.aksi(1, { a: 'berangkat' });
    expect(sim.tim).toMatchObject({ tempat: { jenis: 'dungeon' }, ekspedisi: { wilayah: 1, lapis: 1 } });
  });

  it('bekal dari gudang ikut berangkat, dan sisanya kembali saat pulang bersama hasilnya', () => {
    const t = new Markas3d(['Sari'], (m) => {
      m.makan = 0.05;
      Object.assign(m.upgrade, { tubuhKuat: 1, mataPandaiBesi: 1, lemparUlang: 1 });
      m.bangunan.altarJiwa = 1;
      m.anggota.Sari = { xp: 240, kostum: null };
    });
    const { sim, m } = t;
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'muat', id: 'obor' });
    t.aksi(1, { a: 'muat', id: 'potionNyawa' });
    t.aksi(1, { a: 'turunkan', slot: 1 });
    t.aksi(1, { a: 'muat', id: 'jimat' });
    expect(sim.tim.pemain[1]!.bekal).toEqual(['obor', null, null, null, null, null]);
    expect(m.bekal).toMatchObject({ obor: 3, potionNyawa: 4 });
    // Simpanan di markas menghitung bekal di slot sebagai milik gudang.
    expect(sim.markas.salinan().bekal.obor).toBe(4);
    t.aksi(1, { a: 'berangkat' });
    expect(m.makan).toBe(0);
    // Level 3 memberi +10 nyawa, lalu +3% dari upgrade dan +5% dari makan bersama.
    expect(sim.pemain.get(1)!.sifat.nyawaMaks).toBe(Math.round(110 * 1.08));
    expect(sim.tim.meja.filter((b) => !adalahArmor(b))).toHaveLength(4);

    const meja = sim.ruangan.objek.find((o) => o.jenis === 'meja')!;
    Object.assign(sim.pemain.get(1)!.gerak, { x: meja.x, z: meja.z - 1.5 });
    const lama = sim.tim.meja.map((b) => b.n);
    t.aksi(1, { a: 'lemparUlang' });
    t.aksi(1, { a: 'lemparUlang' });
    expect(sim.tim.ekspedisi!.lempar).toBe(0);
    expect(sim.tim.meja).toHaveLength(lama.length);
    expect(sim.tim.meja.some((b) => lama.includes(b.n))).toBe(false);

    const pilih = sim.tim.meja.find((b) => !adalahArmor(b))!;
    t.aksi(1, { a: 'ambil', n: pilih.n });
    const pintu = sim.ruangan.objek.find((o) => o.jenis === 'pintu')!;
    Object.assign(sim.pemain.get(1)!.gerak, { x: pintu.x, z: pintu.z + 1.5 });
    t.aksi(1, { a: 'pakai', id: pintu.id });
    expect(m.arsip[pilih.id]).toEqual({ level: 1, rarity: 0, dipakai: 1 });

    Object.assign(sim.tim.ekspedisi!, { hasil: { bijih: 30 } });
    sim.bersihkanMonster();
    t.jalan(0.05);
    const gerbang = sim.ruangan.objek.find((o) => o.jenis === 'gerbang')!;
    Object.assign(sim.pemain.get(1)!.gerak, { x: gerbang.x, z: gerbang.z + 1 });
    t.aksi(1, { a: 'pakai', id: gerbang.id });
    expect(m.perjalanan).toMatchObject({ hasil: { bijih: 30 }, anggota: ['Sari'] });
    expect(sim.tim.babak).toBe('kartu');
    t.aksi(1, { a: 'kartu', id: sim.tim.ekspedisi!.tawaran[1]![0]! });
    t.jalan(0.1);
    t.aksi(1, { a: 'suara', ke: -1 });
    t.jalan(0.1);
    expect(sim.tim.babak).toBe('hasil');
    expect(m).toMatchObject({ perjalanan: null, ekspedisi: 1, bahan: { bijih: 30 }, jiwa: 40 });
    expect(m.anggota.Sari!.xp).toBe(285);
    sim.markas.masuk();
    expect(sim.tim).toMatchObject({ tempat: { jenis: 'markas' }, ekspedisi: null, pemain: { 1: { senjata: null } } });
    expect(m.bekal.obor).toBe(4);
  });

  it('Pedagang menjual bekal dengan bahan ekspedisi', () => {
    const t = new Markas3d(['Sari']);
    const { sim } = t;
    t.ke(1, 'mejaPeta');
    t.aksi(1, { a: 'berangkat' });
    sim.ruangan.objek.push({ ...sim.ruangan.objek[0]!, id: 900, jenis: 'pedagang', x: 0, z: 0 });
    Object.assign(sim.pemain.get(1)!.gerak, { x: 0, z: 1.5 });
    sim.tim.ekspedisi!.hasil = { herbal: 7 };
    t.aksi(1, { a: 'beli', id: 'potionNyawa' });
    t.aksi(1, { a: 'beli', id: 'potionNyawa' });
    expect(sim.tim.ekspedisi!.hasil.herbal).toBe(1);
    expect(sim.tim.pemain[1]!.bekal.filter((b) => b)).toEqual(['potionNyawa']);
  });
});

describe('Arena Latihan', () => {
  const siapkan = (nama: string[]) => {
    const t = new Markas3d(nama, (m) => {
      for (const id of ['janjiAlgojo', 'gerbangBesi', 'kitabLilin', 'zirahAlgojo'] as const) catatPakai(m, id);
      m.arsip.janjiAlgojo!.level = 4;
    });
    t.bangun('arena', -13, 13);
    return t;
  };

  it('duel melukai lawan tanpa mengubah bahan dan arsip, lalu nyawa pulih dan hadiah pertama pasti', () => {
    const t = siapkan(['Sari', 'Budi']);
    const { sim, m } = t;
    const [a, b] = [sim.pemain.get(1)!, sim.pemain.get(2)!];
    for (const id of [1, 2]) {
      t.ke(id, 'arena', id * 2 - 3, 0);
      t.aksi(id, { a: 'duel', lakukan: 'ikut', regu: (id - 1) as 0 | 1 });
      t.aksi(id, { a: 'duel', lakukan: 'pilih', senjata: id === 1 ? 'janjiAlgojo' : 'gerbangBesi', armor: 'zirahAlgojo', tanda: 'darah' });
    }
    const sebelum = structuredClone({ bahan: m.bahan, arsip: m.arsip, bekal: m.bekal });
    for (const id of [1, 2]) t.aksi(id, { a: 'duel', lakukan: 'siap' });
    expect(sim.tim.santai.duel.babak).toBe('hitung');
    expect(sim.tim.pemain[1]!.senjata).toMatchObject({ id: 'janjiAlgojo', level: 4 });
    // Selama hitungan mundur, pukulan belum berarti.
    Object.assign(a.gerak, { x: -13, z: 14.5 });
    Object.assign(b.gerak, { x: -13, z: 13 });
    const pukul = { 1: { serang: true } };
    t.jalan(2, pukul);
    expect(b.nyawa).toBe(b.sifat.nyawaMaks);
    t.jalan(DUEL.hitungMundur - 2 + 3, pukul);
    expect(sim.tim.santai.duel.babak).toBe('tanding');
    expect(b.nyawa).toBeLessThan(b.sifat.nyawaMaks);
    expect(a.nyawa).toBe(a.sifat.nyawaMaks);
    expect(sim.potret().monster).toHaveLength(0);
    b.nyawa = 1;
    Object.assign(b.gerak, { x: a.gerak.x, z: a.gerak.z - 1.4 });
    t.jalan(3, pukul);
    expect(sim.tim.santai.duel.babak).toBe('pilih');
    expect(t.kabar).toMatch(/Sari memenangkan duel/);
    expect([a.nyawa, b.nyawa]).toEqual([a.sifat.nyawaMaks, b.sifat.nyawaMaks]);
    expect([a.sisaJatuh, b.sisaJatuh]).toEqual([0, 0]);
    expect(sim.tim.pemain[2]).toMatchObject({ senjata: null, armor: null });
    expect({ bahan: m.bahan, arsip: m.arsip, bekal: m.bekal }).toEqual(sebelum);
    expect(m.kostum).toHaveLength(1);
    expect(sim.monster.size).toBe(0);
  });

  it('teman satu regu tidak terluka, dan duel berakhir saat lawannya pergi', () => {
    const t = siapkan(['A', 'B', 'C']);
    const { sim } = t;
    for (const id of [1, 2, 3]) {
      t.ke(id, 'arena', id - 2, 0);
      t.aksi(id, { a: 'duel', lakukan: 'ikut', regu: id === 3 ? 1 : 0 });
      t.aksi(id, { a: 'duel', lakukan: 'pilih', senjata: 'janjiAlgojo' });
      t.aksi(id, { a: 'duel', lakukan: 'siap' });
    }
    t.jalan(DUEL.hitungMundur + 0.2);
    const [a, b] = [sim.pemain.get(1)!, sim.pemain.get(2)!];
    Object.assign(a.gerak, { x: -13, z: 15 });
    Object.assign(b.gerak, { x: -13, z: 13.7 });
    t.jalan(2, { 1: { serang: true } });
    expect(b.nyawa).toBe(b.sifat.nyawaMaks);
    sim.hapus(3);
    t.jalan(0.1);
    expect(sim.tim.santai.duel.babak).toBe('pilih');
    expect(t.kabar).toMatch(/A dan B memenangkan/);
  });

  it('sendirian melawan boneka, bisa dihentikan, dan tidak berhadiah', () => {
    const t = siapkan(['Sari']);
    const { sim, m } = t;
    t.ke(1, 'arena', 0, 0);
    t.aksi(1, { a: 'duel', lakukan: 'ikut', regu: 0 });
    t.aksi(1, { a: 'duel', lakukan: 'pilih', senjata: 'pohonDuka' });
    t.aksi(1, { a: 'duel', lakukan: 'latihan' });
    expect(sim.tim.santai.duel.babak).toBe('pilih');
    t.aksi(1, { a: 'duel', lakukan: 'pilih', senjata: 'janjiAlgojo', tanda: 'api' });
    t.aksi(1, { a: 'duel', lakukan: 'latihan' });
    t.jalan(DUEL.hitungMundur + 0.2);
    const boneka = [...sim.monster.values()].find((n) => n.jenis === 'boneka');
    Object.assign(sim.pemain.get(1)!.gerak, { x: boneka!.x, z: boneka!.z + 1.3 });
    t.jalan(2, { 1: { serang: true } });
    expect(boneka!.nyawa).toBeLessThan(DUEL.nyawaBoneka);
    expect(sim.potret().monster).toMatchObject([{ jenis: 'boneka', nyawaMaks: DUEL.nyawaBoneka }]);
    t.aksi(1, { a: 'duel', lakukan: 'selesai' });
    expect(sim.tim).toMatchObject({ santai: { duel: { babak: 'pilih' } }, pemain: { 1: { senjata: null } } });
    expect(sim.monster.size).toBe(0);
    expect(m.kostum).toEqual([]);
  });
});

describe('kedai', () => {
  it('dadu dan cangkulan selalu selesai, dan kartu tidak pernah hilang', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const acak = buatAcak(seed);
      const orang = Array.from({ length: 2 + (seed % 3) }, (_, i) => ({ id: i + 1, nama: `P${i}` }));
      const d = daduBaru(orang);
      let langkah = 0;
      while (d.menang === null && langkah++ < 3000) expect(mainDadu(d, d.pemain[d.giliran]!.id, langkahBotDadu(d), acak)).toBe(true);
      expect(d.skor[orang.findIndex((o) => o.id === d.menang)]).toBeGreaterThanOrEqual(50);
      const c = cangkulanBaru(orang, acak);
      const buang = new Set<number>();
      langkah = 0;
      while (c.menang === null && langkah++ < 3000) {
        c.meja.forEach((k) => buang.add(k.kartu));
        const kursi = c.giliran;
        const boleh = kartuBoleh(c, kursi);
        if (boleh.length) expect(mainCangkul(c, c.pemain[kursi]!.id, 'cangkul')).toBe(false);
        expect(mainCangkul(c, c.pemain[kursi]!.id, langkahBotCangkul(c))).toBe(true);
        const semua = [...c.tangan.flat(), ...c.tumpukan, ...c.meja.map((k) => k.kartu)];
        expect(new Set(semua).size).toBe(semua.length);
      }
      expect(c.menang).not.toBeNull();
    }
  });

  it('bermain lawan penjaga kedai, dan kemenangan pertama memberi hiasan', () => {
    const t = new Markas3d(['Sari']);
    t.bangun('kedai', 12, -12);
    t.ke(1, 'kedai');
    t.aksi(1, { a: 'kedai', lakukan: 'ikut' });
    t.aksi(1, { a: 'kedai', lakukan: 'dadu' });
    const m = () => t.sim.tim.santai.kedai.main!;
    expect(m().pemain.map((p) => p.id)).toEqual([1, BOT]);
    for (let i = 0; i < 400 && m().menang === null; i++) {
      if (m().giliran === 0) {
        const d = m();
        if (d.jenis === 'dadu') t.aksi(1, { a: 'kedai', lakukan: langkahBotDadu(d) });
      } else t.jalan(1.2);
    }
    expect(m().menang).not.toBeNull();
    expect(t.m.hiasan).toHaveLength(m().menang === 1 ? 1 : 0);
    t.ke(1, 'apiUnggun');
    t.jalan(0.1);
    expect(t.sim.tim.santai.kedai).toMatchObject({ kursi: [], main: null });
  });
});

describe('lempar kapak dan memancing', () => {
  it('bidikan yang tepat ke tengah papan mendapat nilai penuh', () => {
    const t = new Markas3d(['Sari']);
    const { sim } = t;
    t.bangun('papanKapak', 12, -12);
    const p = sim.pemain.get(1)!;
    t.ke(1, 'papanKapak', 0, 2.5);
    t.aksi(1, { a: 'kapak', lakukan: 'mulai' });
    for (let i = 0; i < KAPAK.lemparan; i++) {
      t.jalan(1);
      const mata = sim.tempur.mata(p);
      const jauh = mata.z - (-12 + KAPAK.sasaran.z);
      const jatuh = KAPAK.jatuh * (jauh / KAPAK.laju) ** 2 * 9.8 * 0.5;
      const g = goyangKapak(sim.waktu);
      Object.assign(p.terakhir, { putar: -g.x, angguk: Math.atan2(KAPAK.sasaran.y + jatuh - mata.y, jauh) - g.y });
      t.aksi(1, { a: 'kapak', lakukan: 'lempar' });
      t.jalan(0.8);
      expect(sim.tim.santai.kapak!.lemparan.at(-1)!.nilai).toBe(10);
    }
    expect(t.kabar).toMatch(/50 poin/);
    expect(t.m.hiasan.length + t.m.kostum.length).toBe(1);
  });

  it('ikan hanya didapat saat menggigit, dan bisa dimasak', () => {
    const t = new Markas3d(['Sari']);
    t.bangun('kolam', 12, -12);
    t.ke(1, 'kolam', 0, 3.4);
    t.aksi(1, { a: 'pancing' });
    t.aksi(1, { a: 'pancing' });
    expect(t.m.ikan).toBe(0);
    t.aksi(1, { a: 'pancing' });
    for (let i = 0; i < 200 && t.sim.tim.santai.pancing[1]?.keadaan !== 'gigit'; i++) t.jalan(0.05);
    t.aksi(1, { a: 'pancing' });
    expect(t.m.ikan).toBe(1);
    t.ke(1, 'dapur');
    t.aksi(1, { a: 'masakIkan' });
    expect(t.m).toMatchObject({ ikan: 0, bahan: { makanan: 3 } });
    t.ke(1, 'kolam', 0, 3.4);
    t.aksi(1, { a: 'pancing' });
    t.jalan(12);
    expect(t.sim.tim.santai.pancing).toEqual({});
    expect(t.kabar).toMatch(/lepas/);
  });
});

describe('ganti host di markas', () => {
  it('bangunan dan data diteruskan, dan duel yang berjalan dihentikan', () => {
    const t = new Markas3d(['Sari', 'Budi']);
    t.sim.tim.pemain[2]!.senjata = { n: 1, id: 'janjiAlgojo', level: 1, rarity: 0, stat: [], tanda: 'api' };
    t.sim.tim.santai.duel.babak = 'tanding';
    const potret = t.sim.potret();
    const bangunan = Bangunan.dari(t.sim.markas.bangunan.ringkas());
    const baru = new Simulasi(t.sim.ruangan, t.sim.fisika, { potret: { ...potret, pemain: potret.pemain.slice(1) }, tim: t.sim.tim, bangunan });
    expect(baru.tim).toMatchObject({ santai: { duel: { babak: 'pilih' } }, pemain: { 2: { senjata: null, nama: 'Budi' } } });
    expect(baru.markas.bangunan.semua.size).toBe(4);
    expect(baru.markas.kotor).toEqual({ data: true, potongan: true, segera: true });
  });
});

describe('duduk di kursi', () => {
  it('menempati sisi yang dihampiri, tetap diam, lalu berdiri begitu bergerak', () => {
    const t = new Markas3d(['Sari', 'Budi', 'Tono']);
    const n = t.bangun('bangku', 6, 6);
    const di = (id: number) => t.sim.pemain.get(id)!.gerak;
    for (const [id, x] of [[1, 5.8], [2, 6.4], [3, 6.1]] as const) Object.assign(di(id), { x, y: 0, z: 7.2 });
    t.aksi(1, { a: 'duduk', n });
    t.aksi(2, { a: 'duduk', n });
    expect([di(1).dikursi, di(2).dikursi]).toEqual([true, true]);
    expect(di(1)).toMatchObject({ x: 5.67, z: 6.52, arahX: 0, arahZ: 1 });
    expect(di(2).x).toBeCloseTo(6.33, 5);
    // Dua tempat di sisi itu sudah terisi, jadi yang ketiga duduk di sisi seberangnya.
    t.aksi(3, { a: 'duduk', n });
    expect(di(3).arahZ).toBeCloseTo(-1, 5);

    t.jalan(1);
    expect(di(1)).toMatchObject({ x: 5.67, z: 6.52, dikursi: true });
    t.jalan(0.3, { 1: { maju: -1 } });
    expect(di(1).dikursi).toBe(false);
    expect(di(1).z).toBeGreaterThan(6.7);
    t.aksi(2, { a: 'duduk', n });
    expect(di(2).dikursi).toBe(false);

    // Kursi yang dibongkar tidak meninggalkan orang yang duduk di udara.
    t.sim.markas.bangunan.semua.delete(n);
    t.jalan(0.1);
    expect(di(3).dikursi).toBe(false);
  });

  it('hanya kursi yang bisa diduduki, dan hanya dari dekat', () => {
    const t = new Markas3d(['Sari']);
    const [bangku, rak] = [t.bangun('bangku', 6, 6), t.bangun('rak', 10, 6)];
    const { gerak } = t.sim.pemain.get(1)!;
    Object.assign(gerak, { x: 10, y: 0, z: 7 });
    t.aksi(1, { a: 'duduk', n: rak });
    Object.assign(gerak, { x: 14, y: 0, z: 14 });
    t.aksi(1, { a: 'duduk', n: bangku });
    expect(t.sim.pemain.get(1)!.gerak.dikursi).toBe(false);
  });
});
