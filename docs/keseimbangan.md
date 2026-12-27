# Hasil simulasi keseimbangan

Berkas ini ditulis oleh `npm run seimbang`. Jangan disunting dengan tangan.

* 3024 pertarungan dimainkan pemain buatan di wilayah 1 sampai 4, dan 31 di antaranya melewati batas 5 menit.
* Seed ruangannya 101, 102, 103, 104, 105. Isi `SEED_AWAL` untuk memakai seed lain.
* Setiap pertarungan membersihkan ruangan berpilar yang berisi satu elite dan sembilan monster biasa.
* Kecepatan adalah lama membersihkan ruangan dibanding pembandingnya pada wilayah, regu, dan seed yang sama. Angka positif berarti lebih cepat.
* Bidikan pemain buatan meleset sekitar dua derajat. Mereka menangkis, menahan, dan menghindar sebisanya, tetapi tidak berbicara dan tidak menyusun siasat, jadi angka ini hanya menjaga supaya tidak ada pilihan yang jauh lebih kuat.
* Senjata yang unggul lebih dari 20% membuat perintah ini gagal.

## Senjata orang keempat di dalam tim

Tiga teman tetap memakai senjata yang sama, dan orang keempat bergantian memakai semua senjata. Pembandingnya rata-rata semua senjata.

| Senjata | Kecepatan | Galat | Jatuh | Nyawa hilang | Bagian damage |
| --- | --- | --- | --- | --- | --- |
| Mata Pemburu | +12,1% | ±1,2 | 3,3 | 501 | 35% |
| Urat Bangkai | +9,7% | ±1,0 | 3,0 | 473 | 36% |
| Tongkat Bara | +9,4% | ±0,9 | 3,3 | 509 | 34% |
| Busur Sunyi | +8,7% | ±1,2 | 3,5 | 524 | 35% |
| Tongkat Badai | +6,1% | ±1,2 | 3,2 | 506 | 37% |
| Dinding Duri | +4,6% | ±0,9 | 4,0 | 643 | 24% |
| Penyesalan | +3,7% | ±0,9 | 3,9 | 625 | 24% |
| Gerbang Besi | +3,3% | ±0,9 | 4,1 | 652 | 24% |
| Pohon Duka | +2,0% | ±1,2 | 4,6 | 677 | 20% |
| Janji Algojo | +1,5% | ±0,9 | 4,4 | 658 | 27% |
| Taring Gerhana | +1,1% | ±0,9 | 4,3 | 645 | 26% |
| Pohon Bisu | −1,3% | ±1,3 | 4,4 | 676 | 20% |
| Pohon Fajar | −1,5% | ±1,0 | 4,7 | 689 | 21% |
| Dua Sumpah | −1,9% | ±0,8 | 4,8 | 694 | 26% |
| Tongkat Perjanjian | −7,3% | ±1,0 | 3,8 | 568 | 20% |
| Tongkat Naskah | −7,7% | ±1,0 | 3,6 | 543 | 20% |
| Kitab Ratapan | −12,2% | ±1,1 | 4,1 | 727 | 19% |
| Kitab Luka | −12,2% | ±1,1 | 4,1 | 740 | 19% |
| Kitab Lilin | −12,5% | ±1,1 | 4,1 | 738 | 19% |

## Senjata saat bermain sendirian

Pembandingnya rata-rata semua senjata. Penyerang jarak jauh jauh lebih cepat di sini. Sebagian karena senjata pendukung dibuat untuk membantu teman, dan sebagian karena pemain buatan pandai menembak sambil mundur di ruangan yang luas ini. Batas 20% belum tercapai di tabel ini, dan perintah ini tidak gagal karenanya.

| Senjata | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Tongkat Bara | +98,7% | ±3,7 | 1,7 | 204 |
| Mata Pemburu | +71,3% | ±3,2 | 3,3 | 387 |
| Urat Bangkai | +71,1% | ±2,3 | 2,9 | 336 |
| Tongkat Badai | +66,0% | ±5,5 | 2,1 | 254 |
| Busur Sunyi | +32,8% | ±10,6 | 3,2 | 381 |
| Dinding Duri | +10,0% | ±3,6 | 6,8 | 777 |
| Taring Gerhana | +6,1% | ±5,3 | 4,7 | 537 |
| Penyesalan | +2,9% | ±2,8 | 7,3 | 832 |
| Gerbang Besi | +2,7% | ±3,3 | 7,1 | 826 |
| Dua Sumpah | −1,9% | ±3,4 | 5,2 | 591 |
| Janji Algojo | −1,9% | ±4,2 | 5,0 | 567 |
| Pohon Duka | −19,2% | ±3,9 | 5,8 | 657 |
| Pohon Fajar | −22,1% | ±3,2 | 6,0 | 697 |
| Pohon Bisu | −24,5% | ±4,2 | 6,0 | 704 |
| Tongkat Naskah | −30,2% | ±2,1 | 5,5 | 646 |
| Tongkat Perjanjian | −30,8% | ±2,5 | 5,7 | 651 |
| Kitab Ratapan | −33,9% | ±1,9 | 6,2 | 1046 |
| Kitab Lilin | −34,0% | ±2,0 | 6,3 | 1032 |
| Kitab Luka | −34,5% | ±1,8 | 6,0 | 1031 |

## Tanda

Seluruh tim memakai tanda yang sama. Efek besar memakai satu kartu tim tambahan. Pembandingnya tim yang tandanya tidak aktif.

| Tanda | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Api, efek besar | +18,2% | ±1,5 | 2,0 | 342 |
| Api, efek kecil | +15,3% | ±1,7 | 2,3 | 369 |
| Bayangan, efek besar | +3,8% | ±1,8 | 2,5 | 397 |
| Gema, efek besar | +2,3% | ±2,1 | 2,6 | 410 |
| Darah, efek kecil | +2,0% | ±1,2 | 2,0 | 438 |
| Darah, efek besar | +1,7% | ±1,3 | 1,8 | 472 |
| Gema, efek kecil | +1,1% | ±1,6 | 2,6 | 426 |
| Es, efek besar | +0,9% | ±2,2 | 2,1 | 361 |
| Es, efek kecil | +0,2% | ±1,9 | 2,6 | 440 |
| Tanpa | +0,0% | ±0,0 | 2,9 | 418 |
| Bayangan, efek kecil | −0,4% | ±1,9 | 2,9 | 428 |
| Cahaya, efek besar | −0,5% | ±1,4 | 2,9 | 433 |
| Cahaya, efek kecil | −0,5% | ±1,4 | 2,9 | 427 |

## Gabungan tim

Dua orang memakai tanda pertama dan dua orang memakai tanda kedua. Pembandingnya tim yang tandanya tidak aktif.

| Gabungan | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Api + Gema | +14,8% | ±1,9 | 2,1 | 354 |
| Api + Cahaya | +12,5% | ±1,9 | 2,2 | 375 |
| Api + Bayangan | +7,2% | ±1,9 | 2,2 | 373 |
| Api + Es | +5,6% | ±1,8 | 2,4 | 377 |
| Api + Darah | +5,4% | ±1,9 | 2,0 | 388 |
| Es + Gema | +4,1% | ±1,6 | 3,0 | 438 |
| Es + Bayangan | +3,1% | ±1,8 | 2,8 | 419 |
| Gema + Bayangan | +2,6% | ±1,7 | 2,8 | 434 |
| Darah + Bayangan | +2,2% | ±1,6 | 2,4 | 403 |
| Darah + Gema | +2,1% | ±1,7 | 2,4 | 422 |
| Darah + Cahaya | +1,4% | ±1,4 | 2,3 | 416 |
| Cahaya + Gema | +0,8% | ±1,7 | 2,7 | 436 |
| Tanpa | +0,0% | ±0,0 | 2,9 | 418 |
| Es + Cahaya | −0,5% | ±1,4 | 2,8 | 424 |
| Es + Darah | −0,6% | ±1,5 | 2,6 | 455 |
| Cahaya + Bayangan | −2,0% | ±2,0 | 2,7 | 425 |

## Kartu

Semua pemain memegang kartu yang sama. Pembandingnya tim tanpa kartu.

| Kartu | Kecepatan | Galat | Jatuh | Nyawa hilang |
| --- | --- | --- | --- | --- |
| Mulut Besar | +16,8% | ±2,0 | 2,8 | 442 |
| Sumbu Pendek | +11,0% | ±1,9 | 3,5 | 459 |
| Lidah Bara | +9,0% | ±2,2 | 3,2 | 476 |
| Api Unggun Kecil | +6,1% | ±2,0 | 3,5 | 531 |
| Janji Darah | +3,9% | ±2,0 | 3,9 | 461 |
| Mata Lilin | +3,6% | ±0,2 | 3,9 | 595 |
| Tirai Malam | +3,5% | ±1,9 | 3,6 | 555 |
| Perisai Salju | +1,9% | ±1,5 | 3,6 | 543 |
| Kulit Salju | +1,6% | ±1,4 | 3,5 | 553 |
| Tangan Algojo | +1,0% | ±1,5 | 3,8 | 572 |
| Napas Beku | +0,9% | ±1,4 | 3,8 | 534 |
| Tanpa | +0,0% | ±0,0 | 3,9 | 599 |
| Irama Panjang | −0,0% | ±0,2 | 3,9 | 598 |
| Lentera Kecil | −0,2% | ±0,1 | 3,9 | 600 |
| Luka Bersama | −0,2% | ±0,5 | 3,9 | 596 |
| Halaman Terakhir | −0,3% | ±0,2 | 3,9 | 601 |
| Bidikan Buta | −0,5% | ±0,7 | 4,0 | 608 |
| Langkah Kabut | −0,6% | ±1,7 | 4,4 | 631 |
| Bisik Kubur | −1,0% | ±1,9 | 3,7 | 556 |
