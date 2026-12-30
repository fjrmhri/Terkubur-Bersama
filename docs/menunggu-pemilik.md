# Menunggu pemilik

Semua tahap sudah dikerjakan. Berkas ini berisi hal yang tidak bisa diuji di cloud atau yang keputusannya milik pemilik repo. Centang yang sudah selesai, dan tulis hasil ujinya di `docs/catatan-uji.md`.

## 1. Pasang dan coba

Jalankan di Command Prompt, satu per satu, dari folder repo.

```bat
git fetch
```

```bat
git switch aruna/project-thread-cea595
```

```bat
npm ci
```

```bat
npm run bangun
```

```bat
npx wrangler deploy
```

Alamatnya https://terkubur-bersama.fjrmhri.workers.dev. Semua pemain harus memuat ulang halamannya setelah pemasangan ini. Permainan di itch.io harus ikut diganti, caranya ada di bagian "Merilis ke itch.io" di `docs/catatan-uji.md`.

## 2. Uji main

Pada 30 Desember 2026 pemilik memutuskan melewati uji main, karena mencari teman bermain butuh waktu lama. Uji ini bukan lagi syarat penggabungan. Dilewati bukan berarti lolos: hasilnya tetap UNKNOWN.

### Dilewati, butuh pemain lain

- Empat orang di jaringan berbeda bermain 15 menit tanpa putus. Syarat Tahap 1 dan Tahap 9 ini belum terbukti.
- Satu ekspedisi berempat dari markas sampai bos wilayah 1 tanpa kesalahan yang menghentikan permainan.
- Berdua menutup permainan di tengah dungeon, membukanya lagi di hari lain, lalu melanjutkan ekspedisinya.
- Layar Meja Peta, Arsip, Dapur, dan mode bangun nyaman dipakai, juga saat beberapa pemain membukanya bersamaan.
- Host menutup tab di tengah dungeon, dan permainan berlanjut di jaringan yang berbeda.
- Menjadi hantu, dihidupkan lagi, dan kalah bersama.
- Mekanik diam di Tambang Beku dengan voice sungguhan. Batasnya 3,2 meter. Kalau suara ruangan sering dianggap bersuara, angkanya perlu naik.
- Mekanik salinan Ratu Jelaga dan Raja yang Dikubur dengan voice sungguhan.

### Tidak wajib untuk penggabungan, bisa dicoba sendirian

- [ ] FPS di laptop paling lemah, di markas dan di setiap wilayah. Sebelumnya 30 sampai 40. Nyalakan "Tampilkan FPS" di Pengaturan, lalu catat angkanya untuk mutu Rendah dan Sedang dengan laptop dicas. Targetnya 60 di mutu Rendah.
- [ ] Mutu yang dipilih otomatis saat pertama kali dibuka terasa cocok untuk komputernya.
- [ ] Grafik baru. Mutu Sedang sekarang bertekstur, jadi bandingkan FPS-nya dengan sebelumnya. Periksa juga apakah kaki tembok dan tepi layar tidak terlalu gelap.
- [ ] Mutu Ultra di laptop pemilik setelah Tahap 11. Sebelumnya 60 FPS stabil dengan kunci 60. Lepas kuncinya sebentar, nyalakan "Tampilkan FPS", lalu catat angkanya di markas dan di setiap wilayah.
- [ ] Berjalan dan berlari terasa mulus di markas dan di dungeon, di mutu Rendah dan di mutu yang biasa dipakai.
- [ ] Tidak ada lagi batangan bercahaya di dungeon, terutama di mutu Tinggi dan Ultra. Di cloud kerusakannya hanya bisa ditiru.
- [ ] Pintu yang terkunci sampai monsternya habis terasa pas, dan tidak pernah ada ruangan yang buntu.
- [ ] Penunjuk arah serangan, tepi layar merah saat nyawa rendah, dan tanda bunuhan membantu tanpa mengganggu suasana. Di wilayah 3, berdirilah diam saat tersisa kelabang, dan pastikan ia tetap muncul.
- [ ] Api unggun masih terdengar seperti hujan atau tidak. Yang bisa diukur di cloud hanya frekuensi dan jumlah letupannya.
- [ ] Senjata melayang, efek keenam tanda, dan mata monster tidak menutupi pandangan saat bertarung.
- [ ] Bermain sendirian. Pemain buatan solo menang 7, 9, 5, 6, dan 7 dari 12 kali melawan bos wilayah 1 sampai 5. Si Penggali dan Ratu Jelaga yang paling sulit. Angka itu diukur sebelum ada bantuan solo.
- [ ] Bantuan senjata saat solo. Mainkan ruangan yang sama dengan pedang, busur, Mage, dan buku, lalu bandingkan lama dan jumlah jatuhnya. Periksa juga apakah buku terlalu mudah melawan bos.
- [ ] Monster yang mengepung dan memanggil kawan. Periksa apakah pertarungan melawan gerombolan terasa adil, terutama sendirian.
- [ ] Kejadian ganjil dengan headphone. Periksa apakah menakutkan, terlalu sering, atau mengganggu. Jedanya di `TEROR.jeda`, `src/data/teror.ts`.
- [ ] Firefox dan Edge.
- [ ] Musik dan bunyi. Semuanya dibentuk rumus, dan di cloud hanya terukur bahwa bunyinya keluar dan tidak pecah.

## 3. Keputusan

| Keputusan | Rekomendasi | Alasan |
| --- | --- | --- |
| Batas 1.500 potongan markas | Pertahankan kalau FPS cukup, turunkan ke 1.000 kalau tidak | Markas penuh menggambar 270.518 segitiga, di atas target 150.000 |
| Musik dan bunyi buatan rumus | Dengarkan dulu, ganti hanya yang mengganggu | Tidak butuh berkas dan lisensi, tetapi kualitasnya belum dinilai telinga manusia |
| Nama pembuat di halaman kredit | Sesuaikan di `src/data/kredit.ts` | Sekarang tertulis `fjrmhri` |
| Semua butir ASUMSI di `docs/catatan-keputusan.md` | Baca bagian yang terasa aneh saat bermain | Dipilih karena desain tidak menjawabnya |

## 4. Menggabungkan PR

PR gabungan dari cabang `aruna/project-thread-cea595` memuat PR #2 sampai #32, #34, dan #35.

1. Setelah pemasangan di bagian 1 berhasil, buka PR gabungan itu, lalu pilih **Create a merge commit**. Jangan memakai squash, karena PR lain akan tetap terbuka dan bentrok.
2. PR lain akan berubah menjadi Merged dengan sendirinya. Kalau ada yang tidak, tutup saja, karena isinya sudah ada di `main`.

## 5. Merilis

Urutan, isian halaman, teks, dan cara membuat gambarnya ada di `docs/halaman-itch.md`.

- [ ] Unggah ZIP rilis ke itch.io.
- [ ] Tandai halaman itch.io sebagai konten dewasa.
