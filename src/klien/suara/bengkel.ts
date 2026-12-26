import { konteksAudio } from './mikrofon';
import type { Pesanan } from './pekerja-bunyi';
import PekerjaBunyi from './pekerja-bunyi?worker&inline';
import { LAJU, type Gelombang } from './sintesis';

function ubahLaju(x: Gelombang, laju: number): Gelombang {
  if (laju === LAJU) return x;
  const y = new Float32Array(Math.floor((x.length * laju) / LAJU));
  for (let i = 0; i < y.length; i++) {
    const p = (i * LAJU) / laju;
    const n = Math.floor(p);
    y[i] = x[n]! + ((x[n + 1] ?? 0) - x[n]!) * (p - n);
  }
  return y;
}

/** Menyimpan bunyi yang sudah jadi. Yang belum ada dipesan sekali, dan tersedia sesaat kemudian. */
export class Bengkel {
  private readonly jadi = new Map<string, AudioBuffer>();
  private readonly menunggu = new Map<string, ((b: AudioBuffer) => void)[]>();
  private pekerja: Worker | null = null;

  /** Mengembalikan bunyi kalau sudah jadi. `lalu` dipanggil saat bunyi yang dipesan selesai. */
  ambil(pesanan: Pesanan, lalu?: (b: AudioBuffer) => void): AudioBuffer | null {
    const kunci = JSON.stringify(pesanan);
    const ada = this.jadi.get(kunci);
    if (ada) return ada;
    const antre = this.menunggu.get(kunci);
    if (antre) {
      if (lalu) antre.push(lalu);
      return null;
    }
    this.menunggu.set(kunci, lalu ? [lalu] : []);
    this.pekerja ??= this.mulai();
    this.pekerja.postMessage({ kunci, pesanan });
    return null;
  }

  get sisa(): number {
    return this.menunggu.size;
  }

  private mulai(): Worker {
    const p = new PekerjaBunyi();
    p.onmessage = (e: MessageEvent<{ kunci: string; isi: Gelombang[] }>) => {
      const { kunci, isi } = e.data;
      const k = konteksAudio();
      // Konvolver menolak gema yang cuplikannya berbeda dari perangkat pemain.
      const laju = (JSON.parse(kunci) as Pesanan).jenis === 'gema' ? k.sampleRate : LAJU;
      const siap = isi.map((x) => ubahLaju(x, laju));
      const b = k.createBuffer(siap.length, siap[0]!.length, laju);
      siap.forEach((x, i) => b.copyToChannel(x, i));
      this.jadi.set(kunci, b);
      for (const lalu of this.menunggu.get(kunci) ?? []) lalu(b);
      this.menunggu.delete(kunci);
    };
    return p;
  }
}
