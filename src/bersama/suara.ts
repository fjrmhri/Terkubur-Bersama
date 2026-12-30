import { HANTU } from '../data/karakter';
import { JARAK_SUARA, KALIBRASI, POTONGAN_DINDING, VOICE, VOLUME } from '../data/suara';

export interface Titik3 {
  x: number;
  y: number;
  z: number;
}

export interface SumberSuara extends Titik3 {
  id: number;
  /** Jarak terdengar tanpa penghalang, dalam meter. */
  jangkauan: number;
}

const batasi = (n: number, min: number, maks: number) => Math.min(maks, Math.max(min, n));

export function jarak3(a: Titik3, b: Titik3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Penguat volume voice teman menurut jarak: penuh di dekat, nol mulai 20 meter. */
export function peredamJarak(jarak: number): number {
  const sisa = (VOICE.jarakMaks - jarak) / (VOICE.jarakMaks - VOICE.jarakPenuh);
  return batasi(sisa, 0, 1) ** 2;
}

/** Voice hantu hanya terdengar dari dekat. */
export const peredamHantu = (jarak: number): number => batasi(1 - jarak / HANTU.suara, 0, 1);

/** Mengubah volume terkalibrasi menjadi jarak terdengar monster. */
export function jarakDariVolume(volume: number): number {
  if (!(volume >= VOLUME.ambang)) return 0;
  const titik = [
    [VOLUME.pelan, JARAK_SUARA.bicaraPelan],
    [VOLUME.normal, JARAK_SUARA.bicaraNormal],
    [VOLUME.teriak, JARAK_SUARA.teriak],
  ] as const;
  if (volume <= titik[0][0]) return titik[0][1];
  for (let i = 1; i < titik.length; i++) {
    const [v0, j0] = titik[i - 1]!;
    const [v1, j1] = titik[i]!;
    if (volume <= v1) return j0 + ((j1 - j0) * Math.log(volume / v0)) / Math.log(v1 / v0);
  }
  return JARAK_SUARA.teriak;
}

export type CaraGerak = 'diam' | 'jongkok' | 'jalan' | 'lari';

export function jarakLangkah(cara: CaraGerak): number {
  return cara === 'diam' ? 0 : JARAK_SUARA[cara];
}

/** Kekuatan suara di telinga monster. Nilai 1 tepat di batas terdengar. */
export function kekuatanSuara(jangkauan: number, jarak: number, terhalang: boolean): number {
  const efektif = terhalang ? jangkauan * (1 - POTONGAN_DINDING) : jangkauan;
  return efektif / Math.max(jarak, 0.5);
}

export function suaraTerkeras(
  telinga: Titik3,
  daftar: readonly SumberSuara[],
  terhalang: (dari: Titik3, ke: Titik3) => boolean,
): SumberSuara | null {
  let terbaik: SumberSuara | null = null;
  let puncak = 1;
  for (const s of daftar) {
    const jarak = jarak3(telinga, s);
    if (s.jangkauan <= 0 || s.jangkauan < jarak) continue;
    const kuat = kekuatanSuara(s.jangkauan, jarak, terhalang(telinga, s));
    if (kuat >= puncak) {
      puncak = kuat;
      terbaik = s;
    }
  }
  return terbaik;
}

export interface HasilKalibrasi {
  penguatan: number;
  /** Volume terkalibrasi yang masih dianggap hening. */
  ambang: number;
}

const median = (angka: number[]) => [...angka].sort((a, b) => a - b)[angka.length >> 1] ?? 0;

/** Menghitung penguatan supaya bicara normal setiap mikrofon bernilai volume 1. */
export function hitungKalibrasi(rmsDiam: number[], rmsBicara: number[]): HasilKalibrasi | null {
  const latar = Math.max(median(rmsDiam), KALIBRASI.rmsDiamAwal / KALIBRASI.penguatanMaks);
  const bicara = rmsBicara.filter((r) => r > latar * KALIBRASI.rasioBicara);
  if (bicara.length < KALIBRASI.minCuplikanBicara) return null;
  const penguatan = batasi(KALIBRASI.rmsNormal / median(bicara), KALIBRASI.penguatanMin, KALIBRASI.penguatanMaks);
  const volumeLatar = (latar * penguatan) / KALIBRASI.rmsNormal;
  return { penguatan, ambang: batasi(volumeLatar * 2, VOLUME.ambang, VOLUME.pelan) };
}
