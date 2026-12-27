import type { Bangunan, Potongan } from '../bersama/bangun';
import { selesai, sudutPutar } from '../bersama/bangun';
import type { KeadaanTim } from '../bersama/perlengkapan';
import { goyangKapak } from '../bersama/santai';
import type { Titik3 } from '../bersama/suara';
import { KAPAK } from '../data/hadiah';
import { adalahKursi, BANGUN } from '../data/markas';
import { PANDANG_BANGUNAN } from '../data/tampilan';
import { arahLihat, potonganDibidik } from './antarmuka/bidik-markas';
import type { Kendali } from './antarmuka/kendali';
import type { LayarMarkas } from './antarmuka/layar-markas';
import { ModeBangun } from './antarmuka/mode-bangun';
import type { Petunjuk } from './antarmuka/petunjuk';
import { bangunanDipakai, latihan, petunjukBangunan, petunjukBongkar, petunjukRancangan } from './antarmuka/petunjuk-markas';
import type { RupaMarkas } from './dunia/rupa-markas';
import { diPotongan, kursiDi, tempatDuduk } from './jaringan/markas';
import type { AksiTim } from './jaringan/simulasi';


export interface DuniaMarkas {
  tim: KeadaanTim;
  id: number;
  bangunan: Bangunan;
  rupa: RupaMarkas | null;
  /** Titik mata pemain. */
  mata: Titik3;
  kerja: number;
  /** Sedang duduk di kursi. */
  dikursi: boolean;
}

/** Letak mata dan titik yang dilihat di dunia untuk sebuah bangunan, dari sisi tempat pemain berdiri. */
export function pandangBangunan(p: Potongan, dari: { x: number; z: number }): { mata: Titik3; lihat: Titik3; redup: number } | null {
  const data = PANDANG_BANGUNAN[p.jenis];
  if (!data) return null;
  const sudut = sudutPutar(p.putar);
  const [c, s] = [Math.cos(sudut), Math.sin(sudut)];
  const depan = (dari.x - p.x) * s + (dari.z - p.z) * c;
  const sisi = data.duaSisi && depan < 0 ? -1 : 1;
  const keDunia = ([x, y, z]: readonly [number, number, number]): Titik3 => ({ x: p.x + sisi * (x * c + z * s), y: p.y + y, z: p.z + sisi * (z * c - x * s) });
  return { mata: keDunia(data.mata), lihat: keDunia(data.lihat), redup: data.redup };
}

/** Semua yang bisa dilakukan pemain sendiri selama berada di markas. */
export class KendaliMarkas {
  readonly bangun: ModeBangun;
  onAksi: (a: AksiTim) => void = () => {};
  /** Kamera diminta mendekat ke bangunan yang dipakai. Mengembalikan lama gerakannya, dalam detik. */
  onDekati: (p: { mata: Titik3; lihat: Titik3; redup: number; bangunan?: Potongan }) => number = () => 0;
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
    return !!this.dunia?.dikursi || (this.kendali.jongkok && this.dipakai?.jenis === 'apiUnggun');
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
    if (adalahKursi(q.jenis)) return this.duduki(q, d);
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
        const pandang = pandangBangunan(q, d.mata);
        this.layar.buka(q.jenis as Parameters<LayarMarkas['buka']>[0], pandang ? this.onDekati({ ...pandang, bangunan: q }) : 0);
    }
  }

  /** Kamera ikut berbalik membelakangi kursinya. */
  private duduki(q: Potongan, d: DuniaMarkas): void {
    this.onAksi({ a: 'duduk', n: q.n });
    if (d.dikursi) return;
    this.kendali.jongkok = false;
    const [t] = tempatDuduk(q).sort((a, b) => Math.hypot(a.x - d.mata.x, a.z - d.mata.z) - Math.hypot(b.x - d.mata.x, b.z - d.mata.z));
    if (t) this.kendali.putar = Math.atan2(-t.arahX, -t.arahZ);
  }

  /** Dihitung setiap bingkai: rancangan yang dibidik, bangunan yang dilihat, dan petunjuknya. */
  gerak(d: DuniaMarkas): Petunjuk | null {
    this.dunia = d;
    const { kendali } = this;
    const arah = arahLihat(kendali.putar, kendali.angguk);
    const dibidik = potonganDibidik(d.bangunan, d.mata, arah, BANGUN.jangkau);
    this.rancangan = dibidik && !selesai(dibidik) && diPotongan(dibidik, d.mata, BANGUN.jangkauIsi) ? dibidik : null;
    this.dipakai = (d.dikursi && kursiDi(d.bangunan.semua.values(), d.mata)) || bangunanDipakai(d.bangunan, dibidik, { x: d.mata.x, z: d.mata.z }, arah);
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
