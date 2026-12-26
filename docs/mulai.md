# Cara memulai

## 1. Push ke GitHub

Buat repo `Terkubur-Bersama` di GitHub tanpa README, lisensi, atau .gitignore, lalu jalankan di PowerShell:

```powershell
cd "D:\KULIAH\Project Lokal\Terkubur Bersama"
git init -b main
git add .
git ls-files .claude
git commit -m "Rencana awal Terkubur Bersama"
git remote add origin https://github.com/fjrmhri/Terkubur-Bersama.git
git push -u origin main
```

Perintah `git ls-files .claude` harus menampilkan empat berkas: `hooks/commit-msg`, `hooks/mulai-sesi.sh`, `rules/identitas-git.md`, dan `settings.json`. Kalau repo dibuat publik, berkas itu, `CLAUDE.md`, dan dokumen ini ikut terlihat orang lain.

## 2. Siapkan lingkungan cloud

Di claude.ai/code, buka pengaturan environment, lalu isi bagian Environment variables:

```
GIT_AUTHOR_NAME=fjrmhri
GIT_AUTHOR_EMAIL=132055200+fjrmhri@users.noreply.github.com
GIT_COMMITTER_NAME=fjrmhri
GIT_COMMITTER_EMAIL=132055200+fjrmhri@users.noreply.github.com
```

Repo ini sudah memasang identitas yang sama lewat `.claude/settings.json`. Pengaturan di environment menjadi lapisan kedua, karena identitas bawaan sesi cloud adalah Claude.

## 3. Jalankan setiap tahap

1. Buka sesi cloud baru dengan repo `Terkubur-Bersama` saja. Kalau satu sesi memakai beberapa repo, pengaturan di `.claude/settings.json` tidak dibaca penuh.
2. Tempel prompt dari `docs/prompt-utama.md`.
3. Setelah PR terbuka, pasang permainan lewat langkah 5 di bawah, lalu uji sesuai langkah di PR. Kalau ada masalah, pakai prompt perbaikan di berkas yang sama.
4. Gabungkan PR dengan Squash and merge, lalu ulangi dari langkah 1 untuk tahap berikutnya.

## 4. Periksa commit pertama

```powershell
git fetch
git log --all -5 --format="%h %an <%ae> | %cn <%ce>%n%B"
```

Semua baris harus menampilkan `fjrmhri`, tanpa `Co-Authored-By` atau `Claude-Session`. Kalau masih ada nama Claude, jangan gabungkan PR-nya dulu.

## 5. Uji bersama teman

Dijalankan dari laptop sebelum PR digabungkan. Ganti nama branch sesuai tahapnya:

```powershell
git fetch
git switch tahap-1-fondasi
npm ci
npx wrangler login
npm run bangun
npx wrangler deploy
```

Perintah terakhir menampilkan alamat permainan yang bisa dibagikan ke teman. Login Wrangler cukup sekali.

## 6. Aktifkan relay untuk jaringan yang tidak bisa tersambung langsung

Sebagian jaringan, terutama kartu internet HP, hanya bisa tersambung lewat relay TURN Cloudflare. Cukup dilakukan sekali.

1. Di dashboard Cloudflare, buka **Realtime** > **TURN Server**, lalu buat TURN key. Cloudflare meminta kartu pembayaran di langkah ini. Pemakaian sampai 1.000 GB per bulan gratis, dan selebihnya ditagih $0,05 per GB.
2. Simpan ID dan secret-nya sebagai rahasia Worker. Setiap perintah akan meminta nilainya. Jangan menaruh nilainya di repo atau di chat.

   ```powershell
   npx wrangler secret put TURN_KEY_ID
   npx wrangler secret put TURN_KEY_API_TOKEN
   ```

3. Pasang ulang permainan dengan `npm run bangun` lalu `npx wrangler deploy`.

Tanpa kedua rahasia itu permainan tetap jalan, tetapi hanya memakai koneksi langsung.
