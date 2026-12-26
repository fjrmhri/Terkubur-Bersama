/** Satu nada: ketukan mulai, nada menurut nomor MIDI, lama dalam ketukan, dan kuat. */
export interface Not {
  mulai: number;
  nada: number;
  lama: number;
  kuat: number;
}

const HURUF: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/**
 * Membaca baris nada, misalnya `D3:2 F3+A3 -:1 | C#4:0.5@0.6`.
 * `:` lama dalam ketukan (bawaannya memakai lama sebelumnya), `@` kuat, `+` akor, `-` diam, `|` hanya pembatas.
 */
export function bacaNada(baris: string): { not: Not[]; panjang: number } {
  const not: Not[] = [];
  let ketuk = 0;
  let lama = 1;
  for (const kata of baris.split(/[\s|]+/).filter(Boolean)) {
    const cocok = /^([^:@]+)(?::([\d.]+))?(?:@([\d.]+))?$/.exec(kata);
    if (!cocok) throw new Error(`Nada tidak terbaca: ${kata}`);
    lama = cocok[2] ? Number(cocok[2]) : lama;
    if (cocok[1] !== '-') {
      for (const n of cocok[1]!.split('+')) {
        const m = /^([A-G])(#|b)?(\d)$/.exec(n);
        if (!m) throw new Error(`Nada tidak dikenal: ${n}`);
        not.push({ mulai: ketuk, nada: HURUF[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1), lama, kuat: cocok[3] ? Number(cocok[3]) : 1 });
      }
    }
    ketuk += lama;
  }
  return { not, panjang: ketuk };
}
