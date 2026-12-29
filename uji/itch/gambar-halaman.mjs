// Membuat gambar sampul dan tangkapan layar untuk halaman itch.io. Pemakaian: node uji/itch/gambar-halaman.mjs [nomor wilayah]. Butuh `npm run bangun`.
import { mkdir, readFile } from 'node:fs/promises';
import { berangkat, bukaBrowser, bukaTab, buatTim, mulai, nyalakanServer, sampai, tunggu } from '../alat.mjs';

const TUJUAN = 'dist/halaman-itch';
/** Wilayah yang menjadi latar gambar sampul. itch.io menyarankan 630 × 500, dan di sini dibuat dua kalinya. */
const SAMPUL = 3;
const pilihan = process.argv[2] ? [Number(process.argv[2])] : [1, 2, 3, 4, 5];

await mkdir(TUJUAN, { recursive: true });
const matikan = await nyalakanServer();
const browser = await bukaBrowser();
try {
  const tab = await bukaTab(await browser.newContext({ viewport: { width: 1920, height: 1080 } }), 'Raka', 'ekspedisi');
  const foto = (nama) => tab.screenshot({ path: `${TUJUAN}/${nama}.png` });
  const bingkai = (n) => tab.evaluate((n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }), n);
  await buatTim(tab);
  await mulai(tab);
  await berangkat(tab);
  await tab.evaluate(() => { const { pengaturan, terapkan, GRAFIK } = window.uji; Object.assign(pengaturan, { grafik: { ...GRAFIK.tinggi }, petunjuk: false, ketajamanOtomatis: false }); terapkan(); });
  // Senjata diambil dari meja, lalu dibawa ke setiap wilayah.
  await tab.evaluate(() => {
    const s = window.uji.sesi;
    const o = s.ruangan.objek.find((b) => b.jenis === 'meja');
    Object.assign(s.simulasi.pemain.get(s.id).gerak, { x: o.x + Math.sin(o.putar) * 1.7, y: 0, z: o.z + Math.cos(o.putar) * 1.7 });
  });
  await tunggu(500);
  await tab.evaluate(() => { const s = window.uji.sesi; s.lakukan({ a: 'ambil', n: (s.tim.meja.find((b) => b.stat && /pedang|taring|janji/i.test(b.id)) ?? s.tim.meja.find((b) => b.stat)).n }); });
  await sampai('senjata diambil', () => tab.evaluate(() => { const s = window.uji.sesi; return (window.senjata = structuredClone(s.simulasi.tim.pemain[s.id].senjata)); }));

  for (const w of pilihan) {
    await tab.evaluate((w) => {
      const { sesi } = window.uji;
      const s = sesi.simulasi;
      for (let seed = 1; seed < 400; seed++) {
        s.mulaiEkspedisi(w, seed, 1);
        sesi.terimaTim(structuredClone(s.tim));
        const b = window.uji.peta().lapis.flat().find((b) => b.jenis === 'tempur' && b.lapis > 1);
        if (!b) continue;
        const e = s.tim.ekspedisi;
        Object.assign(e, { lapis: b.lapis, jalur: Array(b.lapis).fill(0) });
        e.jalur[b.lapis - 1] = b.nomor;
        s.ekspedisi.masuk();
        break;
      }
      s.tim.pemain[sesi.id].senjata = structuredClone(window.senjata);
      s.tim.versi++;
      sesi.terimaTim(structuredClone(s.tim));
      s.teror.langkah = () => {};
      for (const m of s.monster.values()) m.langkah = () => [];
    }, w);
    await tunggu(500);
    await sampai('layar terbuka', async () => !(await tab.locator('.tirai').isVisible()), 60_000);
    // Arah pandang diatur ulang saat tiba, jadi pemain dan monster baru diletakkan sesudahnya.
    const jenis = await tab.evaluate(() => {
      const { sesi, kendali } = window.uji;
      const s = sesi.simulasi;
      const luas = [...s.ruangan.bagian].sort((a, b) => b.lebar * b.dalam - a.lebar * a.dalam)[0];
      const p = s.pemain.get(sesi.id);
      Object.assign(p.gerak, { x: luas.x, y: 0, z: luas.z + luas.dalam * 0.22 });
      Object.assign(kendali, { putar: 0, angguk: -0.02 });
      const semua = [...s.monster.values()].sort((a, b) => b.data.jariJari - a.data.jariJari);
      semua.forEach((m, i) => {
        m.tidur = false;
        const [x, z] = [[0.2, 4.2], [-2.6, 6.5], [2.9, 7.5]][i] ?? [];
        if (x === undefined) return s.monster.delete(m.id);
        Object.assign(m, { x: p.gerak.x + x, z: p.gerak.z - z });
        m.arah = Math.atan2(x, -z);
      });
      return semua.map((m) => m.jenis ?? m.data.nama);
    });
    console.log(w, jenis.join(', '));
    await tunggu(2_500);
    await bingkai(6);
    await foto(`wilayah-${w}`);
    if (w !== SAMPUL) continue;
    await tab.setViewportSize({ width: 1260, height: 1000 });
    await tab.evaluate(() => {
      const { sesi, kendali } = window.uji;
      const s = sesi.simulasi;
      s.tim.pemain[sesi.id].senjata = null;
      s.tim.versi++;
      sesi.terimaTim(structuredClone(s.tim));
      kendali.angguk = 0.12;
      const lapis = document.querySelector('#lapis');
      for (const u of lapis.children) u.style.visibility = 'hidden';
      const judul = document.createElement('h1');
      judul.textContent = 'Terkubur Bersama';
      judul.style.cssText = 'position:absolute;inset:3.2rem 0 auto;text-align:center;font-size:9.6rem;line-height:0.92;color:var(--tulang);text-shadow:0 0 2.5rem #000,0 0.2rem 0.6rem #000';
      lapis.append(judul);
    });
    await tunggu(2_500);
    await bingkai(6);
    await foto('sampul');
    await tab.evaluate(() => { document.querySelector('#lapis > h1').remove(); for (const u of document.querySelector('#lapis').children) u.style.visibility = ''; });
    await tab.setViewportSize({ width: 1920, height: 1080 });
  }
} finally {
  await browser.close();
  await matikan();
}
