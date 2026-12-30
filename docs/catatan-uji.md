# Catatan uji

Hasil uji yang harus dilakukan pemilik repo di perangkat dan jaringan sungguhan. Yang belum diuji ditulis UNKNOWN.

## Halaman uji itch.io

1. Buat ZIP. Alamat permainan di Cloudflare boleh dikosongkan kalau belum ada.

   Perintah di berkas ini ditulis untuk Command Prompt. Jangan memberi spasi atau tanda kutip di sekitar `=`.

   ```bat
   set VITE_ALAMAT_SERVER=https://alamat-permainan.workers.dev
   ```

   ```bat
   npm run zip-itch
   ```

2. Buat halaman draf di itch.io dengan jenis HTML, lalu unggah `dist/uji-itch.zip` dan centang "This file will be played in the browser".
3. Buka halamannya, tekan kedua tombol, tekan "Salin hasil", lalu tempel di bawah. Ulangi di setiap browser yang ingin didukung.

Kalau mikrofon ditolak, tekan "Buka di tab baru" dan catat hasilnya juga. Tombol itu hanya muncul kalau alamat permainan diisi di langkah 1.

| Tanggal | Browser | Mikrofon di itch.io | Kursor di itch.io | Mikrofon di tab baru |
| --- | --- | --- | --- | --- |
| 26 Desember 2026 | Chrome 159, Windows | Diizinkan, puncak sinyal 0,424 | Terkunci, gerak terbaca 7.163 piksel | Tidak perlu, karena keduanya berhasil |

Asal halamannya `https://html-classic.itch.zone`, sama dengan yang diizinkan server. Firefox dan Edge belum diuji.

## Merilis ke itch.io

Server dan ZIP harus dari versi yang sama, jadi lakukan keduanya setiap kali ada versi baru. Pemain dengan versi berbeda ditolak masuk ke tim yang sama.

1. Pasang versi baru ke Cloudflare.

   ```bat
   npm run bangun
   ```

   ```bat
   npx wrangler deploy
   ```

2. Buat ZIP rilis. Alamatnya wajib diisi dan harus `https://`.

   ```bat
   set VITE_ALAMAT_SERVER=https://terkubur-bersama.fjrmhri.workers.dev
   ```

   ```bat
   npm run zip-rilis
   ```

3. Unggah `dist/rilis-itch.zip` ke halaman itch.io, centang "This file will be played in the browser", dan pilih "Click to launch in fullscreen".
4. Tandai halamannya sebagai konten dewasa, karena permainan ini untuk 21 tahun ke atas. Isian halaman yang lain, teks, dan gambarnya ada di `docs/halaman-itch.md`.

Perintah `zip-rilis` memeriksa sendiri batas itch.io dan gagal kalau terlampaui. Ukuran sekarang 18 berkas, 5,8 MB, dan ZIP-nya 2,2 MB.

## Dua orang, WiFi rumah dan hotspot HP, 26 Desember 2026

| Hal | Hasil |
| --- | --- |
| Browser dan jaringan | Chrome lewat WiFi rumah, dan Chrome lewat hotspot dari kartu internet |
| Lobi dan chat | Berhasil |
| Satu ruangan | Gagal, siapa pun yang menjadi host. Muncul pesan "Koneksi langsung ke host gagal" |
| Voice antar pemain | Belum bisa diuji, karena tidak tersambung |
| Ikon telinga | Bisikan, bicara normal, dan teriakan terbaca benar |
| FPS di laptop paling lemah | 40, di bawah target 60. Bebannya dikurangi di tahap 9, dan FPS sesudahnya UNKNOWN |

Penyebabnya adalah NAT simetris, yang umum di jaringan kartu internet. Dua jaringan seperti ini tidak bisa tersambung langsung hanya dengan STUN. Masalahnya terulang di simulasi NAT, dan hilang setelah relay TURN dipasang.

Uji ulang dengan relay aktif, WiFi rumah dan hotspot HP yang sama: kedua pemain tersambung, saling melihat, melihat monster di tempat yang sama, voice jelas, tidak ada yang putus, dan hasilnya sama setelah tukar host.

## Empat orang, jaringan berbeda, 15 menit

Dilewati atas keputusan pemilik pada 30 Desember 2026, bukan lolos. Tabel ini bisa diisi kalau suatu saat dimainkan berempat.

| Hal | Hasil |
| --- | --- |
| Tanggal, browser, dan jenis internet setiap pemain | UNKNOWN |
| Semua pemain saling tersambung | UNKNOWN |
| Ada yang putus selama 15 menit | UNKNOWN |
| Voice jelas dan mengecil menurut jarak | UNKNOWN |
| Bisikan, bicara normal, dan teriakan terbaca benar di ikon telinga | UNKNOWN |
| FPS di laptop paling lemah | UNKNOWN |

Kalau ada yang tertulis "tidak tersambung" di lobi, catat jenis internetnya.
