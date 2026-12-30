// Penanda saat bertarung: arah serangan, nyawa rendah, bunuhan, dan penyebab gugur.
import assert from 'node:assert/strict';
import { aktifkan, berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 1280, height: 720 } }), 'Raka', 'ekspedisi');
  await buatTim(tab);
  await mulai(tab);
  await aktifkan(tab);
  const petunjukBaru = tab.locator('.petunjuk-baru');
  await petunjukBaru.waitFor();
  await tab.keyboard.down('w');
  await petunjukBaru.waitFor({ state: 'hidden' });
  await tab.keyboard.up('w');
  lolos('petunjuk bergerak hilang setelah pemain berjalan');
  await berangkat(tab);
  const redup = () => tab.locator('.sekarat').evaluate((u) => Number(u.style.opacity));
  assert.equal(await redup(), 0, 'nyawa penuh tidak memerahkan layar');

  await tab.evaluate(() => {
    const { sesi, kendali } = window.uji;
    const s = sesi.simulasi;
    const p = s.pemain.get(sesi.id);
    for (const m of s.monster.values()) m.langkah = () => [];
    const [m] = s.monster.values();
    kendali.putar = 0;
    p.nyawa = 20;
    s.tempur.lukai(p, m, 2, false, -1, 0);
    s.tempur.pukul(p, m, { damage: 9_999, jenis: 'tebas' });
  });
  await tab.locator('.lingkar-luka i').waitFor({ state: 'attached' });
  const sudut = await tab.locator('.lingkar-luka i').evaluate((u) => parseFloat(u.style.rotate));
  assert.ok(Math.abs(sudut - Math.PI / 2) < 0.1, `penyerang di kanan, sudutnya ${sudut}`);
  await tab.locator('.bidik.bunuh').waitFor({ state: 'attached' });
  await sampai('tepi layar memerah', async () => (await redup()) > 0.3);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/penanda-tempur.png` });
  await sampai('penunjuk hilang', async () => !(await tab.locator('.lingkar-luka i').count()));
  lolos('arah serangan, nyawa rendah, dan bunuhan terlihat di layar');

  const gugurkan = () => tab.evaluate(() => {
    const { simulasi: s, id } = window.uji.sesi;
    const [m] = s.monster.values();
    s.tempur.lukai(s.pemain.get(id), m, 9_999, false, 0, 1);
    return m.data.nama;
  });
  const nama = await gugurkan();
  await sampai('penyebab gugur tertulis', async () => (await tab.textContent('.gugur'))?.startsWith(`Kamu gugur oleh ${nama}. Bangkit`));
  assert.equal(await redup(), 0, 'yang gugur tidak melihat peringatan nyawa');
  await tab.locator('.gugur').waitFor({ state: 'hidden' });
  await gugurkan();
  await sampai('hantu tahu penyebabnya', async () => (await tab.textContent('.hantu-saya')) === `Kamu gugur oleh ${nama}.`);
  lolos('pemain yang gugur diberi tahu penyebabnya');

  assert.deepEqual(tab.salah.filter((s) => !s.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
