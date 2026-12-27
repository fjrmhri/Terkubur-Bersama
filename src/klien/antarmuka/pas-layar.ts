/** Ukuran rancangan layar bangunan dalam rem, yaitu jendela 1366 × 650 pada ukuran teks biasa. */
const RANCANGAN = { lebar: 85.3, tinggi: 40.6 };
/** Tinggi baris panel FPS di atas layar bangunan, dalam rem. */
const BARIS_FPS = 1.7;
/** Panel yang tidak bisa digulir dikecilkan sampai menyisakan tepi sebesar ini. */
const TEPI = 14;

/** Layar bangunan boleh membesar sampai segini di layar yang luas. */
const BESAR_MAKS = 1.25;

/** Mengecilkan layar yang rancangannya lebih besar dari ruangnya, misalnya di jendela kecil atau dengan teks besar, dan membesarkannya sampai `maks`. */
export function pasRancangan(u: HTMLElement, ruang?: { lebar: number; tinggi: number }, rancangan = RANCANGAN, maks = BESAR_MAKS): void {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  ruang ??= { lebar: innerWidth, tinggi: innerHeight - (document.body.classList.contains('ada-fps') ? BARIS_FPS * rem : 0) };
  u.style.zoom = String(Math.min(maks, ruang.lebar / (rancangan.lebar * rem), ruang.tinggi / (rancangan.tinggi * rem)));
}

/** Mengecilkan panel yang isinya lebih tinggi dari `ruang`. Dipakai selama kursor terkunci, jadi tidak ada yang bisa digulir. */
export function pasTinggi(u: HTMLElement, ruang = innerHeight - TEPI * 2): void {
  Object.assign(u.style, { zoom: '1', maxHeight: 'none' });
  u.style.zoom = String(Math.min(1, ruang / Math.max(1, u.offsetHeight)));
}
