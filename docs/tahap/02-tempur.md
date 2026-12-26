# Tahap 2: tempur

Tujuan: semua jenis senjata bisa dipakai melawan monster wilayah 1.

Baca di `docs/desain.md`: Senjata; Angka awal (Senjata dan gerak, Monster dan bos); Karakter; Buff, debuff, dan anomali (Efek pada monster); Wilayah, monster, dan bos (Monster).

## Lingkup

1. File data senjata dan monster di `src/data/`, termasuk 19 senjata awal beserta efek khasnya.
2. Rumus damage, critical, titik lemah, dan batas buff di `src/bersama/`.
3. Serangan dasar dan jurus untuk pedang, busur, staff Mage, staff Scholar, perisai + palu, buku, dan bell tree.
4. Stamina: biaya, pemulihan, lari, menghindar, dan menahan serangan.
5. Perayap Akar, Rusa Tanpa Kulit, dan Si Telinga dengan perilaku lengkap.
6. HUD nyawa, stamina, jurus, dan daftar teman.
7. Semua hasil serangan dihitung oleh host.

## Selesai jika

- [x] Senjata level 10 Legendaris menghasilkan 2,58 kali damage dasar, dibuktikan dengan tes.
- [x] Setiap senjata bisa menyelesaikan satu ruangan sendirian.
- [x] Serangan tidak melukai teman.
- [x] Bell tree terdengar monster sampai 18 meter, dan Pohon Bisu setengahnya.
- [x] Dua klien melihat nyawa monster yang sama setelah pertarungan.
