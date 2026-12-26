# Prompt utama

Prompt ini dipakai untuk semua tahap. Buka sesi cloud baru dengan repo ini saja, lalu tempel isinya tanpa diubah. Tahap yang dikerjakan ditentukan sendiri dari `docs/status.md`.

````text
Kerjakan game web "Terkubur Bersama" di repo ini, satu tahap dalam sesi ini, sampai semua kriteria selesainya terpenuhi dan PR-nya terbuka. Rencananya sudah lengkap di repo, jadi tugasmu mewujudkannya, bukan merancang ulang.

## Mulai
1. Baca `CLAUDE.md`, `.claude/rules/identitas-git.md`, dan `docs/status.md`.
2. Jalankan `git fetch`, lalu ambil tahap pertama yang belum Selesai menurut `docs/status.md` di `origin/main`. Kalau branch tahap itu sudah ada di origin, lanjutkan dari Catatan lanjutan di branch tersebut. Kalau belum ada, buat dari `origin/main` dengan nama di `docs/status.md`. Abaikan branch lama milik tahap yang sudah Selesai.
3. Baca berkas tahap itu, lalu hanya bagian `docs/desain.md` yang disebutkannya.
4. Tulis rencana kerja maksimal 10 baris, lalu langsung kerjakan tanpa menunggu persetujuan.

## Batas kerja
- Kerjakan hanya lingkup tahap ini. Jangan menambah fitur, abstraksi, atau berkas di luar kebutuhannya.
- Keputusan terkunci di `CLAUDE.md` tidak boleh diubah.
- Angka di `docs/desain.md` dipakai apa adanya dan disimpan di `src/data/`. Kalau desain tidak menjawab sesuatu, pilih opsi paling sederhana dan catat di `docs/catatan-keputusan.md` sebagai ASUMSI.
- Pakai versi paket di `CLAUDE.md`. Paket lain hanya ditambah kalau benar-benar perlu, berlisensi bebas, dan alasannya dicatat di berkas yang sama.
- Sebelum memakai API library yang tidak kamu yakini, periksa tipe di `node_modules` atau dokumentasi resminya. Jangan menebak.

## Mutu
- Selesaikan satu bagian sampai bisa dimainkan sebelum pindah ke bagian berikutnya. Tidak boleh ada tombol mati, data palsu, atau TODO yang disembunyikan.
- Tampilan harus terasa seperti horor fantasi gelap: low-poly, kabut tebal, cahaya terbatas, dan warna sesuai desain. Kotak polos hanya boleh dipakai di ruangan uji tahap 1.
- Buka hasilnya di browser, ambil screenshot, lihat gambarnya, dan perbaiki yang rusak atau tidak terbaca.
- Fitur bersama harus dicoba dengan minimal dua klien, dan empat klien untuk tahap 1.

## Git
- Sebelum commit pertama, pastikan `git var GIT_AUTHOR_IDENT` menampilkan `fjrmhri`. Kalau tidak, jalankan `bash .claude/hooks/mulai-sesi.sh`.
- Commit dan push setiap satu bagian selesai, supaya pekerjaan tidak hilang kalau sesi terputus.
- Tidak boleh ada nama Claude, Anthropic, tautan sesi, atau baris co-author di commit, PR, kode, dan dokumen.

## Selesai jika
- Setiap kriteria di berkas tahap dicentang dan punya bukti berupa hasil tes, log, atau screenshot.
- `npm run periksa`, `npm run uji`, dan `npm run bangun` lolos pada commit terakhir.
- `docs/status.md` diperbarui, lalu PR ke `main` dibuka. Isi PR: yang berubah, bukti tiap kriteria, yang belum bisa diuji di cloud, dan langkah uji untuk pemilik. Jangan menggabungkan PR sendiri.

## Berhenti jika
- PR tahap ini sudah terbuka. Jangan memulai tahap berikutnya.
- Dibutuhkan layanan berbayar, akun atau rahasia milik pemilik, atau perubahan keputusan terkunci. Jelaskan masalahnya dan tanyakan.
- Masalah yang sama masih gagal setelah tiga cara berbeda. Tulis penyebab, bukti, dan yang sudah dicoba.
- Sesi hampir penuh. Commit, push, isi Catatan lanjutan di `docs/status.md`, lalu berhenti.

Laporan akhir ditulis singkat dalam bahasa Indonesia: hasil, bukti, yang belum teruji, dan yang harus dilakukan pemilik. Klaim selesai hanya untuk hal yang benar-benar sudah kamu jalankan.
````

## Prompt perbaikan

Dipakai kalau uji main menemukan masalah. Ganti bagian dalam kurung siku.

````text
Perbaiki masalah berikut di branch [nama branch atau main]: [apa yang terjadi].

Seharusnya: [perilaku yang benar]. Cara mengulang: [langkah, jumlah pemain, browser]. Bukti: [log, screenshot, atau pesan error].

Ikuti `CLAUDE.md` dan `.claude/rules/identitas-git.md`. Ulangi dulu masalahnya, temukan akar penyebabnya, lalu buat perubahan sekecil mungkin dan satu tes yang gagal sebelum perbaikan. Jangan menyentuh fitur lain. Kalau branch-nya `main`, kerjakan di branch `perbaikan-[nama-masalah]` dan buka PR. Laporkan gejala, akar masalah, perbaikan, dan bukti tesnya.
````
