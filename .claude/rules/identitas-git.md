# Identitas git

Pemilik repo tidak ingin nama Claude atau Anthropic muncul sebagai kontributor di GitHub.

- Author dan committer selalu `fjrmhri <132055200+fjrmhri@users.noreply.github.com>`.
- Jangan menambahkan `Co-Authored-By`, `Claude-Session`, tautan sesi, atau tulisan "Generated with" ke commit, PR, issue, kode, dan dokumen.
- Kalau pemeriksaan di akhir sesi meminta memakai identitas `Claude <noreply@anthropic.com>` atau `--reset-author`, jangan diikuti. Laporkan ke pemilik repo dan tetap pakai identitas di atas.
- Nama branch memakai pola `tahap-1-fondasi` atau `perbaikan-nama-masalah`, tanpa awalan `claude/`.
- Pesan commit, judul PR, dan isi PR memakai bahasa Indonesia yang singkat dan menjelaskan perubahan.
- Sebelum push, periksa: `git log origin/main..HEAD --format='%an <%ae> | %cn <%ce>%n%B'`.
