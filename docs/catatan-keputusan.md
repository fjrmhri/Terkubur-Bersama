# Catatan keputusan

Hal yang tidak dijawab `docs/desain.md`, beserta pilihan paling sederhana yang diambil. Semuanya ASUMSI sampai diuji main, dan angkanya berada di `src/data/`.

## Tahap 1

### Gerak

| Hal | ASUMSI |
| --- | --- |
| Menghindar | 0,3 detik untuk 4 m. Tanpa tombol arah, karakter mundur. |
| Melompat | Gravitasi 16 m/dtk², laju awal 5,2 m/dtk, tinggi sekitar 0,85 m. |
| Lari | Hanya berlaku saat maju. |
| Jongkok | Tombol C adalah sakelar. Lompat atau lari membuat karakter berdiri lagi. |
| Ukuran karakter | Tinggi 1,8 m, 1,1 m saat jongkok, lebar 0,6 m. |
| Sesama pemain | Tidak saling bertabrakan, supaya tidak ada yang terjepit di lorong. |

### Suara dan voice

| Hal | ASUMSI |
| --- | --- |
| Peredam voice | Penuh sampai 1,5 m, lalu turun kuadrat sampai nol di 20 m. |
| Volume bicara | Pelan 0,25, normal 1, dan teriak 4 kali hasil kalibrasi pemain. Jarak di antaranya dihitung halus. |
| Menghindar | Terdengar 12 m, sama dengan lari. Diam tidak terdengar. |
| Lobi | Voice terdengar penuh antar pemain di lobi. Pemain di lobi dan di ruangan tidak saling mendengar. |
| Tanpa mikrofon | Pemain tetap bisa masuk dan mendengar. Suara langkahnya tetap terdengar monster. |

### Si Telinga versi sederhana

| Hal | ASUMSI |
| --- | --- |
| Penglihatan | Memakai aturan umum 12 m dan 100 derajat, karena kriteria tahap 1 menyebut jarak pandang. Sifat butanya masuk di tahap 2. |
| Pukulan | Hanya mendorong sejauh 4 m, karena nyawa baru ada di tahap 2. |
| Hitungan suara | Satu suara dihitung per 1 detik. Suara kedua dianggap beruntun kalau jaraknya paling lama 1,5 detik. |
| Terlihat sekilas | Kurang dari 0,4 detik membuatnya curiga. Lebih lama dari itu membuatnya mengejar. |
| Kecepatan | Patroli 1,4 m/dtk dan curiga 2,8 m/dtk. Kejaran memakai angka desain, 5 m/dtk. |
| Serangan | Ancang-ancang 0,45 detik, jangkauan 1,8 m, dan jeda 1,6 detik. |

### Room dan jaringan

| Hal | ASUMSI |
| --- | --- |
| Mulai permainan | Permintaan pemilik: setiap pemain menekan Siap, dan hanya host yang bisa memulai setelah semua siap. Pemain yang datang setelah dimulai bisa menyusul sendiri. |
| Nama di atas kepala | Permintaan pemilik. Terlihat penuh sampai 9 m, hilang di 18 m, dan tertutup dinding supaya tidak membocorkan posisi. |
| Penentuan host | Anggota yang paling lama berada di room. |
| Host keluar | Anggota tertua berikutnya melanjutkan dari keadaan terakhir yang diterimanya. Salinan berkala dan undian ulang dikerjakan di tahap 6. |
| Pemain hilang | Dilaporkan ke server setelah 7 detik tanpa data, dan dihapus paling lambat 10 detik. |
| Server putus | Permainan mencoba menyambung lagi selama 30 detik. Pemain kembali di posisi terakhirnya sebagai anggota baru. |
| Relay TURN | Diaktifkan karena uji dua jaringan gagal tersambung langsung. Koneksi langsung tetap dicoba lebih dulu. Kredensial hanya dikirim ke anggota room, berlaku 12 jam, dan dipakai bersama satu room selama 1 jam. |
| Status koneksi | Teman yang belum tersambung setelah 15 detik ditandai "tidak tersambung" di lobi. |
| Kode salah | Maksimal 10 kali per menit untuk satu alamat IP. IPv6 dihitung per blok /64. Penghitungnya satu Durable Object kecil per alamat, karena objek room tidak bisa melihat percobaan ke kode lain. |
| Tab tersembunyi | Detak simulasi berjalan di Web Worker, supaya permainan tidak berhenti saat host berpindah tab. |
| Setelan pemain | Nama, mode bicara, dan kalibrasi disimpan di `localStorage`. |

### Alat

| Hal | Alasan |
| --- | --- |
| `wrangler types` | Menghasilkan tipe Workers sesuai `wrangler.jsonc`, jadi tidak perlu paket tipe tambahan. Hasilnya tidak disimpan di repo. |
| Huruf | Disalin dari paket npm Fontsource ke `aset/huruf/`. Paketnya tidak menjadi dependensi. |
| `uji/itch/buat-zip.mjs` | Pembuat ZIP kecil memakai `node:zlib`, supaya tidak menambah paket. |
| `?uji` | Membuka `window.uji` untuk uji browser. Tanpa parameter itu pintunya tidak ada. |

## Tahap 2: tempur

### Senjata dan jurus

| Hal | ASUMSI |
| --- | --- |
| Serangan pedang, palu, dan bell tree | Dihitung sebagai ayunan di depan pemain: 110, 90, dan 360 derajat. Dinding menghalanginya. |
| Panah dan bola sihir | Peluru sungguhan yang dihitung host: panah 42, bola Mage 20, tanda Scholar 24, dan cahaya Buku 26 meter per detik. |
| Tarikan busur | Penuh setelah 1 detik ditahan. Tarikan sebagian memberi 35 sampai 100% damage, minimal 0,25 detik. |
| Titik lemah | 22% bagian teratas tubuh monster. |
| Tangkis dan balas | Jendela 0,6 detik. Tangkisan sempurna 0,25 detik pertama. |
| Ledakan | Ancang-ancang 0,8 detik. Kalau terputus, cooldownnya 3 detik. |
| Hujan panah | Enam gelombang dalam 3 detik, radius 4 m. |
| Hantaman penuh | Pukulan ketiga beruntun, jarak antar pukulan paling lama 1,4 detik. |
| Menahan serangan | Perisai menahan 90% dari depan, pedang 60%, senjata lain 40%. Setiap serangan yang ditahan memakai 10 stamina. |
| Busur dan klik kanan | Memperbesar pandangan, bukan menahan. |
| Irama | Tahan Q lalu geser mouse: kiri serang, atas bertahan, kanan lari. Q sebentar memakai irama terakhir. |
| Bunyi serangan | Bertahan 0,35 detik supaya monster sempat mendengarnya. |

### Monster

| Hal | ASUMSI |
| --- | --- |
| Kecepatan dan ancang-ancang | Angka yang tidak ada di desain ada di `src/data/monster.ts`. |
| Si Telinga | Buta sepenuhnya. Dipukul tidak membuatnya tahu posisi penyerang, tetapi bunyi senjatanya terdengar. |
| Rusa Tanpa Kulit | Arah seruduk terkunci 0,3 detik sebelum lari, jadi bisa dihindari. |
| Nyawa menurut pemain | Dinaikkan saat pemain bergabung dan tidak diturunkan saat ada yang pergi. |
| Pemain dan monster | Monster tidak bisa berdiri di dalam badan pemain. |

### Uji senjata sendirian

`src/klien/jaringan/bot.ts` memainkan setiap senjata melawan lima monster di ruangan uji, tiga kali dengan acak berbeda. Semua senjata menyelesaikannya dalam 26 sampai 64 detik. Bot bukan pengganti uji main; angkanya hanya menunjukkan bahwa tidak ada senjata yang buntu.

## Tahap 3: dungeon

### Peta dan lokasi

| Hal | ASUMSI |
| --- | --- |
| Lebar peta | Lapis pertama satu dungeon tempur, lapis 2 sampai 5 berisi tiga cabang. Dari satu tempat, tim bisa ke cabang yang bersebelahan. |
| Jaminan altar | Altar muncul di dua lapis yang berjarak paling jauh dua, dan selalu bisa dicapai dari cabang mana pun di lapis sebelumnya. |
| Jumlah bahan | Dibagi rata ke peti atau titik panen. Jumlah di peta sama persis dengan yang ada di dungeon. |
| Peti | Terkunci selama penjaga ruangannya masih hidup. |
| Area panen | Menahan E selama 2 detik per titik. Gelombang monster datang tiap menit dan makin besar. |
| Dungeon elite | Pintu ruangan elite menutup setelah semua pemain masuk, lalu terbuka saat penjaganya kalah. |
| Altar | Memulihkan nyawa seluruh tim dan menghidupkan semua hantu, satu kali. |
| Keluar dungeon | Semua pemain harus berada dalam 8 meter dari gerbang. |

### Kartu dan suara

| Hal | ASUMSI |
| --- | --- |
| Batas waktu memilih | 60 detik. Setelah itu host mengambil kartu pertama yang tersedia, dan pemain tanpa suara tidak dihitung. |
| Kartu tim yang sama | Pemain kedua tidak bisa mengambilnya. Kartunya diberi tulisan "Sudah dipilih temanmu". |
| Tidak ada suara sama sekali | Tim masuk ke cabang pertama, bukan pulang. |

## Tahap 4: armor, tanda, dan anomali

### Tanda dan gabungan

| Hal | ASUMSI |
| --- | --- |
| Hitungan tanda | Senjata, armor yang belum hancur, kartu pribadi, dan kartu tim yang dipilih pemain itu sendiri. |
| Tanda seri | Pemain memilih dengan angka selama Tab ditahan. Sebelum dipilih, yang aktif adalah tanda di senjata. |
| Efek besar | Mencakup efek kecilnya. |
| Tanda menurut peran | Mengikuti tanda di senjata itu sendiri dan langsung berlaku, tanpa perlu dua barang bertanda sama. |
| Critical pasti dari tanda Bayangan | Tidak dihitung ke batas critical 50%, karena hanya berlaku untuk satu serangan setelah bersembunyi. |
| Ledakan dari tanda Api | Radius 3,5 m. |
| Doa dari buku | Terdengar 8 m. Tanda Gema membuatnya 15 m. |
| Memilih gabungan tim | Dipilih di Ruang Persenjataan dengan angka selama Tab ditahan. Kalau belum dipilih, yang aktif adalah gabungan pertama di daftar. |

Angka gabungan yang tidak ada di desain ada di `src/data/gabungan.ts`.

### Armor

| Hal | ASUMSI |
| --- | --- |
| Armor di meja | Muncul bersama senjata di dungeon pertama, gudang zirah, dan dungeon elite, sebanyak pemain. |
| Durability | Berkurang setiap serangan yang mengenai badan. Serangan yang ditahan tidak menguranginya. |
| Armor hancur | Hilang dari badan dan tidak kembali ke meja. |
| Selendang Lonceng | Berlaku untuk semua irama. |

### Debuff, anomali, dan bekal

| Hal | ASUMSI |
| --- | --- |
| Sumber debuff | Sebagian serangan monster membawa satu debuff, misalnya seruduk rusa membuat Berdarah dan pukulan Si Telinga membuat Tuli. |
| Tuli | Voice teman turun menjadi 20%. |
| Peluang anomali | 45% untuk satu anomali dan 35% untuk yang kedua di wilayah yang mengizinkan dua. Tidak ada di dungeon pertama, altar, pedagang, dan bos. |
| Gelap Total | Obor dan cahaya besar membuka pandangan sejauh radiusnya, tetapi hanya untuk pemain yang berada di dalamnya. |
| Cermin Terkutuk | Dua siluet yang sama untuk semua pemain, dihitung dari seed dan waktu. Pemakai jimat melihatnya tembus pandang dan tanpa nama. |
| Api menjalar di wilayah 1 | Jarak 1,4 m, 2 damage tiap detik. |
| Suara palsu | Tombol X, karena desain tidak menyebut tombolnya. |

## Tahap 5: markas

### Membangun

| Hal | ASUMSI |
| --- | --- |
| Markas tim baru | Meja Peta, Arsip, Dapur, dan api unggun sudah berdiri. Gudang berisi 80 Kayu, 40 Batu, 4 Potion Nyawa, 4 Roti Asap, dan 4 Obor. |
| Luas markas | 56 × 56 m, dengan empat lantai. |
| Mengisi rancangan | Tahan E. Setiap setengah detik masuk 10 bahan dari gudang, dan beberapa orang bisa mengisi bersamaan. |
| Membongkar | Semua bahan kembali. Sembilan bangunan utama dan api unggun hanya bisa dipindahkan. |
| Tombol mode bangun | B buka, Q kategori, angka atau gulir memilih, R putar, F ganti lantai, klik kiri menaruh, klik kanan membongkar. |
| Biaya struktur dan hiasan | 1 sampai 4 bahan per potongan, sesuai angka awal. |

### Isi bangunan

| Hal | ASUMSI |
| --- | --- |
| Level di arsip | Tingkat 1 sampai level 4, tingkat 2 sampai 7, tingkat 3 sampai 10. |
| Altar Jiwa | Tingkat 1 sampai upgrade tingkat 2, lalu 4, lalu 5. |
| Alkimia, dapur, dan bengkel | Resep yang lebih kuat terbuka di tingkat berikutnya. Isinya ada di `src/data/bekal.ts`. |
| Makan bersama | 8 bahan makanan, menambah nyawa 5%, 8%, atau 10% untuk satu ekspedisi. |
| Perlengkapan yang sudah di-upgrade | Dua kali lebih sering muncul di meja. |
| Gudang penuh | Kelebihan bahan hilang, dan layar hasil menuliskan berapa yang masuk. |
| Pedagang | Menjual semua bekal seharga dua kali resepnya, dibayar dengan bahan yang terkumpul di ekspedisi itu. |

### Tempat santai

| Hal | ASUMSI |
| --- | --- |
| Hadiah | Kemenangan pertama di setiap tempat pasti berhadiah. Setelah itu peluangnya 35% sampai semua hadiah didapat. |
| Duel | Damage antar pemain dikalikan 0,45 dan duel dibatasi 3 menit. Sendirian, lawannya boneka. |
| Permainan di kedai | Dadu dan cangkulan. Sendirian, lawannya penjaga kedai. |
| Lempar kapak | Lima lemparan, menang mulai nilai 24. |
| Memancing | Tekan E saat pelampung tenggelam. Satu ikan menjadi 3 bahan makanan. |
| Duduk | Jongkok di dekat api unggun. |

### Penyimpanan dan kode tim

| Hal | ASUMSI |
| --- | --- |
| Siapa yang menyimpan | Host mengirim simpanan, dan server memeriksa bentuk serta batas setiap angka. Server tidak bisa membuktikan bahwa bahan benar-benar dikumpulkan. |
| Perubahan bangunan | Digabung sampai 10 detik sebelum dikirim. Perubahan lain dikirim paling cepat setiap 1,5 detik. |
| Mengganti kode | Hanya dari lobi, sebelum permainan dimulai, dan hanya di browser yang membuat tim. Kalau data browser itu dihapus, kode tidak bisa diganti lagi. |
| Kode terakhir | Diingat browser dan langsung terisi di halaman awal. |

## Tahap 6: risiko

### ASUMSI

Kalah dan pulang:

- Jiwa dari ekspedisi ikut hilang saat semua gugur, karena Jiwa termasuk bahan di tabel desain. XP dari dungeon yang sudah selesai tetap masuk, karena level dan XP tertulis aman.
- Layar kalah muncul 4 detik setelah pemain terakhir gugur.
- Kebun dan kandang hanya panen kalau minimal satu dungeon selesai, supaya ekspedisi tidak bisa dibuka lalu ditutup terus hanya untuk panen.
- Ekspedisi yang sedang berjalan ditulis ke simpanan saat berangkat dan setiap satu dungeon selesai, termasuk bekal yang dibawa. Itu yang dipakai kalau pergantian host gagal.

Hantu dan bangkit:

- Hantu melayang ke arah pandang dengan kecepatan 4,5 m/dtk, atau 8 m/dtk saat lari, dan dibatasi tepi dungeon serta tinggi 4 meter.
- Hantu tetap ikut memilih kartu dan cabang, karena keputusan itu milik seluruh tim. Hantu tetap menjadi hantu di dungeon berikutnya sampai ada altar.
- Pemain solo bangkit di titik muncul dengan 50% nyawa, 5 detik setelah gugur, satu kali per ekspedisi.

Teman terlambat dan terputus:

- Yang datang setelah pintu terbuka melihat sebagai hantu, dan altar tidak mengubahnya. Di dungeon berikutnya yang bersangkutan bermain biasa.
- Pemain yang kembali dikenali dari namanya, karena permainan tidak memakai akun.
- Kalau yang tersisa semua gugur tetapi masih ada teman hidup yang terputus, tim menunggu 30 detik. Setelah itu tim pulang dengan hasil dungeon terakhir yang selesai, dan tidak dihitung kalah.
- Pemain yang terputus tetap mendapat XP, dan bekalnya kembali ke gudang saat tim pulang.
- Karakternya langsung hilang kalau tab ditutup, dan hilang setelah 10 detik kalau jaringannya hanya diam.

Pergantian host:

- Keadaan tim dikirim setiap kali berubah dan potret dunia 15 kali per detik, jadi tidak ada kiriman terpisah setiap 5 detik. Isinya lebih baru daripada yang diminta desain.
- Lama potion dan debuff yang tersisa mulai penuh lagi di host baru, karena potret hanya membawa jenisnya.

Bekal dan buff:

- Bekal tidak habis kalau tidak ada gunanya, misalnya Potion Nyawa saat nyawa penuh.
- Kalau buff sementara lebih dari tiga, yang paling cepat habis digeser. Buff damage dari irama dan Potion Amarah tidak dijumlahkan; yang terbesar yang dipakai.

### Yang belum teruji

- Pergantian host antar jaringan yang berbeda. Di cloud, semua tab berada di mesin yang sama.
- Rasa bermain sebagai hantu bersama teman sungguhan, termasuk jarak dengar 5 meter.

## Tahap 7: wilayah 1

### ASUMSI

Bos:

- Nyawa Ibu Akar naik dari 2.600 menjadi 6.000 karena simulasi pemain buatan menyelesaikannya di bawah tiga menit. Pengali nyawa dan damage bos menurut jumlah pemain ditulis di `docs/desain.md`.
- Median lama pertarungan pemain buatan: 196 detik solo, 260 detik berdua, 230 detik berempat. Mini boss sekitar 110 detik.
- Pemain solo bisa memotong ikatannya sendiri. Kalau masih ada teman yang berdiri, potongannya hanya 20% supaya tim saling menolong.
- Di fase kedua Ibu Akar buta dan mengejar bunyi paling keras, sama seperti Si Telinga.
- Teriakan Telinga Raksasa menutup voice selama 7 detik. Chat dan isyarat tangan (tahan G) tetap jalan.
- Hasil bos masuk ke kantong tim begitu ia mati, lalu tim memakai gerbang untuk membuka segel.

Cutscene:

- Pembukaan dan cutscene masuk wilayah hanya diputar sekali untuk setiap tim. Pemain melewatinya dengan Spasi, dan cutscene berhenti setelah semua setuju.
- Narasi hanya berupa teks. Merekam suara sendiri dibiarkan untuk tim.

Musik dan bunyi:

- Semua musik dan efek suara dibentuk oleh rumus di `src/klien/suara/`, bukan berkas dari Kenney atau Freesound. Alasannya: mengunduh Freesound memerlukan akun pemilik, dan cara ini tidak menambah unduhan maupun urusan lisensi. Kalau pemilik memilih rekaman asli, cukup ganti isi `RESEP` di `src/klien/suara/resep.ts`.
- Musik turun saat ada teman berbicara, dan berhenti di momen yang sengaja hening.
- Setiap bunyi penting punya subtitle dengan arah dan jarak, dan bawaannya menyala. Tanda arah muncul di sekeliling titik bidik.

Antarmuka:

- Tombol bisa diganti, kecuali Ctrl, Meta, Esc, Enter, angka, dan tombol fungsi. Tombol yang bentrok saling bertukar.
- Petunjuk pemain baru ada dua belas dan masing-masing muncul sekali di setiap browser. Bisa dimatikan di pengaturan.
- Catatan lucu di layar hasil paling banyak tiga, dan mendahulukan pemain yang belum disebut.

### Yang belum teruji

- Kualitas musik dan bunyi. Di cloud hanya terukur bahwa bunyinya keluar, keras lembutnya, dan tidak terpotong.
- Lama dan rasa melawan bos dengan pemain sungguhan.

## Tahap 8a: Biara Tenggelam

Semua butir berikut (ASUMSI) kecuali ditandai lain.

- Lintah Doa menempel di punggung kalau gigitannya masuk. Korban tidak bisa memukulnya sendiri; satu pukulan teman melepasnya. Pemain yang sendirian melepasnya dengan berguling, supaya wilayah ini tetap bisa dimainkan solo.
- Biarawan Kembung meledak 0,8 detik setelah mati, dan awan racunnya bertahan 6 detik. Awan itu tidak melukai langsung, hanya memberi debuff racun.
- Lonceng adalah lapisan nyawa kedua di kepala. Hanya pukulan ke kepala dan jurus yang memecahkannya. Setelah pecah, pemiliknya terhuyung dan berhenti memanggil. Lonceng Berjalan lalu mengamuk 35% lebih cepat.
- Saat lilin padam, Kepala Biara berlutut mendengarkan. Yang dihitung bersuara adalah apa pun yang terdengar lebih jauh dari 3,2 meter: voice, berjalan, berlari, dan menyerang. Berjalan jongkok, diam, chat, dan isyarat tangan aman, jadi mekanik ini tetap bisa dimainkan tanpa mikrofon.
- Yang bersuara diserang tangan dari dalam air di tempatnya berdiri. Kalau semua diam sampai lilin menyala, Kepala Biara terhuyung sehingga kepatuhan tim diberi hadiah.
- Musik berhenti dan semua nyala api meredup selama lilin padam, lalu layar menulis "Diam" dengan sisa waktunya.
- Nyawa Kepala Biara naik dari 4.600 menjadi 5.600. Median lama pertarungan pemain buatan: 291 detik solo, 233 detik berdua, 217 detik berempat. Pemain buatan menang 27 dari 36 kali.
- Bangku gereja memakai huruf `n` di potongan ruangan, dan patung biarawan memakai huruf `T`. Ukuran benda `n` sekarang ditentukan setiap wilayah.
- Potongan ingatan segel kedua: anak raja pulang tanpa suara, para biarawan disuruh memanggil suaranya, dan yang menjawab bukan anaknya.

### Yang belum teruji

- Mekanik diam dengan voice sungguhan dari beberapa orang di ruangan berisik. Batas 3,2 meter mungkin perlu dinaikkan kalau suara latar sering dianggap bersuara.

## Tahap 8b: Tambang Beku

Semua butir berikut (ASUMSI) kecuali ditandai lain.

- Kelabang Bijih bergerak di bawah lantai dan tidak bisa dipukul selama terkubur. Saat ia sampai di bawah pemain, lantai bergetar satu detik. Yang bergerak digigit. Kalau semua orang di lingkaran itu diam, ia menyembul dengan bingung dan terhuyung 2,5 detik.
- Es Pekerja Beku adalah lapisan nyawa kedua sebesar 130. Palu memecahkannya sekitar tujuh kali lebih cepat dari senjata lain, tetapi semua senjata tetap bisa memecahkannya.
- Mandor menguatkan monster dalam jarak 9 meter: damage naik 30%, damage yang diterima turun 30%, dan geraknya 25% lebih cepat. Monster yang dikuatkan berpendar jingga.
- Atap runtuh: satu pilar dipilih acak dan menyala, lalu tim punya enam detik untuk masuk ke lingkarannya. Pilar yang sama tidak dipakai dua kali berturut-turut. Batu dari atas tidak bisa ditahan perisai atau dihindari dengan berguling.
- Pukulan Si Penggali mengikis durability armor 3 sampai 10 poin di luar aus biasa. Pemain tanpa armor hanya menerima damage.
- Mandor Kembar: yang tumbang lebih dulu bangkit dengan 40% nyawa setelah 12 detik, kecuali kembarannya ikut tumbang. HUD menampilkan dua bilah nyawa dan hitungan mundurnya.
- Nyawa Si Penggali turun dari 6.200 menjadi 5.600 dan damage pukulannya dari 46 menjadi 40, karena pemain buatan hanya menang 12 dari 36 kali. Sesudahnya mereka menang 20 dari 36 kali, dengan lama kemenangan 77 sampai 633 detik.
- Tambang memakai langit-langit batu, jadi tidak ada langit dan bulan yang terlihat. Huruf `n` menjadi gerobak bijih, `T` penyangga kayu, dan `b` bongkah es.
- Potongan ingatan segel ketiga: raja menyuruh rakyatnya menggali sampai membeku, menemukan jantung yang masih berdetak, lalu menukarnya dengan jantungnya sendiri.

### Yang belum teruji

- Keseimbangan Si Penggali untuk pemain solo. Pemain buatan solo hanya menang 4 dari 12 kali.

## Tahap 8c: Kota Abu

Semua butir berikut (ASUMSI) kecuali ditandai lain.

- Anak Jelaga tidak bisa dipukul selama menjadi asap, lalu memadat di dekat pemain yang paling jauh dari temannya. Damage-nya turun 45% terhadap pemain yang punya teman dalam jarak 4 meter. Pemain solo selalu dianggap sendirian.
- Peniru memakai nama, warna, senjata, armor, dan kostum teman yang ditirunya. Ia tidak pernah berbicara, menulis chat, memberi isyarat, atau bernapas. Kalau ada yang bersuara atau memberi isyarat dalam jarak 9 meter, ia berhenti dan kepalanya miring sebentar.
- Memukul Peniru membongkar penyamarannya dan membuatnya terhuyung. Karena serangan tidak melukai teman, memukul selalu aman untuk memastikan. Hantu melihat siluet yang menyamar, jadi ia bisa memberi tahu lewat ketukannya.
- Pemain solo ditiru wajahnya sendiri, supaya monster ini tetap muncul saat bermain sendirian.
- Algojo Abu mengunci satu pemain sampai pemain itu gugur, atau sampai perisai memancingnya. Yang diburu membaca "Algojo Abu memburumu" di layarnya, sedangkan musik dan kapaknya terdengar oleh semua.
- Ratu Jelaga larut menjadi abu dan membuat 2, 2, 3, atau 4 salinan untuk satu sampai empat pemain. Pandangan menyempit sampai 3,5 meter selama salinan terbentuk, lalu melebar ke 14 meter. Semua lentera teman padam selama itu. Kalau semua salinan hancur dalam 18 detik, Ratu jatuh dan terhuyung lima detik. Kalau terlambat, setiap salinan yang tersisa meledak di tempatnya.
- Memukul teman asli selama mekanik itu tidak melukainya, tetapi memotong waktu dua detik.
- Tulisan chat sekarang tampil juga di atas kepala pengirimnya, dan yang berbicara mendapat tanda suara. Jadi mekanik Ratu Jelaga bisa dijawab dengan voice, chat, atau isyarat tangan.
- Algojo Tanpa Kepala memburu pemain yang terakhir menyerangnya, dan baru bisa berpindah sasaran setelah satu detik. Sisa Ratu Jelaga selalu membuat satu salinan saja.
- Nyawa Ratu Jelaga turun dari 9.000 menjadi 7.800 dan damage pukulannya dari 54 menjadi 46, karena pemain buatan hanya menang 9 dari 36 kali. Sesudahnya mereka menang 21 dari 36 kali, dengan lama kemenangan 130 sampai 710 detik.
- Huruf `P` menjadi cerobong yang masih berdiri, `T` tiang lampu atau pohon hangus, `n` gerobak pasar, dan `b` tumpukan puing.
- Potongan ingatan segel keempat: jantung raja mengambil napas warganya, ratu membakar kotanya sendiri, lalu raja dikubur hidup-hidup oleh para penggali.

### Yang belum teruji

- Mekanik salinan dengan voice sungguhan. Tanda suara di atas kepala mengikuti batas suara mikrofon setiap pemain.
- Keseimbangan Ratu Jelaga untuk pemain solo. Pemain buatan solo menang 5 dari 12 kali.

## Tahap 8d: Takhta Kosong

Semua butir berikut (ASUMSI) kecuali ditandai lain.

- Wilayah ini punya delapan ruangan umum dan satu arena bos, bukan tiga belas, karena hanya ada tiga dungeon tanpa cabang. Tidak ada area panen, altar, atau pedagang di sana. Monsternya diambil dari empat wilayah sebelumnya.
- Raja punya empat fase. Setiap fase memilih satu dari dua anomali, dan anomali yang sudah muncul tidak diulang. Fase kesatu Rawa Darah atau Kabut Racun, kedua Dinding Bertelinga atau Gelap Total, ketiga Beku atau Karat, keempat Cermin Terkutuk atau Kabut Racun.
- Setiap fase juga meminjam mekanik bos lama: akar yang mengikat, lilin yang padam, atap yang runtuh, lalu salinan pemain.
- Anomali fase pertama terlihat di peta sebelum berangkat. Anomali fase berikutnya diumumkan saat berganti, lengkap dengan efek dan penangkalnya di pojok kanan atas.
- Nyawa Raja turun dari 12.500 menjadi 10.500 dan damage pukulannya dari 60 menjadi 54, karena pemain buatan solo tidak pernah menang dalam 12 percobaan. Sesudahnya mereka menang 22 dari 36 kali: solo 5 dari 12, berdua 6 dari 12, dan berempat 11 dari 12.
- Mengalahkan Raja untuk kedua kalinya memberi Serpihan Jantung, sama seperti mini boss wilayah lain. Jantung utuh muncul lagi lewat Tingkat Kutukan.
- Ruang takhta "berubah bentuk" diwujudkan lewat anomali, kabut, dan cahaya yang berganti di tengah pertarungan. Dindingnya sendiri tidak berpindah, supaya pemain tidak terjebak di dalam tembok.
- Cutscene penutup: jantung raja dikeluarkan, napas yang diambilnya pulang, segel padam, raja dimakamkan dengan nama di samping anaknya, lalu para penggali melihat pagi. Satu detak terakhir di bawah tanah mengantar ke Tingkat Kutukan.

### Yang belum teruji

- Keseimbangan Raja dengan pemain sungguhan, terutama solo dan berdua.
- Rasa pertarungan saat anomali berganti di tengah gelap.

## Tahap 9: penyetelan dan rilis

Semua butir berikut (ASUMSI) kecuali ditandai lain.

### Tingkat Kutukan

- Semua tingkat langsung bisa dipilih setelah tamat, tidak perlu dibuka satu per satu.
- Tambahan 20% berlaku untuk semua bahan kecuali Jantung dan Serpihan Jantung, yang jumlahnya tetap.
- Bos utuh melawan lagi di ekspedisi terkutuk, sedangkan mini boss sisa hanya muncul tanpa kutukan. Cutscene segel dan penutup tidak diulang.

### Keseimbangan

- `npm run seimbang` memainkan 3.024 pertarungan dengan pemain buatan dan menulis `docs/keseimbangan.md`. Perintah ini gagal kalau ada senjata yang unggul lebih dari 20% di dalam tim.
- Angka yang diubah: damage pedang 18 menjadi 20, busur 34 menjadi 32, Mage 23 menjadi 20, Scholar 14 menjadi 16, dan buku 13 menjadi 15. Cooldown doa turun dari 12 menjadi 10 detik. Api Tongkat Bara di lantai turun dari 3 menjadi 2 detik.
- Sebelumnya Tongkat Bara unggul 21% di dalam tim. Sekarang yang tertinggi Mata Pemburu 12,1%, diukur dengan seed yang tidak dipakai saat menyetel.
- Setelah angka senjata berubah, bos diukur ulang untuk pemain solo dengan perlengkapan acak. Pemain buatan menang 7, 9, 5, 6, dan 7 dari 12 kali di wilayah 1 sampai 5.
- Saat bermain sendirian, senjata jarak jauh dulu 33% sampai 99% lebih cepat dari rata-rata. Penyetelannya ada di bagian Bantuan senjata saat solo.

### Rilis dan kredit

- `npm run zip-rilis` menolak berjalan tanpa `VITE_ALAMAT_SERVER`, karena permainan di itch.io tidak punya server sendiri. Alamat server tidak ditulis di repo.
- Halaman kredit menyebut `fjrmhri` sebagai pembuat. Namanya ada di `src/data/kredit.ts`.
- Kursor yang gagal terkunci tiga kali berturut-turut dianggap ditolak bingkai itch.io, lalu tautan ke tab baru muncul.

### Gerbang keluar

- Gerbang di ujung dungeon bergeser menyusuri dinding kalau ada peti atau sumber bahan dalam jarak 3 meter. Sebelumnya di sebagian area panen tombol E mengambil bahan, bukan membuka gerbang, sampai bahannya diambil.

### Performa

- Segitiga terbanyak dalam satu bingkai pada 1080p, termasuk bayangan, diukur `uji/performa.mjs`. Kolom "sebelum" untuk ruang tempur diukur setelah pemecahan petak, jadi beban awalnya lebih besar lagi.

  | Tempat | Sebelum | Sesudah |
  | --- | --- | --- |
  | Markas tim baru | 243.716 | 133.910 |
  | Markas penuh 1.500 potongan | 476.852 | 267.070 |
  | Ruang tempur Kota Abu | 322.851 | 137.875 |
  | Ruang tempur Takhta Kosong | 269.511 | 142.870 |
  | Arena Ratu Jelaga | 180.188 | 58.773 |
  | Arena Raja yang Dikubur | 164.346 | 71.542 |

- Markas yang terisi sampai 1.500 potongan masih di atas target 150.000. Kalau FPS-nya turun di laptop, langkah pertama adalah menurunkan batas potongan di `BANGUN.maksPotongan`.
- Ruangan digambar per petak 12 meter dan bangunan markas per petak 14 meter, jadi yang di belakang pemain dilewati. Hiasan markas yang lebih jauh dari 27 meter disembunyikan. Sisi luar tembok dibuang, dan hiasan yang menempel di tembok tidak menjatuhkan bayangan.
- Bayangan bulan dihitung setiap dua bingkai.
- Resolusi turun kalau rata-rata waktu per bingkai di atas 18,5 milidetik. Kalau resolusi terkecil pun tidak menolong, gambarnya kembali tajam karena penyebabnya bukan resolusi.
- FPS di laptop belum terukur (UNKNOWN), karena mesin uji tidak punya kartu grafis.

## Tahap 10a

- Bunyi yang mirip hujan dianggap api unggun di markas dan angin di layar judul, karena pemilik belum menyebut tempatnya (ASUMSI). Kota Abu ikut dilunakkan karena letupannya serupa.
- Tombol "Kembalikan ke awal" hanya berlaku untuk tab yang sedang dibuka, supaya pilihan di tab lain tidak ikut hilang.
- FPS terendah dihitung dari satu persen bingkai paling lambat selama 20 detik terakhir.

## Tahap 10b

- Tetap memakai `WebGLRenderer` dengan efek yang ditulis sendiri, bukan `WebGPURenderer`. Saat dicoba pada 27 Desember 2026, `WebGPURenderer` 8% lebih lambat, menambah unduhan 91 kB, dan masih disebut eksperimental di manual three.js. Tinjau lagi kalau sebutan itu sudah hilang.
- Rendah menggambar langsung ke kanvas. Sedang memakai penampung 8 bit yang dianggap layar oleh three.js (`isXRRenderTarget`), supaya tidak butuh penampung HDR yang mahal. Kalau three.js diperbarui, bagian ini yang pertama diperiksa. Letaknya di `src/klien/dunia/jalur-gambar.ts`.
- Warna langit dan kabut dibalik dulu pemetaan terangnya saat efek layar menyala. Tanpa ini yang jauh lebih mudah terlihat di mutu Tinggi, dan itu tidak adil.
- Lentera anggota yang tidak ada tidak ikut dihitung lagi. Bermain sendirian menghemat tiga lampu di semua mutu.
- Lantai dan atap digambar terakhir, supaya bagian yang tertutup perabot tidak dihitung dua kali.
- Batas waktu untuk memilih mutu sendiri ada di `PILIH_OTOMATIS` dan belum pernah dicoba di kartu grafis asli (ASUMSI). Kalau ternyata terlalu berat, mutunya turun satu tingkat di balik layar gelap berikutnya, selama pemain belum memilih sendiri.
- Judul, lobi, menu, dan layar bangunan digambar 30 FPS supaya laptop tidak cepat panas.

## Tahap 10c

- Peluru memakai warna tanda pemiliknya. Sebelumnya bola sihir selalu jingga, juga untuk Tanda Es.
- Tanda Darah dan Bayangan melapisi warna senjatanya, sedangkan yang lain menyala. Kalau semuanya menyala, Darah dan Api di pedang yang sama sulit dibedakan.
- Efek di badan monster yang terbakar, membeku, atau berdarah ikut ditambahkan, karena sebelumnya hanya warnanya yang berubah sedikit.
- Tetesan dan cipratan darah mengikuti pilihan Darah. Guncangan saat mengenai mengikuti Guncangan kamera, dan kilatnya mengikuti Kilatan cahaya.
- Senjata berhenti 45 sampai 75 milidetik saat mengenai. Hanya gambarnya; jeda serangan dihitung host seperti biasa.
- Kartu barang dipindah ke tepi kanan, karena sebelumnya menutupi barang yang melayang di kanan meja.

## Tahap 10d

- Rencananya lima gambar tekstur terpisah. Yang dipakai satu gambar 256 × 256 dengan empat saluran, supaya kartu grafis cukup membaca satu tekstur. Kayu dan batu dibedakan dari warna titiknya.
- Tekstur mengikuti letak bendanya sendiri, bukan letak di dunia, supaya tidak berenang di badan monster yang bergerak.
- Bulan hanya hiasan langit. Bulan membesar saat Bulan Darah.
- Perabot tambahan tidak bisa ditabrak dan tidak pernah berada di depan pintu. Yang tinggi hanya ditaruh di tepi ruangan, supaya tidak menyembunyikan monster (ASUMSI).
- Potongan perabot yang lebih pendek dari 0,7 meter tidak menjatuhkan bayangan, dan Balairung mendapat lebih sedikit perabot. Tanpa itu, Takhta Kosong melewati batas 150.000 segitiga.
- Bara dan debu di sekitar api hanya ada di mutu Tinggi ke atas. Di bawah itu jatah percikannya kecil dan dipakai untuk efek tempur.
- Tidak ada model atau gambar dari luar yang dipakai.

## Tahap 10e

- Peta dan buku digambar sebagai tulisan dan kanvas di atas dunia, bukan sebagai tekstur di meja tiga dimensi. Tulisannya tetap tajam, dan bisa dipakai dengan papan ketik.
- Gambar perlengkapan di buku memakai penggambar dunia yang sama dan disalin ke halaman, jadi tidak butuh konteks WebGL kedua.
- Bidak host selalu berada di tujuan, karena host tidak punya tombol siap (ASUMSI).
- Wilayah terkunci tetap bisa disorot, supaya syarat membukanya bisa dibaca.
- Uji `uji/bangunan.mjs` memakai jendela 1366 × 650, yaitu sisa layar 1366 × 768 setelah bilah browser.

## Tahap 10f

- Bahan yang jatuh, kuah, dan palu hanya terlihat oleh pemain yang membuka layarnya, dan tidak dikirim lewat jaringan. Kalau teman membuat bekal saat layarnya terbuka, animasinya ikut tampil, karena dibaca dari isi gudang bersama.
- Kuali di Dapur diperbesar dari diameter 48 menjadi 63 sentimeter. Tapak dan tabrakan bangunannya tidak berubah.
- Hasil masakan terbang ke kartunya, bukan diangkat dengan sendok seperti di rencana, supaya langsung terlihat bekal mana yang bertambah.
- Kedai dan Arena tetap memakai lembar biasa, karena isinya permainan (ASUMSI). Pedagang punya layarnya sendiri sejak Tahap 11.
- Gambar di buku rancangan digambar sekali setiap kali pilihannya berganti, bukan setiap bingkai, supaya mode bangun tidak lebih berat di laptop.
- Bangunan tingkat 3 sempat tampil kosong di PR 10e, karena biaya tingkat berikutnya tetap dihitung. Sudah dibetulkan di PR itu juga.

## Pemeriksaan menyeluruh Tahap 10

Setiap layar dipotret di 1280 × 600, 1366 × 650, dan 1920 × 950, juga dengan teks 140% dan tim berempat. Yang dibetulkan:

- Kartu barang bisa tertinggal di layar kalau pandangan lepas dari meja tepat saat keadaan tim berubah. Kesalahan ini sudah ada sejak Tahap 5.
- Kartu barang menutupi keterangan senjata sendiri. Sekarang letaknya di atas keterangan itu, dan anomali tersisa ikonnya saja selama kartunya tampil.
- Peta cabang (tombol M) terpotong di laptop kecil, padahal tidak bisa digulir. Peta dan panel tim sekarang mengecil sampai muat.
- Chat dan isi layar bangunan saling menimpa. Chat sekarang punya latar, dan hanya tiga pesan terakhir yang tampil di sana.
- Petunjuk pemain baru tertutup buku rancangan, jadi dipindah ke kanan selama mode bangun.
- Tombol Keluar dari tim terpotong di lobi, dan isi tas terpotong saat hampir penuh.
- Sepuluh slot bekal menyentuh nama armor di layar selebar 1366 ke bawah.
- Gudang, Kebun, dan Kandang memakai cara yang sama dengan bangunan lain.
- Boneka jerami di Arena tidak lagi berdarah.
- Bekal yang dikembalikan teman ke rak tidak lagi memicu animasi memasak.
- Panel FPS menutupi tombol Tutup di layar bangunan. Sekarang panelnya punya baris sendiri di atas layar itu, dan hanya menampilkan angkanya.

## Karakter, tangan, dan lentera

- Ukurannya mengikuti tubuh orang dewasa: telapak selebar 8 cm, jari tengah 10 cm, sepatu 27 cm, dan mata setinggi 1,65 meter seperti kamera pemain. Bentuknya dibuat kode, tanpa model dari luar.
- Wajahnya sama untuk semua pemain. Pembedanya tetap warna di selempang dan tudung, nama, dan kostum (ASUMSI).
- Lenteranya berisi lilin, bukan minyak, supaya cocok dengan lilin di layar (ASUMSI).
- Buku ditahan dari bawah dengan ibu jari di halamannya. Senjata lain digenggam di gagangnya, dan anak panah lewat di atas kepalan.
- Pemain yang lebih jauh dari 9 meter memakai bentuk ringkas dengan kurang dari separuh segitiganya. Dari jarak itu bedanya tidak terlihat.
- Koin, cincin kolom, dan lampu gantung di Takhta Kosong tidak lagi menggambar bayangan. Penghematannya lebih besar daripada tambahan karakter: dungeon terberat turun dari 148.304 menjadi 142.497 segitiga. Markas yang penuh 1.500 potongan naik dari 267.866 menjadi 269.258.
- Saat jongkok, lutut dan pinggulnya menekuk. Sebelumnya seluruh badan dimampatkan.
- Kaki terangkat saat melangkah ke depan. Sebelumnya terbalik, tetapi tertutup jubah.

## Tahap 11

- "Pintu tertutup sebelum pintu habis" dibaca sebagai: pintu terkunci sampai **monster** di ruangan itu habis (ASUMSI).
- Monster dulu menembus pintu karena jalurnya diakhiri langsung ke letak pemain, walau pemainnya di balik pintu. Sekarang titik terakhir jalur hanya dipakai kalau tempatnya sama. Dalam simulasi, 25 sampai 40 persen monster menembus sebelum diperbaiki, dan tidak ada setelahnya.
- Senjata muncul di dungeon 1, 3, dan 5. Senjata yang dipegang dibawa ke dungeon berikutnya di ekspedisi yang sama, jadi keputusan "senjata tidak dibawa dari markas" tetap berlaku. Jeda dungeonnya ada di `PETA.jedaSenjata`.
- Pemain yang tidak memegang senjata di dungeon tanpa meja, misalnya setelah tersambung ulang, dipinjami senjata biasa (ASUMSI).
- Setiap meja berisi minimal satu senjata penyerang, karena senjatanya sekarang dipakai dua dungeon dan ruangannya wajib dibersihkan (ASUMSI).
- Pedagang di dungeon 2 dan 4 tidak menyediakan meja senjata, mengikuti jeda yang sama (ASUMSI).
- Monster yang tersisa mendatangi tim setelah 12 detik tanpa pengejaran, supaya ruangan terkunci tidak bisa buntu (ASUMSI).
- Duduk di kursi tidak memberi efek. Berdiri cukup dengan bergerak. Satu kursi hanya untuk satu pemain, dan bangku punya beberapa tempat.
- Pedagang sekarang memakai layarnya sendiri, menggantikan lembar daftar dari Tahap 10f. Harganya tidak berubah.
- Permukaan, tepi bulat, kilau, dan relief dihitung di shader dari satu tekstur yang dibentuk saat memuat, jadi tidak ada berkas yang harus diunduh. Jenis bahannya dibaca dari warna: cokelat berarti kayu, kelabu berarti batu, dan logam serta yang menyala ditandai di bagian keempat warnanya.
- Cahaya wilayah 1 dan 3 dinaikkan sedikit supaya rincian barunya terbaca. Kepekatan kabutnya turun 10 persen di wilayah 1 dan 6 persen di wilayah 3 (ASUMSI).
- Lapisan siluet cutscene tetap digambar kode, lalu disatukan di kartu grafis. Selama cerita tampil, dunia tidak digambar.
- Batas 150.000 segitiga tetap dipenuhi. Tepi balok yang membulat dihitung di shader, jadi muka rumah Kota Abu cukup memakai lebih sedikit ruas. Pintu hanya menggambar besi di sisi yang menghadap pemain, dan paku serta rantainya hilang di atas 14 meter.
- Kartu grafis perlu bekerja lebih berat di Ultra: 4 kali cara gambar lama, naik dari 2,5 kali. Yang belum lancar bisa turun ke Tinggi, atau memilih Permukaan "Kilau" saja.

## Tahap 12

- Yang sudah tersimpan sebelum tahap ini: markas, bahan, arsip, upgrade, wilayah, level, dan kostum, di server menurut kode tim. Yang ditambahkan: ekspedisi yang belum selesai, daftar tim di halaman awal, dan tanda kapan terakhir tersimpan.
- Ekspedisi diteruskan dari awal dungeon terakhir, bukan dari titik persisnya (ASUMSI). Letak dan nyawa setiap monster tidak ikut disimpan, supaya jatah tulis server gratis cukup.
- Menutup permainan sebelum kalah lalu mengulang dungeon dari awal masih mungkin (ASUMSI). Gangguan jaringan memang tidak pernah dihitung kalah, dan permainan tidak bisa membedakan keduanya. Kalau semua pemain benar-benar gugur, titik simpannya langsung dihapus, jadi semua bawaan tetap hilang.
- Selama ekspedisi lama belum dipilih nasibnya, markas belum bisa dipakai, supaya tim tidak menaikkan upgrade di tengah ekspedisi (ASUMSI).
- Mengakhiri ekspedisi lama sama dengan pulang dari dungeon terakhir yang selesai: bahan, XP, Jiwa, dan bekal masuk, sedangkan senjata, armor, dan kartu hilang.
- Hantu tidak bisa meneruskan ekspedisi sendirian. Ia menunggu teman yang masih hidup, atau teman baru.
- Teman baru boleh ikut saat ekspedisi diteruskan. Ia mulai dengan tangan kosong, dan mejanya diisi ulang kalau senjatanya tidak cukup.
- Level dan bawaan tersimpan menurut nama, seperti sebelumnya. Pemain yang mengganti nama dianggap orang baru.
- Data ekspedisi diperiksa terpisah di server. Kalau rusak, hanya ekspedisinya yang dibuang, dan markasnya tetap tersimpan.
- Bentuk simpanan naik ke 4 dan dikonversi sendiri. Setelah tahap ini terpasang, Worker versi lama tidak bisa membaca simpanan yang baru, jadi jangan memasang cabang sebelum Tahap 12 lagi.
- "Lupakan" hanya menghapus tim dari daftar di browser itu. Isinya tetap ada di server dan bisa dibuka dengan kodenya.

## Perbaikan cahaya, lengan, dan antarmuka

- Batangan bercahaya di dungeon berasal dari penghalus tepi. Di sisi benda yang terlihat menyamping, kartu grafis menghitung jarak di luar bendanya, sehingga jaraknya bisa negatif dan terangnya menjadi tak hingga. Efek pendar lalu menyebarkannya. Sekarang jaraknya diambil dari dalam benda (`centroid`), dan nilai yang rusak diganti gelap sebelum ditulis. Letaknya di `src/klien/dunia/shader-aman.ts`.
- Teks shader three.js diubah saat memuat. Kalau versi three.js diganti, `shader-aman.test.ts` memeriksa apakah perubahannya masih berlaku.
- Lengan sendiri dulu berakhir di siku, dan ujungnya terlihat di sudut pandang yang lebar. Sekarang ada lengan atas sampai bahu yang diam di badan. Sikunya selalu di bawah tangan, supaya ayunan senjata tidak memutar lengan ke atas (ASUMSI).
- Gagang di balik perisai sekarang dipegang tangan. Lentera juga kembali ke tangan setelah perisai dilepas; sebelumnya tidak muncul lagi.
- Panel Tab memakai dua kolom: perlengkapan sendiri dan isi tas di kiri, lalu teman, gabungan, kartu tim, anomali, dan ciri wilayah di kanan. Teman hanya diringkas, supaya empat pemain muat tanpa mengecilkan huruf (ASUMSI).
- Guna bekal ditulis di panel Tab, karena HUD hanya menampilkan ikonnya.
- Arsip menampilkan angka pada level sekarang dan setelah naik satu level.
- Garis putus-putus dihapus dari tas dan rak bekal, slot tas di lapak, bingkai peta cabang, dan kartu tim. Panel tas sekarang berbingkai sama dengan panel Dapur.

## Perbaikan sendatan saat bergerak

Pemilik merasakan sendatan yang sama di mutu tertinggi dan terendah, jadi penyebabnya bukan kartu grafis. Hasil ukurnya di 60 FPS:

| Yang bergerak | Bingkai tersendat, sebelum | Sesudah |
| --- | --- | --- |
| Pemain sendiri sebagai host, termasuk bermain sendirian | 58,5% | 0% |
| Pemain sendiri, bukan host | 15,4% | 0% |
| Teman yang terlihat | 45 sampai 48% | di bawah 1% |

- Langkah gerak dulu dijalankan pewaktu Web Worker setiap 16 milidetik, yang tidak seirama dengan layar. Kamera berhenti sebentar di ujung setiap langkah, lalu meloncat.
- Setiap potret host datang, langkah yang sedang ditampilkan dihitung ulang, sehingga kamera meloncat ke ujungnya 15 kali per detik.
- Potret sekarang diambil tepat setelah simulasi melangkah. Rata-ratanya tetap 15 kali per detik.
- Shader dan bentuk dulu baru disiapkan saat bendanya pertama kali terlihat. Shader yang sedang tidak dipakai juga dibuang lalu disusun lagi. Sekarang semuanya siap sebelum layar terbuka, dan shadernya dipertahankan sampai pilihan grafik diganti.
- Kisi jalan monster dibuat saat pindah tempat, bukan saat monster pertama bergerak. Langkah host terberat turun dari 43 menjadi 6 milidetik di mesin uji. Pencarian jalur dibatasi lima monster per langkah (ASUMSI).
- Monster yang datang bersamaan dibentuk satu per bingkai.
- `uji/gerak-halus.mjs` mengukur semuanya dan gagal kalau sendatannya kembali.

## Bantuan senjata saat solo

- Pemilik memilih membantu senjata lain saat solo, bukan menurunkan busur dan Mage. Angkanya di `BANTUAN_SOLO`, `src/data/senjata.ts`.
- Kabut bukan penyebab unggulnya senjata jarak jauh. Pemain buatan tidak menembak lebih jauh dari 13 meter, sedangkan kabut baru menutup total di 24 sampai 36 meter. Dengan jarak tembak dibatasi 8 meter, selisihnya tetap sama besar.
- Di ruangan dengan jatah monster dungeon, busur dan Mage dulu unggul 22% sampai 52%, dan pedang melewati 31% ruangan tanpa jatuh. Dengan bantuan solo, unggulnya −1% sampai 22% dan pedang 45%.
- Bantuan hanya berlaku di dalam ekspedisi dan saat satu pemain tersambung. Boneka dan duel di markas memakai angka biasa (ASUMSI).
- Bos diukur dengan pemain buatan solo berarmor biasa, tanpa bekal, kartu, dan level, empat kali untuk setiap senjata. Kemenangannya naik dari 20, 24, 0, 0, dan 0 menjadi 59, 47, 11, 19, dan 9 dari 76 di wilayah 1 sampai 5. Buku menang 56 dari 60, jauh di atas senjata lain, jadi ini perlu dilihat saat uji main.
- Sebagian pertarungan di wilayah 3 buntu sampai 5 menit dengan hampir semua jenis senjata. Penyebabnya dijelaskan di bagian berikutnya.

## Kebuntuan wilayah 3 dan penanda tempur

- Pertarungan yang buntu disebabkan Kelabang Bijih. Ia buta dan hanya menyembul kalau mendengar pemain, padahal selama terkubur tidak bisa dipukul. Kalau pemainnya berdiri diam, ia berputar di bawah kaki tanpa pernah muncul. Pemain sungguhan bisa memancingnya dengan berjalan, tetapi tidak ada yang memberi tahu itu.
- Sekarang kelabang yang sedang mencari akan menemukan pemain yang diam setelah 1,5 detik dalam jarak 3 meter. Aturan lamanya tetap: yang bergerak digigit, dan yang diam membuatnya menyembul kebingungan. Kalau pemainnya di celah yang tidak bisa dicapai, ia menyembul di tempatnya sendiri (ASUMSI).
- Di 57 simulasi solo wilayah 3 (19 senjata, tiga seed), yang buntu turun dari 6 menjadi 0. Jumlah jatuhnya hampir sama, 331 dan 335.
- Penunjuk arah serangan hanya muncul untuk serangan yang ada penyerangnya. Atap runtuh dan ledakan racun sudah punya tanda di lantai (ASUMSI).
- Denyut merah saat nyawa rendah mengikuti pengaturan Kilatan cahaya, dan tidak berdenyut kalau sistem operasi memakai mode gerakan dikurangi.
- Kabar "Tersisa 2 monster di ruangan ini" muncul sekali untuk setiap ruangan (ASUMSI). Angkanya memakai `PENJAGA_AKHIR.banyak`.

## Keterbacaan antarmuka

- Baris "Tidak ada" di kartu cabang tetap ditulis, karena isi cabang harus selalu terlihat. Barisnya diredupkan supaya perbedaan antar cabang cepat terbaca (ASUMSI).
- Layar kartu, cabang, dan hasil mengecil kalau isinya lebih tinggi dari jendela, sama seperti panel tim. Sebelumnya tombol di layar "Semua gugur" bisa terpotong.
- Petunjuk bergerak selesai setelah pemain berjalan 4 meter, dan petunjuk meja selesai setelah senjata diambil (ASUMSI). Petunjuk lain tetap memakai waktu, karena isinya penjelasan, bukan langkah.
- Tulisan senjata dan angka lilin diberi bayangan gelap lembut, bukan kotak, supaya layar dungeon tetap sepi.
- Panel Tab dan peta menyembunyikan bidak teman dan subtitle bunyi selama terbuka. Lilin nyawa tetap terlihat.

## Perbaikan dari permainan acak

- Bug dicari dengan membaca kode host dan menjalankan pemain buatan yang menekan tombol acak di markas, dungeon, dan arena bos, termasuk saat host berganti dan pemain keluar masuk. Sebelum diperbaiki, 2 dari 24 permainan buntu di wilayah 4 dan 5.
- Kebuntuan itu datang dari Anak Jelaga. Setelah berpindah sebagai asap, ia masih mengikuti jalur dari tempat lamanya sampai 0,4 detik, sehingga bisa berjalan menembus dinding dan tertinggal di luar ruangan. Pintunya lalu tidak pernah terbuka. Sekarang jalur lama dibuang setiap kali monster berpindah tanpa berjalan.
- Racun, kabut, dan efek lain berhenti selama tim memilih kartu dan cabang (ASUMSI). Sebelumnya pemain bisa mati di layar itu, padahal dungeonnya sudah selesai.
- Bekal yang melebihi batas 999 di gudang tidak dihitung saat disimpan. Sebelumnya server menolak seluruh simpanannya.
- Pohon dulu bisa berdiri terlalu dekat ke tembok, sehingga pemain yang menyelinap ke baliknya terjepit di wilayah 1, 2, dan 4. Sekarang pohon digeser sampai celahnya 0,75 meter. Dari 48.000 percobaan berlari ke balik pohon di dekat sudut, yang terjepit turun dari 21 menjadi 0.
- Versi permainan naik ke 16, karena letak pohonnya dihitung di setiap browser dan harus sama untuk seluruh tim.

## Monster yang bekerja sama dan kejadian ganjil

- Penyerang bersamaan dibatasi dua (ASUMSI). Dengan tiga penyerang, pemain buatan solo lebih sering kalah di wilayah 2 daripada sebelumnya.
- Diukur di 480 dungeon wilayah 1 dan 2 dengan pemain buatan, 24 seed untuk tiga senjata solo dan dua susunan tim. Solo menang 130 dari 288, sama seperti sebelumnya. Tim menang 73 dari 192, sebelumnya 75.
- Wilayah 3 dan 4 diukur di gabungan PR #33 dengan pemain buatan yang levelnya sesuai saran wilayah dan memakai armor. Dengan kerja sama monster, wilayah 3 menang 100 dari 325 dan wilayah 4 menang 100 dari 300. Tanpa kerja sama, 101 dari 325 dan 90 dari 300. Angkanya tidak diubah.
- Ruangan Alun-alun air mancur di wilayah 4 punya kolam bertembok rendah yang tertutup. Pemain bisa menyelip lewat celah sudutnya, sedangkan monster tidak bisa masuk dan hanya berdiri di luar. Dua sisi kolamnya sekarang terbuka. Simulasi yang tidak selesai turun dari 15 dari 325 menjadi 0 dari 300.
- Dua dari 480 simulasi tidak selesai, sebelumnya satu. Di keduanya pemain buatannya berhenti berjalan, sedangkan monsternya masih berpatroli seperti biasa.
- Kejadian ganjil dipilih host dengan angka acak sendiri, jadi letak dan gerak monster tidak bergeser. `teror.test.ts` membandingkan keduanya.
- Kejadian ganjil tidak pernah meniru bunyi monster (ASUMSI). Pemain diminta mengandalkan telinganya, jadi bunyi monster harus selalu jujur.
- Sosok memakai bentuk pemain yang dihitamkan, tanpa nama dan tanpa cahaya. Kabut di belakangnya dibuat sedikit lebih terang, karena tanpa itu siluetnya hampir tidak terlihat.
- Api meredup dengan 2,2 kedipan per detik, di bawah batas aman tiga. Kalau Kilatan cahaya dimatikan, apinya hanya meredup pelan dan lentera tidak gemetar.
- Selama Ruang Persenjataan belum dibuka, tidak ada kejadian ganjil, karena dungeonnya masih tertidur.

## Peningkatan grafik

- Mengganti mutu punya dua kerusakan. Shader yang dibuang sendiri tetap diingat three.js, jadi benda hilang saat mutu lamanya dipilih lagi di tempat lain. Tekstur juga tidak dipasang ulang saat kembali ke mutu sebelumnya, jadi lantai Tinggi menjadi gelap. Sekarang shader tidak pernah dibuang, dan teksturnya terpasang di semua mutu. `uji/ruangan.mjs` memeriksa keduanya.
- Garis segitiga di lantai dan balok berasal dari beda terang per segitiga. Sekarang satu sisi balok sewarna, dan benda bulat berubah halus antar titik.
- Bayangan di kaki tembok disimpan di warna titik, jadi tidak menambah biaya gambar dan ada juga di mutu Rendah.
- Mutu Sedang sekarang bertekstur. Teksturnya satu cuplikan tanpa penajam miring, dan letaknya dihitung saat bentuknya dibuat. Lampunya turun dari 9 menjadi 8 untuk menutup biayanya (ASUMSI bahwa satu lampu terjauh tidak terasa hilang). Yang memakai mutu Khusus dengan 9 lampu mendapat 8.
- Bayangan bulan di mutu Sedang dibaca sekali, bukan lima kali. Tepinya sedikit lebih tegas, dan waktu gambarnya turun dari sekitar 98% menjadi 87% dari patokan (nilai tengah sembilan pengukuran di mesin tanpa GPU, rentang 76 sampai 96%). Berlaku juga untuk pilihan Bayangan bulan Rendah di mutu Khusus.
- Tekstur benda di tangan tetap mulai dari Permukaan Kilau, karena butuh empat cuplikan di setiap titik gambar.
- Cahaya banyak api di kabut dibatasi, karena markas di mutu Tinggi tertutup tirai jingga. Tepi layar menggelap 26% di Tinggi dan Ultra (ASUMSI).
- Cahaya tepi monster sama di semua mutu, supaya tidak ada mutu yang memudahkan melihat monster.
- Batas potongan markas tidak diubah. Markas penuh terukur 270.635 segitiga, masih di bawah batas uji 280 ribu.
- Perbandingan biaya Tinggi untuk pemilihan mutu otomatis naik dari 2,6 menjadi 3,4 sesuai hasil ukur, jadi Tinggi dipilih otomatis di lebih sedikit komputer.

## Pemeriksaan otomatis di GitHub

- `.github/workflows/pemeriksaan.yml` berjalan di setiap pull request: `periksa`, `uji`, `bangun`, lalu lima uji browser. Tidak ada pemasangan ke Cloudflare dan tidak ada rahasia.
- Uji browser yang ikut: `kode-tim`, `sambung-ulang`, `armor`, `ruangan`, dan `rilis`. Masing-masing lolos 22 kali dari 22 kali jalan di mesin GitHub.
- Sebelas uji lain tidak ikut. Semuanya lolos di mesin pengembangan, tetapi gagal di mesin GitHub yang menggambar jauh lebih lambat; kelambatan itu dugaan penyebabnya (ASUMSI). `empat-tab`, `markas`, `ekspedisi`, dan `menu` kadang gagal; `tempur`, `risiko`, `tamat`, `bangunan`, `simpanan`, `gerak-halus`, dan `performa` gagal di percobaan pertama. Semuanya tetap dijalankan dengan `npm run uji:browser` sebelum commit.
- Uji browser baru perlu ditambahkan ke daftar di workflow kalau sudah terbukti stabil di sana.
- Setiap uji browser memakai mesin sendiri. Kalau gagal, screenshot-nya disimpan 7 hari sebagai artifact.
- `npm run seimbang` tidak ikut dijalankan, karena itu alat ukur untuk penyetelan, bukan syarat commit (ASUMSI).

## PR gabungan

- PR #27, #30, #31, #32, #34, dan #35 digabung di satu cabang, supaya versi yang diuji sama dengan yang masuk ke `main`.
- Uji main, termasuk empat orang di jaringan berbeda selama 15 menit, dilewati atas keputusan pemilik pada 30 Desember 2026 dan bukan lagi syarat penggabungan. Hasilnya tetap UNKNOWN.
- Nomor versi permainan naik dari 15 ke 16. Tahap 12 sampai 12h semuanya memakai 15, padahal aturan simulasi dan kejadian yang dikirim host berubah, jadi pemain dengan halaman lama tidak ditolak.

## Halaman rilis itch.io

- Tombol Salin kode tim gagal di dalam bingkai yang asalnya berbeda dan tidak memberi izin `clipboard-write`. Menurut [laporan pengguna](https://itch.io/t/5031767/please-grant-clipboard-write-permission-to-iframe-of-web-games), bingkai itch.io seperti itu. Sekarang `execCommand('copy')` dicoba sesudahnya. `uji/rilis.mjs` memakai dua asal yang berbeda supaya kegagalan ini tertangkap.
- Daftar izin bingkai di uji itu adalah perkiraan (ASUMSI), karena itch.io tidak mendokumentasikannya.
- Permainan dibuka memenuhi layar, bukan ditanam di halaman (ASUMSI bahwa ini paling nyaman di laptop).
- Gambar halaman tidak disimpan di repo, karena bisa dibuat ulang dengan `uji/itch/gambar-halaman.mjs`.

## Layar membeku saat masuk markas dan dungeon

- Penyebabnya tiga: seluruh isi ruangan dibentuk dalam satu langkah (0,6 sampai 1,8 detik di mesin uji), semua bentuk dikirim ke kartu grafis dalam satu bingkai, dan dunia lama tetap digambar di balik layar gelap. Selama itu pesan dari teman tidak terbaca.
- Sekarang ruangan dibentuk sedikit demi sedikit dengan giliran 8 milidetik, dikirim 24 benda per bingkai (keduanya ASUMSI), dan dunia lama tidak digambar. Urutan angka acaknya tidak berubah, jadi bentuk ruangannya sama persis dengan sebelumnya.
- Empat tab di mesin tanpa kartu grafis: jeda terlama masuk dungeon turun dari 4,4 menjadi 0,3 detik, dan masuk markas dari 6,0 menjadi 2,7 detik. Sisa di markas berasal dari cerita pembukaan yang digambar tanpa kartu grafis. Angka di laptop belum diukur.
- `VERSI_PERMAINAN` tetap 16, karena aturan simulasi, pesan, dan bentuk dungeon tidak berubah.
- `uji/masuk-tempat.mjs` memeriksa lama setiap langkah, tujuan yang berganti di tengah jalan, dan keluar saat ruangan masih dibangun. Uji ini belum ikut di GitHub sampai terbukti stabil di sana.
