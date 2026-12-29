// Dua tab menjalani dungeon pertama dengan tombol sungguhan: senjata, pintu, peti, kartu, cabang, lalu pulang.
import assert from 'node:assert/strict';
import { berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const tim = (tab) => tab.evaluate(() => window.uji.sesi.tim);
const tempat = (tab) => tab.evaluate(() => JSON.stringify([window.uji.sesi.ruangan, window.uji.peta()]));
/** Pemain diletakkan di depan benda, menghadap ke sana. Tombolnya tetap ditekan sungguhan. */
const kedepan = async (host, tab, jenis, geser = 0) => {
  const id = await tab.evaluate(() => window.uji.sesi.id);
  const arah = await host.evaluate(([id, jenis, geser]) => {
    const s = window.uji.sesi;
    const o = s.ruangan.objek.filter((b) => b.jenis === jenis && (jenis !== 'peti' || (!s.tim.objek[b.id] && s.ruangan.penghuni.some((p) => p.bagian === b.bagian))))[0];
    const [a, b] = [Math.sin(o.putar) * 1.9, Math.cos(o.putar) * 1.9];
    Object.assign(s.simulasi.pemain.get(id).gerak, { x: o.x + a + b * geser, y: 0, z: o.z + b - a * geser });
    return Math.atan2(a + b * geser, b - a * geser);
  }, [id, jenis, geser]);
  await tab.evaluate((putar) => Object.assign(window.uji.kendali, { putar, angguk: -0.1 }), arah);
};
const tekanE = async (tab, teks) => {
  await tab.locator('.petunjuk kbd').waitFor();
  await sampai(`petunjuk "${teks}"`, async () => (await tab.textContent('.petunjuk')).includes(teks));
  await tab.keyboard.press('e');
};

try {
  const konteks = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const raka = await bukaTab(konteks, 'Raka', 'ekspedisi');
  const sinta = await bukaTab(konteks, 'Sinta', 'ekspedisi');
  const kode = await buatTim(raka);
  await gabung(sinta, kode);
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  await berangkat(raka, [sinta]);
  await sampai('dungeon sama', async () => (await tempat(raka)) === (await tempat(sinta)));
  const awal = await tim(raka);
  const senjata = awal.meja.filter((b) => 'stat' in b);
  assert.equal(senjata.length, 4);
  assert.equal(awal.meja.length, 6);
  lolos('host memulai ekspedisi, dan kedua tab membangun dungeon serta peta yang sama dari seed');

  // Tanpa senjata, pintu tidak bisa dibuka.
  await kedepan(raka, raka, 'pintu', -0.3);
  await sampai('petunjuk pintu', async () => (await raka.textContent('.petunjuk'))?.includes('Pilih senjata'));
  for (const tab of [raka, sinta]) await kedepan(raka, tab, 'meja');
  for (const [tab, i] of [[raka, 0], [sinta, 1]]) await tab.evaluate((n) => window.uji.sesi.lakukan({ a: 'ambil', n }), senjata[i].n);
  await sampai('dua senjata terpilih', async () => Object.values((await tim(raka)).pemain).filter((p) => p.senjata).length === 2);
  await kedepan(raka, raka, 'pintu', -0.3);
  await tekanE(raka, 'Siap membuka pintu');
  await sampai('Raka menunggu', async () => (await raka.textContent('.petunjuk')).includes('Menunggu Sinta'));
  const pintu = await raka.evaluate(() => window.uji.sesi.ruangan.objek.find((o) => o.jenis === 'pintu').id);
  assert.ok((await tim(raka)).objek[pintu], 'pintu tetap tertutup sebelum semua siap');
  await kedepan(raka, sinta, 'pintu', 0.3);
  await tekanE(sinta, 'Siap membuka pintu');
  await sampai('pintu terbuka di kedua tab', async () => !(await tim(raka)).objek[pintu] && !(await tim(sinta)).objek[pintu]);
  await tunggu(1_200);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/dungeon-pintu.png` });
  lolos('pintu Ruang Persenjataan terbuka setelah semua memegang senjata dan siap');

  // Peti terkunci selama penjaganya masih hidup.
  await sampai('peti terkunci', async () => {
    // Penjaga bisa mendorong pemain menjauh, jadi letaknya diulang.
    await kedepan(raka, raka, 'peti');
    await tunggu(400);
    return (await raka.textContent('.petunjuk'))?.includes('Penjaga tersisa');
  });
  await raka.evaluate(() => window.uji.sesi.simulasi.monster.clear());
  await tekanE(raka, 'Buka peti');
  await sampai('isi peti tercatat di kedua tab', async () => Object.keys((await tim(sinta)).ekspedisi.hasil).length > 0);
  assert.deepEqual((await tim(sinta)).ekspedisi.hasil, (await tim(raka)).ekspedisi.hasil);
  lolos('peti terkunci oleh penjaga, lalu isinya masuk ke hasil tim');

  await kedepan(raka, raka, 'gerbang', -0.3);
  await kedepan(raka, sinta, 'gerbang', 0.3);
  await tekanE(sinta, 'Pergi');
  for (const t of [raka, sinta]) await t.locator('.kartu').first().waitFor();
  const tawaran = (await tim(raka)).ekspedisi.tawaran;
  assert.ok(Object.values(tawaran).every((k) => k.length === 3));
  await tunggu(700);
  await raka.screenshot({ path: `${FOLDER_GAMBAR}/pilih-kartu.png` });
  await raka.keyboard.press('1');
  await sinta.locator('.kartu:enabled').last().click();
  for (const t of [raka, sinta]) await t.locator('[data-cabang]').first().waitFor();
  const setelah = await tim(sinta);
  assert.equal(Object.values(setelah.pemain).reduce((n, p) => n + p.kartu.length, 0) + setelah.ekspedisi.kartuTim.length, 2);
  lolos('setiap pemain memilih satu dari tiga kartu, dengan tombol angka dan dengan klik');

  const isiPeta = await sinta.locator('.jejer-cabang').innerText();
  for (const kata of ['Hasil', 'Senjata', 'Armor', 'Anomali', 'Altar', 'Pulang']) assert.ok(isiPeta.includes(kata), kata);
  const cabang = await sinta.locator('[data-cabang]').first().innerText();
  await tunggu(400);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/pilih-cabang.png` });
  await sinta.keyboard.press('1');
  await raka.locator('[data-cabang]').first().click();
  await sampai('dungeon kedua', async () => (await tim(raka)).ekspedisi.lapis === 2 && (await tempat(raka)) === (await tempat(sinta)));
  const jenis = await raka.evaluate(() => { const s = window.uji.sesi; return window.uji.peta().lapis[1][s.tim.ekspedisi.jalur[1]].senjata.length; });
  assert.equal(jenis, 0, 'meja senjata hanya ada setiap dua dungeon');
  assert.ok(Object.values((await tim(raka)).pemain).every((p) => p.senjata), 'senjatanya tetap terbawa ke dungeon kedua');
  await sampai('layar pilihan tertutup', async () => !(await raka.locator('.jejer-cabang').isVisible()));
  lolos(`tim masuk ke cabang yang dipilih bersama: ${cabang.split('\n').filter(Boolean)[1]}`);

  // Pulang setelah dungeon kedua. Hasil dungeon pertama tetap terbawa.
  await raka.evaluate(() => { const s = window.uji.sesi.simulasi; s.monster.clear(); s.ekspedisi.bagikanKartu(); });
  for (const t of [raka, sinta]) await t.locator('.kartu:enabled').first().click();
  for (const t of [raka, sinta]) await t.locator('[data-cabang="-1"]').click();
  for (const t of [raka, sinta]) await t.locator('.hasil').waitFor();
  await tunggu(400);
  await raka.screenshot({ path: `${FOLDER_GAMBAR}/hasil-ekspedisi.png` });
  assert.equal((await tim(sinta)).ekspedisi.akhir, 'pulang');
  assert.equal(await raka.locator('.jejak li').count(), 2, 'jejak memuat kedua dungeon');
  assert.ok(await raka.locator('.pilihan-tim:not([hidden])').evaluate((u) => u.scrollHeight <= u.clientHeight), 'layar hasil harus utuh');
  assert.match(await raka.locator('.kemajuan').innerText(), /evel \d+\s+\d+\/\d+ XP/);
  assert.equal(await sinta.locator('#ulang').count(), 0);
  await raka.click('#ulang');
  await sampai('kembali ke markas', async () => { const t = await tim(sinta); return t.tempat.jenis === 'markas' && !t.ekspedisi; });
  const pulang = (await tim(sinta)).markas;
  for (const [bahan, n] of Object.entries((await tim(raka)).markas.bahan)) assert.equal(pulang.bahan[bahan], n);
  assert.ok(pulang.ekspedisi === 1 && pulang.anggota.Sinta.xp > 0 && Object.keys(pulang.arsip).length >= 2);
  assert.ok(Object.values((await tim(sinta)).pemain).every((p) => !p.senjata && !p.kartu.length));
  lolos('tim bisa pulang, melihat hasil, lalu kembali ke markas membawa bahan, XP, dan catatan arsip');

  assert.deepEqual([...raka.salah, ...sinta.salah].filter((t) => !t.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
