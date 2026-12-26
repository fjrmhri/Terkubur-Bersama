import type { JenisSenjata } from './senjata';
import type { Tanda } from './tanda';
import type { Ubahan } from './ubahan';

export type JenisKartu = 'berkah' | 'senjata' | 'kutukan';
export const NAMA_JENIS_KARTU: Record<JenisKartu, string> = { berkah: 'Berkah', senjata: 'Senjata', kutukan: 'Kutukan' };

export interface DataKartu {
  nama: string;
  tanda: Tanda;
  jenis: JenisKartu;
  /** Berlaku untuk semua pemain. */
  tim: boolean;
  efek: string;
  ubah: Ubahan;
  /** Hanya aktif saat memegang salah satu senjata ini. */
  senjata?: readonly JenisSenjata[];
  /** Senjata yang perannya cocok dengan kartu ini. */
  cocok: readonly JenisSenjata[];
  /** Habis setelah satu dungeon berikutnya. */
  sekali?: boolean;
}

const SEMUA: readonly JenisSenjata[] = ['pedang', 'busur', 'mage', 'scholar', 'perisai', 'buku', 'lonceng'];

export const KARTU = {
  lidahBara: { nama: 'Lidah Bara', tanda: 'api', jenis: 'senjata', tim: false, efek: 'Cooldown jurus −15%', ubah: { cooldown: -0.15 }, senjata: ['mage', 'scholar'], cocok: ['mage', 'scholar'] },
  sumbuPendek: { nama: 'Sumbu Pendek', tanda: 'api', jenis: 'kutukan', tim: false, efek: 'Damage jurus +25%, tetapi setiap jurus mengurangi 5 nyawamu', ubah: { damageJurus: 0.25, bayarJurus: 5 }, cocok: ['mage', 'busur', 'pedang'] },
  apiUnggunKecil: { nama: 'Api Unggun Kecil', tanda: 'api', jenis: 'berkah', tim: true, efek: 'Memulihkan 1 nyawa setiap 5 detik selama dungeon berikutnya', ubah: { nyawaPerDetik: 0.2 }, cocok: SEMUA, sekali: true },
  kulitSalju: { nama: 'Kulit Salju', tanda: 'es', jenis: 'berkah', tim: false, efek: 'Damage yang diterima −10%', ubah: { kurang: 0.1 }, cocok: ['pedang', 'perisai', 'lonceng', 'buku'] },
  perisaiSalju: { nama: 'Perisai Salju', tanda: 'es', jenis: 'senjata', tim: false, efek: 'Musuh yang memukul perisai melambat 15%', ubah: { lambatTahan: 0.15 }, senjata: ['perisai'], cocok: ['perisai'] },
  napasBeku: { nama: 'Napas Beku', tanda: 'es', jenis: 'berkah', tim: true, efek: 'Stamina pulih 8% lebih cepat', ubah: { pulihStamina: 0.08 }, cocok: SEMUA },
  tanganAlgojo: { nama: 'Tangan Algojo', tanda: 'darah', jenis: 'senjata', tim: false, efek: 'Damage tebasan +15%', ubah: { damageSerang: 0.15 }, senjata: ['pedang'], cocok: ['pedang'] },
  janjiDarah: { nama: 'Janji Darah', tanda: 'darah', jenis: 'kutukan', tim: false, efek: 'Peluang critical +20%, tetapi nyawa maksimal −20%', ubah: { critical: 0.2, nyawaMaks: -0.2 }, cocok: ['pedang', 'busur', 'mage'] },
  lukaBersama: { nama: 'Luka Bersama', tanda: 'darah', jenis: 'berkah', tim: true, efek: 'Setiap musuh yang mati memulihkan 1 nyawa', ubah: { nyawaMusuhMati: 1 }, cocok: SEMUA },
  mataLilin: { nama: 'Mata Lilin', tanda: 'cahaya', jenis: 'berkah', tim: false, efek: 'Damage ke elite dan bos +10%', ubah: { damageElite: 0.1 }, cocok: ['pedang', 'busur', 'mage', 'scholar', 'perisai'] },
  halamanTerakhir: { nama: 'Halaman Terakhir', tanda: 'cahaya', jenis: 'senjata', tim: false, efek: 'Penyembuhan +15%', ubah: { sembuhBeri: 0.15 }, senjata: ['buku'], cocok: ['buku'] },
  lenteraKecil: { nama: 'Lentera Kecil', tanda: 'cahaya', jenis: 'berkah', tim: true, efek: 'Jarak pandang +10%, termasuk saat Gelap Total', ubah: { pandang: 0.1 }, cocok: SEMUA },
  iramaPanjang: { nama: 'Irama Panjang', tanda: 'gema', jenis: 'senjata', tim: false, efek: 'Durasi irama +15%', ubah: { durasiIrama: 0.15 }, senjata: ['lonceng'], cocok: ['lonceng'] },
  mulutBesar: { nama: 'Mulut Besar', tanda: 'gema', jenis: 'kutukan', tim: false, efek: 'Damage +20%, tetapi semua suaramu terdengar 50% lebih jauh', ubah: { damage: 0.2, suara: 0.5 }, cocok: ['perisai', 'pedang', 'lonceng'] },
  bisikKubur: { nama: 'Bisik Kubur', tanda: 'gema', jenis: 'berkah', tim: true, efek: 'Suara langkah −8%', ubah: { langkah: -0.08 }, cocok: SEMUA },
  langkahKabut: { nama: 'Langkah Kabut', tanda: 'bayangan', jenis: 'berkah', tim: false, efek: 'Kecepatan +10%', ubah: { kecepatan: 0.1 }, cocok: ['busur', 'scholar', 'buku', 'lonceng', 'mage'] },
  bidikanButa: { nama: 'Bidikan Buta', tanda: 'bayangan', jenis: 'senjata', tim: false, efek: 'Damage titik lemah +15%', ubah: { titikLemah: 0.15 }, senjata: ['busur'], cocok: ['busur'] },
  tiraiMalam: { nama: 'Tirai Malam', tanda: 'bayangan', jenis: 'berkah', tim: true, efek: 'Peluang critical +5%', ubah: { critical: 0.05 }, cocok: SEMUA },
} as const satisfies Record<string, DataKartu>;

export type IdKartu = keyof typeof KARTU;
export const ID_KARTU = Object.keys(KARTU) as IdKartu[];
export const dataKartu = (id: IdKartu): DataKartu => KARTU[id];

export const TAWARAN_KARTU = { banyak: 3, /** Bobot kartu senjata yang tidak cocok dengan senjata di tangan. */ bobotTidakCocok: 0.25 };
