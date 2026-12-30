import { ANGKA_ANOMALI, dataAnomali, type IdAnomali } from '../data/anomali';
import { ANGKA_GABUNGAN } from '../data/gabungan';
import { dataKartu, type IdKartu } from '../data/kartu';
import { CRITICAL, KARAKTER } from '../data/karakter';
import { DATA_JENIS, dataSenjata, type JenisSenjata, type JenisStat, type Khas } from '../data/senjata';
import { EFEK_TANDA, PENGARUH_TANDA, type DayaTanda } from '../data/tanda';
import { ANGKA_UPGRADE } from '../data/markas';
import type { Ubahan } from '../data/ubahan';
import { WILAYAH, type NomorWilayah } from '../data/wilayah';
import { defArmor, ubahanArmor } from './armor';
import { gabungKurang } from './damage';
import { bawaanKosong, type Bawaan, type KeadaanTim } from './perlengkapan';
import { levelAnggota } from './simpanan';
import { gabunganAktif, kartuTimAktif, tandaAktif, type TandaAktif } from './tanda';

/** Sifat yang memengaruhi gerak dan stamina. Dihitung sama di host dan di pemain. */
export interface SifatTubuh {
  jenis: JenisSenjata | null;
  kecepatan: number;
  staminaMaks: number;
  pulihStamina: number;
  biayaSerang: number;
  biayaTahan: number;
  biayaGerak: number;
  cooldown: number;
}

/** Semua angka turunan dari perlengkapan seorang pemain. */
export interface Sifat extends SifatTubuh {
  nyawaMaks: number;
  buffDamage: number;
  buffSerang: number;
  buffJurus: number;
  critical: number;
  buffElite: number;
  buffLemah: number;
  buffBelakang: number;
  /** Pengurang damage yang diterima, sudah dibatasi. */
  kurang: number;
  nyawaBunuh: number;
  nyawaMusuhMati: number;
  nyawaPerDetik: number;
  bayarJurus: number;
  sembuhBeri: number;
  sembuhTerima: number;
  langkah: number;
  suara: number;
  voice: number;
  pandang: number;
  durasiIrama: number;
  lambatTahan: number;
  pantulTahan: number;
  buffTebasan3: number;
  tebalPerisai: number;
  isap: number;
  isapTebasan: number;
  kaliBakar: number;
  kaliLambat: number;
  def: number;
  khas: Khas;
  tanda: TandaAktif | null;
  daya: DayaTanda;
}

const jumlah = (daftar: readonly Ubahan[], kunci: keyof Ubahan) => daftar.reduce((n, u) => n + (u[kunci] ?? 0), 0);

/** Kartu senjata hanya aktif saat memegang senjata yang disebutnya. */
export function kartuAktif(id: IdKartu, jenis: JenisSenjata | null): boolean {
  const { senjata } = dataKartu(id);
  return !senjata || (!!jenis && senjata.includes(jenis));
}

export interface PengaruhLuar {
  /** Kartu tim yang berlaku untuk semua. */
  kartuTim?: readonly IdKartu[];
  /** Kartu tim yang dipilih pemain ini, jadi tandanya ikut dihitung. */
  kartuMilik?: readonly IdKartu[];
  lain?: readonly Ubahan[];
  wilayah?: NomorWilayah;
  level?: number;
}

export function hitungSifat(b: Bawaan, { kartuTim = [], kartuMilik = [], lain = [], wilayah, level = 1 }: PengaruhLuar = {}): Sifat {
  const s = b.senjata;
  const jenis = s ? dataSenjata(s.id).jenis : null;
  const stat = (j: JenisStat) => s?.stat.filter((t) => t.jenis === j).reduce((n, t) => n + t.nilai, 0) ?? 0;
  const tanda = tandaAktif(b, kartuMilik);
  const efek = tanda ? EFEK_TANDA[tanda.tanda][tanda.besar ? 'besar' : 'kecil'] : null;
  const pengaruh = s && jenis ? PENGARUH_TANDA[jenis][s.tanda] : null;
  const ciri = wilayah ? WILAYAH[wilayah].ciri : null;
  const ubah: Ubahan[] = [
    ...[...b.kartu, ...kartuTim].filter((k) => kartuAktif(k, jenis)).map((k) => dataKartu(k).ubah),
    ...ubahanArmor(b.armor, jenis),
    efek?.ubah ?? {},
    pengaruh?.ubah ?? {},
    ciri?.rugi ?? {},
    (ciri && ciri.tanda === tanda?.tanda && ciri.ubah) || {},
    ...lain,
  ];
  const n = (kunci: keyof Ubahan) => jumlah(ubah, kunci);
  return {
    jenis,
    kecepatan: ((jenis && DATA_JENIS[jenis].kecepatanGerak) || 1) * (1 + n('kecepatan')),
    staminaMaks: Math.round((KARAKTER.stamina + KARAKTER.staminaPerLevel * (level - 1)) * (1 + n('stamina'))),
    pulihStamina: 1 + n('pulihStamina'),
    biayaSerang: 1 - stat('stamina') + n('biayaStamina'),
    biayaTahan: 1 + n('biayaTahan') + n('biayaStamina'),
    biayaGerak: 1 + n('biayaStamina'),
    cooldown: 1 - stat('cooldown') + n('cooldown'),
    nyawaMaks: Math.round((KARAKTER.nyawa + KARAKTER.nyawaPerLevel * (level - 1)) * (1 + n('nyawaMaks'))),
    buffDamage: stat('damage') + n('damage'),
    buffSerang: n('damageSerang'),
    buffJurus: n('damageJurus'),
    critical: CRITICAL.peluang + stat('critical') + n('critical'),
    buffElite: stat('elite') + n('damageElite'),
    buffLemah: n('titikLemah'),
    buffBelakang: n('belakang'),
    kurang: gabungKurang(...ubah.map((u) => u.kurang ?? 0)),
    nyawaBunuh: stat('bunuh'),
    nyawaMusuhMati: n('nyawaMusuhMati'),
    nyawaPerDetik: n('nyawaPerDetik'),
    bayarJurus: n('bayarJurus'),
    sembuhBeri: 1 + n('sembuhBeri'),
    sembuhTerima: 1 + n('sembuhTerima'),
    langkah: Math.max(0, 1 + n('langkah')),
    suara: 1 + n('suara'),
    voice: 1 + n('voice'),
    pandang: 1 + n('pandang'),
    durasiIrama: 1 + n('durasiIrama'),
    lambatTahan: n('lambatTahan'),
    pantulTahan: n('pantulTahan'),
    buffTebasan3: n('tebasan3'),
    tebalPerisai: 1 + n('tebalPerisai'),
    isap: n('isap'),
    isapTebasan: n('isapTebasan'),
    kaliBakar: 1 + n('damageBakar'),
    kaliLambat: 1 + n('kuatLambat'),
    def: b.armor && b.armor.sisa > 0 ? defArmor(b.armor) : 0,
    khas: s ? dataSenjata(s.id).khas : {},
    tanda,
    daya: { ...efek?.daya, ...pengaruh?.daya },
  };
}

/** Anomali yang masih mengganggu pemain ini, yaitu yang belum ditangkalnya. */
export function anomaliTerasa(tim: KeadaanTim, id: number): IdAnomali[] {
  const dipakai = tim.pemain[id]?.penangkal ?? [];
  return (tim.ekspedisi?.anomali ?? []).filter((a) => {
    const { penangkal } = dataAnomali(a);
    return !penangkal || !dipakai.includes(penangkal);
  });
}

export function sifatPemain(tim: KeadaanTim, id: number): Sifat {
  const anomali = anomaliTerasa(tim, id);
  const lain: Ubahan[] = anomali.map((a) => dataAnomali(a).ubah);
  if (gabunganAktif(tim).includes('bisikan')) lain.push({ voice: ANGKA_GABUNGAN.bisikan.voice });
  const { upgrade } = tim.markas ?? {};
  if (upgrade) lain.push({ nyawaMaks: upgrade.tubuhKuat * ANGKA_UPGRADE.nyawa + (tim.ekspedisi?.makan ?? 0), stamina: upgrade.napasPanjang * ANGKA_UPGRADE.stamina });
  const b = tim.pemain[id] ?? bawaanKosong();
  const s = hitungSifat(b, {
    kartuTim: kartuTimAktif(tim), kartuMilik: kartuTimAktif(tim, id), lain, wilayah: tim.ekspedisi?.wilayah, level: levelAnggota(tim.markas, b.nama),
  });
  s.staminaMaks -= b.lelah;
  if (anomali.includes('beku')) s.pulihStamina *= ANGKA_ANOMALI.beku.pulih;
  return s;
}

/** Jarak pandang dalam meter kalau dibatasi anomali, atau null kalau biasa saja. */
export function batasPandang(tim: KeadaanTim, id: number): number | null {
  if (!tim.ekspedisi?.anomali.includes('gelapTotal')) return null;
  const { pandang, denganObor } = ANGKA_ANOMALI.gelapTotal;
  return anomaliTerasa(tim, id).includes('gelapTotal') ? pandang : denganObor;
}

export const SIFAT_BAWAAN: Sifat = hitungSifat(bawaanKosong());
