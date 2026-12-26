import { PERILAKU, type DataMonster } from '../data/monster';
import type { Titik } from '../data/ruangan-uji';
import { suaraTerkeras, type SumberSuara, type Titik3 } from './suara';

export const KEADAAN_MONSTER = ['patroli', 'curiga', 'mengejar', 'mencari', 'kembali'] as const;
export type KeadaanMonster = (typeof KEADAAN_MONSTER)[number];

export interface Sasaran extends Titik3 {
  id: number;
  jongkok: boolean;
  tinggiMata: number;
  kebal: boolean;
}

export interface LingkunganMonster {
  terhalang(dari: Titik3, ke: Titik3): boolean;
  cariJalur(dari: Titik, ke: Titik): Titik[];
  acak(): number;
}

export interface Pukulan {
  id: number;
  arahX: number;
  arahZ: number;
}

const RADIAN = Math.PI / 180;
const LAJU_PUTAR = 5;

export class OtakMonster {
  keadaan: KeadaanMonster = 'patroli';
  arah = 0;
  laju = 0;
  ancang = 0;

  private tujuan: Titik;
  private jalur: Titik[] = [];
  private umurJalur = Infinity;
  private titikPatroli = 0;
  private sisa = 0;
  private hilang = 0;
  private sasaranId: number | null = null;
  private jedaPukul = 0;
  private jedaDengar = 0;
  private sejakDengar = Infinity;
  private dengarBeruntun = 0;
  private lamaLihat = 0;

  constructor(
    private readonly data: DataMonster,
    private readonly patroli: readonly Titik[],
    public x = patroli[0]!.x,
    public z = patroli[0]!.z,
  ) {
    this.tujuan = patroli[0]!;
  }

  /** Melanjutkan monster dari salinan keadaan terakhir saat host berganti. */
  lanjutkan(keadaan: KeadaanMonster, arah: number): void {
    this.arah = arah;
    if (keadaan === 'patroli' || keadaan === 'kembali') this.mulaiKembali();
    else this.mulaiMencari({ x: this.x, z: this.z });
  }

  langkah(
    dt: number,
    sasaran: readonly Sasaran[],
    suara: readonly SumberSuara[],
    dunia: LingkunganMonster,
  ): Pukulan | null {
    const telinga = { x: this.x, y: this.data.tinggiTelinga, z: this.z };
    const terdengar = suaraTerkeras(telinga, suara, dunia.terhalang);
    const terlihat = this.lihat(sasaran, telinga, dunia);

    this.jedaDengar -= dt;
    this.sejakDengar += dt;
    this.jedaPukul -= dt;
    let suaraBaru = false;
    if (terdengar && this.jedaDengar <= 0) {
      const beruntun = this.sejakDengar <= PERILAKU.jedaDengar * 1.5;
      this.dengarBeruntun = beruntun ? this.dengarBeruntun + 1 : 1;
      this.sejakDengar = 0;
      this.jedaDengar = PERILAKU.jedaDengar;
      suaraBaru = true;
    }
    this.lamaLihat = terlihat ? this.lamaLihat + dt : 0;

    // Suara selalu lebih menarik daripada penglihatan.
    const petunjuk = terdengar ?? terlihat;
    if (this.keadaan === 'mengejar') {
      if (petunjuk) {
        this.hilang = 0;
        this.sasaranId = petunjuk.id;
        this.tujuan = { x: petunjuk.x, z: petunjuk.z };
      } else {
        this.hilang += dt;
        if (this.hilang >= PERILAKU.lamaHilang) this.mulaiMencari(this.tujuan);
      }
    } else if (petunjuk && (this.lamaLihat >= PERILAKU.lamaSekilas || (suaraBaru && this.dengarBeruntun >= 2))) {
      this.keadaan = 'mengejar';
      this.hilang = 0;
      this.sasaranId = petunjuk.id;
      this.arahkan(petunjuk);
    } else if (petunjuk && (suaraBaru || terlihat)) {
      this.keadaan = 'curiga';
      this.sisa = PERILAKU.lamaCuriga;
      this.arahkan(petunjuk);
    } else {
      this.lanjutTanpaPetunjuk(dt, dunia);
    }

    return this.serang(dt, sasaran) ?? (this.jalan(dt, dunia), null);
  }

  private lanjutTanpaPetunjuk(dt: number, dunia: LingkunganMonster): void {
    const sampai = Math.hypot(this.tujuan.x - this.x, this.tujuan.z - this.z) < 0.4 || this.buntu;
    this.sisa -= dt;
    switch (this.keadaan) {
      case 'curiga':
        if (this.sisa <= 0) this.mulaiKembali();
        break;
      case 'mencari':
        if (this.sisa <= 0) this.mulaiKembali();
        else if (sampai) {
          this.hilang += dt;
          if (this.hilang >= PERILAKU.jedaPeriksa) {
            this.hilang = 0;
            const sudut = dunia.acak() * Math.PI * 2;
            const r = PERILAKU.radiusPeriksa * (0.4 + 0.6 * dunia.acak());
            this.arahkan({ x: this.x + Math.cos(sudut) * r, z: this.z + Math.sin(sudut) * r });
          }
        }
        break;
      case 'kembali':
        if (sampai) {
          this.keadaan = 'patroli';
          this.sisa = PERILAKU.jedaPatroli;
        }
        break;
      case 'patroli':
        if (sampai && this.sisa <= 0) {
          this.titikPatroli = (this.titikPatroli + 1) % this.patroli.length;
          this.arahkan(this.patroli[this.titikPatroli]!);
        } else if (!sampai) this.sisa = PERILAKU.jedaPatroli;
        break;
    }
  }

  private lihat(sasaran: readonly Sasaran[], mata: Titik3, dunia: LingkunganMonster): Sasaran | null {
    let terbaik: Sasaran | null = null;
    let dekat = Infinity;
    for (const s of sasaran) {
      const dx = s.x - this.x;
      const dz = s.z - this.z;
      const jarak = Math.hypot(dx, dz);
      const batas = this.data.jarakPandang * (s.jongkok ? this.data.pandangJongkok : 1);
      if (jarak > batas || jarak >= dekat) continue;
      if (selisihSudut(Math.atan2(-dx, -dz), this.arah) > (this.data.sudutPandang / 2) * RADIAN) continue;
      if (dunia.terhalang(mata, { x: s.x, y: s.y + s.tinggiMata, z: s.z })) continue;
      dekat = jarak;
      terbaik = s;
    }
    return terbaik;
  }

  private serang(dt: number, sasaran: readonly Sasaran[]): Pukulan | null {
    const korban = sasaran.find((s) => s.id === this.sasaranId);
    const jarak = korban ? Math.hypot(korban.x - this.x, korban.z - this.z) : Infinity;
    if (this.ancang > 0) {
      this.laju = 0;
      if (korban) this.hadap(Math.atan2(this.x - korban.x, this.z - korban.z), dt);
      this.ancang = Math.max(0, this.ancang - dt);
      if (this.ancang > 0 || !korban || korban.kebal || jarak > this.data.jangkauanPukul * 1.25) return null;
      const d = Math.max(jarak, 0.01);
      return { id: korban.id, arahX: (korban.x - this.x) / d, arahZ: (korban.z - this.z) / d };
    }
    if (this.keadaan === 'mengejar' && this.hilang === 0 && this.jedaPukul <= 0 && jarak <= this.data.jangkauanPukul) {
      this.ancang = this.data.lamaAncang;
      this.jedaPukul = this.data.jedaPukul;
    }
    return null;
  }

  private jalan(dt: number, dunia: LingkunganMonster): void {
    this.laju = 0;
    if (this.ancang > 0) return;
    if (this.jedaPukul > this.data.jedaPukul - this.data.lamaAncang * 2) return;
    this.umurJalur += dt;
    const jarakTujuan = Math.hypot(this.tujuan.x - this.x, this.tujuan.z - this.z);
    const berhenti = this.keadaan === 'mengejar' ? this.data.jangkauanPukul * 0.6 : 0.3;
    if (jarakTujuan < berhenti) return;
    if (this.umurJalur > 0.4) {
      this.jalur = dunia.cariJalur(this, this.tujuan);
      this.umurJalur = 0;
    }
    const kecepatan =
      this.keadaan === 'mengejar'
        ? this.data.kecepatanKejar
        : this.keadaan === 'curiga' || this.keadaan === 'mencari'
          ? this.data.kecepatanCuriga
          : this.data.kecepatanPatroli;
    let sisa = kecepatan * dt;
    while (sisa > 0 && this.jalur.length) {
      const t = this.jalur[0]!;
      const dx = t.x - this.x;
      const dz = t.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01) this.hadap(Math.atan2(-dx, -dz), dt);
      const maju = Math.min(d, sisa);
      if (d > 0.01) {
        this.x += (dx / d) * maju;
        this.z += (dz / d) * maju;
      }
      sisa -= Math.max(maju, 0.001);
      if (maju >= d) this.jalur.shift();
      this.laju = kecepatan;
    }
  }

  private get buntu(): boolean {
    return this.umurJalur <= 0.4 && this.jalur.length === 0;
  }

  private arahkan(t: Titik): void {
    this.tujuan = { x: t.x, z: t.z };
    this.umurJalur = Infinity;
  }

  private mulaiMencari(t: Titik): void {
    this.keadaan = 'mencari';
    this.sisa = PERILAKU.lamaMencari;
    this.hilang = 0;
    this.sasaranId = null;
    this.arahkan(t);
  }

  private mulaiKembali(): void {
    this.keadaan = 'kembali';
    this.sasaranId = null;
    let dekat = Infinity;
    this.patroli.forEach((p, i) => {
      const d = Math.hypot(p.x - this.x, p.z - this.z);
      if (d < dekat) {
        dekat = d;
        this.titikPatroli = i;
      }
    });
    this.arahkan(this.patroli[this.titikPatroli]!);
  }

  private hadap(sudut: number, dt: number): void {
    const beda = Math.atan2(Math.sin(sudut - this.arah), Math.cos(sudut - this.arah));
    const maks = LAJU_PUTAR * dt;
    this.arah += Math.min(maks, Math.max(-maks, beda));
  }
}

function selisihSudut(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}
