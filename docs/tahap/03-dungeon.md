# Tahap 3: dungeon

Tujuan: satu ekspedisi berisi lima dungeon bercabang bisa dimainkan dari awal sampai akhir tanpa bos.

Baca di `docs/desain.md`: Alur permainan; Peta bercabang; Senjata (Penawaran di awal dungeon, Stat acak); Kartu dan tanda (Kartu setelah dungeon); Pembuatan dungeon dan perilaku monster; Angka awal (Senjata yang muncul di meja).

## Lingkup

1. Penyusun dungeon dari potongan ruangan berdasarkan seed, dengan 13 potongan untuk Hutan Bangkai.
2. Peta bercabang lima lapis dengan tujuh jenis lokasi dan jaminan altar kebangkitan setiap dua lapis.
3. Layar peta yang menampilkan bahan, jenis senjata, armor, anomali, dan revive. Pilihan memakai suara terbanyak.
4. Ruang Persenjataan dengan satu meja bersama: jumlah senjata sama dengan jumlah pemain ditambah dua.
5. Tawaran senjata menurut level dasar dan peluang rarity wilayah, lengkap dengan stat acak.
6. Layar pilih kartu dengan 18 kartu, label pribadi atau tim, dan aturan kartu tim tidak berulang.
7. Pilihan pulang setiap selesai satu dungeon.

## Selesai jika

- [ ] Seed yang sama menghasilkan dungeon dan peta yang sama di semua klien, dibuktikan dengan tes.
- [ ] Tes atas 1.000 peta acak: altar selalu tersedia sesuai jaminan, dan tidak ada cabang buntu.
- [ ] Isi dungeon selalu sesuai dengan informasi di peta.
- [ ] Dungeon pertama selalu menyediakan minimal satu perisai, buku, atau bell tree.
- [ ] Kartu tim yang sudah dipilih tidak muncul lagi dalam ekspedisi yang sama.
