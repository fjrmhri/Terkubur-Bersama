// Markas dibangun, dipakai, dan disimpan dengan tombol sungguhan, lalu dibuka lagi oleh anggota lain tanpa pembuatnya.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const tim = (tab) => tab.evaluate(() => window.uji.sesi.tim);
const potongan = (tab) => tab.evaluate(() => [...window.uji.sesi.bangunan.semua.values()].map((p) => `${p.jenis} ${p.x} ${p.y} ${p.z} ${p.putar} ${p.isi}`).sort());
/** Pemain berdiri di (x, z) menghadap (kx, kz). */
const berdiri = async (host, tab, [x, z], [kx, kz], angguk) => {
  const id = await tab.evaluate(() => window.uji.sesi.id);
  await host.evaluate(([id, x, z]) => Object.assign(window.uji.sesi.simulasi.pemain.get(id).gerak, { x, y: 0, z }), [id, x, z]);
  await tab.evaluate(([putar, angguk]) => Object.assign(window.uji.kendali, { putar, angguk }), [Math.atan2(x - kx, z - kz), angguk]);
  await sampai('pemain pindah', () => tab.evaluate(([x, z]) => Math.hypot(window.uji.sesi.prediksi.kini.x - x, window.uji.sesi.prediksi.kini.z - z) < 0.3, [x, z]));
};
const petunjuk = (tab, teks) => sampai(`petunjuk "${teks}"`, async () => (await tab.textContent('.petunjuk'))?.includes(teks));
/** Kursor asli tidak dipakai di uji, jadi papan ketik diaktifkan lagi setelah layar ditutup. */
const tutup = async (tab) => {
  await tab.keyboard.press('Escape');
  await tab.locator('.layar-markas').waitFor({ state: 'hidden' });
  await tab.evaluate(() => (window.uji.kendali.paksaAktif = true));
};

try {
  const ukuran = { viewport: { width: 1280, height: 720 } };
  const pertama = await browser.newContext(ukuran);
  const kedua = await browser.newContext(ukuran);
  const raka = await bukaTab(pertama, 'Raka', 'ekspedisi');
  const sinta = await bukaTab(kedua, 'Sinta', 'ekspedisi');
  await buatTim(raka);
  await raka.click('#ganti-kode');
  const lama = await raka.textContent('#kode-tim');
  await raka.click('#ganti-kode');
  await sampai('kode baru', async () => (await raka.locator('#kode-tim').count()) && (await raka.textContent('#kode-tim')) !== lama);
  const kode = await raka.textContent('#kode-tim');
  await gabung(sinta, lama);
  await sinta.locator('.salah', { hasText: 'Tidak ada tim' }).waitFor();
  await gabung(sinta, kode);
  await sinta.waitForSelector('#siap');
  lolos('pembuat tim mengganti kode dari lobi, dan kode lama ditolak');

  await mulai(raka, sinta);
  await sampai('keduanya di markas', async () => (await tim(raka))?.tempat.jenis === 'markas' && (await tim(sinta))?.tempat.jenis === 'markas');
  await sampai('bangunan sama', async () => JSON.stringify(await potongan(raka)) === JSON.stringify(await potongan(sinta)) && (await potongan(raka)).length === 4);
  await sampai('tirai terbuka', async () => !(await sinta.locator('.tirai').isVisible()));

  // Sinta menaruh rancangan fondasi, lalu keduanya melihat isinya bertambah.
  await berdiri(raka, sinta, [11, 13], [11, 8], -0.35);
  await sinta.keyboard.press('b');
  await sinta.locator('.mode-bangun .dipilih', { hasText: 'Fondasi' }).waitFor();
  await tunggu(400);
  await sinta.evaluate(() => window.uji.kendali.tekan('Mouse0'));
  await sampai('rancangan terlihat Raka', async () => (await potongan(raka)).some((p) => p.startsWith('fondasi') && p.endsWith(' 0')));
  await petunjuk(sinta, 'Isi bahan Fondasi');
  const batu = (await tim(raka)).markas.bahan.batu;
  await sinta.keyboard.down('e');
  await sampai('fondasi selesai', async () => (await potongan(sinta)).some((p) => p.startsWith('fondasi') && p.endsWith(' 2')));
  await sinta.keyboard.up('e');
  assert.equal((await tim(raka)).markas.bahan.batu, batu - 2);
  await tunggu(300);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/mode-bangun.png` });
  await sinta.keyboard.press('b');
  await sinta.locator('.mode-bangun').waitFor({ state: 'hidden' });
  lolos('rancangan ditaruh, diisi dengan E, dan terlihat oleh teman');

  // Dapur: meracik bekal, lalu memuatnya di Meja Peta.
  await raka.evaluate(() => { const m = window.uji.sesi.simulasi; m.tim.markas.bahan.makanan = 20; m.tim.versi++; });
  await berdiri(raka, sinta, [3.6, 4], [6, 4], -0.4);
  await petunjuk(sinta, 'Dapur');
  await sinta.keyboard.press('e');
  const roti = (await tim(raka)).markas.bekal.rotiAsap;
  await sinta.locator('[data-resep="rotiAsap"] button').first().click();
  await sampai('roti bertambah', async () => (await tim(raka)).markas.bekal.rotiAsap === roti + 1);
  await tutup(sinta);
  await berdiri(raka, sinta, [0, 2.2], [0, 0], -0.45);
  await petunjuk(sinta, 'Meja Peta');
  await sinta.keyboard.press('e');
  await sinta.click('[data-bekal="rotiAsap"]');
  await sampai('bekal termuat', async () => Object.values((await tim(raka)).pemain).some((p) => p.bekal.includes('rotiAsap')));
  await sinta.click('#siap-berangkat');
  await tunggu(300);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/meja-peta.png` });
  await tutup(sinta);
  await berdiri(raka, raka, [0, 2.2], [0, 0], -0.45);
  await petunjuk(raka, 'Meja Peta');
  await raka.keyboard.press('e');
  assert.ok(await raka.locator('#berangkat').isEnabled());
  await tutup(raka);
  lolos('bekal dibuat di dapur, dimuat di Meja Peta, dan host bisa berangkat setelah semua siap');

  // Pembuat tim pergi. Sinta menjadi host, lalu semua keluar.
  const isi = await potongan(raka);
  await raka.close();
  await sampai('Sinta menjadi host', () => sinta.evaluate(() => window.uji.sesi.sayaHost && window.uji.sesi.tim?.tempat.jenis === 'markas'));
  assert.deepEqual(await potongan(sinta), isi);
  await sinta.close();
  await tunggu(500);
  const budi = await bukaTab(await browser.newContext(ukuran), 'Budi', 'ekspedisi');
  await gabung(budi, kode);
  await budi.locator('#turun:enabled').click();
  await aktifkan(budi);
  await sampai('markas terbuka', async () => (await tim(budi))?.tempat.jenis === 'markas');
  assert.deepEqual(await potongan(budi), isi);
  const { bahan, bekal, anggota } = (await tim(budi)).markas;
  assert.equal(bahan.batu, batu - 2);
  assert.equal(bekal.rotiAsap, roti + 1);
  assert.deepEqual(Object.keys(anggota).sort(), ['Budi', 'Raka', 'Sinta']);
  await tunggu(2_500);
  await budi.screenshot({ path: `${FOLDER_GAMBAR}/markas.png` });
  lolos('anggota lain membuka markas yang sama saat pembuatnya tidak online');

  assert.deepEqual([...raka.salah, ...sinta.salah, ...budi.salah].filter((t) => !t.includes('ReadPixels') && !t.includes('4404')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
