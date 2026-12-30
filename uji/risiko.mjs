// Host menutup tab di tengah pertarungan, pemain terputus kembali dengan bawaannya, hantu, kalah total, dan pergantian host yang gagal.
import assert from 'node:assert/strict';
import { aktifkan, berangkat, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const tim = (tab) => tab.evaluate(() => window.uji.sesi.tim);
const id = (tab) => tab.evaluate(() => window.uji.sesi.id);
const bawaan = async (tab) => (await tim(tab)).pemain[await id(tab)];
/** Semua pemain mengambil senjata, lalu pintu Ruang Persenjataan terbuka. */
const bukaPintu = async (host, semua) => {
  await host.evaluate(() => {
    const { simulasi: s, ruangan } = window.uji.sesi;
    for (const p of s.pemain.values()) {
      for (const [jenis, aksi] of [['meja', () => ({ a: 'ambil', n: s.tim.meja.find((b) => 'stat' in b).n })], ['pintu', (o) => ({ a: 'pakai', id: o.id })]]) {
        const o = ruangan.objek.find((b) => b.jenis === jenis);
        Object.assign(p.gerak, { x: o.x, z: o.z + 1.8 });
        s.aksi(p.id, aksi(o));
      }
    }
  });
  for (const t of semua) await sampai('pintu terbuka', async () => !Object.keys((await tim(t)).objek).length || !(await t.evaluate(() => window.uji.sesi.tim.objek[window.uji.sesi.ruangan.objek.find((o) => o.jenis === 'pintu').id])));
};
const jatuhkan = (host, korban) => host.evaluate((k) => {
  const s = window.uji.sesi.simulasi;
  s.tempur.sakiti(s.pemain.get(k), 9_999);
}, korban);

try {
  const konteks = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  let raka = await bukaTab(konteks, 'Raka', 'ekspedisi');
  const sinta = await bukaTab(konteks, 'Sinta', 'ekspedisi');
  const kode = await buatTim(raka);
  await gabung(sinta, kode);
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  await berangkat(raka, [sinta], ['potionNyawa', 'potionAmarah']);
  await bukaPintu(raka, [raka, sinta]);

  // Bekal dipakai dengan tombol angka oleh pemain yang bukan host.
  const idSinta = await id(sinta);
  await raka.evaluate((k) => (window.uji.sesi.simulasi.pemain.get(k).nyawa = 40), idSinta);
  const nyawa = () => sinta.evaluate(() => window.uji.sesi.dunia().pemain.find((p) => p.id === window.uji.sesi.id).nyawa);
  await sampai('nyawa berkurang', async () => (await nyawa()) === 40);
  await sinta.keyboard.press('1');
  await sinta.keyboard.press('2');
  await sampai('nyawa pulih', async () => (await nyawa()) > 60);
  await sinta.locator('.pengaruh', { hasText: 'Potion Amarah' }).waitFor();
  assert.deepEqual((await bawaan(sinta)).bekal.filter(Boolean), []);
  lolos('dua potion dipakai dengan tombol angka, dan efeknya terlihat');

  // Pertarungan sedang berjalan saat tab host ditutup.
  await raka.evaluate(() => {
    const s = window.uji.sesi.simulasi;
    const m = [...s.monster.values()][0];
    const p = s.pemain.get(window.uji.sesi.id);
    Object.assign(p.gerak, { x: m.x + 2, z: m.z });
    m.datangi(p.gerak);
    m.nyawa = Math.ceil(m.nyawaMaks / 2);
  });
  await tunggu(500);
  const sebelum = await sinta.evaluate(() => ({ monster: window.uji.sesi.dunia().monster.map((m) => [m.id, m.nyawa]), ke: window.uji.sesi.tim.tempat.ke }));
  const milikRaka = await bawaan(raka);
  await raka.close();
  await sampai('Sinta menjadi host', () => sinta.evaluate(() => !!window.uji.sesi.simulasi));
  const sesudah = await sinta.evaluate(() => ({ monster: window.uji.sesi.simulasi.potret().monster.map((m) => [m.id, m.nyawa]), ke: window.uji.sesi.tim.tempat.ke, babak: window.uji.sesi.tim.babak }));
  assert.deepEqual(sesudah, { monster: sebelum.monster, ke: sebelum.ke, babak: 'dungeon' });
  await sinta.locator('.absen', { hasText: 'Raka terputus' }).waitFor();
  const waktu = await sinta.evaluate(() => window.uji.sesi.simulasi.waktu);
  await sampai('simulasi berjalan di host baru', () => sinta.evaluate((w) => window.uji.sesi.simulasi.waktu > w + 1_000, waktu));
  lolos(`host menutup tab, dan pertarungan dengan ${sesudah.monster.length} monster berlanjut di host baru`);
  // Monster yang tersisa bisa membunuh Sinta lebih dulu, dan seluruh tim dianggap kalah sebelum waktunya.
  await sinta.evaluate(() => window.uji.sesi.simulasi.monster.clear());

  raka = await bukaTab(konteks, 'Raka', 'ekspedisi');
  await gabung(raka, kode);
  await raka.locator('#turun:enabled').click();
  await aktifkan(raka);
  await sampai('Raka kembali ke dungeon', async () => (await tim(raka))?.tempat.jenis === 'dungeon' && !!(await bawaan(raka))?.senjata);
  assert.deepEqual(await bawaan(raka), milikRaka);
  // Selama layarnya gelap, dunianya masih disiapkan dan pemain belum bermain.
  await sampai('layar gelap terbuka', () => raka.evaluate(() => document.querySelector('.tirai').hidden));
  await sampai('daftar terputus kosong', async () => !(await sinta.locator('.absen li').count()));
  lolos('pemain yang terputus kembali dengan bawaan yang sama persis');

  // Raka gugur dan menjadi hantu, lalu seluruh tim kalah.
  const idRaka = await id(raka);
  await sinta.evaluate(() => (window.uji.sesi.simulasi.tim.ekspedisi.hasil = { bijih: 12, kulit: 4 }));
  await jatuhkan(sinta, idRaka);
  await raka.locator('.hantu-saya').waitFor();
  assert.match(await raka.textContent('.hantu-saya'), /altar kebangkitan/);
  const dari = await raka.evaluate(() => ({ ...window.uji.sesi.prediksi.kini }));
  await raka.evaluate(() => (window.uji.kendali.angguk = 0.5));
  await raka.keyboard.down('w');
  await tunggu(1_500);
  await raka.keyboard.up('w');
  const ke = await raka.evaluate(() => ({ ...window.uji.sesi.prediksi.kini }));
  assert.ok(ke.y > 1 && Math.hypot(ke.x - dari.x, ke.z - dari.z) > 2, `hantu tidak melayang: ${JSON.stringify([dari, ke])}`);
  await sampai('host melihat letak yang sama', () => sinta.evaluate(([k, y]) => Math.abs(window.uji.sesi.simulasi.pemain.get(k).gerak.y - y) < 0.3, [idRaka, ke.y]));
  await tunggu(600);
  await raka.screenshot({ path: `${FOLDER_GAMBAR}/hantu.png` });
  lolos('pemain yang gugur menjadi hantu dan bisa melayang');

  await jatuhkan(sinta, idSinta);
  for (const t of [raka, sinta]) await t.locator('.babak.kalah').waitFor();
  const teks = await raka.locator('.babak.kalah').innerText();
  for (const isi of ['Hilang', '12 Bijih', '4 Kulit', 'Raka', 'Sinta', 'Aman', 'Arsip Perlengkapan']) assert.ok(teks.includes(isi), `"${isi}" tidak ada di: ${teks}`);
  assert.equal((await tim(sinta)).markas.bahan.bijih ?? 0, 0);
  await raka.screenshot({ path: `${FOLDER_GAMBAR}/semua-gugur.png` });
  assert.ok(await raka.locator('.pilihan-tim:not([hidden])').evaluate((u) => u.scrollHeight <= u.clientHeight), 'layar hasil harus utuh');
  await sinta.click('#ulang');
  await sampai('kembali ke markas', async () => (await tim(raka)).tempat.jenis === 'markas');
  lolos('semua gugur: layar menulis yang hilang dan yang aman, lalu tim kembali ke markas');

  // Host baru yang belum pernah menerima keadaan tim membuka markas dari simpanan server.
  await berangkat(sinta, [raka]);
  await bukaPintu(sinta, [sinta, raka]);
  const nomor = (await tim(raka)).simpanKe;
  await sinta.evaluate(() => {
    const { simulasi: s, ruangan } = window.uji.sesi;
    s.tim.ekspedisi.hasil = { bijih: 30 };
    s.bersihkanMonster();
    const o = ruangan.objek.find((b) => b.jenis === 'gerbang');
    for (const p of s.pemain.values()) Object.assign(p.gerak, { x: o.x, z: o.z + 1.5 });
  });
  // Gerbangnya baru terbuka setelah ruangannya bersih.
  const gerbang = await sinta.evaluate(() => window.uji.sesi.ruangan.objek.find((b) => b.jenis === 'gerbang').id);
  await sampai('gerbang terbuka', async () => !(await tim(sinta)).objek[gerbang]);
  await sinta.evaluate((id) => window.uji.sesi.simulasi.aksi(window.uji.sesi.id, { a: 'pakai', id }), gerbang);
  await raka.locator('.kartu').first().waitFor();
  await sampai('dungeon pertama tersimpan', async () => (await tim(raka)).simpanKe > nomor);
  await raka.evaluate(() => (window.uji.sesi.tim = null));
  await sinta.close();
  await sampai('markas dibuka oleh Raka', () => raka.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas'));
  await raka.locator('.lanjut', { hasText: 'Sinta belum masuk' }).waitFor();
  await raka.locator('#teruskan').click();
  await raka.locator('.kartu').first().waitFor();
  const { ekspedisi } = await tim(raka);
  assert.deepEqual([ekspedisi.lapis, ekspedisi.hasil, ekspedisi.jiwa, Object.keys(ekspedisi.absen)], [1, { bijih: 30 }, 40, ['Sinta']]);
  assert.ok((await bawaan(raka)).senjata, 'senjatanya tidak kembali');
  lolos('pergantian host gagal: ekspedisinya diteruskan dari dungeon terakhir yang selesai');
  assert.deepEqual([...raka.salah, ...sinta.salah].filter((s) => !/WebGL|GPU|ReadPixels/i.test(s)), []);
} finally {
  await browser.close();
  await matikan();
}
