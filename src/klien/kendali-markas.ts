import type { Bangunan, Potongan } from '../bersama/bangun';
import { selesai } from '../bersama/bangun';
import type { KeadaanTim } from '../bersama/perlengkapan';
import { goyangKapak } from '../bersama/santai';
import type { Titik3 } from '../bersama/suara';
import { KAPAK } from '../data/hadiah';
import { BANGUN } from '../data/markas';
import { arahLihat, potonganDibidik } from './antarmuka/bidik-markas';
import type { Kendali } from './antarmuka/kendali';
import type { LayarMarkas } from './antarmuka/layar-markas';
import { ModeBangun } from './antarmuka/mode-bangun';
import type { Petunjuk } from './antarmuka/petunjuk';
import { bangunanDipakai, latihan, petunjukBangunan, petunjukBongkar, petunjukRancangan } from './antarmuka/petunjuk-markas';
import type { RupaMarkas } from './dunia/rupa-markas';
import type { AksiTim } from './jaringan/simulasi';

const JARAK_ISI = 4.5;

export interface DuniaMarkas {
  tim: KeadaanTim;
  id: number;
  bangunan: Bangunan;
  rupa: RupaMarkas | null;
  /** Titik mata pemain. */
  mata: Titik3;
  kerja: number;
}

/** Semua yang bisa dilakukan pemain sendiri selama berada di markas. */
export class KendaliMarkas {
  readonly bangun: ModeBangun;
  onAksi: (a: AksiTim) => void = () => {};
  private dunia: DuniaMarkas | null = null;
  private rancangan: Potongan | null = null;
  private dipakai: Potongan | null = null;

  constructor(private readonly kendali: Kendali, private readonly layar: LayarMarkas) {
    this.bangun = new ModeBangun(kendali.tombol);
    this.bangun.onAksi = (a) => this.onAksi(a);
  }

  /** Dipanggil saat tim berubah. `tim` kosong berarti tidak sedang di markas. */
  atur(tim: KeadaanTim | null): void {
    this.bangun.atur(tim?.tempat.jenis === 'markas' ? tim.markas : null);
    if (tim?.tempat.jenis === 'markas') return;
    this.dunia = this.rancangan = this.dipakai = null;
  }

  private get melempar(): boolean {
    const d = this.dunia;
    const k = d?.tim.santai.kapak;
    return !!d && k?.id === d.id && k.lemparan.length < KAPAK.lemparan;
  }

  private get duduk(): boolean {
    return this.kendali.jongkok && this.dipakai?.jenis === 'apiUnggun';
  }

  /** Mengembalikan true kalau tombolnya sudah ditangani di sini. */
  tekan(kode: string): boolean {
    const d = this.dunia;
    if (!d) return false;
    const { tombol } = this.kendali;
    if (kode === tombol.bangun) {
      this.bangun.tukar();
      return true;
    }
    if (this.bangun.tekan(kode)) return true;
    if (kode === tombol.serang && this.melempar) {
      this.onAksi({ a: 'kapak', lakukan: 'lempar' });
      return true;
    }
    return false;
  }

  /** Tombol interaksi. Untuk mengisi bahan, tombolnya terus dibaca host selama ditahan. */
  interaksi(): void {
    if (this.rancangan) return this.onAksi({ a: 'isi', n: this.rancangan.n });
    const q = this.dipakai;
    const d = this.dunia;
    if (!q || !d || this.bangun.terbuka) return;
    switch (q.jenis) {
      case 'apiUnggun': {
        const berdiri = this.duduk;
        this.kendali.jongkok = !berdiri;
        if (!berdiri) this.kendali.putar = Math.atan2(d.mata.x - q.x, d.mata.z - q.z);
        return;
      }
      case 'kolam':
        return this.onAksi({ a: 'pancing' });
      case 'papanKapak':
        return this.melempar ? undefined : this.onAksi({ a: 'kapak', lakukan: 'mulai' });
      case 'arena':
        if (d.tim.santai.duel.babak !== 'pilih') return latihan(d.tim) ? this.onAksi({ a: 'duel', lakukan: 'selesai' }) : undefined;
        return this.layar.buka('arena');
      default:
        this.layar.buka(q.jenis as Parameters<LayarMarkas['buka']>[0]);
    }
  }

  /** Dihitung setiap bingkai: rancangan yang dibidik, bangunan yang dilihat, dan petunjuknya. */
  gerak(d: DuniaMarkas): Petunjuk | null {
    this.dunia = d;
    const { kendali } = this;
    const arah = arahLihat(kendali.putar, kendali.angguk);
    const dibidik = potonganDibidik(d.bangunan, d.mata, arah, BANGUN.jangkau);
    const dekat = dibidik && potonganDibidik(d.bangunan, d.mata, arah, JARAK_ISI) === dibidik;
    this.rancangan = dibidik && dekat && !selesai(dibidik) ? dibidik : null;
    this.dipakai = bangunanDipakai(d.bangunan, dibidik, { x: d.mata.x, z: d.mata.z });
    if (this.bangun.terbuka) {
      const { p, alasan } = this.bangun.bidik(d.mata, arah, d.bangunan, dibidik);
      // Rancangan yang sedang dibidik tidak ditutupi hantu yang tidak bisa ditaruh.
      d.rupa?.pratinjau(alasan && dibidik ? null : p, !alasan);
      if (this.rancangan) return petunjukRancangan(this.rancangan, d.tim, d.kerja);
      if (dibidik && alasan) return { bisa: false, teks: petunjukBongkar(dibidik) };
      return alasan ? { bisa: false, teks: alasan } : null;
    }
    d.rupa?.pratinjau(null);
    if (this.rancangan) return petunjukRancangan(this.rancangan, d.tim, d.kerja);
    return this.dipakai && petunjukBangunan(this.dipakai, d.tim, d.id, this.duduk);
  }

  /** Ayunan titik bidik selama melempar kapak, dalam radian. */
  goyang(waktu: number): { x: number; y: number } {
    return this.melempar ? goyangKapak(waktu) : { x: 0, y: 0 };
  }
}
