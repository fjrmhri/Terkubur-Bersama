// Menghitung segitiga terbanyak dalam satu bingkai di setiap tempat, termasuk bayangan, dan membandingkannya dengan target desain.
// Lama bingkai hanya dibandingkan antar mutu grafik, karena mesin uji menggambar tanpa kartu grafis.
import assert from 'node:assert/strict';
import { aktifkan, bukaBrowser, bukaTab, buatTim, FOLDER_GAMBAR, mulai, nyalakanServer, sampai, tunggu } from './alat.mjs';

const SEGITIGA_MAKS = 150_000;
/** Markas yang terisi sampai batas potongannya belum memenuhi target. Angka ini menjaga supaya tidak memburuk. */
const MARKAS_PENUH_MAKS = 280_000;
/** Cara menggambar sebelum mutu grafik ada, sebagai patokan. */
const PATOKAN = { resolusi: 1, rasioMaks: 1.5, tepi: 4, lampu: 12, bayangan: 1536, bayanganApi: 0, kabut: 3, percikan: 260, efekLayar: false };
/** Mutu Rendah harus memangkas sedikitnya 45% waktu patokan. */
const RENDAH_MAKS = 0.55;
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
  /** Di mesin yang sibuk, satu bingkai bisa lebih lama dari jeda biasa. Jadi ditunggu sampai kameranya benar-benar pindah. */
  const berdiriDi = async (x, z) => {
    await tab.evaluate(([x, z]) => window.letakkan(x, z), [x, z]);
    await sampai('kamera pindah', () => tab.evaluate(([x, z]) => {
      const k = window.uji.adegan.kamera.position;
      return Math.hypot(k.x - x, k.z - z) < 1.6;
    }, [x, z]));
    await tunggu(600);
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
    return isi.length;
  });
  assert.equal(banyak, 1500);
  await berdiriDi(0, 26);
  await periksa('markas penuh 1.500 potongan, dari tepi', MARKAS_PENUH_MAKS);
  await tab.screenshot({ path: `${FOLDER_GAMBAR}/performa-markas-penuh.png` });
  await berdiriDi(0, 0);
  await periksa('markas penuh 1.500 potongan, dari tengah', MARKAS_PENUH_MAKS);

  for (const wilayah of [1, 2, 3, 4, 5]) for (const jenis of ['tempur', 'bos']) {
    if (!(await tab.evaluate(([w, j]) => window.keTempat(w, j), [wilayah, jenis]))) continue;
    await sampai('layar gelap terbuka', () => tab.evaluate(() => document.querySelector('.tirai').hidden));
    await periksa(`wilayah ${wilayah}, ${jenis}`);
  }
  assert.deepEqual(lewat, [], 'Ada tempat yang melewati batas segitiga');

  await tab.setViewportSize({ width: 960, height: 540 });
  assert(await tab.evaluate(() => window.keTempat(4, 'tempur')));
  await sampai('layar gelap terbuka', () => tab.evaluate(() => document.querySelector('.tirai').hidden));
  await tunggu(900);
  const waktu = await tab.evaluate((patokan) => {
    const { adegan: a, pengaturan, terapkan, GRAFIK } = window.uji;
    const p = a.penggambar;
    const gl = p.getContext();
    const titik = new Uint8Array(4);
    window.requestAnimationFrame = () => 0;
    const satu = () => {
      const mulai = performance.now();
      for (const r of [0, 1.57, 3.14, 4.71]) {
        a.kamera.rotation.set(-0.05, r, 0, 'YXZ');
        p.shadowMap.needsUpdate = false;
        a.jalur.gambar(a.adegan, a.kamera, a.lampu.cahaya, 1, null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, titik);
      }
      return (performance.now() - mulai) / 4;
    };
    const hasil = {};
    for (let i = 0; i < 2; i++) for (const [nama, g] of Object.entries({ patokan, ...GRAFIK })) {
      pengaturan.grafik = { ...g };
      terapkan();
      p.shadowMap.needsUpdate = true;
      a.jalur.gambar(a.adegan, a.kamera, a.lampu.cahaya, 1, null);
      satu();
      hasil[nama] = Math.min(hasil[nama] ?? Infinity, satu(), satu());
    }
    return hasil;
  }, PATOKAN);
  const banding = Object.entries(waktu).map(([n, ms]) => `${n} ${Math.round((ms / waktu.patokan) * 100)}%`).join(', ');
  assert(waktu.rendah / waktu.patokan <= RENDAH_MAKS, banding);
  assert(waktu.sedang < waktu.patokan && waktu.sedang < waktu.tinggi, banding);
  console.log(`LOLOS  waktu gambar terhadap patokan: ${banding}`);
  assert.deepEqual(tab.salah.filter((s) => !/ReadPixels/.test(s)), []);
} finally {
  await browser.close();
  await matikan();
}
