# Catatan uji

Hasil uji yang harus dilakukan pemilik repo di perangkat dan jaringan sungguhan. Yang belum diuji ditulis UNKNOWN.

## Halaman uji itch.io

1. Buat ZIP. Alamat permainan di Cloudflare boleh dikosongkan kalau belum ada.

   ```powershell
   $env:VITE_ALAMAT_SERVER = "https://alamat-permainan.workers.dev"
   npm run zip-itch
   ```

2. Buat halaman draf di itch.io dengan jenis HTML, lalu unggah `dist/uji-itch.zip` dan centang "This file will be played in the browser".
3. Buka halamannya, tekan kedua tombol, tekan "Salin hasil", lalu tempel di bawah. Ulangi di setiap browser yang ingin didukung.

Kalau mikrofon ditolak, tekan "Buka di tab baru" dan catat hasilnya juga. Tombol itu hanya muncul kalau alamat permainan diisi di langkah 1.

| Tanggal | Browser | Mikrofon di itch.io | Kursor di itch.io | Mikrofon di tab baru |
| --- | --- | --- | --- | --- |
| 26 Desember 2026 | Chrome 159, Windows | Diizinkan, puncak sinyal 0,424 | Terkunci, gerak terbaca 7.163 piksel | Tidak perlu, karena keduanya berhasil |

Asal halamannya `https://html-classic.itch.zone`, sama dengan yang diizinkan server. Firefox dan Edge belum diuji.

## Dua orang, WiFi rumah dan hotspot HP, 26 Desember 2026

| Hal | Hasil |
| --- | --- |
| Browser dan jaringan | Chrome lewat WiFi rumah, dan Chrome lewat hotspot dari kartu internet |
| Lobi dan chat | Berhasil |
| Satu ruangan | Gagal, siapa pun yang menjadi host. Muncul pesan "Koneksi langsung ke host gagal" |
| Voice antar pemain | Belum bisa diuji, karena tidak tersambung |
| Ikon telinga | Bisikan, bicara normal, dan teriakan terbaca benar |
| FPS di laptop paling lemah | 40, di bawah target 60. Diperbaiki di tahap 9 |

Penyebabnya adalah NAT simetris, yang umum di jaringan kartu internet. Dua jaringan seperti ini tidak bisa tersambung langsung hanya dengan STUN. Masalahnya terulang di simulasi NAT, dan hilang setelah relay TURN dipasang.

Uji ulang dengan relay aktif, WiFi rumah dan hotspot HP yang sama: kedua pemain tersambung, saling melihat, melihat monster di tempat yang sama, voice jelas, tidak ada yang putus, dan hasilnya sama setelah tukar host.

## Empat orang, jaringan berbeda, 15 menit

| Hal | Hasil |
| --- | --- |
| Tanggal, browser, dan jenis internet setiap pemain | UNKNOWN |
| Semua pemain saling tersambung | UNKNOWN |
| Ada yang putus selama 15 menit | UNKNOWN |
| Voice jelas dan mengecil menurut jarak | UNKNOWN |
| Bisikan, bicara normal, dan teriakan terbaca benar di ikon telinga | UNKNOWN |
| FPS di laptop paling lemah | UNKNOWN |

Kalau ada yang tertulis "tidak tersambung" di lobi, catat jenis internetnya.
