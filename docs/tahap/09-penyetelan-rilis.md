# Tahap 9: penyetelan dan rilis

Tujuan: permainan seimbang, lancar, dan siap dirilis di itch.io.

Baca di `docs/desain.md`: Angka awal; Tingkat Kutukan setelah tamat; Visual, audio, dan batas 21+; Rilis di itch.io; Keputusan yang masih terbuka.

## Lingkup

1. Tingkat Kutukan 1 sampai 5.
2. Simulasi keseimbangan otomatis untuk semua senjata, tanda, dan gabungan tim.
3. Perbaikan performa menuju 60 FPS pada 1080p di laptop dengan GPU terintegrasi.
4. ZIP rilis itch.io, atau halaman yang membuka alamat Cloudflare kalau hasil uji mikrofon di tahap 1 gagal.
5. Halaman kredit di dalam permainan.

## Selesai jika

- [ ] Tidak ada senjata yang unggul lebih dari 20% dalam simulasi.
  Terpenuhi di dalam tim: 3.024 pertarungan, yang tertinggi Mata Pemburu 12,1%. Belum terpenuhi saat bermain sendirian: senjata jarak jauh unggul 33% sampai 99%. Bukti: `docs/keseimbangan.md` dan `npm run seimbang`.
- [x] ZIP rilis di bawah 1.000 file, 500 MB total, dan 200 MB per file.
  Bukti: `npm run zip-rilis` memeriksa batasnya. Hasilnya 18 berkas, 5,8 MB, dan ZIP 2,2 MB. `uji/rilis.mjs` memainkannya di dalam bingkai seperti itch.io.
- [ ] Uji main berempat selesai tanpa kesalahan yang menghentikan permainan.
  Belum bisa diuji di cloud. `uji/empat-tab.mjs` hanya membuktikannya dengan empat tab di satu mesin.

## Hasil lain

- Tingkat Kutukan terbuka di Meja Peta setelah Raja yang Dikubur kalah.
- Setiap dungeon dan markas baru menggambar di bawah 150.000 segitiga per bingkai. Bukti: `uji/performa.mjs`. FPS di laptop belum terukur.
- Hal yang menunggu pemilik repo dikumpulkan di `docs/menunggu-pemilik.md`.
