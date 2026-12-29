// Kursi di markas, pintu dan gerbang yang terkunci sampai monsternya habis, dan lapak Pedagang, dengan tombol sungguhan.
import assert from 'node:assert/strict';
import { bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 1280, height: 720 } }), 'Raka', 'ekspedisi');
  const petunjuk = (teks) => sampai(`petunjuk "${teks}"`, async () => (await tab.textContent('.petunjuk'))?.includes(teks));
  const letakkan = (x, z, putar, angguk = -0.1) => tab.evaluate(([x, z, putar, angguk]) => {
    Object.assign([...window.uji.sesi.simulasi.pemain.values()][0].gerak, { x, y: 0, z });
    Object.assign(window.uji.kendali, { putar, angguk });
  }, [x, z, putar, angguk]);
  /** Berdiri sejauh `jauh` di depan sebuah objek dan menghadap ke sana. */
  const kedepan = async (id, jauh = 1.7) => {
    const [x, z, putar] = await tab.evaluate(([id, jauh]) => {
      const o = window.uji.sesi.ruangan.objek.find((b) => b.id === id);
      const [a, b] = [Math.sin(o.putar) * jauh, Math.cos(o.putar) * jauh];
      return [o.x + a, o.z + b, Math.atan2(a, b)];
    }, [id, jauh]);
    await letakkan(x, z, putar);
  };
  /** Pandangan diatur ulang saat pemain tiba di tempat baru, jadi letaknya dipasang sampai petunjuknya tampil. */
  const hadapi = (id, teks, jauh) => sampai(`petunjuk "${teks}"`, async () => {
    await kedepan(id, jauh);
    await tunggu(350);
    return (await tab.textContent('.petunjuk'))?.includes(teks);
  });
  /** Masuk ke dungeon jenis tertentu di wilayah 1. */
  const keTempat = (jenis, lapis) => tab.evaluate(([jenis, lapis]) => {
    const { sesi } = window.uji;
    const s = sesi.simulasi;
    for (let seed = 1; seed < 400; seed++) {
      s.mulaiEkspedisi(1, seed, 1);
      sesi.terimaTim(structuredClone(s.tim));
      const b = window.uji.peta().lapis.flat().find((b) => b.jenis === jenis && (lapis ? b.lapis === lapis : b.lapis > 1));
      if (!b) continue;
      const e = s.tim.ekspedisi;
      e.lapis = b.lapis;
      e.jalur = Array(b.lapis).fill(0);
      e.jalur[b.lapis - 1] = b.nomor;
      s.ekspedisi.masuk();
      sesi.terimaTim(structuredClone(s.tim));
      return true;
    }
    return false;
  }, [jenis, lapis]);

  await buatTim(tab);
  await mulai(tab);
  await sampai('di markas', () => tab.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas' && !window.uji.sesi.tim.adegan));
  // Shader yang salah dibuang membuat bendanya hilang saat mutu itu dipilih lagi di tempat lain, dan konsolnya penuh galat.
  const aturMutu = async (m) => {
    await tab.evaluate((m) => { const { pengaturan, terapkan, GRAFIK } = window.uji; pengaturan.grafik = { ...GRAFIK[m] }; terapkan(); }, m);
    await sampai(`mutu ${m} tergambar`, () => tab.evaluate(() => window.uji.adegan.bingkaiKe > 3));
  };
  /** Terang rata-rata lantai di depan pemain. */
  const terangLantai = () => tab.evaluate(() => {
    const { adegan: a } = window.uji;
    const gl = a.penggambar.getContext();
    const [l, t] = [gl.drawingBufferWidth, gl.drawingBufferHeight >> 2];
    const isi = new Uint8Array(l * t * 4);
    a.jalur.gambar(a.adegan, a.kamera, a.lampu.cahaya, 1, null);
    gl.readPixels(0, 0, l, t, gl.RGBA, gl.UNSIGNED_BYTE, isi);
    return isi.reduce((n, v, i) => n + (i % 4 < 3 ? v : 0), 0) / (l * t * 3);
  });
  await aturMutu('tinggi');
  await tunggu(2_500);
  const awal = await terangLantai();
  await aturMutu('rendah');
  await aturMutu('tinggi');
  await tunggu(2_500);
  const kembali = await terangLantai();
  assert.ok(Math.abs(kembali / awal - 1) < 0.12, `lantai berubah dari ${awal.toFixed(1)} menjadi ${kembali.toFixed(1)} setelah mutu diganti lalu dikembalikan`);
  await aturMutu('sedang');

  // Bangku yang sudah jadi, lalu duduk dengan E dan berdiri dengan bergerak.
  await tab.evaluate(() => {
    const { simulasi: s } = window.uji.sesi;
    const p = s.markas.bangunan.pasang({ jenis: 'bangku', x: 8, y: 0, z: 14, putar: 0, isi: 999 });
    s.markas.pasang.add(p.n);
    s.fisika.aturPotongan(p.n, p);
  });
  await letakkan(8.2, 15.3, 0, -0.6);
  await petunjuk('Duduk di bangku');
  await tab.keyboard.press('e');
  await sampai('duduk', () => tab.evaluate(() => window.uji.sesi.prediksi.kini.dikursi));
  await petunjuk('Berdiri');
  await tab.keyboard.down('w');
  await sampai('berdiri lagi', () => tab.evaluate(() => !window.uji.sesi.prediksi.kini.dikursi));
  await tab.keyboard.up('w');
  lolos('duduk di bangku dengan E, dan berdiri dengan bergerak');

  // Pintu ke ruangan berikutnya terkunci selama ruangannya masih berisi monster.
  // Dungeon kedua tidak punya meja senjata, jadi pemain tanpa senjata dipinjami satu.
  assert.ok(await keTempat('tempur', 2));
  const [pintu, gerbang] = await tab.evaluate(() => ['bersih', 'gerbang'].map((n) => window.uji.sesi.ruangan.objek.find((o) => o.kunci === n || o.jenis === n)?.id));
  const terkunci = (id) => tab.evaluate((id) => !!window.uji.sesi.tim.objek[id], id);
  assert.ok(pintu !== undefined && gerbang !== undefined, 'dungeon tempur punya pintu ruangan dan gerbang');
  assert.ok((await terkunci(pintu)) && (await terkunci(gerbang)), 'keduanya terkunci sejak awal');
  await tab.evaluate(() => { for (const m of window.uji.sesi.simulasi.monster.values()) m.tidur = true; });
  const utama = await tab.evaluate(() => window.uji.sesi.ruangan.objek.find((o) => o.kunci === 'siap').id);
  await hadapi(utama, 'Siap membuka pintu');
  await tab.keyboard.press('e');
  await sampai('pintu utama terbuka', async () => !(await terkunci(utama)));
  await hadapi(gerbang, 'Gerbang terkunci. Monster tersisa');
  await tab.keyboard.press('e');
  await tunggu(400);
  assert.equal(await tab.locator('.kartu').count(), 0, 'gerbang terkunci tidak membagikan kartu');
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/gerbang-terkunci.png` });
  const bagian = await tab.evaluate((id) => window.uji.sesi.ruangan.objek.find((o) => o.id === id).bagian, pintu);
  await tab.evaluate((bagian) => { const { monster } = window.uji.sesi.simulasi; for (const [n, m] of monster) if (m.bagian === bagian) monster.delete(n); }, bagian);
  await sampai('pintu ruangan terbuka', async () => !(await terkunci(pintu)));
  await tab.evaluate(() => window.uji.sesi.simulasi.bersihkanMonster());
  await sampai('gerbang terbuka', async () => !(await terkunci(gerbang)));
  lolos('pintu dan gerbang terkunci sampai monster di ruangannya habis');

  await sampai('layar gelap terbuka', () => tab.evaluate(() => document.querySelector('.tirai').hidden));
  for (const m of ['tinggi', 'sedang']) await aturMutu(m);
  assert.deepEqual(tab.salah.filter((s) => s.includes('INVALID_OPERATION')).slice(0, 3), []);
  lolos('mutu yang pernah dipakai di markas bisa dipilih lagi di dungeon');

  // Dagangan dibuka dengan E, dibeli dengan klik, dan yang tidak terbeli tidak bisa diklik.
  assert.ok(await keTempat('pedagang'));
  const lapak = await tab.evaluate(() => window.uji.sesi.ruangan.objek.find((o) => o.jenis === 'pedagang').id);
  await tab.evaluate(() => {
    const { tim } = window.uji.sesi.simulasi;
    tim.ekspedisi.hasil = { herbal: 7 };
    Object.values(tim.pemain)[0].bekal.fill(null);
    tim.versi++;
  });
  await hadapi(lapak, 'Lihat dagangan', 2);
  await tab.keyboard.press('e');
  await tab.locator('.lapak .dagangan').first().waitFor();
  await tunggu(700);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/lapak.png` });
  const kotak = (s) => tab.locator(s).boundingBox();
  const [ucapan, kabar] = [await kotak('.ucapan'), await kotak('.kabar')];
  assert.ok(!kabar || kabar.y + kabar.height <= ucapan.y, 'kabar menutupi ucapan pedagang');
  assert.ok(await tab.locator('[data-bekal=jimat]').isDisabled(), 'bahannya kurang');
  await tab.locator('[data-bekal=penawar]').click();
  await sampai('bekal masuk tas', () => tab.evaluate(() => Object.values(window.uji.sesi.tim.pemain)[0].bekal.includes('penawar') && window.uji.sesi.tim.ekspedisi.hasil.herbal === 1));
  await sampai('tasnya ikut berubah', async () => (await tab.locator('.tas-lapak .terisi').count()) === 1);
  assert.ok(await tab.locator('[data-bekal=penawar]').isDisabled(), 'sisa bahannya tidak cukup lagi');
  await tab.keyboard.press('e');
  await sampai('lapak tertutup', async () => !(await tab.locator('.lapak').isVisible()));
  lolos('lapak Pedagang dibuka dengan E, dan membeli memakai bahan yang terkumpul');

  assert.deepEqual(tab.salah.filter((s) => !s.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
