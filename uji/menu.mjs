// Menu jeda dan Pengaturan: muat di layar laptop kecil, penjelasan tombol hanya di satu tempat, dan panel FPS jujur.
import assert from 'node:assert/strict';
import { bukaBrowser, bukaTab, buatTim, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
/** Bagian layar 1366 × 768 yang tersisa di dalam jendela browser. */
const LAYAR = { width: 1366, height: 650 };

const matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const tab = await bukaTab(await browser.newContext({ viewport: LAYAR }), 'Raka');
  await buatTim(tab);
  await mulai(tab);
  await tab.evaluate(() => {
    window.uji.kendali.paksaAktif = false;
    document.exitPointerLock();
    window.uji.kendali.onKunci(false);
  });
  const menu = tab.locator('[role=dialog][aria-label=Menu]');
  await menu.waitFor();
  const muat = (u) => u.evaluate((e) => e.scrollHeight <= e.clientHeight);
  assert(await muat(menu), 'menu jeda terpotong');
  for (const id of ['lanjut', 'pengaturan', 'keluar']) {
    const k = await tab.locator(`#${id}`).boundingBox();
    assert(Math.abs(k.x + k.width / 2 - LAYAR.width / 2) < 2 && k.y + k.height < LAYAR.height, `tombol ${id} tidak di tengah`);
  }
  assert.equal(await menu.locator('kbd, dt').count(), 0, 'penjelasan tombol masih ada di menu jeda');
  lolos('menu jeda utuh, ketiga tombolnya di tengah, dan tidak mengulang penjelasan tombol');

  await tab.click('#pengaturan');
  const pengaturan = tab.locator('.pengaturan');
  for (const n of ['grafik', 'suara', 'kenyamanan', 'tombol']) {
    await tab.click(`#tab-${n}`);
    assert(await muat(pengaturan), `tab ${n} terpotong`);
  }
  lolos('keempat tab Pengaturan utuh tanpa digulir');

  await tab.click('#tab-grafik');
  const grafik = () => tab.evaluate(() => ({ mutu: window.uji.pengaturan.mutu, ...window.uji.adegan.grafik }));
  for (const mutu of ['rendah', 'tinggi', 'sedang']) {
    await tab.click(`#atur-mutu [data-nilai=${mutu}]`);
    const g = await grafik();
    assert.deepEqual(g, { mutu, ...(await tab.evaluate((m) => window.uji.GRAFIK[m], mutu)) });
    await tunggu(700);
  }
  await tab.click('#atur-tepi [data-nilai="4"]');
  assert.equal((await grafik()).mutu, 'khusus');
  await tab.click('#atur-tepi [data-nilai="2"]');
  assert.equal((await grafik()).mutu, 'sedang');
  await tab.click('#atur-kunciFps [data-nilai="30"]');
  assert.equal(await tab.evaluate(() => window.uji.pengaturan.kunciFps), 30);
  await tab.click('#atur-kunciFps [data-nilai="0"]');
  lolos('mutu grafik dan kunci FPS berlaku langsung tanpa memuat ulang');

  await tab.click('#tab-tombol');
  await tab.click('[data-tombol=jongkok]');
  await tab.keyboard.press('z');
  assert.equal(await tab.textContent('[data-tombol=jongkok]'), 'Z');
  await tab.click('[data-tombol=lompat]');
  await tab.keyboard.press('z');
  assert.equal(await tab.textContent('[data-tombol=jongkok]'), 'Spasi');
  // Kedua tombol di bawah berukuran sama.
  const [kiri, kanan] = await Promise.all(['#kembalikan-tab', '#tutup-pengaturan'].map((p) => tab.locator(p).boundingBox()));
  assert(Math.abs(kiri.width - kanan.width) < 1 && Math.abs(kiri.height - kanan.height) < 1, 'tombol di bawah Pengaturan tidak sama besar');
  await tab.click('#kembalikan-tab');
  assert.equal(await tab.textContent('[data-tombol=jongkok]'), 'C');
  lolos('tombol bisa diganti, ditukar, dan dikembalikan');

  await tab.click('#tab-suara');
  await tab.locator('#atur-musik').fill('0.2');
  await tab.click('#tab-grafik');
  // Nama pilihannya tidak tertutup tombol di sebelahnya.
  const terpotong = await tab.evaluate(() => [...document.querySelectorAll('.baris-pilihan > span')].filter((s) => s.scrollWidth > s.clientWidth).map((s) => s.textContent));
  assert.deepEqual(terpotong, []);
  await tab.click('#atur-panelFps');
  await tab.click('#kembalikan-tab');
  assert.equal(await tab.locator('.panel-fps').isVisible(), false);
  await tab.click('#tab-suara');
  assert.equal(await tab.inputValue('#atur-musik'), '0.2');
  lolos('mengembalikan satu tab tidak mengubah tab lain');

  await tab.click('#tab-grafik');
  await tab.click('#atur-panelFps');
  await sampai('panel FPS terisi', async () => /\d+ FPS/.test(await tab.textContent('.panel-fps')));
  await tunggu(2_500);
  const { panel, browser: nyata } = await tab.evaluate(async () => {
    const mulai = performance.now();
    let n = 0;
    await new Promise((selesai) => {
      const hitung = () => (performance.now() - mulai < 3_000 ? (n++, requestAnimationFrame(hitung)) : selesai());
      requestAnimationFrame(hitung);
    });
    return { panel: window.uji.panelFps.statistik.ringkas(), browser: n / ((performance.now() - mulai) / 1000) };
  });
  assert(Math.abs(panel.fps - nyata) <= 2, `panel ${panel.fps}, browser ${nyata}`);
  lolos(`panel FPS menulis ${panel.fps.toFixed(1)}, dan hitungan browser ${nyata.toFixed(1)}`);
  assert.deepEqual(tab.salah.filter((s) => !s.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
