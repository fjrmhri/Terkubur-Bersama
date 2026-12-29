import { BAHAN, type Hasil } from '../data/bahan';
import { dataBos } from '../data/bos';
import { JATAH_MONSTER, LOKASI, TITIK_PANEN } from '../data/lokasi';
import { dataMonster, ID_MONSTER, type IdMonster } from '../data/monster';
import { PERSENJATAAN, POTONGAN, type Potongan, type UkuranPerabot } from '../data/potongan';
import type { NomorWilayah } from '../data/wilayah';
import { ambilAcak, buatAcak, bulatAcak, kocok, type Acak } from './acak';
import type { Simpul } from './peta';
import type { Markas } from './simpanan';
import type { Bagian, Benda, JenisBagian, Lorong, Objek, Penghuni, Ruangan, Titik } from './ruangan';

export const SEL = 2;
export const LEBAR_LORONG = 3;
export const TINGGI_TEMBOK = 4.4;
const TEBAL = 0.8;
const TEBAL_POHON = 0.75;
/** Selebar badan pemain ditambah sedikit kelonggaran. */
const CELAH_POHON = 0.75;
/** Jarak terdekat antara gerbang keluar dan benda lain yang memakai tombol E. */
const JARAK_GERBANG = 3;
/** Jarak kosong antar ruangan yang tidak dihubungkan lorong. */
const RENGGANG = 2.5;
/** Penjaga tidak muncul sedekat ini dari pintu masuk ruangannya. */
const JARAK_AMAN = 7;

/** Arah 0 utara (-z), 1 barat (-x), 2 selatan, 3 timur, sesuai putaran sumbu y. */
type Arah = 0 | 1 | 2 | 3;
const KE: Record<Arah, Titik> = { 0: { x: 0, z: -1 }, 1: { x: -1, z: 0 }, 2: { x: 0, z: 1 }, 3: { x: 1, z: 0 } };
const balik = (a: Arah) => ((a + 2) % 4) as Arah;

interface Terpasang {
  jenis: JenisBagian;
  potongan: Potongan;
  putar: Arah;
  x: number;
  z: number;
  lebar: number;
  dalam: number;
  pintu: Arah[];
  masuk: Titik;
}

const ukuranPotongan = (p: Potongan, putar: Arah) => {
  const l = p.peta[0]!.length * SEL;
  const d = p.peta.length * SEL;
  return putar % 2 ? { lebar: d, dalam: l } : { lebar: l, dalam: d };
};

const setengah = (t: { lebar: number; dalam: number }, a: Arah) => (a % 2 ? t.lebar : t.dalam) / 2;

/** Menyusun ruangan satu per satu dari pintu sebelumnya tanpa saling menimpa. */
function tata(acak: Acak, isi: { jenis: JenisBagian; potongan: Potongan }[]): { ruang: Terpasang[]; lorong: Lorong[] } | null {
  const ruang: Terpasang[] = [];
  const lorong: Lorong[] = [];
  let arahLalu: Arah = 0;
  for (const { jenis, potongan } of isi) {
    const lalu = ruang.at(-1);
    if (!lalu) {
      ruang.push({ jenis, potongan, putar: 0, x: 0, z: 0, ...ukuranPotongan(potongan, 0), pintu: [], masuk: { x: 0, z: 0 } });
      continue;
    }
    // Ruang Persenjataan hanya punya pintu utara, karena mejanya di selatan.
    const calon: Arah[] = ruang.length === 1 ? [0] : kocok(acak, [arahLalu, arahLalu, ((arahLalu + 1) % 4) as Arah, ((arahLalu + 3) % 4) as Arah]);
    let pasang: Terpasang | null = null;
    for (const a of calon) {
      const putar = bulatAcak(acak, 0, 3) as Arah;
      const ukuran = ukuranPotongan(potongan, putar);
      const panjang = 4 + SEL * bulatAcak(acak, 0, 1);
      const jauh = setengah(lalu, a) + panjang + setengah(ukuran, a);
      const x = lalu.x + KE[a].x * jauh;
      const z = lalu.z + KE[a].z * jauh;
      const tabrak = ruang.some((r) => Math.abs(r.x - x) < (r.lebar + ukuran.lebar) / 2 + RENGGANG && Math.abs(r.z - z) < (r.dalam + ukuran.dalam) / 2 + RENGGANG);
      if (tabrak) continue;
      const tepi = setengah(lalu, a);
      const tengah = { x: lalu.x + KE[a].x * (tepi + panjang / 2), z: lalu.z + KE[a].z * (tepi + panjang / 2) };
      if (ruang.some((r) => r !== lalu && Math.abs(r.x - tengah.x) < r.lebar / 2 + 4 && Math.abs(r.z - tengah.z) < r.dalam / 2 + 4)) continue;
      lorong.push({ ...tengah, lebar: a % 2 ? panjang : LEBAR_LORONG, dalam: a % 2 ? LEBAR_LORONG : panjang });
      lalu.pintu.push(a);
      const dekat = setengah(ukuran, a);
      pasang = { jenis, potongan, putar, x, z, ...ukuran, pintu: [balik(a)], masuk: { x: x - KE[a].x * dekat, z: z - KE[a].z * dekat } };
      arahLalu = a;
      break;
    }
    if (!pasang) return null;
    ruang.push(pasang);
  }
  return { ruang, lorong };
}

/** Tembok keliling dengan celah untuk setiap pintu. */
function tembokKeliling(r: Terpasang): Benda[] {
  const hasil: Benda[] = [];
  for (const a of [0, 1, 2, 3] as Arah[]) {
    const jarak = setengah(r, a) + TEBAL / 2;
    const panjang = (a % 2 ? r.dalam : r.lebar) + TEBAL * 2;
    const potong = r.pintu.includes(a) ? [-1, 1].map((s) => ({ geser: s * (panjang + LEBAR_LORONG) / 4, p: (panjang - LEBAR_LORONG) / 2 })) : [{ geser: 0, p: panjang }];
    for (const { geser, p } of potong) {
      hasil.push({
        jenis: 'dinding', luar: true, tinggi: TINGGI_TEMBOK,
        x: r.x + KE[a].x * jarak + (a % 2 ? 0 : geser),
        z: r.z + KE[a].z * jarak + (a % 2 ? geser : 0),
        lebar: a % 2 ? TEBAL : p,
        dalam: a % 2 ? p : TEBAL,
      });
    }
  }
  return hasil;
}

function tembokLorong(l: Lorong): Benda[] {
  const mendatar = l.lebar > l.dalam;
  const geser = LEBAR_LORONG / 2 + TEBAL / 2;
  return [-1, 1].map((s) => ({
    jenis: 'dinding', luar: true, tinggi: TINGGI_TEMBOK,
    x: l.x + (mendatar ? 0 : s * geser),
    z: l.z + (mendatar ? s * geser : 0),
    lebar: mendatar ? l.lebar - TEBAL * 2 : TEBAL,
    dalam: mendatar ? TEBAL : l.dalam - TEBAL * 2,
  }));
}

interface IsiRuang {
  benda: Benda[];
  lilin: { x: number; y: number; z: number }[];
  jaga: Titik[];
  peti: Titik[];
  panen: Titik[];
  muncul: Titik[];
  altar?: Titik;
  pedagang?: Titik;
  bos?: Titik;
  meja?: Titik;
}

/** Mengubah huruf potongan menjadi benda di tempatnya, sudah diputar. */
function isiRuang(r: Terpasang, acak: Acak, perabot: UkuranPerabot): IsiRuang {
  const hasil: IsiRuang = { benda: [], lilin: [], jaga: [], peti: [], panen: [], muncul: [] };
  const { peta } = r.potongan;
  const sudut = (r.putar * Math.PI) / 2;
  const c = Math.round(Math.cos(sudut));
  const s = Math.round(Math.sin(sudut));
  const ganjil = r.putar % 2 === 1;
  const pusat = new Map<string, { x: number; z: number; n: number }>();
  const letak = (kolom: number, baris: number): Titik => {
    const x = (kolom - (peta[0]!.length - 1) / 2) * SEL;
    const z = (baris - (peta.length - 1) / 2) * SEL;
    return { x: r.x + x * c + z * s, z: r.z - x * s + z * c };
  };
  const tembok = (t: Titik, lebar: number, dalam: number, tinggi: number, rendah = false) =>
    hasil.benda.push({ jenis: 'dinding', ...t, lebar: ganjil ? dalam : lebar, dalam: ganjil ? lebar : dalam, tinggi, rendah });
  const geser = (n: number) => (acak() - 0.5) * n;

  peta.forEach((baris, z) => {
    [...baris].forEach((huruf, x) => {
      const t = letak(x, z);
      switch (huruf) {
        case '#': tembok(t, SEL, SEL, 3.4); break;
        case '=': tembok(t, SEL, 0.7, 3); break;
        case '!': tembok(t, 0.7, SEL, 3); break;
        case '-': tembok(t, SEL, 0.6, 1.15, true); break;
        case '|': tembok(t, 0.6, SEL, 1.15, true); break;
        case 'P': hasil.benda.push({ jenis: 'pilar', ...t, lebar: 0.95, dalam: 0.95, tinggi: 4.6 }); break;
        case 'p': hasil.benda.push({ jenis: 'pilar', ...t, lebar: 0.95, dalam: 0.95, tinggi: 1.2 + acak() * 1.4 }); break;
        case 'T': {
          const p = { x: t.x + geser(0.7), z: t.z + geser(0.7) };
          // Celah ke tembok harus cukup untuk dilewati, supaya pemain tidak terjepit di belakang pohon.
          const maks = SEL / 2 - TEBAL_POHON / 2 - CELAH_POHON;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            if ((peta[z + dz]?.[x + dx] ?? '#') !== '#') continue;
            const n = letak(x + dx, z + dz);
            const [ux, uz] = [(n.x - t.x) / SEL, (n.z - t.z) / SEL];
            const lebih = (p.x - t.x) * ux + (p.z - t.z) * uz - maks;
            if (lebih > 0) Object.assign(p, { x: p.x - ux * lebih, z: p.z - uz * lebih });
          }
          hasil.benda.push({ jenis: 'pohon', ...p, lebar: TEBAL_POHON, dalam: TEBAL_POHON, tinggi: 5.4 + acak() * 1.6 });
          break;
        }
        case 'n': {
          const { lebar, dalam, tinggi, rapi } = perabot;
          const antara = ([min, maks]: readonly [number, number]) => min + acak() * (maks - min);
          const serong = rapi ? 0.12 : 1;
          hasil.benda.push({ jenis: 'nisan', x: t.x + geser(0.4) * serong, z: t.z + geser(0.3) * serong, lebar: antara(lebar), dalam, tinggi: antara(tinggi), putar: sudut + geser(0.5) * serong });
          break;
        }
        case 'b': {
          const tinggi = 0.6 + acak() * 0.7;
          hasil.benda.push({ jenis: 'batu', x: t.x + geser(0.5), z: t.z + geser(0.5), lebar: 1.1 + acak() * 0.5, dalam: 1 + acak() * 0.5, tinggi, putar: acak() * 3 });
          break;
        }
        case 'S': {
          const p = letak(x + 0.5, z + 0.5);
          hasil.benda.push({ jenis: 'sarkofagus', ...p, lebar: 1.6, dalam: 3, tinggi: 0.95, putar: sudut });
          break;
        }
        case 'l': hasil.lilin.push({ ...t, y: 0 }); break;
        case 'm': hasil.jaga.push(t); break;
        case 'x': hasil.peti.push(t); break;
        case 'h': hasil.panen.push(t); break;
        case 'u': hasil.muncul.push(t); break;
        case 'A': case 'D': case 'B': case 'M': {
          const p = pusat.get(huruf) ?? { x: 0, z: 0, n: 0 };
          pusat.set(huruf, { x: p.x + t.x, z: p.z + t.z, n: p.n + 1 });
          break;
        }
      }
    });
  });
  const rata = (h: string): Titik | undefined => {
    const p = pusat.get(h);
    return p && { x: p.x / p.n, z: p.z / p.n };
  };
  return { ...hasil, altar: rata('A'), pedagang: rata('D'), bos: rata('B'), meja: rata('M') };
}

/** Tempat berdiri di depan peti tidak boleh tertutup dinding atau perabot. */
function depanBebas(t: Titik, putar: number, benda: readonly Benda[], r: Pick<Bagian, 'x' | 'z' | 'lebar' | 'dalam'>): boolean {
  return [1, 1.5, 2].every((j) => {
    const [x, z] = [t.x + Math.sin(putar) * j, t.z + Math.cos(putar) * j];
    const dalam = Math.abs(x - r.x) < r.lebar / 2 - 0.5 && Math.abs(z - r.z) < r.dalam / 2 - 0.5;
    return dalam && !benda.some((b) => Math.abs(x - b.x) < b.lebar / 2 + 0.4 && Math.abs(z - b.z) < b.dalam / 2 + 0.4);
  });
}

/** Membagi hasil lokasi ke beberapa peti tanpa ada yang hilang. */
export function bagiHasil(hasil: Hasil, banyak: number): Hasil[] {
  const bagi: Hasil[] = Array.from({ length: banyak }, () => ({}));
  let mulai = 0;
  for (const b of BAHAN) {
    const n = hasil[b] ?? 0;
    for (let i = 0; i < banyak; i++) {
      const jatah = Math.floor(n / banyak) + (i < n % banyak ? 1 : 0);
      if (jatah) bagi[(i + mulai) % banyak]![b] = jatah;
    }
    mulai += n % banyak;
  }
  return bagi;
}

/** Mengisi jatah poin sebuah ruangan dengan monster wilayahnya. */
export function isiMonster(acak: Acak, wilayah: NomorWilayah, jatah: number, elite: number): IdMonster[] {
  const asal = wilayah === 5 ? 4 : wilayah;
  const milik = ID_MONSTER.filter((id) => dataMonster(id).wilayah === asal);
  const kelas = (k: string) => milik.filter((id) => dataMonster(id).kelas === k);
  const hasil: IdMonster[] = [];
  let sisa = jatah;
  for (let i = 0; i < elite; i++) {
    const id = ambilAcak(acak, kelas('elite'));
    hasil.push(id);
    sisa -= dataMonster(id).poin;
  }
  while (sisa > 0) {
    const boleh = [...kelas('kecil'), ...kelas('kecil'), ...kelas('sedang')].filter((id) => dataMonster(id).poin <= sisa);
    if (!boleh.length) break;
    const id = ambilAcak(acak, boleh);
    hasil.push(id);
    sisa -= dataMonster(id).poin;
  }
  return hasil;
}

function pilihPotongan(simpul: Simpul, wilayah: NomorWilayah, acak: Acak): { jenis: JenisBagian; potongan: Potongan }[] {
  const p = POTONGAN[wilayah];
  const [min, maks] = LOKASI[simpul.jenis].ruangan;
  const banyak = bulatAcak(acak, min, maks);
  const umum = (n: number) => {
    // Minimal satu ruangan punya jalan memutar.
    const satu = ambilAcak(acak, p.umum.filter((u) => u.memutar));
    const lain = kocok(acak, p.umum.filter((u) => u !== satu)).slice(0, n - 1);
    return kocok(acak, [satu, ...lain]).map((potongan) => ({ jenis: 'umum' as const, potongan }));
  };
  const awal = { jenis: 'persenjataan' as const, potongan: PERSENJATAAN };
  switch (simpul.jenis) {
    case 'pedagang': return [awal, { jenis: 'pedagang', potongan: p.pedagang! }];
    case 'bos': return [awal, { jenis: 'bos', potongan: p.bos }];
    case 'altar': return [awal, ...umum(banyak - 1), { jenis: 'altar', potongan: p.altar! }];
    case 'panen': return [awal, ...umum(1), ...kocok(acak, p.panen!).map((potongan) => ({ jenis: 'panen' as const, potongan }))];
    default: return [awal, ...umum(banyak)];
  }
}

/** Mejanya hanya ada kalau ada senjata atau armor yang ditawarkan. */
export const bermeja = (simpul: Pick<Simpul, 'senjata' | 'armor'>): boolean => simpul.senjata.length > 0 || simpul.armor;

/** Membangun seluruh dungeon dari satu lokasi peta. Seed yang sama selalu menghasilkan susunan yang sama. */
export function susunDungeon(simpul: Simpul, wilayah: NomorWilayah): Ruangan {
  const acak = buatAcak(simpul.seed);
  const isi = pilihPotongan(simpul, wilayah, acak);
  let susunan = tata(acak, isi);
  while (!susunan) susunan = tata(acak, isi);
  const { ruang, lorong } = susunan;

  // Digeser supaya dungeon berada di tengah dan kisi navigasinya sekecil mungkin.
  const tepi = (f: (r: Terpasang) => number, g: (...n: number[]) => number) => g(...ruang.map(f));
  const [x0, x1] = [tepi((r) => r.x - r.lebar / 2, Math.min), tepi((r) => r.x + r.lebar / 2, Math.max)];
  const [z0, z1] = [tepi((r) => r.z - r.dalam / 2, Math.min), tepi((r) => r.z + r.dalam / 2, Math.max)];
  for (const t of [...ruang, ...lorong, ...ruang.map((r) => r.masuk)]) {
    t.x -= (x0 + x1) / 2;
    t.z -= (z0 + z1) / 2;
  }
  const ukuran = Math.ceil((Math.max(x1 - x0, z1 - z0) + TEBAL * 4) / 2) * 2;

  const benda: Benda[] = [...ruang.flatMap(tembokKeliling), ...lorong.flatMap(tembokLorong)];
  const objek: Objek[] = [];
  const lilin: Ruangan['lilin'] = [];
  const penghuni: Penghuni[] = [];
  const bagian: Bagian[] = [];
  const pasang = (o: Omit<Objek, 'id'>) => objek.push({ id: objek.length + 1, ...o });
  let munculPemain: Titik[] = [];
  const isiSemua = ruang.map((r) => isiRuang(r, acak, POTONGAN[wilayah].perabot));

  const berpeti = ['tempur', 'zirah', 'elite'].includes(simpul.jenis) ? ruang.flatMap((r, i) => (r.jenis === 'umum' ? [i] : [])) : [];
  const isiPeti = bagiHasil(simpul.hasil, Math.max(1, berpeti.length));

  ruang.forEach((r, i) => {
    const k = isiSemua[i]!;
    benda.push(...k.benda);
    lilin.push(...k.lilin);
    bagian.push({ jenis: r.jenis, nama: r.potongan.nama, x: r.x, z: r.z, lebar: r.lebar, dalam: r.dalam, masuk: r.masuk, jaga: k.jaga });
    const dasar = { y: 0, putar: 0, bagian: i };
    if (r.jenis === 'persenjataan') {
      munculPemain = k.muncul;
      const m = k.meja!;
      if (bermeja(simpul)) {
        benda.push({ jenis: 'meja', ...m, lebar: 5.8, dalam: 0.95, tinggi: 0.85 });
        pasang({ jenis: 'meja', ...m, ...dasar, y: 0.85, putar: Math.PI });
      }
      const utara = { x: r.x, z: r.z - r.dalam / 2 - TEBAL / 2 };
      pasang({ jenis: 'pintu', kunci: 'siap', ...utara, ...dasar, lebar: LEBAR_LORONG });
    }
    if (k.altar) {
      benda.push({ jenis: 'altar', ...k.altar, lebar: 2.2, dalam: 1.3, tinggi: 1 });
      pasang({ jenis: 'altar', ...k.altar, ...dasar, y: 1 });
    }
    if (k.pedagang) {
      benda.push({ jenis: 'gerobak', ...k.pedagang, lebar: 2.6, dalam: 1.3, tinggi: 1.6 });
      pasang({ jenis: 'pedagang', ...k.pedagang, ...dasar, y: 1 });
    }
    if (berpeti.includes(i)) {
      const t = k.peti[0] ?? { x: r.x, z: r.z };
      const arah = kocok(acak, [0, 1, 2, 3]).map((n) => n * (Math.PI / 2));
      const putar = arah.find((a) => depanBebas(t, a, k.benda, r)) ?? arah[0]!;
      benda.push({ jenis: 'peti', ...t, lebar: 1.1, dalam: 0.7, tinggi: 0.7, putar });
      pasang({ jenis: 'peti', ...t, ...dasar, y: 0.5, putar, isi: isiPeti[berpeti.indexOf(i)]! });
    }
  });

  // Gerbang keluar di ujung ruangan terakhir, di seberang pintu masuk. Digeser kalau tombol E akan berebut dengan benda di dekatnya.
  const akhir = ruang.at(-1)!;
  const sisi = balik(akhir.pintu[0]!);
  const jauh = setengah(akhir, sisi) - 0.45;
  const isiAkhir = isiSemua.at(-1)!;
  const rebutan = [...isiAkhir.panen, ...isiAkhir.peti];
  const separuh = setengah(akhir, ((sisi + 1) % 4) as Arah) - 1.5;
  const letakGerbang = [0, 2, -2, 4, -4, 6, -6, 8, -8].filter((s) => Math.abs(s) <= separuh)
    .map((s) => ({ x: akhir.x + KE[sisi].x * jauh + Math.abs(KE[sisi].z) * s, z: akhir.z + KE[sisi].z * jauh + Math.abs(KE[sisi].x) * s }));
  const gerbang = letakGerbang.find((g) => rebutan.every((t) => Math.hypot(t.x - g.x, t.z - g.z) >= JARAK_GERBANG) && depanBebas(g, (sisi * Math.PI) / 2, isiAkhir.benda, akhir)) ?? letakGerbang[0]!;

  if (simpul.jenis === 'panen') {
    // Titik panen dari kedua ruangan digabung, lalu bahannya dibagi rata.
    const titik = kocok(acak, ruang.flatMap((r, i) => (r.jenis === 'panen' ? isiSemua[i]!.panen.map((t) => ({ ...t, bagian: i })) : [])));
    for (const b of BAHAN) {
      const banyak = TITIK_PANEN[b];
      if (!banyak || !simpul.hasil[b]) continue;
      for (const jatah of bagiHasil({ [b]: simpul.hasil[b] }, banyak)) {
        const t = titik.pop();
        if (!t) throw new Error(`Titik panen kurang untuk ${b}`);
        pasang({ jenis: 'sumber', x: t.x, z: t.z, y: 0.6, putar: acak() * 6, bagian: t.bagian, bahan: b, isi: jatah });
      }
    }
    // Imbalan yang tidak punya titik panen sendiri, misalnya Kristal dari anomali, ikut di titik terakhir.
    const terakhir = objek.findLast((o) => o.jenis === 'sumber')!;
    for (const b of BAHAN) if (simpul.hasil[b] && !TITIK_PANEN[b]) terakhir.isi = { ...terakhir.isi, [b]: simpul.hasil[b] };
  }

  pasang({ jenis: 'gerbang', ...gerbang, y: 1.2, putar: (sisi * Math.PI) / 2, bagian: ruang.length - 1 });

  // Ruangan elite dan arena bos punya pintu yang terkunci selama penjaganya hidup.
  const berpenjaga = simpul.jenis === 'elite' || simpul.jenis === 'bos';
  const diAmbang = (r: Terpasang, a: Arah) => ({ x: r.x + KE[a].x * (setengah(r, a) + TEBAL / 2), z: r.z + KE[a].z * (setengah(r, a) + TEBAL / 2), y: 0, putar: (a % 2) * (Math.PI / 2), lebar: LEBAR_LORONG });
  if (berpenjaga) pasang({ jenis: 'pintu', kunci: 'penjaga', ...diAmbang(akhir, akhir.pintu[0]!), bagian: ruang.length - 1 });

  if (simpul.bos) {
    const di = isiSemua.at(-1)!.bos!;
    const jarak = dataBos(simpul.bos).kembar?.jarak;
    for (const s of jarak ? [-1, 1] : [0]) penghuni.push({ jenis: simpul.bos, bagian: ruang.length - 1, patroli: [{ x: di.x + s * (jarak ?? 0), z: di.z }] });
  }

  const ada = simpul.jenis === 'tempur' || simpul.jenis === 'zirah' || simpul.jenis === 'elite' || simpul.jenis === 'panen' || simpul.jenis === 'altar';
  let eliteSisa = simpul.jenis === 'elite' ? 2 : simpul.jenis === 'tempur' && simpul.lapis > 1 ? 1 : 0;
  const kali = simpul.jenis === 'panen' ? JATAH_MONSTER.panen : simpul.jenis === 'altar' ? JATAH_MONSTER.altar : 1;
  let hidup = 0;
  for (let i = ruang.length - 1; ada && i >= 1; i--) {
    const jaga = isiSemua[i]!.jaga;
    if (!jaga.length) continue;
    const jatah = Math.round((JATAH_MONSTER.awal + JATAH_MONSTER.tambahan * (i - 1)) * kali);
    // Elite menjaga ruangan terakhir lebih dulu.
    const elite = eliteSisa > 0 && jatah >= 6 ? 1 : 0;
    eliteSisa -= elite;
    const aman = jaga.filter((t) => Math.hypot(t.x - ruang[i]!.masuk.x, t.z - ruang[i]!.masuk.z) >= JARAK_AMAN);
    const mulai = kocok(acak, aman.length ? aman : jaga);
    isiMonster(acak, wilayah, jatah, elite).forEach((jenis, n) => {
      if (hidup >= JATAH_MONSTER.maksHidup) return;
      hidup++;
      const awal = mulai[n % mulai.length]!;
      // Beberapa monster di titik yang sama disebar sedikit supaya tidak bertumpuk.
      const s = n * 2.4;
      const j = n < mulai.length ? 0 : 0.8;
      penghuni.push({ jenis, bagian: i, patroli: [{ x: awal.x + Math.cos(s) * j, z: awal.z + Math.sin(s) * j }, ...kocok(acak, jaga.filter((t) => t !== awal)).slice(0, 2)] });
    });
  }

  // Jalan ke ruangan berikutnya tertutup sampai monster di ruangan ini habis, supaya pertarungan tidak bisa dilewati.
  ruang.forEach((r, i) => {
    const keluar = r.pintu[1];
    if (!i || keluar === undefined || (berpenjaga && i === ruang.length - 2) || !penghuni.some((p) => p.bagian === i)) return;
    pasang({ jenis: 'pintu', kunci: 'bersih', ...diAmbang(r, keluar), bagian: i });
  });

  return { seed: simpul.seed, ukuran, wilayah, benda, objek, munculPemain, arahMuncul: Math.PI, penghuni, lilin, bagian, lorong };
}

/** Wilayah terjauh yang segelnya sudah terbuka. */
export const wilayahTertinggi = (m: Markas): NomorWilayah => m.wilayah;
