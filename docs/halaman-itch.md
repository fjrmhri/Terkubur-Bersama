# Halaman itch.io

Isi siap tempel untuk halaman rilis. Aturan itch.io di sini diperiksa pada 29 Desember 2026.

## Urutan

1. Pasang server, lalu buat ZIP dari cabang yang sama. Perintahnya ada di bagian "Merilis ke itch.io" di `docs/catatan-uji.md`.
2. Buat halaman di https://itch.io/game/new dengan isian di bawah, unggah ZIP dan gambarnya, lalu simpan sebagai **Draft**.
3. Buka halaman draf dari dua komputer. Buat tim di satu komputer, masuk dengan kodenya di komputer lain, nyalakan mikrofon, lalu masuk ke markas.
4. Kalau berhasil, ubah **Visibility & access** menjadi **Public**, lalu simpan.

## Isian

Nama kolom bisa sedikit berbeda dari yang tampil di itch.io (ASUMSI), karena formulirnya hanya bisa dibuka dengan akun pemilik.

| Kolom | Isi |
| --- | --- |
| Title | Terkubur Bersama |
| Project URL | `terkubur-bersama` |
| Short description | Horor co-op 1 sampai 4 pemain di browser. Monster mendengar suaramu. |
| Classification | Games |
| Kind of project | HTML |
| Release status | In development |
| Pricing | No payments |
| Uploads | `rilis-itch.zip`, centang "This file will be played in the browser" |
| Embed options | Click to launch in fullscreen |
| Mobile friendly | Jangan dicentang |
| Automatically start on page load | Jangan dicentang, supaya suara tidak dibisukan browser |
| Genre | Survival |
| Tags | `horror`, `co-op`, `multiplayer`, `first-person`, `dungeon-crawler`, `voice-chat`, `3d`, `dark-fantasy` |
| Generative AI disclosure | Jawab sesuai kenyataan. itch.io juga menghitung kode, bukan hanya gambar dan suara |
| Adult content | Centang |
| Languages | Indonesian |
| Inputs | Keyboard, Mouse |
| Multiplayer | Online, 1 sampai 4 pemain |
| Cover image | `sampul.png`, 1260 × 1000 |
| Screenshots | `wilayah-1.png` sampai `wilayah-5.png` |
| Visibility | Draft dulu, lalu Public |

Alasan pilihan yang penting:

- **No payments.** itch.io mengeluarkan halaman dewasa berbayar dari pencarian, dan hanya memasukkan lagi yang gratis dengan pilihan ini ([pengumuman](https://itch.io/t/5149036/reindexing-adult-nsfw-content)). Menurut pengumuman itu yang dimaksud adalah halaman bertanda dewasa dengan tag seperti `mature` atau `erotic`, jadi jangan memakai tag semacam itu.
- **Adult content.** [Pedoman itch.io](https://itch.io/docs/creators/quality-guidelines) mewajibkan tanda ini untuk tema dewasa yang kuat. Tidak ada kalimat resmi yang menyebut kekerasan tanpa unsur seksual, jadi tanda ini dipasang karena permainannya 21+ (ASUMSI).
- **Click to launch in fullscreen.** Permainan memenuhi layar, jadi tidak terpotong di laptop 1366 × 768.
- **Pengungkapan AI.** Untuk permainan, isian ini tidak wajib, tetapi jawaban yang tidak benar membuat halaman dikeluarkan dari pencarian ([penjelasan itch.io](https://itch.io/t/4309690/generative-ai-disclosure-tagging)).

## Deskripsi

Salin mulai dari baris di bawah ini.

---

Kalian dulu ikut mengubur seorang raja hidup-hidup. Sekarang kalian terkutuk, tidak bisa mati, dan satu-satunya jalan keluar adalah membuka empat segel makamnya.

**Terkubur Bersama** adalah survival horror co-op first person untuk 1 sampai 4 pemain, langsung di browser tanpa memasang apa pun.

## Isi permainan

- Voice chat jarak dekat yang juga didengar monster. Berbisik, diam, atau berteriak akan mengubah nasib tim.
- Dungeon bercabang yang isinya selalu terlihat sebelum dipilih.
- Senjata acak di satu meja bersama. Senjata yang kalian ambil menentukan peran di tim.
- Markas yang dibangun bersama dan tersimpan online dengan kode tim.
- Lima wilayah, masing-masing dengan monster dan bosnya sendiri.

## Yang dibutuhkan

- Laptop atau PC dengan keyboard dan mouse. Tidak bisa dimainkan di HP.
- Google Chrome versi terbaru. Browser lain belum diuji.
- Headset dan mikrofon disarankan. Tanpa mikrofon kalian tetap bisa bermain dan memakai chat.
- Koneksi internet, juga saat bermain sendirian.

## Cara bermain bersama

1. Tekan "Buat tim baru", lalu bagikan kode timnya ke teman.
2. Teman memasukkan kode itu di halaman awal.
3. Simpan kodenya. Kemajuan tim dibuka lagi dengan kode yang sama.

Bagikan kode hanya ke orang yang kalian kenal. Pemain dalam satu tim tersambung langsung, jadi alamat IP kalian bisa saling terlihat.

## Kontrol

- WASD bergerak, Shift lari, C jongkok, Spasi lompat, F menghindar
- Klik kiri menyerang, klik kanan menahan atau membidik, Q jurus
- E memakai atau mengambil, B mode bangun, M peta, Tab info tim
- V bicara, T chat, G isyarat, X suara palsu

Semua tombol bisa diubah di Pengaturan.

## Peringatan konten

Khusus usia 21 tahun ke atas. Berisi kekerasan, darah, bagian tubuh monster yang terlepas, kematian, dan suara mengejutkan. Darah, guncangan, dan kilatan bisa dikurangi di Pengaturan.

*An online co-op survival horror game for 1 to 4 players. The game is in Indonesian only.*

---

## Gambar

Gambar dibuat dari permainan dengan pose yang diatur, di mutu Tinggi. Buat ulang kalau grafiknya berubah:

```bat
npm run bangun
```

```bat
node uji/itch/gambar-halaman.mjs
```

Hasilnya ada di `dist/halaman-itch`. Di luar cloud, isi dulu `CHROME_PATH` dengan lokasi Chrome.
