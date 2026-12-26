# Tahap 4: armor, tanda, dan anomali

Tujuan: susunan perlengkapan dan pilihan dungeon benar-benar memengaruhi cara bermain.

Baca di `docs/desain.md`: Armor; Kartu dan tanda (Enam tanda, Tanda menurut peran, Gabungan tim); Buff, debuff, dan anomali; Ciri tetap wilayah.

## Lingkup

1. Sepuluh armor dengan DEF, durability, dan efek kedua yang bergantung pada senjata.
2. Enam tanda dengan efek kecil dan besar, serta 21 pengaruh tanda menurut peran.
3. Lima belas gabungan tim dengan batas dua gabungan aktif.
4. Lima debuff dan delapan anomali beserta penangkalnya.
5. Batas buff: damage +50%, pengurangan damage 60%, dan critical 50%.
6. Layar Tab yang menampilkan tanda, kartu, dan gabungan aktif.

## Selesai jika

- [ ] Efek armor mati dan hidup dengan benar saat ganti senjata atau armor hancur.
- [ ] Kombinasi terkuat tidak melewati ketiga batas buff, dibuktikan dengan tes yang mencoba semua kombinasi.
- [ ] Buku, bell tree, dan perisai tidak pernah mendapat tanda di luar daftarnya.
- [ ] Setiap anomali terasa tanpa penangkal dan berkurang dengan penangkal.
