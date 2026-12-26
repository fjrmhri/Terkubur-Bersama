import { LAPIS_MUSIK, type IdAlat, type LapisMusik } from '../../data/musik/bentuk';
import { MUAT_LAGU, type IdLagu } from '../../data/musik';
import { ALAT, frekuensi, type DataAlat } from './alat-musik';
import type { Bengkel } from './bengkel';
import { bacaNada, type Not } from './not';

/** Nada dijadwalkan sejauh ini ke depan, dalam detik, supaya tidak tersendat saat tab diperlambat. */
const DEPAN = 0.7;
const LAMA_SILANG = 2.2;
/** Lapis di bawah volume ini dianggap diam dan tidak dijadwalkan. */
const DIAM = 0.02;

interface Barisan {
  lapis: LapisMusik;
  alat: IdAlat;
  not: Not[];
  panjang: number;
  kuat: number;
  setiap: number;
  /** Nomor nada berikutnya, dihitung dari awal lagu. */
  ke: number;
}

class Pemutar {
  readonly keluar: GainNode;
  private readonly lapis: Record<LapisMusik, GainNode>;
  private readonly sasaran: Record<LapisMusik, number> = { tenang: 0, waspada: 0, bertarung: 0, bos: 0 };
  private readonly mulai: number;

  constructor(private readonly k: AudioContext, readonly id: IdLagu, private readonly ketuk: number, private readonly barisan: Barisan[], tujuan: AudioNode, private readonly bengkel: Bengkel) {
    this.keluar = k.createGain();
    this.keluar.gain.value = 0;
    this.keluar.connect(tujuan);
    this.lapis = Object.fromEntries(LAPIS_MUSIK.map((l) => {
      const g = k.createGain();
      g.gain.value = 0;
      g.connect(this.keluar);
      return [l, g];
    })) as Record<LapisMusik, GainNode>;
    this.mulai = k.currentTime + 0.25;
  }

  atur(kuat: Record<LapisMusik, number>): void {
    for (const l of LAPIS_MUSIK) {
      if (kuat[l] === this.sasaran[l]) continue;
      this.lapis[l].gain.setTargetAtTime(kuat[l], this.k.currentTime, kuat[l] > this.sasaran[l] ? 0.5 : 1.4);
      this.sasaran[l] = kuat[l];
    }
  }

  jadwalkan(): void {
    const detik = 60 / this.ketuk;
    const kini = this.k.currentTime;
    for (const b of this.barisan) {
      const bunyi = this.sasaran[b.lapis] > DIAM || this.lapis[b.lapis].gain.value > DIAM;
      for (;;) {
        const putaran = Math.floor(b.ke / b.not.length);
        const n = b.not[b.ke % b.not.length]!;
        const waktu = this.mulai + (putaran * b.panjang + n.mulai) * detik;
        if (waktu > kini + DEPAN) break;
        b.ke++;
        // Nada yang terlewat selama tab tertidur tidak dikejar.
        if (bunyi && putaran % b.setiap === 0 && waktu > kini - 0.05) this.bunyikan(b, n, Math.max(kini, waktu), n.lama * detik);
      }
    }
  }

  private bunyikan(b: Barisan, n: Not, waktu: number, lama: number): void {
    const alat: DataAlat = ALAT[b.alat];
    const contoh = alat.contoh.reduce((a, c) => (Math.abs(c - n.nada) < Math.abs(a - n.nada) ? c : a));
    const bunyi = this.bengkel.ambil({ jenis: 'alat', id: b.alat, contoh });
    if (!bunyi) return;
    const s = this.k.createBufferSource();
    s.buffer = bunyi;
    s.playbackRate.value = frekuensi(n.nada) / frekuensi(contoh);
    const g = this.k.createGain();
    const kuat = n.kuat * b.kuat * alat.kuat;
    s.start(waktu);
    if (alat.naik) {
      const lepas = alat.lepas ?? 0.3;
      const naik = Math.min(alat.naik, lama * 0.6);
      g.gain.setValueAtTime(0, waktu);
      g.gain.linearRampToValueAtTime(kuat, waktu + naik);
      g.gain.setValueAtTime(kuat, waktu + Math.max(naik, lama));
      g.gain.linearRampToValueAtTime(0, waktu + Math.max(naik, lama) + lepas);
      s.stop(waktu + Math.max(naik, lama) + lepas + 0.05);
    } else g.gain.value = kuat;
    s.connect(g).connect(this.lapis[b.lapis]);
  }

  /** Memesan contoh nada lebih dulu, supaya nada pertama tidak hilang. */
  siapkan(): void {
    for (const b of this.barisan) for (const c of new Set(b.not.map((n) => (ALAT[b.alat] as DataAlat).contoh.reduce((a, d) => (Math.abs(d - n.nada) < Math.abs(a - n.nada) ? d : a))))) this.bengkel.ambil({ jenis: 'alat', id: b.alat, contoh: c });
  }

  pudarkan(kuat: number): void {
    this.keluar.gain.setTargetAtTime(kuat, this.k.currentTime, LAMA_SILANG / 3);
  }

  lepas(): void {
    this.keluar.disconnect();
  }
}

/** Memutar satu lagu dengan empat lapis yang menyatu menurut bahaya. */
export class Musik {
  private kini: Pemutar | null = null;
  private diminta: IdLagu | null = null;
  private lapis: Record<LapisMusik, number> = { tenang: 1, waspada: 0, bertarung: 0, bos: 0 };

  constructor(private readonly k: AudioContext, private readonly tujuan: AudioNode, private readonly bengkel: Bengkel) {}

  get lagu(): IdLagu | null {
    return this.kini?.id ?? null;
  }

  /** Mengunduh lagu tanpa memutarnya. */
  unduh(id: IdLagu): void {
    void MUAT_LAGU[id]?.().catch(() => {});
  }

  putar(id: IdLagu | null): void {
    if (id === this.diminta) return;
    this.diminta = id;
    const lama = this.kini;
    if (lama) {
      lama.pudarkan(0);
      setTimeout(() => lama.lepas(), LAMA_SILANG * 2_500);
      this.kini = null;
    }
    const muat = id && MUAT_LAGU[id];
    if (!muat) return;
    muat().then(({ default: lagu }) => {
      if (this.diminta !== id) return;
      const barisan = LAPIS_MUSIK.flatMap((lapis) => (lagu.lapis[lapis] ?? []).map((s): Barisan => ({ lapis, alat: s.alat, ...bacaNada(s.nada), kuat: s.kuat ?? 1, setiap: s.setiap ?? 1, ke: 0 })));
      this.kini = new Pemutar(this.k, id, lagu.ketuk, barisan, this.tujuan, this.bengkel);
      this.kini.siapkan();
      this.kini.atur(this.lapis);
      this.kini.pudarkan(1);
    }).catch(() => {
      // Tanpa berkas musik, permainan tetap berjalan. Dicoba lagi saat lagunya diminta berikutnya.
      if (this.diminta === id) this.diminta = null;
    });
  }

  atur(lapis: Record<LapisMusik, number>): void {
    this.lapis = lapis;
    this.kini?.atur(lapis);
  }

  jadwalkan(): void {
    this.kini?.jadwalkan();
  }
}
