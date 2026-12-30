import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import { bawaanKosong, type Bawaan, type Senjata } from '../../bersama/perlengkapan';
import type { Penghuni, Ruangan } from '../../bersama/ruangan';
import type { IdMonster } from '../../data/monster';
import type { IdSenjata } from '../../data/senjata';
import type { Tanda } from '../../data/tanda';
import type { Kejadian } from './kejadian';
import { Simulasi } from './simulasi';

export const senjata = (id: IdSenjata, tanda: Tanda = 'api'): Senjata => ({ n: 99, id, level: 1, rarity: 0, stat: [], tanda });
export const bawa = (isi: Partial<Bawaan>): Bawaan => ({ ...bawaanKosong(), ...isi });

export const LAPANG: Ruangan = { seed: 3, ukuran: 80, benda: [], objek: [], munculPemain: [{ x: 0, z: 0 }], arahMuncul: 0, lilin: [], penghuni: [], wilayah: 1, bagian: [], lorong: [] };

/** Lapangan kosong. Pemain di tengah menghadap -z, monster berdiri diam di titik yang diminta. */
export class Arena {
  readonly sim: Simulasi;
  private nomor = 0;
  private langkahKe = 0;
  kejadian: Kejadian[] = [];

  constructor(pemain: Record<number, { di?: [number, number]; pakai?: IdSenjata; bawaan?: Partial<Bawaan> }>, monster: [IdMonster, number, number][] = [], ruangan: Partial<Ruangan> = {}) {
    const penghuni: Penghuni[] = monster.map(([jenis, x, z]) => ({ jenis, bagian: 0, patroli: [{ x, z }] }));
    const r: Ruangan = { ...LAPANG, penghuni, ...ruangan };
    this.sim = new Simulasi(r, new Fisika(r));
    // Critical dimatikan supaya angkanya pasti.
    Object.assign(this.sim, { acak: () => 0.999 });
    for (const [id, p] of Object.entries(pemain)) {
      this.sim.tambah(Number(id), { x: p.di?.[0] ?? 0, y: 0, z: p.di?.[1] ?? 0 });
      if (p.pakai || p.bawaan) this.sim.aturBawaan(Number(id), bawa({ senjata: p.pakai ? senjata(p.pakai) : null, ...p.bawaan }));
    }
  }

  jalan(detik: number, masukan: Record<number, Partial<Masukan>> = {}): Kejadian[] {
    const baru: Kejadian[] = [];
    for (let i = 0; i < Math.round(detik * 20); i++) {
      for (let k = 0; k < (this.langkahKe % 2 ? 1 : 2); k++) {
        this.nomor++;
        for (const id of this.sim.idPemain) this.sim.terima(id, [{ ...MASUKAN_DIAM, ...masukan[id], nomor: this.nomor }]);
      }
      this.langkahKe++;
      this.sim.langkah();
      baru.push(...this.sim.ambilKejadian());
    }
    this.kejadian.push(...baru);
    return baru;
  }

  nyawa(id: number): number {
    return this.sim.monster.get(id)?.nyawa ?? 0;
  }
}
