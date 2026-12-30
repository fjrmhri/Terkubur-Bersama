import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

/** Merangkum hasil ukur ke `docs/keseimbangan.md`, dan gagal kalau ada senjata yang terlalu unggul. */
const FOLDER = 'dist/seimbang';
const BATAS_UNGGUL = 0.2;
const semua = readdirSync(FOLDER).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(readFileSync(`${FOLDER}/${f}`, 'utf8')));

const rata = (n) => n.reduce((a, b) => a + b, 0) / n.length;
const persen = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n * 100).toFixed(1).replace('.', ',')}%`;
const angka = (n) => n.toFixed(1).replace('.', ',');

/**
 * Kecepatan membersihkan ruangan dibanding pembanding pada wilayah, regu, dan seed yang sama.
 * Pembandingnya tim `-`, atau rata-rata semua yang diuji kalau tidak ada.
 */
function ukur(kelompok) {
  const catatan = semua.filter((c) => c.kelompok === kelompok || (kelompok === 'gabungan' && c.kelompok === 'tanda' && c.nama === '-'));
  const soal = Map.groupBy(catatan, (c) => `${c.wilayah}-${c.regu}-${c.seed}`);
  const nilai = new Map();
  for (const isi of soal.values()) {
    const polos = isi.find((c) => c.nama === '-');
    const dasar = polos ? Math.log(polos.lama) : rata(isi.map((c) => Math.log(c.lama)));
    for (const c of isi) {
      const v = nilai.get(c.nama) ?? { nama: c.nama, laju: [], jatuh: [], luka: [], bagian: [] };
      v.laju.push(dasar - Math.log(c.lama));
      v.jatuh.push(c.jatuh);
      v.luka.push(c.luka);
      v.bagian.push(c.damage.at(-1) / Math.max(1, c.damage.reduce((a, b) => a + b, 0)));
      nilai.set(c.nama, v);
    }
  }
  return [...nilai.values()]
    .map((v) => {
      const m = rata(v.laju);
      const galat = Math.sqrt(rata(v.laju.map((x) => (x - m) ** 2)) / Math.max(1, v.laju.length - 1));
      return { nama: v.nama, unggul: Math.exp(m) - 1, galat, jatuh: rata(v.jatuh), luka: rata(v.luka), bagian: rata(v.bagian) };
    })
    .sort((a, b) => b.unggul - a.unggul);
}

const tabel = (judul, baris, kolom) => [
  `| ${judul} | Kecepatan | Galat | Jatuh | Nyawa hilang |${kolom ? ' Bagian damage |' : ''}`,
  `| --- | --- | --- | --- | --- |${kolom ? ' --- |' : ''}`,
  ...baris.map((b) => `| ${b.nama === '-' ? 'Tanpa' : b.nama} | ${persen(b.unggul)} | ±${angka(b.galat * 100)} | ${angka(b.jatuh)} | ${b.luka.toFixed(0)} |${kolom ? ` ${(b.bagian * 100).toFixed(0)}% |` : ''}`),
].join('\n');

const senjata = ukur('senjata');
const mentok = semua.filter((c) => c.lama >= 300).length;
const isi = `# Hasil simulasi keseimbangan

Berkas ini ditulis oleh \`npm run seimbang\`. Jangan disunting dengan tangan.

* ${semua.length} pertarungan dimainkan pemain buatan di wilayah 1 sampai 4, dan ${mentok} di antaranya melewati batas 5 menit.
* Seed ruangannya ${[...new Set(semua.map((c) => c.seed))].sort((a, b) => a - b).join(', ')}. Isi \`SEED_AWAL\` untuk memakai seed lain.
* Setiap pertarungan membersihkan ruangan berpilar yang berisi satu elite dan sembilan monster biasa.
* Kecepatan adalah lama membersihkan ruangan dibanding pembandingnya pada wilayah, regu, dan seed yang sama. Angka positif berarti lebih cepat.
* Bidikan pemain buatan meleset sekitar dua derajat. Mereka menangkis, menahan, dan menghindar sebisanya, tetapi tidak berbicara dan tidak menyusun siasat, jadi angka ini hanya menjaga supaya tidak ada pilihan yang jauh lebih kuat.
* Senjata yang unggul lebih dari ${BATAS_UNGGUL * 100}% membuat perintah ini gagal.

## Senjata orang keempat di dalam tim

Tiga teman tetap memakai senjata yang sama, dan orang keempat bergantian memakai semua senjata. Pembandingnya rata-rata semua senjata.

${tabel('Senjata', senjata, true)}

## Senjata saat bermain sendirian

Pembandingnya rata-rata semua senjata. Bantuan solo di \`src/data/senjata.ts\` ikut dihitung. Ruangan ini berisi lebih banyak monster daripada kebanyakan ruangan dungeon, dan pemain buatan yang jatuh bangkit lagi tanpa batas, jadi selisih senjata jarak jauh di sini lebih besar daripada di dungeon. Perintah ini tidak gagal karena tabel ini.

${tabel('Senjata', ukur('sendiri'))}

## Tanda

Seluruh tim memakai tanda yang sama. Efek besar memakai satu kartu tim tambahan. Pembandingnya tim yang tandanya tidak aktif.

${tabel('Tanda', ukur('tanda'))}

## Gabungan tim

Dua orang memakai tanda pertama dan dua orang memakai tanda kedua. Pembandingnya tim yang tandanya tidak aktif.

${tabel('Gabungan', ukur('gabungan'))}

## Kartu

Semua pemain memegang kartu yang sama. Pembandingnya tim tanpa kartu.

${tabel('Kartu', ukur('kartu'))}
`;
writeFileSync('docs/keseimbangan.md', isi);

const terlalu = senjata.filter((s) => s.unggul > BATAS_UNGGUL);
console.log(`${semua.length} pertarungan. Senjata terbaik: ${senjata[0].nama} ${persen(senjata[0].unggul)}, terlemah: ${senjata.at(-1).nama} ${persen(senjata.at(-1).unggul)}.`);
if (terlalu.length) {
  console.error(`Terlalu unggul: ${terlalu.map((s) => `${s.nama} ${persen(s.unggul)}`).join(', ')}`);
  process.exit(1);
}
