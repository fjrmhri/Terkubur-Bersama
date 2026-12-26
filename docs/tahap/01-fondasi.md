# Tahap 1: fondasi

Tujuan: empat orang bisa masuk ke satu room, bergerak bersama, berbicara menurut jarak, dan dikejar satu monster yang mendengar mereka.

Baca di `docs/desain.md`: Teknologi gratis; Jaringan, room, dan penyimpanan; Voice, chat, dan suara; Kontrol; Rilis di itch.io; Perilaku monster.

## Lingkup

1. Siapkan proyek sesuai versi dan struktur di `CLAUDE.md`, lengkap dengan perintah `dev`, `periksa`, `uji`, dan `bangun`.
2. Worker menyajikan file statis dan satu Durable Object per kode tim untuk masuk room, pertukaran sinyal WebRTC, dan chat.
3. Halaman awal: pernyataan usia 21+, nama, buat tim, atau masuk dengan kode 8 karakter.
4. Lobi dengan kalibrasi mikrofon dan pilihan mode bicara terus atau tekan untuk bicara.
5. Satu ruangan uji low-poly berkabut dengan gerak first person: jalan, lari, jongkok, lompat, dan menghindar.
6. Koneksi langsung antar pemain memakai STUN `stun.cloudflare.com`. Host menjalankan simulasi 20 kali per detik.
7. Voice mengecil menurut jarak sampai 20 meter. Hanya angka volume yang dikirim ke host.
8. Satu monster dengan lima keadaan, yaitu Si Telinga versi sederhana, yang mengejar suara paling keras.
9. Ikon telinga di layar yang terbuka sesuai jarak suara pemain.
10. Halaman uji untuk itch.io dalam bentuk ZIP yang menampilkan hasil izin mikrofon dan penguncian kursor.

## Di luar lingkup

Senjata, dungeon, markas, penyimpanan markas, dan TURN.

## Selesai jika

- [x] Empat tab di satu mesin masuk ke room yang sama, dan posisi semua pemain tersinkron.
  Bukti: `uji/empat-tab.mjs`: empat tab berjalan bersamaan, dan beda posisi antar tab setelah berhenti 0,0 cm.
- [x] Volume voice turun menurut jarak, dibuktikan dengan tes pada fungsi peredamnya.
  Bukti: `src/bersama/suara.test.ts`: penuh di dekat, selalu mengecil, dan nol mulai 20 m. Di browser, penguat pada 3, 10, dan 20 m adalah 0,87, 0,31, dan 0,00.
- [x] Monster mendatangi sumber suara buatan dan mengabaikan pemain yang diam dan jongkok di luar jarak pandangnya.
  Bukti: `src/klien/jaringan/simulasi.test.ts`, dan `uji/empat-tab.mjs`: monster mendatangi sumber voice dalam 6,3 detik, dan tetap berpatroli 6 detik di dekat empat pemain yang diam dan jongkok.
- [x] Pemain yang menutup tab hilang dalam 10 detik, dan room tetap berjalan.
  Bukti: `uji/empat-tab.mjs`: host yang menutup tab hilang dalam 0,1 detik dan room dilanjutkan host baru. Tab yang membeku tanpa tanda putus hilang dalam 7,3 detik.
- [x] Kode salah ditolak, dan percobaan berulang dibatasi.
  Bukti: `uji/kode-tim.mjs`: sepuluh kode salah ditolak, lalu percobaan berikutnya dibatasi, termasuk kode yang benar.
- [x] `npm run periksa`, `npm run uji`, dan `npm run bangun` lolos.
  Bukti: Ketiganya lolos, dengan 44 tes.

## Diuji pemilik

- Empat orang di jaringan berbeda bermain 15 menit tanpa putus.
- ZIP uji diunggah ke halaman draf itch.io, lalu hasil mikrofon dan kursor dicatat di `docs/catatan-uji.md`.
