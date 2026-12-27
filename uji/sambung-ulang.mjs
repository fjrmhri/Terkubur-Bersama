// Server mati sebentar: pemain menyambung lagi sendiri, tetap di posisinya, dan room berjalan lagi.
import assert from 'node:assert/strict';
import { bukaBrowser, bukaTab, buatTim, gabung, keadaan, nyalakanServer, sampai, tunggu, aktifkan } from './alat.mjs';

const jarak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const konteks = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const tab = [await bukaTab(konteks, 'Raka'), await bukaTab(konteks, 'Sinta')];
  await gabung(tab[1], await buatTim(tab[0]));
  await tab[1].click('#siap');

  // Penguncian kursor yang sebenarnya, tanpa pintu uji.
  await tab[0].bringToFront();
  await tab[0].locator('#turun:enabled').click();
  await tab[0].waitForFunction(() => document.pointerLockElement?.id === 'kanvas');
  await tab[0].locator('[role=dialog][aria-label=Menu]').waitFor({ state: 'hidden', timeout: 1_000 });
  await tab[0].evaluate(() => document.exitPointerLock());
  await tab[0].locator('[role=dialog][aria-label=Menu]').waitFor();
  console.log('LOLOS  kursor terkunci saat masuk, dan menu terbuka saat kursor dilepas');

  for (const t of tab) await t.evaluate(() => (window.uji.kendali.paksaAktif = true));
  await aktifkan(tab[1]);
  await tab[0].evaluate(() => window.uji.kendali.onKunci(true));
  await tab[1].evaluate(() => (window.uji.kendali.putar = -1.2));
  await tab[1].keyboard.down('w');
  await tunggu(900);
  await tab[1].keyboard.up('w');
  await sampai('dua pemain terlihat', async () => (await keadaan(tab[0])).dunia?.pemain.length === 2);
  const posisi = (await keadaan(tab[1])).saya;

  await matikan();
  await tab[1].getByText('Sambungan ke server putus').waitFor();
  matikan = await nyalakanServer();
  const lama = await sampai('keduanya tersambung lagi', async () => {
    const k = await Promise.all(tab.map(keadaan));
    return k.every((s) => s.anggota.length === 2 && s.dunia?.pemain.length === 2 && s.dunia.pemain.every((p) => s.anggota.includes(p.id)));
  });
  await tunggu(400);
  const [a, b] = await Promise.all(tab.map(keadaan));
  assert.ok(jarak(posisi, b.saya) < 0.1, `bergeser ${jarak(posisi, b.saya)}`);
  assert.ok(jarak(b.saya, a.dunia.pemain.find((p) => p.id === b.id)) < 0.1);
  console.log(`LOLOS  sambung ulang ${(lama / 1000).toFixed(1)} detik setelah server hidup, posisi pemain tetap`);
} finally {
  await browser.close();
  await matikan();
}
