import { beforeAll, describe, expect, it } from 'vitest';
import { Fisika, MASUKAN_DIAM, type Masukan } from '../../bersama/gerak';
import type { Monster } from '../../bersama/monster';
import type { Ruangan, Titik } from '../../bersama/ruangan';
import { KAWANAN, type IdMonster } from '../../data/monster';
import { Simulasi } from './simulasi';

beforeAll(() => Fisika.siapkan());

function arena(jenis: IdMonster, letak: Titik[], pemain: Titik = { x: 0, z: 0 }): { sim: Simulasi; m: Monster[] } {
  const ruangan: Ruangan = {
    seed: 1, ukuran: 60, benda: [], objek: [], munculPemain: [pemain], arahMuncul: 0, lilin: [], wilayah: 1, bagian: [], lorong: [],
    penghuni: letak.map((t) => ({ jenis, bagian: 0, patroli: [t] })),
  };
  const sim = new Simulasi(ruangan, new Fisika(ruangan));
  sim.tambah(1, { ...pemain, y: 0 });
  return { sim, m: [...sim.monster.values()] };
}
const kejar = (m: Monster, t: Titik & { id: number }) => (m as unknown as { kejar(t: Titik & { id: number }): void }).kejar(t);
let nomor = 0;
function jalan(sim: Simulasi, detik: number, setiap: () => void = () => {}, masukan: Partial<Masukan> = {}): void {
  for (let i = 0; i < detik * 20; i++) {
    sim.terima(1, [{ ...MASUKAN_DIAM, ...masukan, nomor: ++nomor }]);
    sim.pemain.get(1)!.nyawa = 100;
    sim.langkah();
    setiap();
  }
}

describe('kawanan monster', () => {
  it('yang pertama menemukan pemain memanggil kawan di dekatnya setelah ancang-ancang', () => {
    const { sim, m } = arena('siTelinga', [{ x: 0, z: -20 }, { x: 5, z: -20 }, { x: 25, z: -20 }]);
    kejar(m[0]!, { id: 1, x: 0, z: 0 });
    jalan(sim, 0.4);
    expect(m[1]!.keadaan).toBe('patroli');
    jalan(sim, 0.5);
    expect(m[1]!.keadaan).toBe('mencari');
    expect(m[2]!.keadaan).toBe('patroli');
  });

  it('panggilannya batal kalau pemanggilnya mati lebih dulu', () => {
    const { sim, m } = arena('siTelinga', [{ x: 0, z: -20 }, { x: 5, z: -20 }]);
    kejar(m[0]!, { id: 1, x: 0, z: 0 });
    jalan(sim, 0.3);
    sim.monster.delete(m[0]!.id);
    jalan(sim, 1);
    expect(m[1]!.keadaan).toBe('patroli');
  });

  it('paling banyak dua yang menyerang bersamaan, sisanya menyebar mengelilingi pemain', () => {
    const { sim, m } = arena('rusaTanpaKulit', [-6, -3, 0, 3, 6].map((x) => ({ x, z: -7 })));
    for (const x of m) kejar(x, { id: 1, x: 0, z: 0 });
    let [terbanyak, menyerang, lebar] = [0, 0, 0];
    jalan(sim, 12, () => {
      const serentak = m.filter((x) => x.gerakanKe >= 0).length;
      terbanyak = Math.max(terbanyak, serentak);
      menyerang += serentak;
      const p = sim.pemain.get(1)!.gerak;
      if (m.some((x) => x.z > p.z + 1.5) && m.some((x) => x.z < p.z - 1.5)) lebar++;
    });
    expect(menyerang).toBeGreaterThan(0);
    expect(terbanyak).toBeLessThanOrEqual(KAWANAN.penyerang);
    expect(lebar).toBeGreaterThan(40);
  });

  it('monster yang tenang berdiri menyimak dulu sebelum mendatangi suara pertama', () => {
    const { sim, m } = arena('siTelinga', [{ x: 0, z: -9 }]);
    const [x] = m;
    jalan(sim, 0.2);
    for (let i = 0; i < 200 && x!.keadaan === 'patroli'; i++) jalan(sim, 0.05, () => {}, { volume: 1.5 });
    expect(x!.keadaan).toBe('curiga');
    const awal = { x: x!.x, z: x!.z };
    jalan(sim, 0.8);
    expect(Math.hypot(x!.x - awal.x, x!.z - awal.z)).toBeLessThan(0.05);
    jalan(sim, 1.5);
    expect(Math.hypot(x!.x - awal.x, x!.z - awal.z)).toBeGreaterThan(0.5);
  });

  it('menebak arah lari pemain setelah jejaknya hilang', () => {
    const { sim, m } = arena('rusaTanpaKulit', [{ x: 0, z: -8 }]);
    const p = sim.pemain.get(1)!;
    const [x] = m;
    kejar(x!, { id: 1, x: 0, z: 0 });
    let lari = 0;
    // Pemain berlari ke timur, lalu lenyap dari dunia.
    jalan(sim, 1.5, () => {
      p.gerak.x = lari += 0.25;
      p.gerak.z = 0;
    });
    const hilangDi = p.gerak.x;
    p.gerak.x = -28;
    p.gerak.z = 28;
    let terjauh = 0;
    jalan(sim, 6, () => {
      p.gerak.x = -28;
      p.gerak.z = 28;
      terjauh = Math.max(terjauh, x!.x);
    }, { jongkok: true });
    expect(terjauh).toBeGreaterThan(hilangDi + 2);
  });
});
