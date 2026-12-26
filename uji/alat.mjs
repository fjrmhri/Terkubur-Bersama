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
    window.requestAnimationFrame = (f) => setTimeout(() => asli(f), 160);
  });
  await tab.goto(`${ALAMAT}/?uji${mode && `=${mode}`}`);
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
  });
}
