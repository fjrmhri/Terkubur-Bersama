// Empat tab di satu mesin: sinkron posisi, voice menurut jarak, monster, dan pemain yang pergi.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, gabung, keadaan, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const NAMA = ['Raka', 'Sinta', 'Bima', 'Laras'];
const jarak = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const lolos = (teks) => console.log(`LOLOS  ${teks}`);

/** Memindahkan pemain lewat simulasi host, supaya jaraknya pasti. */
const pindah = (host, posisi) =>
  host.evaluate((posisi) => {
    for (const [id, [x, z]] of Object.entries(posisi)) {
      Object.assign(window.uji.sesi.simulasi.pemain.get(Number(id)).gerak, { x, z, y: 0 });
    }
  }, posisi);

const pindahMonster = (host, x, z) =>
  host.evaluate(([x, z]) => {
    const monster = window.uji.sesi.simulasi.monster.get(1);
    Object.assign(monster, { x, z });
    monster.lanjutkan('patroli', 0);
  }, [x, z]);

/** Puncak sinyal voice seorang teman setelah peredam jarak, diukur selama lebih dari satu bunyi. */
const puncakSuara = (tab, id) =>
  tab.evaluate(async (id) => {
    const { penguat } = window.uji.voice.teman.get(id);
    const pengukur = penguat.context.createAnalyser();
    penguat.connect(pengukur);
    const data = new Float32Array(pengukur.fftSize);
    let puncak = 0;
    for (let i = 0; i < 45; i++) {
      await new Promise((r) => setTimeout(r, 30));
      pengukur.getFloatTimeDomainData(data);
      for (const n of data) puncak = Math.max(puncak, Math.abs(n));
    }
    penguat.disconnect(pengukur);
    return puncak;
  }, id);

const matikan = await nyalakanServer();
const browser = await bukaBrowser();
const anakLama = anakProses(process.pid);
const browserBeku = await bukaBrowser();
const pidBeku = anakProses(process.pid).filter((p) => !anakLama.includes(p));
try {
  const konteks = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const tab = [];
  for (const n of NAMA.slice(0, 3)) tab.push(await bukaTab(konteks, n));
  tab.push(await bukaTab(await browserBeku.newContext({ viewport: { width: 480, height: 270 } }), NAMA[3]));
  const kode = await buatTim(tab[0]);
  for (const t of tab.slice(1)) {
    await gabung(t, kode);
    await t.waitForSelector('#siap');
  }

  // Kalibrasi memakai mikrofon tiruan Chrome yang berbunyi setiap detik.
  const sinta = tab[1];
  await sinta.check('input[value=tekan]');
  await sinta.click('#mikrofon');
  await sinta.getByText('Mulai kalibrasi').click();
  await sinta.getByText('Kalibrasi ulang').waitFor({ timeout: 12_000 });
  lolos('mikrofon tiruan menyala dan terkalibrasi di lobi');

  assert.ok(await tab[0].isDisabled('#turun'));
  assert.ok(!(await sinta.isVisible('#turun')));
  await sinta.click('#siap');
  await tab[0].getByText('Menunggu Bima, Laras siap.').waitFor();
  await sinta.click('#siap');
  await tab[0].getByText('Menunggu Sinta, Bima, Laras siap.').waitFor();
  await tab[0].screenshot({ path: `${FOLDER_GAMBAR}/lobi-siap.png` });
  await mulai(...tab);
  lolos('tombol siap bisa dibatalkan, dan hanya host yang bisa memulai setelah semua siap');
  await sampai('semua melihat empat pemain', async () => (await Promise.all(tab.map(keadaan))).every((k) => k.dunia?.pemain.length === 4));
  const id = (await Promise.all(tab.map(keadaan))).map((k) => k.id);

  // Hanya Si Telinga yang dibiarkan hidup, supaya hasilnya tidak bergantung pada monster lain.
  await tab[0].evaluate(() => [2, 3, 4, 5].forEach((n) => window.uji.sesi.simulasi.monster.delete(n)));

  // 1. Sinkron posisi
  // Di mesin tanpa kartu grafis, satu tab bisa jarang mendapat giliran. Jadi ditunggu sampai pemainnya berpindah.
  const mulaiDi = [{ x: -1.2, z: 12 }, { x: 1.2, z: 12 }, { x: 3.4, z: 12.2 }, { x: 0, z: 10.4 }];
  await Promise.all(tab.map(async (t, i) => {
    await t.evaluate((p) => (window.uji.kendali.putar = p), -1.2 + i * 0.8);
    await t.keyboard.down('w');
    await sampai('pemain berjalan', async () => jarak((await keadaan(t)).saya, mulaiDi[i]) > 1.1);
    await t.keyboard.up('w');
  }));
  await tunggu(900);
  const akhir = await Promise.all(tab.map(keadaan));
  let beda = 0;
  for (const k of akhir) for (const p of akhir) beda = Math.max(beda, jarak(p.saya, k.dunia.pemain.find((q) => q.id === p.id)));
  const tempuh = akhir.map((k, i) => jarak(k.saya, mulaiDi[i]));
  assert.ok(beda < 0.05, `beda posisi ${beda}`);
  assert.ok(tempuh.every((t) => t > 1), `jarak tempuh ${tempuh}`);
  await tab[0].screenshot({ path: `${FOLDER_GAMBAR}/empat-tab.png` });
  lolos(`empat tab bergerak dan sinkron, beda posisi terbesar ${(beda * 100).toFixed(1)} cm`);

  // 2. Voice menurut jarak. Monster dihentikan dulu supaya tidak mengganggu pengukuran.
  await tab[0].evaluate(() => (window.uji.sesi.simulasi.monster.get(1).langkah = () => []));
  await sinta.keyboard.down('v');
  const penguat = [];
  const puncak = [];
  for (const z of [10.5, 3, -7.5]) {
    await pindah(tab[0], { [id[0]]: [0, 12.5], [id[1]]: [-1.9, z] });
    await tunggu(600);
    penguat.push((await keadaan(tab[0])).penguat[id[1]]);
    puncak.push(await puncakSuara(tab[0], id[1]));
  }
  await sinta.keyboard.up('v');
  await tab[0].evaluate(() => delete window.uji.sesi.simulasi.monster.get(1).langkah);
  assert.ok(penguat[0] > penguat[1] && penguat[1] > penguat[2], `penguat ${penguat}`);
  assert.ok(puncak[0] > puncak[1] * 1.5 && puncak[1] > 0.02 && puncak[2] < 0.01, `puncak ${puncak}`);
  const angka = (d) => d.map((p) => p.toFixed(2)).join(', ');
  lolos(`voice Sinta di telinga Raka pada jarak 3, 10, dan 20 meter: penguat ${angka(penguat)}; puncak sinyal WebRTC ${angka(puncak)}`);

  // 3. Monster mengabaikan yang diam jongkok, lalu mendatangi suara
  await pindah(tab[0], { [id[0]]: [-11.5, 9.5], [id[1]]: [0, 9], [id[2]]: [12, 7.5], [id[3]]: [12, 9] });
  for (const t of tab) await t.keyboard.press('c');
  // Sisa voice dan langkah dari bagian sebelumnya harus habis dulu.
  await sampai('semua diam', async () => (await keadaan(tab[0])).dunia.pemain.every((p) => p.jongkok && !p.jarakSuara && !p.volume));
  await tunggu(500);
  await pindahMonster(tab[0], 0, -5.4);
  await sampai('tab ketiga melihat letak barunya', async () => { const [m] = (await keadaan(tab[2])).dunia.monster; return ['kembali', 'patroli'].includes(m.keadaan) && jarak(m, { x: 0, z: -5.4 }) < 4; });
  for (let i = 0; i < 12; i++) {
    const { monster: [monster], pemain } = (await keadaan(tab[2])).dunia;
    assert.ok(['kembali', 'patroli'].includes(monster.keadaan), `putaran ${i}: ${JSON.stringify({ monster, pemain: pemain.map(({ id, x, z, jongkok, jarakSuara, volume }) => ({ id, x, z, jongkok, jarakSuara, volume })) })}`);
    await tunggu(500);
  }
  lolos('monster tetap berpatroli selama 6 detik di dekat empat pemain yang diam dan jongkok');

  // Patrolinya acak, jadi letaknya dipastikan masih dalam jarak dengar.
  await pindahMonster(tab[0], 0, -5.4);
  await sinta.keyboard.down('v');
  const terlihat = new Set();
  let terbuka = 0;
  const lama = await sampai('monster mendatangi Sinta', async () => {
    const k = await keadaan(tab[2]);
    terlihat.add(k.dunia.monster[0].keadaan);
    terbuka = Math.max(terbuka, Number(await sinta.getAttribute('.main .telinga', 'data-buka')));
    return jarak(k.dunia.monster[0], k.dunia.pemain.find((p) => p.id === id[1])) < 2.5;
  });
  assert.ok(terlihat.has('mengejar'));
  assert.ok(terbuka > 0.3, `telinga ${terbuka}`);
  await sinta.screenshot({ path: `${FOLDER_GAMBAR}/dikejar.png` });
  await sinta.keyboard.up('v');
  lolos(`monster mendatangi sumber voice dalam ${(lama / 1000).toFixed(1)} detik, ikon telinga terbuka sampai ${terbuka}`);

  // Chat menghentikan gerak
  await tab[2].keyboard.down('w');
  await tab[2].keyboard.press('t');
  await tunggu(400);
  const sebelum = (await keadaan(tab[2])).saya;
  await tab[2].keyboard.type('awas di belakangmu');
  await tab[2].keyboard.press('Enter');
  assert.ok(jarak(sebelum, (await keadaan(tab[2])).saya) < 0.05);
  await tab[2].keyboard.up('w');
  await tab[0].getByText('awas di belakangmu').waitFor();
  lolos('chat sampai ke teman, dan pengirimnya berhenti bergerak selama mengetik');

  // 4. Pemain yang pergi
  const tanpa = (t, hilang) => async () => {
    const k = await keadaan(t);
    return !k.anggota.includes(hilang) && !k.dunia.pemain.some((p) => p.id === hilang);
  };
  // Seluruh proses browser dibekukan, sehingga server tidak menerima tanda putus apa pun.
  const beku = [...new Set([...pidBeku, ...anakProses(...pidBeku)])];
  sinyal(beku, 'SIGSTOP');
  const lamaBeku = await sampai('Laras hilang', tanpa(tab[1], id[3]), 13_000);
  sinyal(beku, 'SIGCONT');
  assert.ok(lamaBeku <= 10_500, `${lamaBeku} ms`);
  lolos(`pemain yang membeku tanpa tanda putus hilang dalam ${(lamaBeku / 1000).toFixed(1)} detik`);
  await browserBeku.close();

  const monsterLama = (await keadaan(tab[1])).dunia;
  await tab[0].close();
  const lamaHost = await sampai('host pergi', tanpa(tab[1], id[0]), 10_000);
  await sampai('room berjalan lagi', async () => {
    const [a, b] = await Promise.all([keadaan(tab[1]), keadaan(tab[2])]);
    return a.host === id[1] && b.host === id[1] && b.statusHost === 'tersambung' && b.dunia.waktu > monsterLama.waktu + 1_500 && b.dunia.pemain.length === 2;
  });
  const sebelumJalan = (await keadaan(tab[2])).saya;
  await tab[2].keyboard.down('s');
  await tunggu(700);
  await tab[2].keyboard.up('s');
  await tunggu(400);
  const [a, b] = await Promise.all([keadaan(tab[1]), keadaan(tab[2])]);
  assert.ok(jarak(sebelumJalan, b.saya) > 0.5);
  assert.ok(jarak(b.saya, a.dunia.pemain.find((p) => p.id === id[2])) < 0.05);
  lolos(`host menutup tab, hilang dalam ${(lamaHost / 1000).toFixed(1)} detik, dan room berjalan dengan host baru`);

  const salah = tab.slice(0, 3).flatMap((t) => t.salah).filter((s) => !s.includes('ReadPixels'));
  assert.deepEqual(salah, []);
  lolos('tidak ada galat di konsol');
} finally {
  await Promise.all([browser.close(), browserBeku.close()]);
  await matikan();
}

function sinyal(proses, nama) {
  for (const p of proses) {
    try {
      process.kill(p, nama);
    } catch {
      // Proses yang sudah berakhir dilewati.
    }
  }
}

/** Nomor semua proses turunan dari satu proses. */
function anakProses(...induk) {
  const semua = execFileSync('ps', ['-eo', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number));
  const hasil = [...induk];
  for (let i = 0; i < hasil.length; i++) hasil.push(...semua.filter(([, p]) => p === hasil[i]).map(([p]) => p));
  return hasil.slice(induk.length);
}
