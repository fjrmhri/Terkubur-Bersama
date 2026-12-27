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
  await ubah(`m.wilayah = 5; m.tamat = 5; m.bangunan.mejaPeta = 3; m.bangunan.arsip = 3; for (const b of ['potionNyawa', 'potionSenyap', 'potionAmarah', 'penawar', 'rotiAsap', 'supTulang', 'kitReparasi', 'obor', 'masker', 'sepatuBot', 'loncengPengalih', 'minyakPelapis', 'jubahBulu', 'jimat']) m.bekal[b] = 3;
    Object.values(tim.pemain)[0].bekal = ['potionNyawa', 'kitReparasi', 'obor', 'masker', 'loncengPengalih', 'minyakPelapis', 'jubahBulu', 'jimat', 'supTulang', null];`);
  await pakai('mejaPeta', 'Meja Peta');
  await tab.locator('.kutukan [data-kutukan="2"]').click();
  await tab.locator('[data-wilayah="5"]').click();
  await sampai('tujuan dan kutukan berlaku', () => tab.evaluate(() => window.uji.sesi.tim.tujuan === 5 && window.uji.sesi.tim.kutukan === 2));
  await tab.locator('[data-bekal="penawar"]').click();
  await sampai('bekal masuk tas', () => tab.evaluate(() => Object.values(window.uji.sesi.tim.pemain)[0].bekal[9] === 'penawar'));
  await utuh('meja-peta-penuh');
  // Keterangan bawaannya lebih panjang daripada keterangan satu bekal.
  await tab.mouse.move(4, 300);
  await tab.locator('.meja-peta .tutup').focus();
  await utuh('meja-peta-penuh-lagi');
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

  // Bangunan yang belum ada di markas baru dipasang langsung ke simulasi.
  await ubah(`for (const b of Object.keys(m.bahan)) m.bahan[b] = 150; m.jiwa = 900; m.ikan = 2; m.bekal = { potionNyawa: 6 };
    const s = window.uji.sesi.simulasi; [['alkimia', -8], ['bengkel', -12], ['altarJiwa', -16], ['gudang', 8], ['kebun', 18]].forEach(([jenis, x], i) => { const p = { n: 9000 + i, jenis, x, y: 0, z: 8, putar: 0, isi: 999 }; s.markas.bangunan.semua.set(p.n, p); window.uji.sesi.bangunan.semua.set(p.n, p); m.bangunan[jenis] = jenis === 'gudang' ? 2 : 3; });`);
  const markas = () => tab.evaluate(() => structuredClone(window.uji.sesi.tim.markas));
  const olahan = () => tab.evaluate(() => window.uji.adegan.olahan?.grup.children.length ?? 0);

  await pakai('dapur', 'Dapur');
  await utuh('dapur');
  const kosong = await olahan();
  await tab.locator('[data-resep="rotiAsap"] button').first().click();
  await sampai('bahan jatuh ke kuali', async () => (await olahan()) > kosong);
  await sampai('bahan habis di kuali', async () => (await olahan()) === kosong);
  await tab.getByRole('button', { name: 'Makan bersama' }).click();
  await tab.locator('.mangkuk.terisi').waitFor();
  assert.equal((await markas()).makan, 0.05);
  await tab.getByRole('button', { name: 'Masak satu ikan' }).click();
  await sampai('ikan dimasak', async () => (await markas()).ikan === 1);
  await tutup();
  assert.equal(await olahan(), 0, 'isi kuali tertinggal setelah layar ditutup');
  lolos('Dapur utuh, bahannya jatuh ke kuali, dan mangkuk terisi setelah makan bersama');

  await pakai('alkimia', 'Meja Alkimia');
  await utuh('alkimia');
  await tab.locator('[data-resep="penawar"] button').nth(1).click();
  await sampai('penawar bertambah', async () => (await markas()).bekal.penawar === 5);
  await tutup();
  await pakai('bengkel', 'Bengkel');
  await utuh('bengkel');
  assert.equal(await tab.locator('.kartu-resep').count(), 8);
  await tab.locator('[data-resep="jimat"] button').first().click();
  await sampai('jimat bertambah', async () => (await markas()).bekal.jimat === 1);
  await tutup();
  await pakai('altarJiwa', 'Altar Jiwa');
  await tab.locator('[data-upgrade="tubuhKuat"] button').click();
  await sampai('lilin menyala', async () => (await tab.locator('[data-upgrade="tubuhKuat"] .nyala').count()) === 1);
  await utuh('altar');
  await tutup();
  lolos('Meja Alkimia, Bengkel, dan Altar Jiwa utuh dan berfungsi');

  await pakai('gudang', 'Gudang');
  await utuh('gudang');
  assert.equal(await tab.locator('.papan-tingkat .berlaku b').textContent(), 'Kapasitas 900');
  await tutup();
  await pakai('kebun', 'Kebun');
  await utuh('kebun');
  await tutup();
  lolos('Gudang dan Kebun memakai papan tingkat dengan cara yang sama');

  // Chat dari layar bangunan harus terbaca, dan teks besar tidak boleh memotong apa pun.
  await pakai('dapur', 'Dapur');
  await tab.locator('.meja-kerja').waitFor();
  await tab.keyboard.press('t');
  await tab.keyboard.type('Sudah siap?');
  await tab.keyboard.press('Enter');
  await sampai('chat terkirim', async () => (await tab.locator('.obrolan li').last().textContent()).includes('Sudah siap?'));
  const latar = await tab.locator('.obrolan li').last().evaluate((u) => getComputedStyle(u).backgroundColor);
  assert(!/, 0\)$/.test(latar), 'chat tidak punya latar di atas layar bangunan');
  await tutup();
  const teks = (n) => tab.evaluate((n) => {
    window.uji.pengaturan.teks = n;
    window.uji.terapkan();
  }, n);
  await teks(1.4);
  for (const [jenis, nama] of [['mejaPeta', 'Meja Peta'], ['arsip', 'Arsip'], ['bengkel', 'Bengkel']]) {
    await pakai(jenis, nama);
    await utuh(`${jenis}-teks-besar`);
    await tutup();
  }
  lolos('chat terbaca di atas layar bangunan, dan semuanya tetap utuh dengan teks 140%');

  const fps = (ya) => tab.evaluate((ya) => {
    window.uji.pengaturan.panelFps = ya;
    window.uji.terapkan();
  }, ya);
  await teks(1);
  await fps(true);
  await pakai('mejaPeta', 'Meja Peta');
  await utuh('meja-peta-fps');
  const [panel, tombolTutup] = await Promise.all([tab.locator('.panel-fps').boundingBox(), tab.locator('.meja-peta .tutup').boundingBox()]);
  assert(panel.y + panel.height <= tombolTutup.y, 'panel FPS menutupi tombol Tutup');
  await tutup();
  await fps(false);
  await teks(1.4);
  lolos('panel FPS tidak menutupi layar bangunan');

  await tab.evaluate(() => (window.uji.kendali.paksaAktif = true));
  await tab.keyboard.press('b');
  const buku = tab.locator('.buku-rancangan');
  await buku.waitFor();
  await tab.keyboard.press('q');
  await tab.keyboard.press('3');
  await sampai('halaman Bangunan', async () => (await buku.locator('h3').textContent()) === 'Dapur');
  await tunggu(500);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/bangunan-buku-rancangan.png` });
  const kotak = await buku.boundingBox();
  assert(kotak.x > 0 && kotak.x + kotak.width < LAYAR.width / 2 - 40 && kotak.y + kotak.height < LAYAR.height, 'buku rancangan menutupi titik bidik atau keluar dari layar');
  await tab.keyboard.press('b');
  await buku.waitFor({ state: 'hidden' });
  await teks(1);
  lolos('buku rancangan di tangan kiri tidak menutupi titik bidik');

  // Berangkat selagi layarnya terbuka: di dungeon, kameranya langsung berada di mata pemain.
  await pakai('mejaPeta', 'Meja Peta');
  await tab.locator('#berangkat').click();
  await sampai('dungeon pertama', () => tab.evaluate(() => window.uji.sesi.tim.tempat.jenis === 'dungeon' && !window.uji.sesi.tim.adegan && !window.uji.adegan.mendekat));
  await tab.locator('.layar-markas').waitFor({ state: 'hidden' });
  await sampai('kamera di mata pemain', () => tab.evaluate(() => {
    const [k, p] = [window.uji.adegan.kamera.position, window.uji.sesi.prediksi.kini];
    return window.uji.adegan.dekat === 0 && Math.hypot(k.x - p.x, k.z - p.z) < 0.5;
  }), 5_000);
  lolos('berangkat dari Meja Peta tidak meninggalkan kamera di markas');

  // Kursor terkunci selama bergerak, jadi peta dan panel tim tidak bisa digulir dan harus muat.
  await tab.keyboard.press('m');
  await tab.locator('.peta-kini').waitFor();
  const muat = (pilih) => tab.locator(pilih).evaluate((u) => {
    const r = u.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight && u.scrollHeight <= u.clientHeight + 2;
  });
  assert(await muat('.peta-kini'), 'peta cabang terpotong');
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/bangunan-peta-cabang.png` });
  await tab.keyboard.press('m');
  await tab.keyboard.down('Tab');
  await tab.locator('.panel-tim').waitFor();
  assert(await muat('.panel-tim'), 'panel tim terpotong');
  await tab.keyboard.up('Tab');
  lolos('peta cabang dan panel tim muat tanpa digulir');

  assert.deepEqual(tab.salah.filter((s) => !/ReadPixels|Simpanan ditolak/.test(s)), []);
  lolos('tidak ada galat di konsol');
} finally {
  await browser.close();
  await matikan();
}
