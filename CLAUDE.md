# Terkubur Bersama

Game web survival horror co-op first person, 1 sampai 4 pemain, khusus browser laptop/PC, 21+.

## Sumber acuan

- `docs/desain.md` adalah acuan utama. Baca hanya bagian yang disebut di berkas tahap; cari judulnya dengan `grep -n '^##' docs/desain.md`.
- `docs/status.md` mencatat tahap mana yang sudah selesai. `docs/tahap/` berisi sembilan tahap; kerjakan satu baris status per sesi dan jangan mengerjakan lingkup tahap berikutnya.
- Kalau desain tidak menjawab sesuatu, pilih opsi paling sederhana, lanjutkan, lalu catat di `docs/catatan-keputusan.md` dengan tanda ASUMSI.
- Kalau angka diubah karena uji main, perbarui file data dan `docs/desain.md` bersamaan.

## Keputusan yang tidak boleh diubah tanpa izin pemilik

- Senjata tidak dibawa dari markas dan tidak punya durability. Senjata muncul acak di satu meja bersama.
- Hanya armor yang punya durability. Armor hancur berarti DEF dan efek keduanya hilang.
- Histori senjata dan armor tersimpan di Arsip Perlengkapan dan bisa di-upgrade.
- Healer tetap fokus menyembuhkan, buffer memberi buff, dan perisai menahan. Tanda hanya mengubah caranya.
- Markas tidak pernah diserang. Kalau semua pemain mati, semua bawaan ekspedisi hilang.
- Isi setiap cabang dungeon selalu terlihat sebelum dipilih.
- Monster mendengar voice. Serangan tidak melukai teman, kecuali di Arena Latihan.
- Semua layanan memakai paket gratis. Jangan menambah layanan berbayar.

## Teknologi

Versi ini sudah diuji bisa dipasang, diperiksa tipenya, dan di-build bersama pada 26 Desember 2026.

| Paket | Versi |
| --- | --- |
| three dan @types/three | 0.188.0 |
| @dimforge/rapier3d-compat | 0.21.0 |
| vite | 8.4.6 |
| typescript | 7.1.2 |
| vitest | 5.1.2 |
| wrangler | 4.177.0 |
| playwright-core | 1.66.1 |

Server memakai Cloudflare Workers dan Durable Objects berpenyimpanan SQLite. Node.js 22.

## Struktur folder

```
src/klien/dunia/       adegan, ruangan, monster, pemain
src/klien/jaringan/    WebRTC, host, sinkronisasi
src/klien/suara/       voice, efek suara, musik
src/klien/antarmuka/   HUD dan layar
src/bersama/           tipe dan rumus yang dipakai klien dan server
src/data/              senjata, armor, kartu, tanda, monster, anomali, resep
src/server/            Worker dan Durable Object
aset/                  model, suara, huruf
uji/                   uji browser
```

## Aturan kode

- Pakai penamaan bahasa Indonesia yang konsisten, kecuali nama yang diwajibkan library.
- Komentar seperlunya. Patch sekecil mungkin; hindari refactor besar tanpa alasan.
- Angka permainan hanya berada di `src/data/`, bukan di dalam logika.
- Pembuatan dungeon harus deterministik: seed yang sama menghasilkan dungeon yang sama.
- Rumus damage, batas buff, aturan kehilangan, dan pembuatan peta wajib punya tes.
- Path aset harus relatif (`base: './'` di Vite), karena permainan juga dirilis di itch.io.
- Jangan memakai tombol Ctrl untuk kontrol permainan.
- Jangan menyimpan rahasia di repo. Pakai `wrangler secret` atau `.dev.vars`.
- Catat setiap aset baru di `docs/kredit-aset.md`.

## Verifikasi sebelum commit

1. `npm run periksa` untuk tipe, `npm run uji` untuk tes, dan `npm run bangun` untuk build.
2. Untuk fitur yang terlihat, buka permainan lewat `playwright-core` dengan browser di `$CHROME_PATH`, ambil screenshot, lalu periksa hasilnya.
3. Untuk WebRTC, buka beberapa tab di mesin yang sama dengan opsi `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`.
4. Laporkan dengan jujur apa yang tidak bisa diuji di cloud, misalnya kualitas voice, koneksi antar jaringan, dan FPS di laptop.

## Git

Ikuti `.claude/rules/identitas-git.md`. Tidak boleh ada atribusi alat di commit, PR, atau kode.
