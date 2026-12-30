// Mengukur kerataan gerak kamera dan teman di setiap bingkai, lalu memastikan tidak ada shader atau bentuk yang baru disiapkan saat berjalan di dungeon.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, gabung, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const lolos = (teks) => console.log(`LOLOS  ${teks}`);
const hanyaUkur = process.env.UKUR === '1';
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

/** Merekam letak setiap bingkai. `cari` mengembalikan titik yang diikuti. */
// Dunianya tidak digambar selama direkam, supaya yang diukur hanya geraknya.
const rekam = (tab, siapa, lama) => tab.evaluate(([siapa, lama]) => new Promise((selesai) => {
  const { adegan } = window.uji;
  const asli = adegan.gambarMain;
  const isi = [];
  const mulai = performance.now();
  adegan.gambarMain = (dt, saya, id, dunia) => {
    const t = siapa === 'saya' ? saya : dunia?.pemain.find((p) => p.id !== id);
    if (t) isi.push([dt, t.x, t.z]);
    if (performance.now() - mulai < lama) return;
    adegan.gambarMain = asli;
    selesai(isi);
  };
}), [siapa, lama]);

/** Laju setiap bingkai dibandingkan laju biasanya. Bingkai saat mulai bergerak tidak dihitung. */
function nilai(isi) {
  const laju = isi.slice(1).map(([dt, x, z], i) => (dt > 0 ? Math.hypot(x - isi[i][1], z - isi[i][2]) / dt : null)).filter((v) => v !== null).slice(10);
  const tengah = [...laju].sort((a, b) => a - b)[Math.floor(laju.length / 2)];
  const sendat = laju.filter((v) => Math.abs(v / tengah - 1) > 0.25).length / laju.length;
  const simpang = Math.sqrt(laju.reduce((n, v) => n + (v / tengah - 1) ** 2, 0) / laju.length);
  return { bingkai: laju.length, laju: tengah, sendat, simpang };
}
const teks = (n) => `${n.bingkai} bingkai, laju ${n.laju.toFixed(2)} m/dtk, ${(n.sendat * 100).toFixed(1)}% bingkai tersendat, simpangan ${(n.simpang * 100).toFixed(1)}%`;

try {
  const konteks = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const [raka, sinta] = [await bukaTab(konteks, 'Raka', 'ekspedisi'), await bukaTab(konteks, 'Sinta', 'ekspedisi')];
  // Di sini setiap bingkai layar harus terpakai, jadi perlambatan dari alat uji dilepas.
  for (const t of [raka, sinta]) await t.evaluate(() => (window.lambat = 0));
  await gabung(sinta, await buatTim(raka));
  await sinta.waitForSelector('#siap');
  await mulai(raka, sinta);
  for (const t of [raka, sinta]) await aktifkan(t);
  await sampai('di markas', () => raka.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas' && !window.uji.sesi.tim.adegan));
  const letak = (id, x, z) => raka.evaluate(([id, x, z]) => Object.assign([...window.uji.sesi.simulasi.pemain.values()][id].gerak, { x, y: 0, z }), [id, x, z]);
  const jalan = async (tab, siapa, pengamat = tab) => {
    await tab.evaluate(() => Object.assign(window.uji.kendali, { putar: 0, angguk: 0 }));
    await tunggu(400);
    await tab.keyboard.down('w');
    await tunggu(700);
    const hasil = nilai(await rekam(pengamat, siapa, 2_200));
    await tab.keyboard.up('w');
    return hasil;
  };
  const hasil = {};
  for (const [nama, id, tab, siapa, pengamat] of [['host berjalan', 0, raka, 'saya'], ['bukan host berjalan', 1, sinta, 'saya'], ['teman yang dilihat host', 1, sinta, 'teman', raka], ['host yang dilihat teman', 0, raka, 'teman', sinta]]) {
    await (pengamat ?? tab).bringToFront();
    await letak(id, 20, 20);
    hasil[nama] = await jalan(tab, siapa, pengamat);
    if (hanyaUkur) console.log(`${nama}: ${teks(hasil[nama])}`);
    else {
      assert.ok(hasil[nama].laju > 1, `${nama} tidak bergerak: ${teks(hasil[nama])}`);
      assert.ok(hasil[nama].sendat < 0.05, `${nama} tersendat: ${teks(hasil[nama])}`);
      lolos(`${nama}: ${teks(hasil[nama])}`);
    }
  }

  // Berkeliling semua ruangan di dungeon, lalu menyerang dan memakai jurus.
  await sinta.close();
  await raka.evaluate(() => {
    const s = window.uji.sesi.simulasi;
    s.mulaiEkspedisi(1, 7, 1);
    window.kebal = setInterval(() => [...s.pemain.values()].forEach((p) => (p.nyawa = 100)), 100);
  });
  await sampai('dungeon terbuka', () => raka.evaluate(() => window.uji.sesi.tim.tempat.jenis === 'dungeon' && document.querySelector('.tirai').hidden && !window.uji.sesi.tim.adegan), 30_000);
  const jumlah = () => raka.evaluate(() => {
    const { programs, memory } = window.uji.adegan.penggambar.info;
    return { shader: programs.length, bentuk: memory.geometries };
  });
  const awal = await jumlah();
  const ruangan = await raka.evaluate(() => {
    const s = window.uji.sesi.simulasi;
    for (const m of s.monster.values()) m.tidur = true;
    return window.uji.sesi.ruangan.bagian.map((b) => [b.x, b.z]);
  });
  for (const [x, z] of ruangan) for (const putar of [0, 2.1, 4.2]) {
    await raka.evaluate(([x, z, putar]) => {
      Object.assign([...window.uji.sesi.simulasi.pemain.values()][0].gerak, { x, y: 0, z });
      window.uji.kendali.putar = putar;
    }, [x, z, putar]);
    await tunggu(150);
  }
  const keliling = await jumlah();
  if (hanyaUkur) console.log('berkeliling', awal, keliling);
  else {
    assert.equal(keliling.shader, awal.shader, 'Ada shader yang baru disusun saat berjalan');
    assert.ok(keliling.bentuk <= awal.bentuk, `Ada ${keliling.bentuk - awal.bentuk} bentuk yang baru dikirim saat berjalan`);
    lolos(`berkeliling ${ruangan.length} ruangan tanpa menyusun shader atau mengirim bentuk baru`);
  }
  await raka.evaluate(() => {
    const { sesi } = window.uji;
    const s = sesi.simulasi;
    sesi.lakukan({ a: 'ambil', n: s.tim.meja.find((b) => 'stat' in b).n });
  });
  await raka.mouse.down();
  await tunggu(500);
  await raka.mouse.up();
  await raka.keyboard.press('q');
  await tunggu(700);
  if (hanyaUkur) console.log('menyerang', await jumlah());
  else {
    assert.equal((await jumlah()).shader, awal.shader, 'Ada shader yang baru disusun saat menyerang');
    lolos('serangan dan jurus pertama tidak menyusun shader baru');
    assert.deepEqual(raka.salah.filter((s) => !/WebGL|GPU|ReadPixels/i.test(s)), []);
    lolos('tidak ada pesan salah di konsol');
  }
} finally {
  await browser.close();
  await matikan();
}
