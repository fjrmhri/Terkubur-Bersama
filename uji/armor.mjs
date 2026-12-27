// Dua tab memakai armor, penangkal anomali, dan panel Tab dengan tombol sungguhan.
import assert from 'node:assert/strict';
import { berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const tim = (tab) => tab.evaluate(() => window.uji.sesi.tim);
const pandang = (tab) => tab.evaluate(() => 1.8 / window.uji.adegan.kabut.density);
/** Mengubah perlengkapan lewat simulasi host, supaya setiap keadaan bisa diperiksa tanpa menunggu keberuntungan. */
const beri = (host, id, isi) => host.evaluate(([id, isi]) => {
  const s = window.uji.sesi.simulasi;
  s.aturBawaan(id, { ...s.tim.pemain[id], ...isi });
}, [id, isi]);
const senjata = (n, id, tanda) => ({ n, id, level: 1, rarity: 1, stat: [], tanda });
const armor = (n, id, tanda, sisa) => ({ n, id, level: 1, rarity: 1, tanda, sisa });

try {
  const konteks = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const raka = await bukaTab(konteks, 'Raka', 'ekspedisi');
  const sinta = await bukaTab(konteks, 'Sinta', 'ekspedisi');
  await gabung(sinta, await buatTim(raka));
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  await berangkat(raka, [sinta], ['obor', 'masker']);
  const [r, s] = await Promise.all([raka, sinta].map((t) => t.evaluate(() => window.uji.sesi.id)));

  // Sinta melihat armor di meja, lalu mengambilnya.
  const arah = await raka.evaluate((id) => {
    const { ruangan, simulasi } = window.uji.sesi;
    const o = ruangan.objek.find((b) => b.jenis === 'meja');
    const { meja } = simulasi.tim;
    const geser = (meja.findIndex((b) => 'sisa' in b) - (meja.length - 1) / 2) * 0.52;
    const [x, z] = [o.x + Math.cos(o.putar) * geser, o.z - Math.sin(o.putar) * geser];
    const [a, b] = [Math.sin(o.putar) * 1.2, Math.cos(o.putar) * 1.2];
    Object.assign(simulasi.pemain.get(id).gerak, { x: x + a, y: 0, z: z + b });
    return Math.atan2(a, b);
  }, s);
  await sinta.evaluate((putar) => Object.assign(window.uji.kendali, { putar, angguk: -0.45 }), arah);
  await sinta.locator('.tawaran', { hasText: 'Durability' }).waitFor();
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/armor-meja.png` });
  await sinta.keyboard.press('e');
  await sampai('armor terpasang', async () => !!(await tim(raka)).pemain[s].armor);
  await beri(raka, s, { senjata: senjata(900, 'tongkatBara', 'gema'), armor: armor(901, 'jubahAbu', 'gema', 23) });
  await sinta.locator('.armor-saya', { hasText: '23/40' }).waitFor();
  lolos('armor di meja menampilkan DEF, durability, dan syaratnya, lalu bisa dipakai');

  const jeda = (tab) => tab.evaluate(() => window.uji.sesi.prediksi.sifat.cooldown);
  const cocok = await jeda(sinta);
  await beri(raka, s, { senjata: senjata(902, 'taringGerhana', 'darah') });
  await sampai('efek mati', async () => (await jeda(sinta)) > cocok);
  await beri(raka, s, { senjata: senjata(900, 'tongkatBara', 'gema') });
  await sampai('efek hidup lagi', async () => (await jeda(sinta)) === cocok);
  await beri(raka, s, { armor: armor(901, 'jubahAbu', 'gema', 0) });
  await sinta.locator('.armor-saya.hancur').waitFor();
  assert.ok((await jeda(sinta)) > cocok);
  await beri(raka, s, { armor: armor(901, 'jubahAbu', 'gema', 23) });
  lolos('efek kedua mati saat senjata tidak cocok atau armor hancur, dan hidup lagi saat cocok');

  // Dua tanda aktif yang berbeda menghidupkan gabungan, dan panel Tab menampilkannya.
  await beri(raka, r, { senjata: senjata(903, 'duaSumpah', 'darah'), armor: armor(904, 'zirahAlgojo', 'darah', 60) });
  await sampai('tanda aktif teman', async () => (await raka.locator('.teman .keterangan').innerText()).includes('Gema kecil'));
  await sinta.keyboard.down('Tab');
  await sinta.locator('.panel-tim .daftar-gabungan .aktif', { hasText: 'Darah + Gema' }).waitFor();
  const panel = await sinta.locator('.panel-tim').innerText();
  for (const kata of ['Raka', 'Sinta', 'Tanda Darah, efek kecil', 'Tanda Gema, efek kecil', 'Gabungan tim', 'Hutan Bangkai']) assert.ok(panel.includes(kata), kata);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/panel-tim.png` });
  await sinta.keyboard.up('Tab');
  await sinta.locator('.panel-tim').waitFor({ state: 'hidden' });
  lolos('panel Tab menampilkan tanda aktif setiap pemain dan gabungan tim');

  // Gelap Total: jarak pandang 3 meter tanpa obor, 10 meter dengan obor.
  await raka.evaluate(() => { const k = window.uji.sesi.simulasi; k.tim.ekspedisi.anomali = ['gelapTotal']; k.tim.versi++; k.hitungSemua(); });
  await sinta.locator('.anomali .kena', { hasText: 'Gelap Total' }).waitFor();
  // Ikonnya tetap terlihat walau kartu barang sedang tampil.
  assert.ok(await sinta.locator('.anomali .kena .ikon').isVisible());
  await sampai('gelap', async () => Math.abs((await pandang(sinta)) - 3) < 0.2);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/gelap-total.png` });
  await sinta.keyboard.press('2');
  await sinta.locator('.kabar', { hasText: 'tidak berguna' }).waitFor();
  await sinta.keyboard.press('1');
  await sinta.locator('.anomali .ditangkal').waitFor();
  await sampai('terang oleh obor', async () => (await pandang(sinta)) > 9);
  await sampai('obor hanya menolong pemakainya', async () => (await pandang(raka)) < 3.3);
  assert.deepEqual((await tim(raka)).pemain[s].bekal.slice(0, 2), [null, 'masker']);
  lolos('penangkal dipakai dengan tombol angka, hanya melindungi pemakainya, dan slotnya kosong');

  // Tuli meredam voice teman.
  const keras = await sinta.evaluate((i) => window.uji.keadaan().penguat[i], r);
  await raka.evaluate((id) => { const k = window.uji.sesi.simulasi; k.pengaruh.beriDebuff(k.pemain.get(id), 'tuli'); }, s);
  await sinta.locator('.pengaruh', { hasText: 'Tuli' }).waitFor();
  await tunggu(600);
  const redam = await sinta.evaluate((i) => window.uji.keadaan().penguat[i], r);
  assert.ok(keras > 0.1 && redam < keras * 0.4, `voice ${keras} menjadi ${redam}`);
  lolos('debuff Tuli tampil di layar dan meredam voice teman');

  assert.deepEqual([...raka.salah, ...sinta.salah].filter((t) => !t.includes('ReadPixels')), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
