import { kotakPotongan, sudutPutar, tapak, type Bangunan, type Potongan } from '../../bersama/bangun';
import type { Titik3 } from '../../bersama/suara';
import { BANGUN, type IdPotongan } from '../../data/markas';

/** Jarak rancangan di depan pemain kalau bidikannya tidak mengenai lantai. */
const JAUH_BAWAAN = 5;

export const arahLihat = (putar: number, angguk: number): Titik3 => {
  const c = Math.cos(angguk);
  return { x: -Math.sin(putar) * c, y: Math.sin(angguk), z: -Math.cos(putar) * c };
};

const kotakBidik = (jenis: IdPotongan) => {
  const k = kotakPotongan(jenis);
  return k.length ? k : [{ x: 0, y: 0.15, z: 0, lebar: jenis === 'tikar' ? 1.8 : 0.5, tinggi: 0.3, dalam: jenis === 'tikar' ? 1.2 : 0.5 }];
};

/** Potongan pertama yang dikenai bidikan, atau null. */
export function potonganDibidik(b: Bangunan, asal: Titik3, arah: Titik3, jauh: number): Potongan | null {
  let pilih: Potongan | null = null;
  let terdekat = jauh;
  for (const p of b.semua.values()) {
    const [l, d] = tapak(p);
    if (Math.hypot(p.x - asal.x, p.z - asal.z) > jauh + Math.max(l, d)) continue;
    const s = sudutPutar(p.putar);
    const [c, n] = [Math.cos(s), Math.sin(s)];
    const [dx, dz] = [asal.x - p.x, asal.z - p.z];
    const o = [dx * c - dz * n, asal.y - p.y, dx * n + dz * c];
    const a = [arah.x * c - arah.z * n, arah.y, arah.x * n + arah.z * c];
    for (const k of kotakBidik(p.jenis)) {
      const tengah = [k.x, k.y, k.z];
      const separuh = [k.lebar / 2, k.tinggi / 2, k.dalam / 2];
      let masuk = 0;
      let keluar = terdekat;
      for (let i = 0; i < 3 && masuk <= keluar; i++) {
        const [t1, t2] = [(tengah[i]! - separuh[i]! - o[i]!) / a[i]!, (tengah[i]! + separuh[i]! - o[i]!) / a[i]!];
        if (Number.isNaN(t1) || Number.isNaN(t2)) continue;
        masuk = Math.max(masuk, Math.min(t1, t2));
        keluar = Math.min(keluar, Math.max(t1, t2));
      }
      if (masuk > keluar || masuk >= terdekat) continue;
      terdekat = masuk;
      pilih = p;
    }
  }
  return pilih;
}

/** Titik di bidang lantai yang dibidik, paling jauh sejangkauan tangan. */
export function titikBidik(asal: Titik3, arah: Titik3, lantai: number): { x: number; z: number } {
  const datar = Math.hypot(arah.x, arah.z) || 1;
  const t = (lantai * BANGUN.tinggiLantai - asal.y) / arah.y;
  const jauh = Math.min(BANGUN.jangkau - 1, t > 0 ? t * datar : JAUH_BAWAAN);
  return { x: asal.x + (arah.x / datar) * jauh, z: asal.z + (arah.z / datar) * jauh };
}
