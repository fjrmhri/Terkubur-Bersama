// Kode salah ditolak, percobaan berulang dibatasi, dan anggota kelima ditolak.
import assert from 'node:assert/strict';
import { VERSI_PERMAINAN } from '../src/data/jaringan.ts';
import { ALAMAT, nyalakanServer, tunggu } from './alat.mjs';

/** Menyambung ke room. Hasilnya pesan pertama dari server atau kode penutupan. */
function sambung(kode, { nama = 'Uji', versi = VERSI_PERMAINAN } = {}) {
  const url = new URL('/api/sambung', ALAMAT.replace('http', 'ws'));
  url.search = new URLSearchParams({ kode, nama, versi }).toString();
  return new Promise((selesai) => {
    const ws = new WebSocket(url);
    ws.onmessage = (e) => selesai({ ws, pesan: JSON.parse(e.data) });
    ws.onclose = (e) => selesai({ tutup: e.code });
  });
}

const matikan = await nyalakanServer();
try {
  const { kode, kunci } = await (await fetch(`${ALAMAT}/api/tim`, { method: 'POST' })).json();
  assert.match(kode, /^[2-9A-HJ-NP-Z]{8}$/);

  const anggota = [];
  for (let i = 0; i < 4; i++) anggota.push(await sambung(kode, { nama: `Pemain ${i + 1}` }));
  assert.deepEqual(anggota[3].pesan.anggota.map((a) => a.tempat), [0, 1, 2, 3]);
  assert.ok(Array.isArray(anggota[0].pesan.relay));
  assert.equal((await sambung(kode)).tutup, 4409);
  console.log('LOLOS  empat anggota diterima, anggota kelima ditolak');

  const chat = new Promise((r) => {
    anggota[0].ws.onmessage = (e) => {
      const p = JSON.parse(e.data);
      if (p.j === 'chat') r(p);
    };
  });
  anggota[1].ws.send('bukan json');
  anggota[1].ws.send(JSON.stringify({ j: 'chat', teks: `<b>halo</b>\u0007${'x'.repeat(400)}` }));
  const pesan = await chat;
  assert.equal(pesan.nama, 'Pemain 2');
  assert.equal([...pesan.teks].length, 200);
  console.log('LOLOS  chat sampai, dibersihkan, dan dipotong 200 karakter');

  const mulai = [];
  for (const [i, a] of anggota.entries()) a.ws.onmessage = (e) => JSON.parse(e.data).j === 'mulai' && mulai.push(i);
  const kirim = (i, isi) => anggota[i].ws.send(JSON.stringify(isi));
  kirim(0, { j: 'mulai' });
  for (const i of [1, 2, 3]) kirim(i, { j: 'siap', siap: true });
  kirim(1, { j: 'mulai' });
  await tunggu(300);
  assert.deepEqual(mulai, []);
  kirim(0, { j: 'mulai' });
  await tunggu(300);
  assert.deepEqual(mulai.sort(), [0, 1, 2, 3]);
  assert.equal(anggota[0].pesan.bermain, false);
  console.log('LOLOS  permainan hanya dimulai oleh host, dan hanya setelah semua anggota siap');

  anggota[3].ws.close();
  await tunggu(300);
  const ganti = await sambung(kode, { nama: 'Pengganti' });
  assert.equal(ganti.pesan.anggota.length, 4);
  assert.equal(ganti.pesan.bermain, true);
  assert.equal((await sambung(kode, { versi: '0' })).tutup, 4400);
  assert.equal((await sambung(kode, { nama: '  \u200b ' })).tutup, 4422);
  console.log('LOLOS  tempat kosong bisa diisi lagi, versi beda dan nama kosong ditolak');

  // Penggantian kode, memakai tim lain supaya yang di atas tidak terganggu.
  const minta = (isi) => fetch(`${ALAMAT}/api/tim/ganti`, { method: 'POST', body: JSON.stringify(isi) });
  assert.equal((await minta({ kode, kunci })).status, 409);
  const lama = await (await fetch(`${ALAMAT}/api/tim`, { method: 'POST' })).json();
  const orang = await sambung(lama.kode);
  const diputus = new Promise((r) => (orang.ws.onclose = (e) => r(e.code)));
  assert.equal((await minta({ kode: lama.kode, kunci: 'tebakan' })).status, 403);
  assert.equal((await minta({ kode: lama.kode })).status, 400);
  const baru = await (await minta(lama)).json();
  assert.notEqual(baru.kode, lama.kode);
  assert.equal(await diputus, 4410);
  assert.equal((await sambung(lama.kode)).tutup, 4404);
  (await sambung(baru.kode)).ws.close();
  console.log('LOLOS  kode tim hanya bisa diganti pembuatnya, dan kode lama langsung mati');

  assert.equal((await fetch(`${ALAMAT}/api/tim`, { method: 'POST', headers: { Origin: 'https://contoh.test' } })).status, 403);
  const itch = await fetch(`${ALAMAT}/api/tim`, { method: 'POST', headers: { Origin: 'https://html-classic.itch.zone' } });
  assert.equal(itch.headers.get('access-control-allow-origin'), 'https://html-classic.itch.zone');
  console.log('LOLOS  itch.io diizinkan, situs lain ditolak');

  const salah = await Promise.all(Array.from({ length: 14 }, (_, i) => sambung(`AAAAAA${22 + i}`.replace(/[01]/g, '9'))));
  const jumlah = (k) => salah.filter((s) => s.tutup === k).length;
  assert.equal(jumlah(4404), 9);
  assert.equal(jumlah(4429), 5);
  assert.equal((await sambung(kode)).tutup, 4429);
  console.log('LOLOS  sepuluh kode salah ditolak, percobaan berikutnya dibatasi, termasuk kode yang benar');
  for (const a of [...anggota, ganti]) a.ws?.close();
} finally {
  await matikan();
}
