// Dua tab bertarung sungguhan: mengambil senjata, menyerang, dan melihat nyawa monster yang sama.
import assert from 'node:assert/strict';
import { bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, keadaan, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const konteks = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const raka = await bukaTab(konteks, 'Raka');
  const sinta = await bukaTab(konteks, 'Sinta');
  const kode = await buatTim(raka);
  await gabung(sinta, kode);
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  const idSinta = (await keadaan(sinta)).id;

  // Sinta, bukan host, mengambil pedang di meja dengan tombol E.
  const { n, tempat } = await raka.evaluate((id) => {
    const s = window.uji.sesi.simulasi;
    const i = s.tim.meja.findIndex((b) => ['taringGerhana', 'janjiAlgojo', 'duaSumpah'].includes(b.id));
    const x = -4.8 + (i - (s.tim.meja.length - 1) / 2) * 0.52;
    Object.assign(s.pemain.get(id).gerak, { x, y: 0, z: 11.6 });
    return { n: s.tim.meja[i].n, tempat: s.tim.meja.length };
  }, idSinta);
  await sinta.evaluate(() => Object.assign(window.uji.kendali, { putar: Math.PI, angguk: -0.12 }));
  await sinta.locator('.tawaran .kartu-senjata').waitFor();
  await tunggu(500);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/meja-senjata.png` });
  await sinta.keyboard.press('e');
  await sampai('Sinta memegang pedang', () => sinta.evaluate(([id, n]) => window.uji.sesi.tim.pemain[id].senjata?.n === n, [idSinta, n]));
  assert.equal(await raka.evaluate(() => window.uji.sesi.tim.meja.length), tempat - 1);
  // Pandangan lepas dari meja tepat saat keadaan tim berubah. Kartunya tidak boleh tertinggal di layar.
  await sinta.evaluate(() => {
    window.uji.kendali.putar = 0;
    window.uji.sesi.onTim();
  });
  await sampai('kartu barang hilang', async () => !(await sinta.locator('.tawaran').isVisible()), 5_000);
  await sinta.locator('.nama-senjata').waitFor();
  lolos('senjata di meja diambil dengan tombol E oleh pemain yang bukan host');

  // Sinta menebas Si Telinga dari dekat dengan klik kiri sungguhan.
  await raka.evaluate((id) => {
    const s = window.uji.sesi.simulasi;
    [2, 3, 4, 5].forEach((m) => s.monster.delete(m));
    const m = s.monster.get(1);
    Object.assign(m, { x: 0, z: 7.5 });
    m.lanjutkan('patroli', Math.PI);
    Object.assign(s.pemain.get(id).gerak, { x: 0, y: 0, z: 9.3 });
    for (const [i, p] of s.pemain) if (i !== id) Object.assign(p.gerak, { x: 2.6, y: 0, z: 10.4 });
    // Perayap yang baru disingkirkan mungkin sudah sempat menggigit.
    for (const p of s.pemain.values()) p.nyawa = 100;
  }, idSinta);
  await sinta.evaluate(() => Object.assign(window.uji.kendali, { putar: 0, angguk: 0 }));
  await raka.evaluate(() => Object.assign(window.uji.kendali, { putar: 0.75, angguk: -0.05 }));
  const awal = (await keadaan(raka)).dunia.monster[0].nyawa;
  await sinta.evaluate(() => window.uji.kendali.tekan('Mouse0'));
  await sampai('monster terluka', async () => (await keadaan(sinta)).dunia.monster[0]?.nyawa < awal - 60, 15_000);
  await raka.screenshot({ path: `${FOLDER_GAMBAR}/bertarung-teman.png` });
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/bertarung.png` });
  await sinta.evaluate(() => window.uji.kendali.lepasSemua());
  await sampai('Si Telinga membalas', async () => (await keadaan(raka)).dunia.pemain.find((p) => p.id === idSinta).nyawa < 100, 15_000);
  await tunggu(400);
  // Dibekukan supaya kedua klien dibandingkan pada keadaan akhir yang sama.
  await raka.evaluate(() => (window.uji.sesi.simulasi.monster.get(1).langkah = () => []));
  const nyawaAsli = () => raka.evaluate(() => Math.ceil(window.uji.sesi.simulasi.monster.get(1).nyawa));
  // Api yang tersisa masih mengurangi nyawanya sebentar, jadi ditunggu sampai semuanya sama.
  await sampai('nyawa Si Telinga sama', async () => {
    const asli = await nyawaAsli();
    return [await keadaan(raka), await keadaan(sinta)].every((k) => k.dunia.monster[0].nyawa === asli);
  });
  const [a, b, asli] = [await keadaan(raka), await keadaan(sinta), await nyawaAsli()];
  assert.deepEqual(a.dunia.pemain.map((p) => p.nyawa).sort(), b.dunia.pemain.map((p) => p.nyawa).sort());
  lolos(`setelah pertarungan, kedua klien melihat nyawa Si Telinga ${asli} dari ${awal}`);

  await sampai('lilin nyawa sesuai', async () => {
    const lilin = await sinta.locator('.lilin').first().getAttribute('aria-valuenow');
    return Number(lilin) === (await keadaan(sinta)).dunia.pemain.find((p) => p.id === idSinta).nyawa;
  });
  const lilin = await sinta.locator('.lilin').first().getAttribute('aria-valuenow');
  assert.ok(Number(lilin) < 100);
  assert.equal(await raka.evaluate((id) => window.uji.keadaan().dunia.pemain.find((p) => p.id !== id).nyawa, idSinta), 100);
  lolos(`HUD nyawa Sinta menunjukkan ${lilin}, dan tebasannya tidak melukai Raka`);

  await raka.evaluate(() => (window.uji.sesi.simulasi.monster.get(1).nyawa = 1));
  await sinta.evaluate(() => window.uji.kendali.tekan('Mouse0'));
  await sampai('monster mati di kedua tab', async () => (await Promise.all([keadaan(raka), keadaan(sinta)])).every((k) => k.dunia.monster.length === 0));
  await sinta.evaluate(() => window.uji.kendali.lepasSemua());
  lolos('monster mati dan hilang di kedua tab');

  // Kalau host pergi, senjata dan nyawa tetap ada di host baru.
  const sebelum = (await keadaan(sinta)).dunia.pemain.find((p) => p.id === idSinta).nyawa;
  await raka.close();
  await sampai('Sinta menjadi host', async () => (await keadaan(sinta)).host === idSinta && (await sinta.evaluate(() => !!window.uji.sesi.simulasi)), 15_000);
  const sisa = await sinta.evaluate((id) => ({ senjata: window.uji.sesi.tim.pemain[id].senjata.n, nyawa: Math.ceil(window.uji.sesi.simulasi.pemain.get(id).nyawa) }), idSinta);
  assert.deepEqual(sisa, { senjata: n, nyawa: sebelum });
  lolos('host baru melanjutkan dengan senjata dan nyawa yang sama');

  assert.deepEqual([...raka.salah, ...sinta.salah].filter((s) => !s.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
