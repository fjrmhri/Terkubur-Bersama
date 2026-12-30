// Satu pemain menamatkan sebuah wilayah dari layar judul sampai segelnya terbuka, atau sampai cutscene penutup di wilayah 5.
// Pemakaian: node uji/tamat.mjs [nomor wilayah]. Penjaga ruangan disingkirkan lewat pintu uji, sedangkan sisanya memakai tombol sungguhan.
import assert from 'node:assert/strict';
import { berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const WILAYAH = Number(process.argv[2] ?? 1);
const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

try {
  const konteks = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const berkas = [];
  konteks.on('response', (r) => berkas.push(r.url()));
  const tab = await bukaTab(konteks, 'Raka', 'ekspedisi');
  const tim = () => tab.evaluate(() => window.uji.sesi.tim);
  /** Pemain diletakkan di depan benda, lalu E ditekan sungguhan. */
  const pakai = async (jenis, teks, ke = 0) => {
    await sampai(`petunjuk "${teks}" di ${jenis}`, async () => {
      await tab.evaluate(([jenis, ke]) => {
        const s = window.uji.sesi;
        const o = s.ruangan.objek.filter((b) => b.jenis === jenis)[ke];
        const [a, b] = [Math.sin(o.putar) * 1.7, Math.cos(o.putar) * 1.7];
        Object.assign([...s.simulasi.pemain.values()][0].gerak, { x: o.x + a, y: 0, z: o.z + b });
        Object.assign(window.uji.kendali, { putar: Math.atan2(a, b), angguk: -0.1 });
      }, [jenis, ke]);
      await tunggu(350);
      return (await tab.textContent('.petunjuk'))?.includes(teks);
    });
    await tab.keyboard.press('e');
  };

  await buatTim(tab);
  await tab.evaluate(() => (window.tontonAdegan = true));
  await mulai(tab);
  await sampai('cutscene pembukaan', async () => (await tim())?.adegan?.jenis === 'pembukaan');
  await tab.locator('.narasi').waitFor();
  await tab.keyboard.press('Space');
  await sampai('pembukaan dilewati', async () => !(await tim()).adegan);
  await sampai('petunjuk pemain baru', () => tab.locator('.petunjuk-baru').isVisible());
  lolos('cutscene pembukaan diputar, bisa dilewati dengan Spasi, dan pemain baru mendapat petunjuk');

  await tab.evaluate((w) => {
    window.tontonAdegan = false;
    const { tim } = window.uji.sesi.simulasi;
    Object.assign(tim.markas, { wilayah: w, tamat: w - 1 });
    tim.tujuan = w;
    tim.versi++;
  }, WILAYAH);
  await berangkat(tab);
  const banyak = await tab.evaluate(() => window.uji.peta().lapis.length);
  for (let lapis = 1; lapis <= banyak; lapis++) {
    await sampai(`lapis ${lapis}`, async () => { const t = await tim(); return t.ekspedisi?.lapis === lapis && t.babak === 'dungeon' && !t.adegan; });
    await sampai('layar terbuka', async () => !(await tab.locator('.tirai').isVisible()));
    if (!(await tim()).pemain[await tab.evaluate(() => window.uji.sesi.id)].senjata) {
      await pakai('meja', '').catch(() => {});
      await tab.evaluate(() => { const s = window.uji.sesi; s.lakukan({ a: 'ambil', n: (s.tim.meja.find((b) => b.stat && ['pedangPemakaman', 'pedang'].some((j) => b.id.includes(j))) ?? s.tim.meja.find((b) => b.stat)).n }); });
      await sampai('senjata diambil', async () => Object.values((await tim()).pemain)[0].senjata);
    }
    const pintu = await tab.evaluate(() => window.uji.sesi.ruangan.objek.find((o) => o.jenis === 'pintu')?.id);
    if (pintu !== undefined && (await tim()).objek[pintu]) await pakai('pintu', 'Siap membuka pintu');
    if (lapis === banyak) break;
    await sampai('ruangan aman', () => tab.evaluate(() => { window.uji.sesi.simulasi.monster.clear(); return true; }));
    await sampai('gerbang bisa dipakai', async () => {
      await tab.evaluate(() => window.uji.sesi.simulasi.monster.clear());
      return pakai('gerbang', 'Pergi').then(() => true, () => false);
    });
    await tab.locator('.kartu:enabled').first().click();
    await tab.locator('[data-cabang]').first().click();
  }
  lolos(`${banyak - 1} dungeon dilewati sampai arena bos`);

  // Bos muncul lewat cutscene, lalu dikalahkan dengan klik kiri sungguhan. Nyawanya dikurangi supaya uji ini singkat.
  const arena = await tab.evaluate(() => window.uji.sesi.ruangan.objek.filter((o) => o.jenis === 'pintu')[1].id);
  // Petunjuk di layar bisa masih milik pintu sebelumnya, jadi E ditekan lagi kalau pintunya belum terbuka.
  await sampai('pintu arena terbuka', async () => {
    await pakai('pintu', 'Buka pintu', 1);
    await tunggu(400);
    return !(await tim()).objek[arena];
  });
  await tab.evaluate(() => {
    const { ruangan, simulasi } = window.uji.sesi;
    const b = ruangan.bagian.find((b) => b.jenis === 'bos');
    const j = 4 / Math.hypot(b.x - b.masuk.x, b.z - b.masuk.z);
    Object.assign([...simulasi.pemain.values()][0].gerak, { x: b.masuk.x + (b.x - b.masuk.x) * j, y: 0, z: b.masuk.z + (b.z - b.masuk.z) * j });
  });
  await sampai('bos bangun', () => tab.evaluate(() => [...window.uji.sesi.simulasi.monster.values()].some((m) => m.data.kelas === 'bos' && !m.tidur) && !window.uji.sesi.tim.adegan), 30_000);
  const nama = await tab.textContent('.bos strong');
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/bos-${WILAYAH}.png` });
  await tab.evaluate(() => {
    const s = window.uji.sesi.simulasi;
    for (const m of s.monster.values()) if (m.data.kelas === 'bos') m.nyawa = Math.min(m.nyawa, 60);
    window.tontonAdegan = true;
  });
  await sampai('bos kalah', async () => {
    await tab.evaluate(() => {
      const { sesi, kendali } = window.uji;
      const s = sesi.simulasi;
      const p = [...s.pemain.values()][0];
      const b = [...s.monster.values()].find((m) => m.data.kelas === 'bos');
      p.nyawa = p.sifat.nyawaMaks;
      if (!b) return;
      const d = b.data.jariJari + 1.2;
      Object.assign(p.gerak, { x: b.x + Math.sin(b.arah + 2) * d, y: 0, z: b.z + Math.cos(b.arah + 2) * d });
      kendali.putar = Math.atan2(p.gerak.x - b.x, p.gerak.z - b.z);
      kendali.angguk = 0.1;
      kendali.tekan('Mouse0');
    });
    await tunggu(300);
    await tab.evaluate(() => window.uji.kendali.lepas('Mouse0'));
    return tab.evaluate(() => window.uji.sesi.simulasi.monster.size === 0);
  }, 40_000);
  await pakai('gerbang', 'Pergi');
  await sampai('layar hasil', async () => (await tim()).babak === 'hasil');
  const penutup = WILAYAH === 5 ? 'penutup' : 'segel';
  assert.equal((await tim()).adegan?.jenis, penutup);
  await tunggu(1_200);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/${penutup}-${WILAYAH}.png` });
  await tab.keyboard.press('Space');
  await tab.locator('.hasil').waitFor();
  assert.ok((await tab.textContent('.hasil')).includes('Ekspedisi selesai'));
  const { markas } = await tim();
  assert.equal(markas.tamat, WILAYAH);
  assert.equal(markas.wilayah, Math.min(5, WILAYAH + 1));
  assert.ok(markas.bahan.jantung >= 1);
  lolos(`${nama} dikalahkan, ${WILAYAH === 5 ? 'dan cutscene penutup diputar' : 'segel terbuka, dan wilayah berikutnya terbuka'}`);

  await tab.click('#ulang');
  await sampai('kembali ke markas', async () => (await tim()).tempat.jenis === 'markas');
  const suara = await tab.evaluate(() => ({ lagu: window.uji.suara.lagu, hitungan: window.uji.suara.hitungan }));
  for (const b of ['pintu', 'kertas']) assert.ok(suara.hitungan[b], `bunyi ${b} pernah dimainkan: ${JSON.stringify(suara.hitungan)}`);
  const musik = berkas.filter((u) => /assets\/(hutan|biara|tambang|kota|takhta)-/.test(u));
  assert.ok(musik.length >= 1, 'musik wilayah diunduh sebagai berkas terpisah');
  lolos('musik wilayah diunduh terpisah, dan bunyi dungeon dimainkan');

  assert.deepEqual(tab.salah.filter((t) => !t.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
