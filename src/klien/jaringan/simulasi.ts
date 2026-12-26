import { buatAcak } from '../../bersama/acak';
import { caraGerak, dorong, Fisika, keadaanAwal, langkahGerak, tinggiMata, type KeadaanGerak, type Masukan } from '../../bersama/gerak';
import { Kisi } from '../../bersama/navigasi';
import { OtakMonster, type KeadaanMonster, type LingkunganMonster } from '../../bersama/otak-monster';
import { jarakDariVolume, jarakLangkah } from '../../bersama/suara';
import { JARINGAN } from '../../data/jaringan';
import { SI_TELINGA } from '../../data/monster';
import type { Ruangan } from '../../data/ruangan-uji';

export interface PotretPemain extends KeadaanGerak {
  id: number;
  /** Nomor masukan terakhir yang sudah dihitung host. */
  nomor: number;
  putar: number;
  angguk: number;
  volume: number;
  /** Jarak suara pemain terdengar monster, dalam meter. */
  jarakSuara: number;
}

export interface PotretMonster {
  keadaan: KeadaanMonster;
  x: number;
  z: number;
  arah: number;
  laju: number;
  ancang: number;
}

export interface Potret {
  waktu: number;
  monster: PotretMonster;
  pemain: PotretPemain[];
}

interface PemainSimulasi {
  id: number;
  gerak: KeadaanGerak;
  terakhir: Masukan;
  antre: Masukan[];
  jatah: number;
  jarakSuara: number;
}

const DT_MASUKAN = 1 / JARINGAN.masukanPerDetik;
const DIAM: Masukan = {
  nomor: 0, maju: 0, samping: 0, lari: false, jongkok: false, lompat: false, hindar: false, putar: 0, angguk: 0, volume: 0,
};

/** Simulasi yang dijalankan host: gerak semua pemain dan monster. */
export class Simulasi {
  readonly dt = 1 / JARINGAN.simulasiPerDetik;
  waktu = 0;
  private readonly pemain = new Map<number, PemainSimulasi>();
  private readonly monster: OtakMonster;
  private readonly lingkungan: LingkunganMonster;

  constructor(
    private readonly ruangan: Ruangan,
    private readonly fisika: Fisika,
    awal: Potret | null = null,
  ) {
    const kisi = new Kisi(ruangan, SI_TELINGA.jariJari, SI_TELINGA.tinggi);
    this.lingkungan = {
      terhalang: fisika.terhalang,
      cariJalur: (dari, ke) => kisi.cari(dari, ke),
      acak: buatAcak(ruangan.seed),
    };
    if (awal) {
      this.waktu = awal.waktu;
      this.monster = new OtakMonster(SI_TELINGA, ruangan.patroli, awal.monster.x, awal.monster.z);
      this.monster.lanjutkan(awal.monster.keadaan, awal.monster.arah);
      for (const p of awal.pemain) {
        this.pasang(p.id, { ...p }, { ...DIAM, nomor: p.nomor, putar: p.putar, angguk: p.angguk });
      }
    } else {
      this.monster = new OtakMonster(SI_TELINGA, ruangan.patroli);
    }
  }

  get idPemain(): number[] {
    return [...this.pemain.keys()];
  }

  tambah(id: number, posisi?: { x: number; y: number; z: number }): void {
    if (this.pemain.has(id)) return;
    const titik = this.ruangan.munculPemain;
    const batas = this.ruangan.ukuran / 2;
    const wajar =
      posisi &&
      [posisi.x, posisi.y, posisi.z].every(Number.isFinite) &&
      Math.max(Math.abs(posisi.x), Math.abs(posisi.z)) < batas &&
      posisi.y >= -0.1 &&
      posisi.y < batas;
    const p = titik[this.pemain.size % titik.length]!;
    this.pasang(id, wajar ? keadaanAwal(posisi.x, posisi.y, posisi.z) : keadaanAwal(p.x, 0, p.z), DIAM);
  }

  hapus(id: number): void {
    this.pemain.delete(id);
  }

  terima(id: number, masukan: readonly Masukan[]): void {
    const p = this.pemain.get(id);
    if (!p) return;
    for (const m of masukan) {
      const akhir = p.antre.at(-1)?.nomor ?? p.terakhir.nomor;
      if (m.nomor > akhir) p.antre.push(m);
    }
    const lebih = p.antre.length - JARINGAN.maksAntreanMasukan;
    if (lebih > 0) p.antre.splice(0, lebih);
  }

  /** Satu langkah simulasi. Mengembalikan nomor pemain yang terpukul. */
  langkah(): number[] {
    this.waktu += this.dt * 1000;
    for (const p of this.pemain.values()) this.gerakkan(p);

    const semua = [...this.pemain.values()];
    const pukulan = this.monster.langkah(
      this.dt,
      semua.map((p) => ({
        id: p.id,
        x: p.gerak.x,
        y: p.gerak.y,
        z: p.gerak.z,
        jongkok: p.gerak.jongkok,
        tinggiMata: tinggiMata(p.gerak.jongkok),
        kebal: p.gerak.sisaHindar > 0,
      })),
      semua.map((p) => ({
        id: p.id,
        x: p.gerak.x,
        y: p.gerak.y + tinggiMata(p.gerak.jongkok),
        z: p.gerak.z,
        jangkauan: p.jarakSuara,
      })),
      this.lingkungan,
    );
    if (!pukulan) return [];
    dorong(this.pemain.get(pukulan.id)!.gerak, pukulan.arahX, pukulan.arahZ);
    return [pukulan.id];
  }

  potret(): Potret {
    const m = this.monster;
    return {
      waktu: this.waktu,
      monster: { keadaan: m.keadaan, x: m.x, z: m.z, arah: m.arah, laju: m.laju, ancang: m.ancang },
      pemain: [...this.pemain.values()].map((p) => ({
        ...p.gerak,
        id: p.id,
        nomor: p.terakhir.nomor,
        putar: p.terakhir.putar,
        angguk: p.terakhir.angguk,
        volume: p.terakhir.volume,
        jarakSuara: p.jarakSuara,
      })),
    };
  }

  private pasang(id: number, gerak: KeadaanGerak, terakhir: Masukan): void {
    this.pemain.set(id, { id, gerak, terakhir, antre: [], jatah: 0, jarakSuara: 0 });
  }

  private gerakkan(p: PemainSimulasi): void {
    // Jatah waktu mencegah masukan yang menumpuk dijalankan lebih cepat dari seharusnya.
    p.jatah = Math.min(p.jatah + this.dt * 1.05, 0.5);
    let suara = 0;
    let dihitung = 0;
    while (p.antre.length && p.jatah >= DT_MASUKAN - 1e-6) {
      const m = p.antre.shift()!;
      p.gerak = langkahGerak(this.fisika, p.gerak, m, DT_MASUKAN);
      p.terakhir = m;
      p.jatah -= DT_MASUKAN;
      dihitung++;
      suara = Math.max(suara, jarakLangkah(caraGerak(m, p.gerak)), jarakDariVolume(m.volume));
    }
    if (dihitung) p.jarakSuara = suara;
    else if (p.jatah >= 0.3) p.jarakSuara = 0;
  }
}
