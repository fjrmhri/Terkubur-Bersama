import { dataAnomali, ID_ANOMALI, MAKS_ANOMALI, PELUANG_ANOMALI, PELUANG_ANOMALI_TAMBAHAN, type IdAnomali } from '../data/anomali';
import { BAHAN, type Hasil } from '../data/bahan';
import {
  BAHAN_PANEN, BAHAN_UTAMA, IMBALAN, JENIS_LOKASI, LOKASI, LOKASI_BERANOMALI, LOKASI_BERARMOR, PENGALI_HASIL, PETA, SENJATA_PENDUKUNG, type JenisLokasi,
} from '../data/lokasi';
import { KUTUKAN, type TingkatKutukan } from '../data/kutukan';
import { bosAsli, bosMini, dataBos, SERPIHAN_MINI, type IdBos } from '../data/bos';
import { JENIS_SENJATA, type JenisSenjata } from '../data/senjata';
import { WILAYAH, type NomorWilayah } from '../data/wilayah';
import { ambilAcak, ambilBerbobot, buatAcak, bulatAcak, kocok, turunkanSeed, type Acak } from './acak';

/** Satu lokasi di peta. Dungeon dibangun dari data yang sama, jadi isinya selalu sesuai peta. */
export interface Simpul {
  lapis: number;
  nomor: number;
  jenis: JenisLokasi;
  seed: number;
  level: number;
  hasil: Hasil;
  /** Jenis senjata yang ditawarkan di pintu masuk. Kosong kalau tidak ada meja senjata di lapis ini. */
  senjata: JenisSenjata[];
  /** Ada armor di meja yang sama. */
  armor: boolean;
  anomali: IdAnomali[];
  /** Penjaga di lapis terakhir. */
  bos: IdBos | null;
  /** Cabang yang bisa dipilih di lapis berikutnya. */
  ke: number[];
}

/** Yang mengubah isi peta selain wilayah dan seed. */
export interface AturanPeta {
  /** Bos wilayah ini sudah pernah dikalahkan, jadi yang muncul sisanya. */
  ulang: boolean;
  /** Di atas nol, bos aslinya kembali beserta Jantung utuh. */
  kutukan: TingkatKutukan;
}

export interface Peta extends AturanPeta {
  wilayah: NomorWilayah;
  seed: number;
  /** Lapis pertama berisi satu dungeon, lapis terakhir berisi bos. */
  lapis: Simpul[][];
}

export function hasilLokasi(jenis: JenisLokasi, wilayah: NomorWilayah): Hasil {
  const kali = PENGALI_HASIL[wilayah];
  const hasil: Hasil = {};
  for (const [bahan, n] of Object.entries(LOKASI[jenis].hasil) as [keyof Hasil, number][]) {
    const pengali = BAHAN_UTAMA.includes(bahan) ? kali.utama : BAHAN_PANEN.includes(bahan) ? kali.panen : 1;
    hasil[bahan] = Math.round(n * pengali);
  }
  return hasil;
}

/** Jantung dan Serpihan tidak ikut bertambah. */
export function hasilTerkutuk(hasil: Hasil, kutukan: TingkatKutukan): Hasil {
  if (!kutukan) return hasil;
  const baru: Hasil = {};
  for (const b of BAHAN) if (hasil[b]) baru[b] = b === 'jantung' || b === 'serpihan' ? hasil[b] : Math.round(hasil[b] * (1 + KUTUKAN.bahan * kutukan));
  return baru;
}

export const maksAnomali = (wilayah: NomorWilayah, kutukan: TingkatKutukan): number => MAKS_ANOMALI[wilayah] + KUTUKAN.tambahAnomali.filter((t) => t <= kutukan).length;

/** Setiap anomali menambah seperempat bahan dan satu Kristal Kutukan. */
export function hasilBeranomali(hasil: Hasil, banyak: number): Hasil {
  if (!banyak) return hasil;
  const baru: Hasil = {};
  for (const b of BAHAN) if (hasil[b]) baru[b] = Math.round(hasil[b] * (1 + IMBALAN.anomali.bahan * banyak));
  baru.kristal = (hasil.kristal ?? 0) + IMBALAN.anomali.kristal * banyak;
  return baru;
}

function pilihAnomali(acak: Acak, wilayah: NomorWilayah, lapis: number, jenis: JenisLokasi, maks: number): IdAnomali[] {
  if (lapis === 1 || !LOKASI_BERANOMALI.includes(jenis) || acak() >= PELUANG_ANOMALI) return [];
  const calon = kocok(acak, ID_ANOMALI.filter((a) => dataAnomali(a).mulai <= wilayah));
  let banyak = 1;
  while (banyak < maks && acak() < PELUANG_ANOMALI_TAMBAHAN) banyak++;
  return calon.slice(0, banyak);
}

export const imbalanLokasi = (jenis: JenisLokasi, wilayah: NomorWilayah) => {
  const dasar = jenis === 'bos' ? IMBALAN.bos : IMBALAN.lokasi;
  return { xp: Math.round(dasar.xp * PENGALI_HASIL[wilayah].utama), jiwa: Math.round(dasar.jiwa * PENGALI_HASIL[wilayah].utama) };
};

/** Meja senjata muncul di lapis 1, lalu setiap `PETA.jedaSenjata` lapis. */
export const lapisBersenjata = (lapis: number): boolean => (lapis - 1) % PETA.jedaSenjata === 0;

const PENYERANG = JENIS_SENJATA.filter((j) => !SENJATA_PENDUKUNG.includes(j as never));

function pilihSenjata(acak: Acak, lapis: number, jenis: JenisLokasi): JenisSenjata[] {
  if (jenis === 'pedagang') return [...JENIS_SENJATA];
  if (lapis > 1) {
    const isi = kocok(acak, JENIS_SENJATA).slice(0, bulatAcak(acak, PETA.jenisSenjata[0]!, PETA.jenisSenjata[1]!));
    // Senjata dipakai dua dungeon, jadi tim tidak boleh hanya ditawari senjata pendukung.
    if (isi.every((j) => SENJATA_PENDUKUNG.includes(j as never))) isi[0] = ambilAcak(acak, PENYERANG);
    return isi;
  }
  // Dungeon pertama menjamin satu senjata pendukung dan minimal satu penyerang.
  const pendukung = ambilAcak(acak, SENJATA_PENDUKUNG);
  const lain = kocok(acak, PENYERANG);
  return kocok(acak, [pendukung, ...lain.slice(0, 2)]);
}

/**
 * Lapis yang berisi altar. Setiap dua lapis berurutan selalu memuat salah satunya.
 * Altar berada di tengah supaya bisa dicapai dari cabang mana pun.
 */
const POLA_ALTAR = [[2, 4], [3, 5], [3, 4]] as const;

export function buatPeta(wilayah: NomorWilayah, seed: number, { ulang = false, kutukan = 0 }: Partial<AturanPeta> = {}): Peta {
  const acak = buatAcak(turunkanSeed(seed, wilayah, 71));
  const takhta = wilayah === 5;
  const banyak = takhta ? PETA.lapisTakhta : PETA.lapis;
  const altar = takhta ? [] : (ambilAcak(acak, POLA_ALTAR) as readonly number[]);
  const [dari, sampai] = WILAYAH[wilayah].level;
  const lapis: Simpul[][] = [];

  // Tetap diacak walau tidak dipakai, supaya cabang lain tidak ikut berubah.
  const senjata = (l: number, jenis: JenisLokasi) => {
    const isi = pilihSenjata(acak, l, jenis);
    return lapisBersenjata(l) ? isi : [];
  };
  const simpul = (l: number, nomor: number, jenis: JenisLokasi, ke: number[]): Simpul => {
    const benih = turunkanSeed(seed, wilayah, l, nomor);
    const anomali = pilihAnomali(buatAcak(turunkanSeed(benih, 4)), wilayah, l, jenis, maksAnomali(wilayah, kutukan));
    return {
      lapis: l, nomor, jenis, ke, anomali, bos: null,
      seed: benih,
      level: Math.round(dari + ((sampai - dari) * (l - 1)) / banyak),
      hasil: hasilBeranomali(hasilTerkutuk(hasilLokasi(jenis, wilayah), kutukan), anomali.length),
      senjata: senjata(l, jenis),
      armor: l === 1 || LOKASI_BERARMOR.includes(jenis),
    };
  };

  for (let l = 1; l <= banyak; l++) {
    if (l === 1 || takhta) {
      lapis.push([simpul(l, 0, 'tempur', l === banyak || takhta ? [0] : [0, 1, 2])]);
      continue;
    }
    const jenis: JenisLokasi[] = [];
    if (altar.includes(l)) jenis[1] = 'altar';
    for (let n = 0; n < PETA.lebar; n++) {
      const boleh = JENIS_LOKASI.filter((j) => LOKASI[j].bobot > 0 && LOKASI[j].mulaiLapis <= l && !jenis.includes(j));
      jenis[n] ??= ambilBerbobot(acak, boleh, (j) => LOKASI[j].bobot);
    }
    lapis.push(
      jenis.map((j, n) => simpul(l, n, j, l === banyak ? [0] : [n - 1, n, n + 1].filter((k) => k >= 0 && k < PETA.lebar))),
    );
  }
  const akhir = simpul(banyak + 1, 0, 'bos', []);
  const sisa = ulang && !kutukan;
  const mini = sisa ? bosMini(wilayah) : [];
  akhir.bos = mini.length ? ambilAcak(buatAcak(turunkanSeed(akhir.seed, 5)), mini) : bosAsli(wilayah);
  // Jantung utuh hanya didapat dari bos asli.
  if (sisa) akhir.hasil = { inti: akhir.hasil.inti, serpihan: SERPIHAN_MINI[wilayah] };
  // Anomali yang dibawa bosnya sendiri juga terlihat sebelum didatangi.
  const dibawa = akhir.bos && dataBos(akhir.bos).fase[0]!.anomali;
  if (dibawa) {
    akhir.anomali = [ambilAcak(buatAcak(turunkanSeed(akhir.seed, 6)), dibawa)];
    akhir.hasil = hasilBeranomali(akhir.hasil, 1);
  }
  lapis.push([akhir]);
  return { wilayah, seed, ulang, kutukan, lapis };
}
