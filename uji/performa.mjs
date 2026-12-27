// Menghitung segitiga terbanyak dalam satu bingkai di setiap tempat, termasuk bayangan, dan membandingkannya dengan target desain.
// Lama setiap bingkai tidak diuji, karena mesin uji menggambar tanpa kartu grafis.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const SEGITIGA_MAKS = 150_000;
/** Markas yang terisi sampai batas potongannya belum memenuhi target. Angka ini menjaga supaya tidak memburuk. */
const MARKAS_PENUH_MAKS = 280_000;
const matikan = await nyalakanServer();
const browser = await bukaBrowser();

try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 1920, height: 1080 } }), 'Raka', 'ekspedisi');
  await buatTim(tab);
  await mulai(tab);
  await aktifkan(tab);
  await sampai('tiba di markas', () => tab.evaluate(() => window.uji.sesi.tim?.tempat.jenis === 'markas' && !window.uji.sesi.tim.adegan));

  await tab.evaluate(() => {
    const { sesi, adegan, kendali } = window.uji;
    window.letakkan = (x, z) => {
      Object.assign([...sesi.simulasi.pemain.values()][0].gerak, { x, y: 0, z });
      kendali.angguk = -0.05;
    };
    window.keTempat = (wilayah, jenis) => {
      const s = sesi.simulasi;
      for (let seed = 1; seed < 400; seed++) {
        s.mulaiEkspedisi(wilayah, seed, 1);
        sesi.terimaTim(structuredClone(s.tim));
        const b = window.uji.peta().lapis.flat().find((b) => b.jenis === jenis && b.lapis > 1);
        if (!b) continue;
        const e = s.tim.ekspedisi;
        e.lapis = b.lapis;
        e.jalur = Array(b.lapis).fill(0);
        e.jalur[b.lapis - 1] = b.nomor;
        s.ekspedisi.masuk();
        sesi.terimaTim(structuredClone(s.tim));
        const luas = [...sesi.ruangan.bagian].sort((a, b) => b.lebar * b.dalam - a.lebar * a.dalam)[0];
        window.letakkan(luas.x, luas.z + luas.dalam * 0.3);
        return true;
      }
      return false;
    };
    window.hitung = () => {
      const { penggambar: p, kamera, adegan: isi } = adegan;
      let maks = { segitiga: 0, panggilan: 0 };
      for (let i = 0; i < 8; i++) {
        kamera.rotation.set(-0.05, (i * Math.PI) / 4, 0, 'YXZ');
        p.shadowMap.needsUpdate = true;
        p.render(isi, kamera);
        const { triangles, calls } = p.info.render;
        maks = { segitiga: Math.max(maks.segitiga, triangles), panggilan: Math.max(maks.panggilan, calls) };
      }
      return maks;
    };
  });

  const lewat = [];
  const periksa = async (nama, batas = SEGITIGA_MAKS) => {
    await tunggu(900);
    const h = await tab.evaluate(() => window.hitung());
    const baris = `${nama}: ${h.segitiga.toLocaleString('id')} segitiga, ${h.panggilan} panggilan gambar`;
    if (h.segitiga > batas) lewat.push(baris);
    else console.log(`LOLOS  ${baris}`);
  };
  await periksa('markas tim baru');

  // Deretan rumah berisi perabot sampai batas 1.500 potongan.
  const banyak = await tab.evaluate(() => {
    const isi = [...window.uji.sesi.bangunan.semua.values()];
    let n = 100_000;
    const taruh = (jenis, x, y, z, putar = 0) => isi.length < 1500 && isi.push({ n: n++, jenis, x, y, z, putar, isi: 999 });
    const hiasan = ['bangku', 'meja', 'tong', 'peti', 'obor', 'lilin', 'tikar', 'rak', 'dipan', 'jemuran'];
    for (let r = 0; isi.length < 1500; r++) {
      const [px, pz] = [-24 + (r % 7) * 8, -24 + (Math.floor(r / 7) % 7) * 8];
      const y = Math.floor(r / 49) * 3;
      for (const dx of [-2, 0, 2]) for (const dz of [-2, 0, 2]) {
        taruh(y ? 'lantai' : 'fondasi', px + dx, y, pz + dz);
        taruh('atap', px + dx, y + 3, pz + dz);
      }
      for (const d of [-2, 0, 2]) {
        taruh(d ? 'dinding' : 'pintu', px + d, y, pz + 3);
        taruh(d ? 'dinding' : 'jendela', px + d, y, pz - 3);
        taruh('dinding', px + 3, y, pz + d, 6);
        taruh(d ? 'dinding' : 'jendela', px - 3, y, pz + d, 6);
      }
      hiasan.forEach((h, i) => taruh(h, px - 2 + (i % 5), y, pz - 1.5 + Math.floor(i / 5) * 2));
    }
    window.uji.adegan.markas.atur({ semua: isi });
    window.letakkan(0, 26);
    return isi.length;
  });
  assert.equal(banyak, 1500);
  await periksa('markas penuh 1.500 potongan, dari tepi', MARKAS_PENUH_MAKS);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/performa-markas-penuh.png` });
  await tab.evaluate(() => window.letakkan(0, 0));
  await periksa('markas penuh 1.500 potongan, dari tengah', MARKAS_PENUH_MAKS);

  for (const wilayah of [1, 2, 3, 4, 5]) for (const jenis of ['tempur', 'bos']) {
    if (!(await tab.evaluate(([w, j]) => window.keTempat(w, j), [wilayah, jenis]))) continue;
    await sampai('layar gelap terbuka', () => tab.evaluate(() => document.querySelector('.tirai').hidden));
    await periksa(`wilayah ${wilayah}, ${jenis}`);
  }
  assert.deepEqual(lewat, [], 'Ada tempat yang melewati batas segitiga');
  assert.deepEqual(tab.salah.filter((s) => !/ReadPixels/.test(s)), []);
} finally {
  await browser.close();
  await matikan();
}
