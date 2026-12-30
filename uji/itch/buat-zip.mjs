// Membungkus sebuah folder di dist menjadi ZIP dengan pemisah folder "/", yang wajib untuk itch.io.
import assert from 'node:assert/strict';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

const ASAL = `dist/${process.argv[2] ?? 'uji-itch'}`;
const TUJUAN = `${ASAL}.zip`;
/** Batas unggahan itch.io untuk permainan HTML. */
const BATAS = { berkas: 1000, total: 500e6, satu: 200e6, jalur: 240 };
const TANGGAL_DOS = 0x21; // 1 Januari 1980, supaya isi ZIP yang sama selalu menghasilkan berkas yang sama.

const berkas = (await readdir(ASAL, { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name))
  .sort();

assert(berkas.some((b) => b === join(ASAL, 'index.html')), `${ASAL}/index.html tidak ada`);
assert(berkas.length < BATAS.berkas, `Terlalu banyak berkas: ${berkas.length}`);

const isi = [];
let total = 0;
const daftar = [];
let posisi = 0;
for (const jalur of berkas) {
  const nama = Buffer.from(jalur.slice(ASAL.length + 1).split(sep).join('/'));
  const mentah = await readFile(jalur);
  total += mentah.length;
  assert(mentah.length < BATAS.satu, `${jalur} terlalu besar: ${mentah.length} byte`);
  assert(nama.length <= BATAS.jalur, `Path terlalu panjang: ${nama}`);
  const padat = deflateRawSync(mentah, { level: 9 });
  const umum = Buffer.alloc(26);
  umum.writeUInt16LE(20, 0);
  umum.writeUInt16LE(0x0800, 2);
  umum.writeUInt16LE(8, 4);
  umum.writeUInt16LE(TANGGAL_DOS, 8);
  umum.writeUInt32LE(crc32(mentah), 10);
  umum.writeUInt32LE(padat.length, 14);
  umum.writeUInt32LE(mentah.length, 18);
  umum.writeUInt16LE(nama.length, 22);
  isi.push(Buffer.from('PK\x03\x04', 'latin1'), umum, nama, padat);

  const ekor = Buffer.alloc(14);
  ekor.writeUInt32LE(posisi, 10);
  daftar.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), umum, ekor, nama);
  posisi += 4 + umum.length + nama.length + padat.length;
}
assert(total < BATAS.total, `Isinya terlalu besar: ${total} byte`);
const katalog = Buffer.concat(daftar);
const penutup = Buffer.alloc(22);
penutup.write('PK\x05\x06', 0, 'latin1');
penutup.writeUInt16LE(berkas.length, 8);
penutup.writeUInt16LE(berkas.length, 10);
penutup.writeUInt32LE(katalog.length, 12);
penutup.writeUInt32LE(posisi, 16);
await writeFile(TUJUAN, Buffer.concat([...isi, katalog, penutup]));
console.log(`${TUJUAN}: ${berkas.length} berkas, ${total} byte, menjadi ${posisi + katalog.length + 22} byte setelah dipadatkan`);
