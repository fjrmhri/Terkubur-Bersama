// Dua komputer menutup permainan di tengah ekspedisi, lalu melanjutkannya dari halaman awal.
import assert from 'node:assert/strict';
import { ALAMAT, aktifkan, berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const awalUji = Date.now();
const lolos = (teks) => console.log(`LOLOS  ${teks} (${Math.round((Date.now() - awalUji) / 1000)} dtk)`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const tim = (tab) => tab.evaluate(() => window.uji.sesi.tim);
const milik = async (tab, nama) => Object.values((await tim(tab)).pemain).find((p) => p.nama === nama);
const semuaDi = (jenis, ...tab) => sampai(`semua di ${jenis}`, async () => (await Promise.all(tab.map(tim))).every((t) => t?.tempat.jenis === jenis));

/** Semua mengambil senjata, melewati dungeon ini, lalu memilih kartu dan cabang pertama. */
async function lewatiDungeon(host, semua, ambil) {
  if (ambil) {
    const senjata = (await tim(host)).meja.filter((b) => 'stat' in b);
    await host.evaluate(() => {
      const s = window.uji.sesi;
      const o = s.ruangan.objek.find((b) => b.jenis === 'meja');
      for (const p of s.simulasi.pemain.values()) Object.assign(p.gerak, { x: o.x, y: 0, z: o.z - 1.5 });
    });
    for (const [i, t] of semua.entries()) await t.evaluate((n) => window.uji.sesi.lakukan({ a: 'ambil', n }), senjata[i].n);
    await sampai('semua memegang senjata', async () => Object.values((await tim(host)).pemain).every((p) => p.senjata));
  }
  const kedepan = (jenis) => host.evaluate((jenis) => {
    const s = window.uji.sesi.simulasi;
    const o = s.ruangan.objek.find((b) => b.jenis === jenis);
    for (const p of s.pemain.values()) Object.assign(p.gerak, { x: o.x, y: 0, z: o.z + 1.5 });
    return o.id;
  }, jenis);
  const pakai = (tab, id) => tab.evaluate((id) => window.uji.sesi.lakukan({ a: 'pakai', id }), id);
  const pintu = await kedepan('pintu');
  for (const t of semua) await pakai(t, pintu);
  await sampai('pintu terbuka', async () => !(await tim(host)).objek[pintu]);
  await host.evaluate(() => window.uji.sesi.simulasi.monster.clear());
  await sampai('kartu dibagikan', async () => {
    await pakai(host, await kedepan('gerbang'));
    return (await tim(host)).babak === 'kartu';
  });
  for (const t of semua) await t.locator('.kartu:enabled').first().click();
  for (const t of semua) await t.locator('[data-cabang]').first().click();
  await sampai('dungeon berikutnya', async () => (await tim(host)).babak === 'dungeon');
}

/** Membuka permainan lagi di komputer yang sama, seperti di hari lain. */
async function bukaLagi(konteks, nama) {
  const tab = await bukaTab(konteks, nama, 'ekspedisi');
  await tab.locator('[data-tim]').first().waitFor();
  return tab;
}

try {
  const komputer = [];
  for (let i = 0; i < 2; i++) komputer.push(await browser.newContext({ viewport: { width: 1366, height: 768 } }));
  let raka = await bukaTab(komputer[0], 'Raka', 'ekspedisi');
  let sinta = await bukaTab(komputer[1], 'Sinta', 'ekspedisi');
  assert.equal(await raka.locator('[data-tim]').count(), 0);
  const kode = await buatTim(raka);
  await gabung(sinta, kode);
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  await berangkat(raka, [sinta]);
  await lewatiDungeon(raka, [raka, sinta], true);
  await sampai('dungeon kedua tersimpan', async () => {
    const { simpanKe, markas } = await tim(sinta);
    return simpanKe > 0 && markas.lanjutan?.ekspedisi.lapis === 2 && !(await raka.evaluate(() => window.uji.sesi.simulasi.markas.titikSimpan));
  });
  await sinta.locator('.tirai').waitFor({ state: 'hidden' });
  await sinta.evaluate(() => window.uji.kendali.onKunci(false));
  await sinta.locator('#simpanan', { hasText: /tersimpan pukul \d\d\.\d\d\. Kalau semua keluar/ }).waitFor();
  await tunggu(300);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/simpan-menu.png` });
  lolos('menu menampilkan kode tim dan kapan terakhir tersimpan');

  const lama = await tim(raka);
  await raka.close();
  await sampai('Sinta menjadi host', () => sinta.evaluate(() => !!window.uji.sesi.simulasi));
  await sinta.close();
  await tunggu(1_000);

  // Sinta datang lebih dulu, jadi ia yang menjadi host.
  sinta = await bukaLagi(komputer[1], 'Sinta');
  assert.match(await sinta.innerText('.para-tim'), new RegExp(`Lanjutkan ${kode}[\\s\\S]*Hutan Bangkai, Sinta level 1, bersama Raka[\\s\\S]*belum selesai di dungeon 2`));
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/simpan-judul.png` });
  lolos('halaman awal menawarkan tim terakhir beserta ekspedisi yang belum selesai');

  await sinta.locator(`[data-tim="${kode}"]`).click();
  await sinta.locator('#turun:enabled').click();
  await aktifkan(sinta);
  await sinta.locator('#teruskan').waitFor();
  assert.match(await sinta.innerText('.lanjut'), /dungeon 2[\s\S]*Raka[\s\S]*Raka belum masuk/);
  await sinta.locator('.tirai').waitFor({ state: 'hidden' });
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/simpan-lanjut.png` });
  await sinta.locator('#teruskan').click();
  await semuaDi('dungeon', sinta);
  const kini = await tim(sinta);
  assert.deepEqual([kini.ekspedisi.seed, kini.ekspedisi.jalur, kini.ekspedisi.xp], [lama.ekspedisi.seed, lama.ekspedisi.jalur, lama.ekspedisi.xp]);
  const lamaMilik = (nama) => Object.values(lama.pemain).find((p) => p.nama === nama);
  assert.deepEqual(await milik(sinta, 'Sinta'), lamaMilik('Sinta'));
  lolos('ekspedisi diteruskan di dungeon yang sama, dengan senjata dan kartu yang sama');

  raka = await bukaLagi(komputer[0], 'Raka');
  await raka.locator(`[data-tim="${kode}"]`).click();
  await raka.locator('#turun:enabled').click();
  await aktifkan(raka);
  await semuaDi('dungeon', raka, sinta);
  await sampai('bawaan Raka kembali', async () => !!(await milik(sinta, 'Raka'))?.senjata);
  assert.deepEqual(await milik(sinta, 'Raka'), lamaMilik('Raka'));
  lolos('teman yang menyusul mendapat bawaannya kembali');

  // Ekspedisi yang diakhiri memasukkan hasilnya sekali saja.
  await lewatiDungeon(sinta, [sinta, raka], false);
  await sinta.evaluate(() => (window.uji.sesi.simulasi.tim.ekspedisi.hasil.bijih = 500));
  await sampai('dungeon ketiga tersimpan', () => sinta.evaluate(() => { const { markas } = window.uji.sesi.simulasi; return !markas.titikSimpan && !markas.kotor.data; }));
  const { hasil, xp } = (await tim(sinta)).markas.perjalanan;
  await Promise.all([raka.close(), sinta.close()]);
  await tunggu(1_000);
  raka = await bukaLagi(komputer[0], 'Raka');
  sinta = await bukaLagi(komputer[1], 'Sinta');
  await raka.locator(`[data-tim="${kode}"]`).click();
  await raka.locator('#turun:enabled').click();
  await sinta.locator(`[data-tim="${kode}"]`).click();
  await sinta.locator('#turun:enabled').click();
  for (const t of [raka, sinta]) await aktifkan(t);
  await sinta.locator('.lanjut', { hasText: 'Menunggu host memilih.' }).waitFor();
  assert.equal(await sinta.locator('#teruskan').count(), 0);
  await raka.locator('#akhiri').click();
  await raka.locator('#akhiri', { hasText: 'Yakin?' }).click();
  await sampai('ekspedisi berakhir', async () => !(await tim(sinta)).markas.lanjutan && !(await sinta.locator('.lanjut').isVisible()));
  const { markas } = await tim(raka);
  assert.equal(markas.anggota.Raka.xp, xp);
  assert.equal(markas.anggota.Sinta.xp, xp);
  assert.equal(markas.ekspedisi, 1);
  for (const [b, n] of Object.entries(hasil)) assert.ok(markas.bahan[b] >= n, `${b} tidak masuk gudang`);
  lolos('ekspedisi yang diakhiri memasukkan bahan dan XP dungeon yang selesai');

  await raka.evaluate(() => window.uji.sesi.keluar());
  await raka.goto(`${ALAMAT}/?uji=ekspedisi`);
  assert.match(await raka.innerText('.para-tim'), /1 ekspedisi\. Dimainkan hari ini/);
  await raka.click(`[data-lupakan="${kode}"]`);
  await raka.locator('.salah', { hasText: kode }).waitFor();
  await raka.click(`[data-lupakan="${kode}"]`);
  await sampai('tim dilupakan', async () => !(await raka.locator('[data-tim]').count()));
  await raka.reload();
  assert.equal(await raka.locator('[data-tim]').count(), 0);
  lolos('tim bisa dilupakan dari daftar setelah ditanya sekali lagi');

  for (const t of [raka, sinta]) assert.deepEqual(t.salah, []);
  lolos('tidak ada pesan salah di konsol');
} finally {
  await browser.close();
  await matikan();
}
