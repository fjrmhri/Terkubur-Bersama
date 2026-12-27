// Layar bangunan yang berupa bendanya sendiri: kamera mendekat, isinya utuh di laptop kecil, dan tombolnya berfungsi.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

/** Bagian layar 1366 × 768 yang tersisa di dalam jendela browser. */
const LAYAR = { width: 1366, height: 650 };
const lolos = (apa) => console.log(`LOLOS  ${apa}`);
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

try {
  const tab = await bukaTab(await browser.newContext({ viewport: LAYAR }), 'Raka', 'ekspedisi');
  await buatTim(tab);
  await mulai(tab);
  await aktifkan(tab);
  await sampai('tiba di markas', () => tab.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas' && !window.uji.sesi.tim.adegan));
  await sampai('tirai terbuka', async () => !(await tab.locator('.tirai').isVisible()));

  const ubah = (isi) => tab.evaluate((isi) => {
    const { tim } = window.uji.sesi.simulasi;
    new Function('m', 'tim', isi)(tim.markas, tim);
    tim.versi++;
  }, isi);
  /** Berdiri di depan bangunan, lalu menekan E. */
  const pakai = async (jenis, nama) => {
    await tab.evaluate((jenis) => {
      const { simulasi: s } = window.uji.sesi;
      const m = s.markas.bangunan.cari(jenis);
      const r = (m.putar / 24) * Math.PI * 2;
      Object.assign([...s.pemain.values()][0].gerak, { x: m.x + Math.sin(r) * 1.75, y: 0, z: m.z + Math.cos(r) * 1.75 });
      Object.assign(window.uji.kendali, { putar: r, angguk: -0.4, paksaAktif: true });
    }, jenis);
    await sampai('petunjuk bangunan', async () => (await tab.locator('.petunjuk').textContent())?.includes(nama));
    await tab.keyboard.press('e');
  };
  const letakKamera = () => tab.evaluate(() => window.uji.adegan.kamera.position.toArray());
  const jarak = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
  /** Semua tombol dan tulisan berada di dalam layar, dan tidak ada yang perlu digulir. */
  const utuh = async (nama) => {
    await tunggu(900);
    await tab.screenshot({ path: `${FOLDER_GAMBAR}/bangunan-${nama}.png` });
    const salah = await tab.evaluate(() => {
      const u = document.querySelector('.layar-markas');
      const keluar = [...u.querySelectorAll('button, h2, h3, p, li, canvas')].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width && !e.closest('[hidden]') && (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1);
      });
      const digulir = [...u.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 2 && ['auto', 'scroll', 'hidden'].includes(getComputedStyle(e).overflowY) && e.clientHeight);
      return [...keluar, ...digulir].map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 30)}`);
    });
    assert.deepEqual(salah, [], `${nama} tidak utuh`);
  };
  const tutup = async () => {
    await tab.keyboard.press('Escape');
    await tab.locator('.layar-markas').waitFor({ state: 'hidden' });
  };

  await pakai('mejaPeta', 'Meja Peta');
  const awal = await letakKamera();
  await tab.locator('.meja-peta').waitFor();
  await tunggu(300);
  const dekat = await letakKamera();
  assert(jarak(awal, dekat) > 0.4 && dekat[1] > 1.9, 'kamera tidak naik ke atas meja');
  await utuh('meja-peta');
  assert.equal(await tab.locator('.wilayah.terkunci').count(), 4);
  await tab.locator('[data-wilayah="3"]').hover();
  await sampai('syarat wilayah terkunci', async () => (await tab.locator('.keterangan-wilayah').textContent()).includes('Kalahkan bos Biara Tenggelam'));
  await tab.locator('[data-wilayah="3"]').click({ force: true });
  await tunggu(300);
  assert.equal(await tab.evaluate(() => window.uji.sesi.tim.tujuan), 1, 'wilayah terkunci bisa dipilih');
  await tutup();
  await sampai('kamera kembali', async () => jarak(await letakKamera(), awal) < 0.2);
  lolos('kamera naik ke atas Meja Peta, petanya utuh, dan kembali setelah ditutup');

  await pakai('mejaPeta', 'Meja Peta');
  await tab.keyboard.press('e');
  await tab.locator('.meja-peta').waitFor({ timeout: 400 });
  await tutup();
  lolos('gerakan kamera bisa dipotong dengan E');

  // Keadaan terpadat: semua wilayah dan kutukan terbuka, tas penuh, dan semua jenis bekal ada.
  await ubah(`m.wilayah = 5; m.tamat = 5; for (const b of ['potionNyawa', 'potionSenyap', 'potionAmarah', 'penawar', 'rotiAsap', 'supTulang', 'kitReparasi', 'obor', 'masker', 'sepatuBot', 'loncengPengalih', 'minyakPelapis', 'jubahBulu', 'jimat']) m.bekal[b] = 3;
    Object.values(tim.pemain)[0].bekal = ['potionNyawa', 'kitReparasi', 'obor', 'masker', 'loncengPengalih', 'minyakPelapis', 'jubahBulu', 'jimat', 'supTulang', null];`);
  await pakai('mejaPeta', 'Meja Peta');
  await tab.locator('.kutukan [data-kutukan="2"]').click();
  await tab.locator('[data-wilayah="5"]').click();
  await sampai('tujuan dan kutukan berlaku', () => tab.evaluate(() => window.uji.sesi.tim.tujuan === 5 && window.uji.sesi.tim.kutukan === 2));
  await tab.locator('[data-bekal="penawar"]').click();
  await sampai('bekal masuk tas', () => tab.evaluate(() => Object.values(window.uji.sesi.tim.pemain)[0].bekal[9] === 'penawar'));
  await utuh('meja-peta-penuh');
  await tutup();
  lolos('Meja Peta tetap utuh saat semua wilayah, kutukan, dan bekal terbuka');

  await ubah(`m.bahan.bijih = 40; m.bahan.inti = 5; m.kostum = ['algojo'];
    m.arsip = Object.fromEntries(['taringGerhana', 'janjiAlgojo', 'duaSumpah', 'uratBangkai', 'mataPemburu', 'busurSunyi', 'tongkatBara', 'tongkatBadai', 'gerbangBesi'].map((id) => [id, { rarity: 0, level: 1, dipakai: 2 }]));`);
  await pakai('arsip', 'Arsip');
  await tab.locator('.buku-arsip').waitFor();
  await utuh('arsip');
  await tab.locator('[data-catatan="duaSumpah"]').click();
  await sampai('halaman terbuka', async () => (await tab.locator('.halaman-buku.kanan h3').last().textContent()) === 'Dua Sumpah');
  await tab.locator('.cap-buku button').first().click();
  await sampai('level naik', () => tab.evaluate(() => window.uji.sesi.tim.markas.arsip.duaSumpah.level === 2));
  await tab.locator('.cap-tinta', { hasText: 'Level 2' }).waitFor();
  const berwarna = await tab.locator('.gambar-buku').first().evaluate((k) => new Set(k.getContext('2d').getImageData(0, 0, k.width, k.height).data).size);
  assert(berwarna > 20, 'gambar perlengkapan kosong');
  await tab.getByRole('button', { name: 'Berikutnya' }).click();
  await sampai('halaman kedua', async () => (await tab.locator('[data-catatan]').count()) === 2);
  await tab.locator('[data-bab="kostum"]').click();
  await tab.locator('[data-catatan="algojo"]').click();
  await tab.getByRole('button', { name: 'Pakai', exact: true }).click();
  await sampai('kostum dipakai', () => tab.evaluate(() => window.uji.sesi.tim.markas.anggota.Raka?.kostum === 'algojo'));
  await tunggu(600);
  await utuh('kostum');
  await tutup();
  lolos('buku Arsip dibalik, upgrade dicap, dan kostum dipakai dari halamannya');

  assert.deepEqual(tab.salah.filter((s) => !/ReadPixels|Simpanan ditolak/.test(s)), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
