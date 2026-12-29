// Kejadian ganjil saat sepi: sosok, lentera yang meredup, dan bunyinya.
import assert from 'node:assert/strict';
import { aktifkan, berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 1280, height: 720 } }), 'Raka', 'ekspedisi');
  await buatTim(tab);
  await mulai(tab);
  await aktifkan(tab);
  await berangkat(tab);
  // Berdiri di ruangan terluas dengan monster yang diam di tempat lain.
  await tab.evaluate(() => {
    const { sesi, kendali } = window.uji;
    const s = sesi.simulasi;
    for (const m of s.monster.values()) m.langkah = () => [];
    s.teror.langkah = () => {};
    const b = [...s.ruangan.bagian].sort((a, c) => c.lebar * c.dalam - a.lebar * a.dalam)[0];
    for (const m of s.monster.values()) if (Math.hypot(m.x - b.x, m.z - b.z) < 30) s.monster.delete(m.id);
    Object.assign(s.pemain.get(sesi.id).gerak, { x: b.x, y: 0, z: b.z + b.dalam / 2 - 2 });
    kendali.putar = 0;
    kendali.angguk = 0;
  });
  await tunggu(1500);
  const adegan = (f) => tab.evaluate(f);
  const picu = (jenis) => tab.evaluate((j) => window.uji.sesi.simulasi.teror.pasang(j, window.uji.sesi.simulasi.pemain.get(window.uji.sesi.id)), jenis);
  const bunyi = (id) => tab.evaluate((id) => window.uji.suara.hitungan[id] ?? 0, id);
  const foto = (nama) => tab.screenshot({ path: `${FOLDER_GAMBAR}/suasana-${nama}.png` });

  await foto('biasa');
  await picu('sosok');
  await sampai('sosok terlihat', () => adegan(() => window.uji.adegan.sosok.pekat > 0.95));
  await foto('sosok');
  assert.ok(await bunyi('nadaSosok'), 'sosok berbunyi');
  await adegan(() => {
    const { sosok } = window.uji.adegan;
    const p = window.uji.sesi.simulasi.pemain.get(window.uji.sesi.id).gerak;
    window.uji.kendali.putar = Math.atan2(p.x - sosok.di.x, p.z - sosok.di.z);
  });
  await sampai('sosok larut saat ditatap', () => adegan(() => !window.uji.adegan.sosok.terlihat), 6_000);
  lolos('sosok muncul di dalam kabut dan larut saat ditatap');

  const terang = await adegan(() => window.uji.adegan.redup);
  await picu('lentera');
  await sampai('api meredup', () => adegan(() => window.uji.adegan.redup < 0.6));
  await foto('lentera');
  await sampai('api menyala lagi', async () => (await adegan(() => window.uji.adegan.redup)) > terang * 0.97);
  assert.ok(await bunyi('apiMeredup'));
  lolos('semua api meredup lalu pulih');

  for (const j of ['langkah', 'bisikan', 'ketukan', 'sunyi']) await picu(j);
  await sampai('bunyinya keluar', async () => (await Promise.all(['langkahIkut', 'bisikTelinga', 'ketukanJauh', 'sunyiMendadak'].map(bunyi))).every(Boolean));
  await sampai('langkahnya lebih dari satu', async () => (await bunyi('langkahIkut')) >= 2);
  await adegan(() => (window.uji.kendali.putar += Math.PI));
  await tunggu(600);
  const kini = await bunyi('langkahIkut');
  await tunggu(1500);
  assert.equal(await bunyi('langkahIkut'), kini, 'langkah berhenti setelah pemain menoleh');
  lolos('langkah, bisikan, ketukan, dan sunyi terdengar, dan langkahnya berhenti saat pemain menoleh');

  assert.deepEqual(tab.salah.filter((s) => !s.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
