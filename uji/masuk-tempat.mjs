// Permainan harus tetap berjalan selama markas dan dungeon dibangun di balik layar gelap.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

/** Satu cicilan paling lama, dalam milidetik. Sebelum dicicil, wilayah 4 butuh 1.600 sampai 1.800 di mesin yang sama. */
const CICILAN_MAKS = 250;
const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 640, height: 360 } }), 'Raka', 'ekspedisi');
  await tab.evaluate(() => {
    const { adegan: a } = window.uji;
    window.catat = { terlama: 0, langkah: 0, sekaligus: 0, digambar: 0 };
    const { rancang, pasang } = a;
    a.pasang = function (...x) { catat.sekaligus++; return pasang.apply(this, x); };
    a.rancang = function (...x) {
      const r = rancang.apply(this, x);
      const next = r.kerja.next.bind(r.kerja);
      r.kerja.next = () => {
        const mulai = performance.now();
        const h = next();
        catat.langkah++;
        catat.terlama = Math.max(catat.terlama, performance.now() - mulai);
        return h;
      };
      return r;
    };
    const { render } = a.penggambar;
    a.penggambar.render = function (...x) { if (a.tertutup) catat.digambar++; return render.apply(this, x); };
    window.pergi = (wilayah, seed) => {
      const s = window.uji.sesi;
      s.simulasi.mulaiEkspedisi(wilayah, seed, 1);
      s.terimaTim(structuredClone(s.simulasi.tim));
    };
    window.siap = () => document.querySelector('.tirai').hidden && !a.tertutup && !a.menyiapkan && a.ruangan === window.uji.sesi.ruangan;
  });
  const periksa = async (nama) => {
    await sampai(`${nama} terbuka`, () => tab.evaluate(() => window.siap()), 60_000);
    const c = await tab.evaluate(() => {
      const hasil = { ...catat };
      Object.assign(catat, { terlama: 0, langkah: 0, sekaligus: 0, digambar: 0 });
      return hasil;
    });
    assert.ok(c.langkah > 5, `${nama} dibangun dalam ${c.langkah} langkah`);
    assert.ok(c.terlama < CICILAN_MAKS, `${nama}: satu langkah ${Math.round(c.terlama)} ms`);
    assert.equal(c.sekaligus, 0, `${nama} dibangun sekaligus`);
    assert.equal(c.digambar, 0, `${nama}: dunia lama digambar ${c.digambar} kali di balik layar gelap`);
    lolos(`${nama}: ${c.langkah} langkah, terlama ${Math.round(c.terlama)} ms`);
  };
  await buatTim(tab);
  await mulai(tab);
  await aktifkan(tab);
  await sampai('tiba di markas', () => tab.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas' && !window.uji.sesi.tim.adegan), 60_000);
  await periksa('markas');
  for (const w of [1, 2, 3, 4, 5]) {
    await tab.evaluate((w) => window.pergi(w, 7), w);
    await periksa(`wilayah ${w}`);
    await tunggu(300);
    await tab.screenshot({ path: `${FOLDER_GAMBAR}/masuk-wilayah-${w}.png` });
  }

  // Tujuan berganti saat tempat sebelumnya masih dibangun.
  await tab.evaluate(() => window.pergi(4, 8));
  await sampai('sedang dibangun', () => tab.evaluate(() => catat.langkah > 3));
  await tab.evaluate(() => window.pergi(2, 9));
  await periksa('tujuan yang berganti di tengah jalan');
  assert.equal(await tab.evaluate(() => window.uji.adegan.ruangan.wilayah), 2);

  // Keluar saat tempat baru masih dibangun.
  await tab.evaluate(() => window.pergi(4, 10));
  await sampai('sedang dibangun', () => tab.evaluate(() => catat.langkah > 3));
  await tab.evaluate(() => [...document.querySelectorAll('button')].find((b) => /keluar/i.test(b.textContent)).click());
  await tab.locator('#buat').waitFor();
  await tunggu(1_500);
  const akhir = await tab.evaluate(() => ({ tertutup: window.uji.adegan.tertutup, wilayah: window.uji.adegan.ruangan.bagian.length, tirai: document.querySelector('.tirai').hidden }));
  assert.deepEqual(akhir, { tertutup: false, wilayah: 0, tirai: true });
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/masuk-lalu-keluar.png` });
  lolos('keluar di tengah pembangunan kembali ke halaman judul');
  assert.deepEqual(tab.salah.filter((s) => !/ReadPixels/.test(s)), []);
} finally {
  await browser.close();
  await matikan();
}
