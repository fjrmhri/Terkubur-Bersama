# Tahap 6: risiko

Tujuan: setiap keputusan di dungeon punya taruhan yang jelas.

Baca di `docs/desain.md`: Karakter (Bekal dari markas, Mati, hantu, dan revive); Markas (Upgrade permanen); Angka awal (Resep bekal); Jaringan, room, dan penyimpanan (Aturan room).

## Lingkup

1. Bekal enam slot dengan semua potion, makanan, Kit Reparasi, dan penangkal.
2. Hantu, penglihatan menembus dinding, suara 5 meter, dan altar kebangkitan.
3. Satu kali bangkit untuk pemain solo.
4. Kalah total: daftar hilang dan aman sesuai desain.
5. Enam upgrade permanen di Altar Jiwa.
6. Teman terlambat, pemain terputus, dan pergantian host.

## Selesai jika

- [ ] Tes membuktikan daftar hilang dan aman persis sesuai tabel desain.
- [ ] Host menutup tab di tengah pertarungan, lalu permainan berlanjut dengan host baru.
- [ ] Kalau pergantian host gagal, tim kembali dengan hasil dungeon terakhir yang selesai.
- [ ] Pemain terputus kembali dengan bawaan yang sama.
