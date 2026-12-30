import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

export const PORT = Number(process.env.PORT_UJI ?? 8799);
export const ALAMAT = `http://localhost:${PORT}`;
export const FOLDER_GAMBAR = 'test-results';

export const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

/** Mencoba berulang sampai syarat terpenuhi. Mengembalikan lama tunggu dalam milidetik. */
export async function sampai(nama, syarat, batas = 20_000) {
  const mulai = Date.now();
  for (;;) {
    if (await syarat()) return Date.now() - mulai;
    if (Date.now() - mulai > batas) throw new Error(`Batas waktu habis: ${nama}`);
    await tunggu(100);
  }
}

/** Menjalankan Worker lokal dengan penyimpanan sementara. Butuh hasil `npm run bangun`. */
export async function nyalakanServer() {
  const proses = spawn(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', String(PORT), '--inspector-port', String(PORT + 1_000), '--persist-to', `.wrangler/uji-${process.pid}`, '--show-interactive-dev-session=false'],
    { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } },
  );
  let log = '';
  for (const s of [proses.stdout, proses.stderr]) s.on('data', (d) => (log += d));
  let diminta = false;
  proses.on('exit', (kode) => {
    if (kode && !diminta) console.error(log.slice(-2_000));
  });
  await sampai('server lokal siap', () => fetch(ALAMAT).then((r) => r.ok, () => false), 40_000);
  return () =>
    new Promise((selesai) => {
      diminta = true;
      proses.once('exit', selesai);
      proses.kill('SIGTERM');
    });
}

export async function bukaBrowser(tambahan = []) {
  await mkdir(FOLDER_GAMBAR, { recursive: true });
  return chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      ...tambahan,
    ],
  });
}

export async function bukaTab(konteks, nama, mode = '') {
  const tab = await konteks.newPage();
  tab.salah = [];
  tab.on('pageerror', (e) => tab.salah.push(`${nama}: ${e.message}`));
  tab.on('console', (p) => {
    if (p.type() === 'error' || p.type() === 'warning') tab.salah.push(`${nama} [${p.type()}]: ${p.text()}`);
  });
  // Tanpa GPU, menggambar empat tab menghabiskan CPU. Simulasi dan jaringan tidak ikut melambat.
  await tab.addInitScript(() => {
    const asli = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => (window.lambat === 0 ? asli(f) : setTimeout(() => asli(f), 160));
  });
  await tab.goto(`${ALAMAT}/?uji${mode && `=${mode}`}`);
  const tertumpuk = await tab.locator('.judul .lembar').evaluate((u) => [...u.children].filter((a) => a.offsetHeight).filter((a, i, semua) => i && a.offsetTop < semua[i - 1].offsetTop + semua[i - 1].offsetHeight - 1).map((a) => a.textContent));
  if (tertumpuk.length) throw new Error(`Isi halaman judul saling menutupi: ${tertumpuk.join(' | ')}`);
  await tab.fill('#nama', nama);
  await tab.check('#usia');
  return tab;
}

export async function buatTim(tab) {
  await tab.click('#buat');
  await tab.waitForSelector('#kode-tim');
  return tab.textContent('#kode-tim');
}

export async function gabung(tab, kode) {
  await tab.fill('#kode', kode);
  await tab.click('#gabung');
}

export const keadaan = (tab) => tab.evaluate(() => window.uji.keadaan());

/** Semua anggota menekan siap, lalu host memulai permainan untuk semua tab. */
export async function mulai(host, ...lain) {
  for (const t of lain) await t.click('#siap');
  await host.locator('#turun:enabled').click();
  for (const t of [host, ...lain]) await aktifkan(t);
}

/** Memastikan pemain sudah masuk dan papan ketiknya aktif, walau kursor tidak bisa dikunci. */
export async function aktifkan(tab) {
  await tab.waitForFunction(() => window.uji.sesi?.prediksi);
  await tab.evaluate(() => {
    window.uji.kendali.paksaAktif = true;
    window.uji.kendali.onKunci(true);
    // Cutscene dilewati, kecuali uji itu memang mau menontonnya.
    window.lewatiAdegan ??= setInterval(() => {
      const s = window.uji.sesi;
      if (!window.tontonAdegan && s?.tim?.adegan && !s.tim.adegan.lewati.includes(s.id)) s.lakukan({ a: 'lewati' });
    }, 150);
  });
}

/** Semua anggota siap di markas, lalu host berangkat ke dungeon. `bekal` dimuat dari gudang oleh setiap pemain. */
export async function berangkat(host, lain = [], bekal = []) {
  const semua = [host, ...lain];
  // Selama cutscene berjalan, host mengabaikan semua tindakan lain.
  const di = (jenis) => sampai(`semua di ${jenis}`, async () => (await Promise.all(semua.map((t) => t.evaluate(() => !window.uji.sesi.tim?.adegan && window.uji.sesi.tim?.tempat.jenis)))).every((j) => j === jenis));
  await di('markas');
  // Semua berdiri di Meja Peta, dan gudangnya diisi supaya bekal yang diminta pasti ada.
  await host.evaluate((bekal) => {
    const s = window.uji.sesi.simulasi;
    const m = s.markas.bangunan.cari('mejaPeta');
    [...s.pemain.values()].forEach((p, i) => Object.assign(p.gerak, { x: m.x - 1 + i, y: 0, z: m.z + 1.8 }));
    for (const id of bekal) s.tim.markas.bekal[id] = 9;
  }, bekal);
  for (const t of semua) for (const id of bekal) await t.evaluate((id) => window.uji.sesi.lakukan({ a: 'muat', id }), id);
  await sampai('bekal termuat', () => host.evaluate((n) => Object.values(window.uji.sesi.tim.pemain).every((p) => p.bekal.filter(Boolean).length === n), bekal.length));
  for (const t of lain) await t.evaluate(() => window.uji.sesi.lakukan({ a: 'siap' }));
  await sampai('semua siap', () => host.evaluate((n) => window.uji.sesi.tim.siap.length === n, lain.length));
  await host.evaluate(() => window.uji.sesi.lakukan({ a: 'berangkat' }));
  await di('dungeon');
  await sampai('layar gelap terbuka', async () => (await Promise.all(semua.map((t) => t.locator('.tirai').isVisible()))).every((v) => !v));
}
