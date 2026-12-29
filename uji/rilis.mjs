// ZIP rilis berjalan di dalam bingkai seperti di itch.io: asal halaman berbeda dari server, dan semua path relatif.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import https from 'node:https';
import http from 'node:http';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { bukaBrowser, FOLDER_GAMBAR, nyalakanServer, PORT, sampai } from './alat.mjs';

const HALAMAN = 'terkubur-bersama.itch.io';
const ITCH = 'html-classic.itch.zone';
const SERVER = 'server-uji.example';
const FOLDER = 'dist/rilis-itch';
const PORT_TLS = PORT + 2_000;
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.txt': 'text/plain' };

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
execFileSync(npm, ['run', 'zip-rilis'], { env: { ...process.env, VITE_ALAMAT_SERVER: `https://${SERVER}` }, stdio: 'ignore', shell: process.platform === 'win32' });

const sementara = await mkdtemp(join(tmpdir(), 'rilis-'));
const [kunci, sertifikat] = [join(sementara, 'kunci.pem'), join(sementara, 'sertifikat.pem')];
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=uji', '-keyout', kunci, '-out', sertifikat], { stdio: 'ignore' });

/** Satu pintu HTTPS: halaman dari ZIP untuk itch.io, dan selebihnya diteruskan ke Worker lokal. */
const pintu = https.createServer({ key: await readFile(kunci), cert: await readFile(sertifikat) }, async (minta, jawab) => {
  if (minta.headers.host === HALAMAN) {
    // Asal halaman dan bingkainya berbeda, dan clipboard-write tidak diizinkan, seperti di itch.io.
    jawab.setHeader('Content-Type', 'text/html');
    return jawab.end(`<iframe src="https://${ITCH}/html/123/index.html" allow="autoplay; fullscreen; microphone; gamepad" style="width:1240px;height:680px;border:0"></iframe>`);
  }
  if (minta.headers.host !== ITCH) {
    const lanjut = http.request({ port: PORT, host: '127.0.0.1', path: minta.url, method: minta.method, headers: minta.headers }, (r) => {
      jawab.writeHead(r.statusCode, r.headers);
      r.pipe(jawab);
    });
    return minta.pipe(lanjut);
  }
  const jalur = new URL(minta.url, `https://${ITCH}`).pathname;
  const berkas = normalize(jalur).replace(/^\/html\/123\//, '');
  const isi = await readFile(join(FOLDER, berkas)).catch(() => null);
  jawab.writeHead(isi ? 200 : 404, { 'Content-Type': JENIS[extname(berkas)] ?? 'application/octet-stream' });
  jawab.end(isi);
});
pintu.on('upgrade', (minta, soket, awal) => {
  const lanjut = connect(PORT, '127.0.0.1', () => {
    lanjut.write(`${minta.method} ${minta.url} HTTP/1.1\r\n${minta.rawHeaders.reduce((t, h, i) => t + h + (i % 2 ? '\r\n' : ': '), '')}\r\n`);
    lanjut.write(awal);
    lanjut.pipe(soket).pipe(lanjut);
  });
  for (const s of [soket, lanjut]) s.on('error', () => s.destroy());
});

const matikan = await nyalakanServer();
await new Promise((r) => pintu.listen(PORT_TLS, '127.0.0.1', r));
const browser = await bukaBrowser(['--no-proxy-server', `--host-resolver-rules=MAP ${HALAMAN}:443 127.0.0.1:${PORT_TLS}, MAP ${ITCH}:443 127.0.0.1:${PORT_TLS}, MAP ${SERVER}:443 127.0.0.1:${PORT_TLS}`]);
try {
  const konteks = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 720 } });
  const tab = await konteks.newPage();
  const salah = [];
  tab.on('pageerror', (e) => salah.push(e.message));
  tab.on('response', (r) => r.status() >= 400 && salah.push(`${r.status()} ${r.url()}`));
  await tab.goto(`https://${HALAMAN}/`);
  const main = tab.frameLocator('iframe');

  await main.locator('#kredit').click();
  const tautan = await main.locator('.kredit a').evaluateAll((a) => a.map((t) => t.href));
  assert.equal(tautan.length, 4);
  for (const t of tautan) assert.match(await main.locator('body').evaluate((_, u) => fetch(u).then((r) => (r.ok ? r.text() : '')), t), /licen[sc]e/i);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/rilis-kredit.png` });
  await main.locator('#tutup-kredit').click();
  await main.locator('.kredit').waitFor({ state: 'hidden' });
  console.log('LOLOS  halaman kredit terbuka, dan keempat naskah lisensi ikut terbungkus');

  await main.locator('#nama').fill('Itch');
  await main.locator('#usia').check();
  await main.locator('#buat').click();
  await main.locator('#kode-tim').waitFor();
  const kode = await main.locator('#kode-tim').textContent();
  await main.locator('.kode-tim + div button', { hasText: 'Salin' }).click();
  await main.getByRole('button', { name: 'Tersalin' }).waitFor();
  console.log('LOLOS  kode tim tersalin walau bingkai menolak Clipboard API');
  await main.locator('#mikrofon').click();
  await main.locator('#mikrofon', { hasText: 'alibrasi' }).waitFor();
  await main.locator('#turun:enabled').click();
  await sampai('permainan tergambar', () => main.locator('.main').isVisible());
  console.log('LOLOS  dari bingkai itch.io tim dibuat, mikrofon menyala, dan permainan dimulai');

  const tabBaru = await konteks.newPage();
  await tabBaru.goto(`https://${SERVER}/#${kode}`);
  assert.equal(await tabBaru.inputValue('#kode'), kode);
  console.log('LOLOS  tautan tab baru membawa kode tim');
  assert.deepEqual(salah, []);
} finally {
  await browser.close();
  pintu.close();
  pintu.closeAllConnections();
  await matikan();
  await rm(sementara, { recursive: true });
}
