# Terkubur Bersama

Game survival horror co-op first person untuk 1 sampai 4 pemain, langsung di browser laptop atau PC. Khusus usia 21 tahun ke atas.

Kalian adalah orang terkutuk yang dulu ikut mengubur seorang raja hidup-hidup. Kalian tidak bisa mati, dan satu-satunya jalan keluar adalah membuka empat segel makamnya.

**Main sekarang:** https://terkubur-bersama.fjrmhri.workers.dev

## Isi permainan

- Voice chat jarak dekat yang juga didengar monster.
- Dungeon bercabang yang isinya terlihat sebelum dipilih, dengan senjata, armor, dan kartu acak.
- Senjata menentukan peran: menyerang, menahan, menyembuhkan, atau memperkuat tim.
- Markas yang dibangun bersama dan tersimpan online dengan kode tim. Ekspedisi yang terputus bisa dilanjutkan.
- Lima wilayah dengan monster dan bosnya sendiri: Hutan Bangkai, Biara Tenggelam, Tambang Beku, Kota Abu, dan Takhta Kosong.

## Cara bermain

Yang dibutuhkan: laptop atau PC, keyboard, mouse, koneksi internet, dan Google Chrome. Headset dan mikrofon disarankan. Firefox dan Edge belum diuji.

1. Tekan "Buat tim baru", lalu bagikan kode timnya ke teman.
2. Teman memasukkan kode itu di halaman awal.
3. Simpan kodenya, karena kemajuan tim dibuka lagi dengan kode yang sama.

Bagikan kode hanya ke orang yang dikenal. Pemain dalam satu tim tersambung langsung, jadi alamat IP bisa saling terlihat.

| Tombol | Fungsi |
| --- | --- |
| W A S D, Shift, C, Spasi, F | Bergerak, lari, jongkok, lompat, menghindar |
| Klik kiri, klik kanan, Q | Menyerang, menahan atau membidik, jurus |
| E, 1 sampai 0 | Memakai atau mengambil, memakai bekal |
| V, T, G, X | Bicara, chat, isyarat, suara palsu |
| M, Tab, Esc | Peta, info tim, menu |
| B, R | Mode bangun dan memutar potongan, di markas |

Tombol bisa diubah di Pengaturan.

## Menjalankan di komputer sendiri

Butuh Node.js 22 atau lebih baru.

```bash
git clone https://github.com/fjrmhri/Terkubur-Bersama.git
cd Terkubur-Bersama
npm ci
npm run dev
```

Buka alamat yang ditampilkan Wrangler, biasanya http://localhost:8787. Akun Cloudflare tidak diperlukan untuk langkah ini.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Membangun permainan, lalu menjalankan server lokal |
| `npm run periksa` | Memeriksa tipe klien dan server |
| `npm run uji` | Menjalankan tes |
| `npm run bangun` | Membangun permainan ke `dist/permainan` |
| `npm run uji:browser` | Menjalankan uji browser. Butuh hasil `bangun` dan `CHROME_PATH` berisi lokasi Chrome |
| `npm run seimbang` | Mengukur keseimbangan senjata dan menulis ulang `docs/keseimbangan.md` |
| `npm run zip-rilis` | Membuat ZIP untuk itch.io |

Setiap pull request diperiksa otomatis di GitHub: tipe, tes, build, dan lima uji browser.

## Memasang ke Cloudflare

```bash
npx wrangler login
npm run bangun
npx wrangler deploy
```

Login cukup sekali. ZIP itch.io harus dibuat dari versi yang sama dengan server; langkahnya ada di [docs/catatan-uji.md](docs/catatan-uji.md) bagian "Merilis ke itch.io".

Sebagian jaringan, terutama kartu internet HP, hanya bisa tersambung lewat relay TURN. Buat TURN key di dashboard Cloudflare, bagian **Realtime** > **TURN Server**, lalu simpan sebagai rahasia Worker dan pasang ulang:

```bash
npx wrangler secret put TURN_KEY_ID
npx wrangler secret put TURN_KEY_API_TOKEN
```

Tanpa kedua rahasia itu permainan tetap jalan, tetapi hanya memakai koneksi langsung. Cloudflare meminta kartu pembayaran saat TURN key dibuat, dan pemakaian di atas batas gratisnya ditagih.

## Susunan kode

Klien memakai TypeScript, three.js, dan Rapier. Server memakai Cloudflare Workers dan Durable Objects. Salah satu pemain menjadi host yang menjalankan simulasi, dan pemain lain tersambung kepadanya lewat WebRTC.

```
src/klien/      tampilan, jaringan, suara, dan antarmuka
src/server/     Worker, ruang tim, dan penyimpanan
src/bersama/    tipe dan rumus yang dipakai klien dan server
src/data/       semua angka permainan
aset/           huruf dan naskah lisensi
uji/            uji browser, alat keseimbangan, dan alat rilis itch.io
docs/           desain dan catatan
```

## Dokumen

- [Desain permainan](docs/desain.md)
- [Catatan keputusan](docs/catatan-keputusan.md)
- [Catatan uji dan cara merilis](docs/catatan-uji.md)
- [Isian halaman itch.io](docs/halaman-itch.md)
- [Hasil simulasi keseimbangan](docs/keseimbangan.md)
- [Yang masih menunggu pemilik](docs/menunggu-pemilik.md)

## Yang belum teruji

Empat pemain di jaringan berbeda belum pernah dicoba. Yang sudah terbukti adalah dua pemain lewat WiFi rumah dan hotspot HP dengan relay aktif, serta empat tab di satu mesin.

## Kredit

Sumber dan lisensi setiap aset ada di [docs/kredit-aset.md](docs/kredit-aset.md).
