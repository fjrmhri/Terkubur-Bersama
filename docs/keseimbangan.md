# Hasil simulasi keseimbangan

Berkas ini ditulis oleh `npm run seimbang`. Jangan disunting dengan tangan.

* 3024 pertarungan dimainkan pemain buatan di wilayah 1 sampai 4, dan 7 di antaranya melewati batas 5 menit.
* Seed ruangannya 101, 102, 103, 104, 105. Isi `SEED_AWAL` untuk memakai seed lain.
* Setiap pertarungan membersihkan ruangan berpilar yang berisi satu elite dan sembilan monster biasa.
* Kecepatan adalah lama membersihkan ruangan dibanding pembandingnya pada wilayah, regu, dan seed yang sama. Angka positif berarti lebih cepat.
* Bidikan pemain buatan meleset sekitar dua derajat. Mereka menangkis, menahan, dan menghindar sebisanya, tetapi tidak berbicara dan tidak menyusun siasat, jadi angka ini hanya menjaga supaya tidak ada pilihan yang jauh lebih kuat.
* Senjata yang unggul lebih dari 20% membuat perintah ini gagal.

## Senjata orang keempat di dalam tim

Tiga teman tetap memakai senjata yang sama, dan orang keempat bergantian memakai semua senjata. Pembandingnya rata-rata semua senjata.

| Senjata | Kecepatan | Galat | Jatuh | Nyawa hilang | Bagian damage |
| --- | --- | --- | --- | --- | --- |
| Mata Pemburu | +11,5% | ±1,0 | 3,1 | 487 | 34% |
| Urat Bangkai | +10,4% | ±1,0 | 3,2 | 488 | 36% |
| Tongkat Bara | +8,8% | ±1,1 | 3,5 | 523 | 34% |
| Busur Sunyi | +7,2% | ±0,9 | 3,7 | 556 | 34% |
| Tongkat Badai | +6,5% | ±1,1 | 3,3 | 502 | 36% |
| Dinding Duri | +4,3% | ±0,9 | 4,0 | 628 | 23% |
| Penyesalan | +3,2% | ±1,0 | 4,2 | 631 | 23% |
| Gerbang Besi | +3,1% | ±0,9 | 4,3 | 648 | 23% |
| Taring Gerhana | +1,9% | ±0,9 | 4,6 | 678 | 26% |
| Pohon Duka | +1,8% | ±1,3 | 4,6 | 672 | 20% |
| Pohon Fajar | −0,1% | ±1,2 | 4,6 | 702 | 20% |
| Janji Algojo | −0,3% | ±0,8 | 4,7 | 708 | 27% |
| Dua Sumpah | −0,7% | ±0,8 | 4,9 | 707 | 26% |
| Pohon Bisu | −2,4% | ±1,1 | 4,7 | 701 | 20% |
| Tongkat Naskah | −8,5% | ±1,0 | 3,6 | 545 | 20% |
| Tongkat Perjanjian | −8,7% | ±1,1 | 3,8 | 556 | 20% |
| Kitab Luka | −10,9% | ±0,9 | 3,9 | 712 | 19% |
| Kitab Lilin | −11,0% | ±1,0 | 4,0 | 711 | 19% |
| Kitab Ratapan | −11,4% | ±1,0 | 4,0 | 719 | 19% |

## Senjata saat bermain sendirian

Pembandingnya rata-rata semua senjata. Bantuan solo di `src/data/senjata.ts` ikut dihitung. Ruangan ini berisi lebih banyak monster daripada kebanyakan ruangan dungeon, dan pemain buatan yang jatuh bangkit lagi tanpa batas, jadi selisih senjata jarak jauh di sini lebih besar daripada di dungeon. Perintah ini tidak gagal karena tabel ini.

| Senjata | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Tongkat Bara | +52,3% | ±3,0 | 2,0 | 243 |
| Tongkat Badai | +38,3% | ±2,3 | 2,1 | 263 |
| Urat Bangkai | +37,2% | ±3,2 | 2,8 | 322 |
| Mata Pemburu | +24,9% | ±7,9 | 3,5 | 408 |
| Dinding Duri | +6,8% | ±3,0 | 4,0 | 481 |
| Janji Algojo | +4,7% | ±4,5 | 3,0 | 347 |
| Taring Gerhana | +3,1% | ±5,1 | 2,8 | 319 |
| Dua Sumpah | +3,0% | ±4,8 | 3,0 | 343 |
| Busur Sunyi | +2,7% | ±10,7 | 3,0 | 336 |
| Pohon Bisu | +2,1% | ±4,4 | 3,0 | 348 |
| Pohon Duka | +1,9% | ±5,1 | 2,5 | 289 |
| Pohon Fajar | −0,3% | ±4,6 | 2,8 | 317 |
| Gerbang Besi | −1,7% | ±2,7 | 4,4 | 515 |
| Penyesalan | −2,1% | ±2,3 | 4,5 | 525 |
| Tongkat Naskah | −22,3% | ±2,7 | 4,0 | 470 |
| Tongkat Perjanjian | −23,5% | ±2,4 | 4,0 | 472 |
| Kitab Luka | −27,3% | ±2,2 | 4,3 | 725 |
| Kitab Lilin | −27,4% | ±2,2 | 4,3 | 723 |
| Kitab Ratapan | −27,6% | ±2,2 | 4,0 | 709 |

## Tanda

Seluruh tim memakai tanda yang sama. Efek besar memakai satu kartu tim tambahan. Pembandingnya tim yang tandanya tidak aktif.

| Tanda | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Api, efek besar | +14,0% | ±2,1 | 2,1 | 358 |
| Api, efek kecil | +10,7% | ±2,0 | 2,5 | 380 |
| Bayangan, efek besar | +3,8% | ±2,3 | 2,8 | 421 |
| Darah, efek besar | +1,0% | ±1,7 | 1,7 | 455 |
| Es, efek besar | +0,8% | ±1,4 | 1,9 | 352 |
| Gema, efek besar | +0,6% | ±2,3 | 2,8 | 439 |
| Gema, efek kecil | +0,4% | ±1,7 | 2,8 | 433 |
| Es, efek kecil | +0,1% | ±2,1 | 2,5 | 421 |
| Tanpa | +0,0% | ±0,0 | 2,9 | 438 |
| Bayangan, efek kecil | −0,4% | ±1,7 | 2,7 | 429 |
| Darah, efek kecil | −1,1% | ±1,6 | 2,0 | 434 |
| Cahaya, efek kecil | −2,2% | ±1,4 | 2,7 | 423 |
| Cahaya, efek besar | −2,2% | ±1,4 | 2,7 | 425 |

## Gabungan tim

Dua orang memakai tanda pertama dan dua orang memakai tanda kedua. Pembandingnya tim yang tandanya tidak aktif.

| Gabungan | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Api + Gema | +14,7% | ±2,2 | 2,0 | 338 |
| Api + Cahaya | +11,8% | ±1,9 | 2,3 | 369 |
| Api + Bayangan | +7,1% | ±2,3 | 2,0 | 361 |
| Api + Darah | +5,0% | ±1,6 | 2,3 | 405 |
| Api + Es | +3,7% | ±1,5 | 2,3 | 368 |
| Darah + Bayangan | +1,7% | ±1,8 | 2,3 | 410 |
| Es + Bayangan | +1,7% | ±1,8 | 2,8 | 429 |
| Es + Gema | +1,2% | ±2,0 | 2,7 | 426 |
| Gema + Bayangan | +1,1% | ±1,5 | 2,7 | 440 |
| Darah + Gema | +0,3% | ±1,7 | 2,5 | 448 |
| Tanpa | +0,0% | ±0,0 | 2,9 | 438 |
| Es + Darah | −0,1% | ±1,9 | 2,7 | 448 |
| Es + Cahaya | −0,5% | ±1,9 | 2,7 | 419 |
| Cahaya + Gema | −1,5% | ±1,7 | 2,6 | 438 |
| Cahaya + Bayangan | −1,6% | ±1,7 | 2,5 | 408 |
| Darah + Cahaya | −3,0% | ±1,6 | 2,1 | 407 |

## Kartu

Semua pemain memegang kartu yang sama. Pembandingnya tim tanpa kartu.

| Kartu | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Mulut Besar | +18,1% | ±1,9 | 2,8 | 440 |
| Sumbu Pendek | +12,5% | ±1,6 | 3,6 | 485 |
| Janji Darah | +8,7% | ±1,4 | 3,9 | 453 |
| Lidah Bara | +8,0% | ±1,6 | 3,0 | 473 |
| Api Unggun Kecil | +6,0% | ±1,8 | 3,6 | 521 |
| Kulit Salju | +4,9% | ±1,6 | 3,3 | 521 |
| Mata Lilin | +4,0% | ±0,3 | 4,0 | 581 |
| Langkah Kabut | +3,2% | ±1,8 | 4,1 | 594 |
| Napas Beku | +3,0% | ±1,4 | 3,7 | 538 |
| Tirai Malam | +2,8% | ±1,6 | 3,7 | 551 |
| Perisai Salju | +2,1% | ±1,5 | 4,1 | 593 |
| Tangan Algojo | +1,8% | ±1,4 | 4,0 | 592 |
| Halaman Terakhir | +0,1% | ±0,2 | 4,0 | 583 |
| Irama Panjang | +0,1% | ±0,1 | 4,1 | 586 |
| Lentera Kecil | +0,1% | ±0,1 | 4,0 | 582 |
| Tanpa | +0,0% | ±0,0 | 4,0 | 579 |
| Luka Bersama | −0,5% | ±0,6 | 4,0 | 590 |
| Bidikan Buta | −0,6% | ±0,5 | 4,1 | 589 |
| Bisik Kubur | −2,1% | ±1,8 | 4,1 | 600 |
