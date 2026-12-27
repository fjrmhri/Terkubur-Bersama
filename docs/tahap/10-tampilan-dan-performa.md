# Tahap 10: tampilan, senjata, dan performa

Tujuan: laptop biasa bermain stabil 60 FPS, komputer kuat mendapat grafik yang jauh lebih bagus, dan antarmuka markas terasa seperti benda sungguhan.

Asalnya dari sebelas masukan pemilik setelah uji main 27 Desember 2026. Baca di `docs/desain.md`: Tampilan antarmuka; Visual, audio, dan batas 21+; Musik dan efek suara.

## Yang ditemukan

Angka di bagian ini diukur di cloud tanpa kartu grafis, jadi hanya sah untuk perbandingan. FPS laptop tetap UNKNOWN sampai panel FPS di Tahap 10a dipakai.

| No | Masukan | Temuan | Dikerjakan di |
| --- | --- | --- | --- |
| 1 | Peringatan usia menutupi kolom nama | Kelas CSS `peringatan` juga dipakai peringatan bos yang melayang di tengah layar. Sudah diperbaiki di PR Tahap 9, dan uji browser sekarang memeriksa tumpang tindih | Selesai |
| 2 | Bunyinya seperti hujan | Api unggun berisi 26 letupan per detik, dan 67% energinya di atas 1.500 Hz. Letupan serapat dan setinggi itu mirip tetesan hujan (ASUMSI bahwa ini bunyi yang dimaksud). Angin di layar judul juga mendesis terus: 57% energinya di atas 600 Hz | 10a |
| 3 | "Terdengar monster sampai … meter" terlalu panjang | Teksnya pecah menjadi dua baris saat pemain bicara, sehingga tombol di bawahnya bergeser | 10a |
| 4 | Ingin melihat FPS | Belum ada | 10a |
| 5 | Senjata dan efeknya kurang bagus | Benar. Senjata Tanda Api tidak punya api sama sekali; tanda hanya mengubah bunyi dan warna ikon | 10c |
| 6 | Grafik dunia | Semua permukaan polos, tanpa pendaran, tanpa sudut gelap, dan langitnya satu warna | 10d |
| 7 | Grafik bisa diatur, kunci FPS, dan 60 FPS di laptop | Hambatannya kartu grafis, bukan JavaScript: skrip hanya 1,2 sampai 2,2 ms per bingkai | 10b |
| 8 | UI markas | Semua bangunan memakai satu bentuk lembar yang sama. Di layar 1366 × 768, Meja Peta terpotong dan harus digulir | 10e, 10f |
| 9 | Senjata melayang | Rebah di meja, sehingga sulit dibedakan dari jauh | 10c |
| 10 | Pengaturan dan menu jeda | Di layar 1366 × 768 ketiga tombol menu jeda nyaris seluruhnya berada di bawah tepi layar, karena isi menunya setinggi 847 piksel | 10a |
| 11 | Penjelasan tombol dua kali | Benar, di menu jeda dan di Pengaturan | 10a |

### Yang memberatkan gambar

Ruang tempur Kota Abu, 960 × 540:

| Keadaan | Waktu | Hemat |
| --- | --- | --- |
| Sekarang: MSAA 4x, 12 lampu, bayangan bulan | 77 ms | |
| Tanpa MSAA | 61 ms | 21% |
| Tanpa bayangan bulan | 62 ms | 20% |
| Tanpa lapisan tembus pandang (kabut rendah) | 64 ms | 17% |
| 5 lampu, bukan 12 | 66 ms | 14% |
| 5 lampu, tanpa bayangan, tanpa MSAA | 36 ms | 53% |

Dari 30 sampai 40 FPS ke 60 FPS dibutuhkan penghematan 33% sampai 50%. Jadi target 60 FPS masuk akal tanpa mengubah gaya gambar (ASUMSI, karena perbandingan di kartu grafis asli bisa berbeda).

### Contoh grafik tinggi

Contoh kasar sudah dicoba di atas renderer yang sekarang: pendaran, sudut gelap, cahaya api yang menyebar di kabut, gradasi warna, permukaan bertekstur, dan api di ujung Tongkat Bara. Hasil belajarnya:

- Biayanya 175 ms dibanding 79 ms, jadi hanya untuk pilihan Tinggi ke atas.
- Yang termahal adalah tekstur dari rumus di shader dan penampung warna HDR, sekitar 71 ms. Pendaran hanya 16 ms dan sudut gelap 9 ms. Karena itu tekstur dipanggang sekali saat memuat, bukan dihitung setiap titik.
- Sebaran cahaya dari lentera sendiri merusak pandangan, karena sumbernya terlalu dekat dengan mata. Sebaran hanya dipakai untuk api di dunia.

## Keputusan teknologi

Semua paket di `CLAUDE.md` sudah versi terbaru per 27 Desember 2026, jadi tidak ada yang perlu dinaikkan.

| Pilihan | Kelebihan | Kekurangan |
| --- | --- | --- |
| **A. Tetap `WebGLRenderer`, efek ditulis sendiri** | Matang dan paling ringan di mode Rendah. Sudah terbukti bisa di contoh | Sudut gelap harus ditulis sendiri, karena three.js r188 menghapus versi bawaannya |
| B. Pindah ke `WebGPURenderer` | Semua efek modern tersedia. Permainan ini langsung jalan di mode WebGL 2 bawaannya setelah beberapa baris diubah | Manual resminya masih menyebutnya eksperimental. 8% lebih lambat dan unduhan bertambah 91 kB. Mode WebGPU aslinya tidak bisa diuji di cloud |
| C. Dua renderer sekaligus | Masing-masing dipakai di kelebihannya | Setiap efek dikerjakan dan diuji dua kali |

**Dipilih A.** B ditinjau lagi kalau manual three.js sudah tidak menyebutnya eksperimental. Efek ditaruh di satu berkas supaya nanti mudah dipindah.

## Bagian pengerjaan

Setiap bagian satu branch dan satu PR. Urutannya penting: 10b menentukan jatah biaya untuk 10c dan 10d.

### 10a. Perbaikan cepat dan menu

1. **Bunyi latar.** Api unggun ditulis ulang: gemuruh rendah yang bergelombang, desis pelan, dan letupan jarang dengan keras yang berbeda-beda. Angin judul dibuat lebih rendah dan berembus.
2. **Telinga di lobi.** Menjadi angka besar "24 m" dengan keterangan kecil "terdengar monster". Lebarnya tetap, jadi tidak ada yang bergeser.
3. **Menu jeda.** Kolom di tengah layar: Lanjutkan, Pengaturan, Keluar dari tim. Di bawahnya cara bicara dan daftar teman yang bisa dibisukan. Daftar tombol dihapus dari sini.
4. **Pengaturan bertab.** Grafik, Suara, Kenyamanan, dan Tombol. Setiap tab muat di 1366 × 768 tanpa digulir.
5. **Daftar tombol diringkas.** Dikelompokkan menjadi Gerak, Tempur, Tim, dan Markas. Contohnya "Menahan serangan atau membidik" menjadi "Tahan / bidik", dan W A S D menjadi satu baris.
6. **Panel FPS.** Bisa dinyalakan di tab Grafik. Isinya FPS, waktu per bingkai, FPS terendah 1%, resolusi, dan nama kartu grafis. Kalau browser mendukung, waktu kartu grafis ikut ditampilkan.

### 10b. Pilihan grafik dan kunci FPS

Tampilan sekarang menjadi patokan. Rendah harus tetap terlihat seperti sekarang, hanya lebih ringan.

| Unsur | Rendah | Sedang | Tinggi | Ultra |
| --- | --- | --- | --- | --- |
| Resolusi | 80%, dibesarkan browser | 100% | 100% | Sampai 2 kali untuk layar rapat |
| Penghalus tepi | Mati | Ringan | MSAA 4x | MSAA 4x |
| Lampu | 5 | 8 | 12 | 12 |
| Bayangan bulan | Bulatan gelap di kaki | 1024 | 1536 | 2048, setiap bingkai |
| Bayangan api | Tidak | Tidak | 1 terdekat | 2 terdekat |
| Kabut rendah | 1 lapis | 2 lapis | Semua | Semua |
| Permukaan | Polos | Polos | Bertekstur | Bertekstur dan berelief |
| Pendaran, sudut gelap, cahaya di kabut, gradasi warna | Tidak | Tidak | Ya | Ya, lebih halus |
| Percikan | 120 | 260 | 600 | 1.200 |

- **Otomatis di awal.** Pertama kali dibuka, permainan mengukur kartu grafis dua detik di layar judul lalu memilih sendiri. Pemain tetap bisa mengubah setiap unsur.
- **Berlaku langsung** tanpa memuat ulang halaman. Karena itu MSAA dipindah dari kanvas ke penampung gambar.
- **Kunci FPS**: Ikut layar, 30, 60, 90, 120, dan 144. Browser tidak bisa melebihi kecepatan layar. Pilihan yang bukan pembagi kecepatan layar diberi tanda "kurang mulus", misalnya 60 di layar 144 Hz.
- **Ketajaman otomatis** mengejar angka kunci FPS, bukan selalu 60.
- **Hemat daya.** Layar judul, menu, dan tab yang tertutup layar bangunan digambar 30 FPS, supaya laptop tidak cepat panas.
- Semua angka berada di `src/data/tampilan.ts`.

### 10c. Senjata

**Melayang.** Senjata dan armor berdiri tegak sekitar 40 cm di atas meja, naik turun pelan, dan berputar. Yang sedang dilihat berhenti berputar, mendekat, dan menghadap pemain. Tiang cahayanya mengikuti rarity. Mejanya tetap satu dan tetap dipakai bersama.

**Tanda terlihat di senjata, serangan, dan benturan:**

| Tanda | Di senjata | Saat menyerang | Saat mengenai |
| --- | --- | --- | --- |
| Api | Lidah api dan bara, menerangi sekitar | Jejak api | Letupan bara, hangus di lantai |
| Es | Embun turun dan kristal tumbuh | Jejak beku | Serpihan es pecah |
| Darah | Urat berdenyut dan menetes | Lengkungan merah | Cipratan searah tebasan |
| Cahaya | Butir emas dan lingkar cahaya | Garis terang | Kilat lembut dan sinar |
| Gema | Riak ungu yang bergetar | Gelombang berlapis | Cincin merambat di lantai |
| Bayangan | Asap hitam yang mengisap cahaya | Bayangan ganda yang tertinggal | Gumpalan asap |

**Gerakan menurut jenis:** pita jejak untuk pedang dan palu, tali bergetar dan panah berpendar untuk busur, bola berinti dan berekor untuk Mage, lambang berputar untuk Scholar, halaman beterbangan untuk buku, serta riak bunyi untuk bell tree.

**Rasa pukulan:** senjata tertinggal saat kamera berputar, lentera berayun, hentakan singkat saat mengenai, dan kamera menunduk saat mendarat. Hanya tampilan; damage, jeda, dan jangkauan tidak berubah. Kilatan dan guncangan tetap mengikuti pengaturan kenyamanan.

### 10d. Dunia dan cahaya

1. **Permukaan.** Lima tekstur kecil dibentuk kode saat memuat: tanah, batu, kayu, kain, dan logam. Tidak menambah unduhan.
2. **Langit.** Bulan, awan bergerak, dan siluet jauh yang berbeda di setiap wilayah.
3. **Gerakan.** Rumput dan dahan tertiup angin, kain berkibar, api hidup, serta debu yang terlihat di sekitar cahaya.
4. **Jejak.** Bercak darah, lumut, retakan, dan hangus di lantai serta dinding.
5. **Isi ruangan.** Tiga sampai lima perabot baru untuk setiap wilayah, dan genangan yang memantul di Biara Tenggelam.
6. **Monster.** Mata berpendar dalam gelap, napas berembun di Tambang Beku, dan bahan yang berbeda untuk kulit, tulang, dan logam.
7. **Kamera.** Gradasi warna per wilayah. Butir film halus bisa dimatikan.

Bentuk tetap dibuat dengan kode. Model CC0 dari luar hanya dipakai kalau ada yang tidak bisa dibuat bagus, lalu dicatat di `docs/kredit-aset.md`.

### 10e. Meja Peta dan Arsip

Dasarnya satu cara yang dipakai semua bangunan: menekan E membuat kamera bergerak 0,6 detik ke benda aslinya, lalu tulisannya muncul di atas benda itu. E atau Esc mengembalikan kamera. Kalau sistem memakai mode gerakan dikurangi, layarnya langsung terbuka.

- **Meja Peta.** Kamera naik lalu menunduk ke atas meja. Di atasnya terbentang satu peta kulit bergambar kelima wilayah. Wilayah terkunci masih berupa sketsa pudar. Setiap pemain punya bidak berwarna yang maju saat ia siap. Bekal berada di tas kulit di sisi kanan, dan Berangkat adalah cap lilin yang ditekan.
- **Arsip.** Kamera mendekat ke buku di mimbar yang memang sudah ada. Halamannya dibalik sungguhan. Pita pembatas untuk Senjata, Armor, dan Kostum. Halaman kiri berisi daftar bersiluet, dan halaman kanan berisi senjata tiga dimensi yang berputar, histori, serta cap untuk upgrade.

### 10f. Buku rancangan, Dapur, dan bangunan lain

- **Mode bangun.** Tangan kiri memegang buku rancangan sebagai ganti lentera. Setiap halaman satu golongan dengan gambar potongannya, biaya, dan stok. Tombolnya tetap sama, dan kursor tetap terkunci.
- **Dapur: Kuali Bersama.** Kartu resep tergantung di tali di atas kuali. Memilih resep membuat bahannya jatuh satu per satu, warna kuah berubah, uap naik, dan hasilnya diangkat dengan sendok. Makan bersama menaruh satu mangkuk untuk setiap pemain, dan mangkuknya terisi saat tim kenyang. Biaya dan efeknya tidak berubah.
- **Meja Alkimia, Bengkel, dan Altar Jiwa** memakai cara yang sama: botol yang terisi, perkakas di papan, dan lilin jiwa yang menyala menurut tingkatnya.

## Yang tidak berubah

- Semua keputusan terkunci di `CLAUDE.md`, angka tempur, dan aturan jaringan. Pilihan grafik hanya berlaku di komputer masing-masing.
- Rendah tidak boleh memberi keuntungan: jarak kabut, letak monster, dan tanda bahaya sama di semua pilihan.

## Perubahan desain yang perlu ditulis

`docs/desain.md` diperbarui di PR masing-masing: baris Meja senjata, Meja Peta, dan Arsip di Layar utama; Pengaturan kenyamanan; serta target performa per pilihan grafik.

## Risiko

| Risiko | Penanganan |
| --- | --- |
| 60 FPS tidak tercapai di laptop pemilik | Panel FPS dikerjakan paling awal, supaya angka laptop dipakai untuk menyetel 10b |
| Efek tanda menutupi monster | Batas terang dan ukuran di data, lalu diperiksa lewat foto dalam gelap |
| Grafik tinggi terlalu terang sehingga tidak seram | Terang rata-rata foto setiap wilayah dibandingkan dengan sekarang |
| Animasi UI memperlambat pemain | Paling lama 0,6 detik dan bisa dipotong dengan E |
| Shader dikompilasi ulang di tengah permainan | Jumlah lampu tetap; perubahan pilihan grafik dikerjakan di balik layar gelap |

## Selesai jika

- [x] Api unggun paling banyak 6 letupan per detik, dan paling sedikit 50% energinya di bawah 600 Hz.
  Bukti: `src/klien/suara/bunyi.test.ts`. Apakah masih terdengar seperti hujan hanya bisa dinilai telinga pemilik.
- [x] Menu jeda dan setiap tab Pengaturan tampil utuh di 1366 × 768, dan penjelasan tombol hanya ada di satu tempat.
  Bukti: `uji/menu.mjs`, di jendela 1366 × 650 yang tersisa setelah bilah browser.
- [x] Panel FPS menampilkan angka yang sama dengan pengukur browser, dengan selisih paling besar 2 FPS.
  Bukti: `uji/menu.mjs`. Waktu kartu grafis hanya tampil kalau browser mengizinkannya, dan belum terlihat di cloud.
- [x] Rendah paling sedikit 45% lebih cepat daripada sekarang di `uji/performa.mjs`.
  Bukti: 70% lebih cepat di Kota Abu, dan `uji/performa.mjs` gagal kalau turun di bawah 45%.
- [ ] Rendah stabil 60 FPS di laptop pemilik: FPS terendah 1% di atas 50 selama satu dungeon.
- [x] Pilihan grafik dan kunci FPS berlaku tanpa memuat ulang.
  Bukti: `uji/menu.mjs` dan `src/klien/irama-bingkai.test.ts`.
- [x] Keenam tanda bisa dibedakan dari foto senjata tanpa membaca tulisannya.
  Bukti: foto keenam tanda di tangan, saat ditebaskan, dan saat mengenai, di mutu Tinggi dan Rendah. `src/klien/dunia/pendar.test.ts` memeriksa bahwa semuanya memancar dan habis dalam dua detik.
- [x] Setiap wilayah punya langit atau atap, perabot, noda, dan gradasi warnanya sendiri, dan tetap di bawah 150.000 segitiga per bingkai.
  Bukti: foto kelima wilayah di mutu Tinggi dan Rendah, `uji/performa.mjs`, dan `src/klien/dunia/perabot-tambahan.test.ts`.
- [x] Meja Peta dan Dapur tampil utuh di 1366 × 768.
  Bukti: `uji/bangunan.mjs`, di jendela 1366 × 650, untuk Meja Peta, Arsip, Dapur, Meja Alkimia, Bengkel, Altar Jiwa, dan buku rancangan.
- [x] Semua tes dan uji browser lolos, dan ZIP rilis tetap di bawah 5 MB.
  Bukti: 431 tes, 13 uji browser, dan ZIP rilis 2,22 MB.

## Sumber

- [Manual WebGPURenderer three.js](https://github.com/mrdoob/three.js/blob/dev/manual/pages/webgpurenderer.html): masih eksperimental, dan `WebGLRenderer` tetap disarankan untuk aplikasi WebGL 2 murni.
- [Panduan migrasi three.js 187 ke 188](https://github.com/mrdoob/three.js/wiki/Migration-Guide): `GTAOPass`, `SSAOPass`, dan `TAARenderPass` dihapus dari jalur WebGL.
- [Praktik terbaik WebGL di MDN](https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices): menggambar lebih kecil lalu membesarkannya.
- [Pengukur waktu kartu grafis di MDN](https://developer.mozilla.org/docs/Web/API/EXT_disjoint_timer_query).
- [Penghemat daya Chrome](https://developer.chrome.com/blog/memory-and-energy-saver-mode): FPS bisa turun saat laptop memakai baterai.
- [Cara Lethal Company membentuk grafiknya](https://80.lv/articles/how-to-achieve-lethal-company-s-graphics-with-unity-hdrp): resolusi rendah, kabut bercahaya, dan pendaran.
- [Bunyi api dari Cornell](https://research.cs.cornell.edu/Sound/fire/FireSound2011.pdf): gemuruh rendah sebagai dasar, dengan lapisan nada tinggi di atasnya.
- [Antarmuka di dalam dunia Dead Space](https://gamedeveloper.com/design/video-designing-i-dead-space-i-s-immersive-user-interface) dan [batasannya](https://indieklem.substack.com/p/19-the-diegetic-dilemma-benefits).
- [Tiang cahaya untuk benda langka](https://oldschool.runescape.wiki/w/Loot_beam).
