import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry } from 'three';
import { sudutPutar, type Potongan } from '../../bersama/bangun';
import { BAHAN, type Bahan, type Hasil } from '../../data/bahan';
import { TITIK_OLAH, type TempatOlah } from '../../data/tampilan';
import { gabungBersama, olah } from './bentuk';
import type { KumpulanPendar } from './pendar';

/** Yang baru terjadi di bangunan yang sedang dilihat. */
export type KejadianOlah = { jenis: 'buat'; resep: Hasil; warna: number } | { jenis: 'makan' } | { jenis: 'jiwa' };

export const adalahTempatOlah = (j: string): j is TempatOlah => j in TITIK_OLAH;

const TINGGI_JATUH = 0.85;
const JEDA_JATUH = 0.13;
/** Potongan yang dijatuhkan paling banyak sekali membuat. */
const JATUH_MAKS = 7;
/** Cairan di bawah cahaya lentera cepat memutih, jadi warnanya diredupkan. */
const GELAP_CAIRAN = 0.5;
const GAYA = 5.2;
const PUKULAN = 3;
const LAMA_PUKUL = 0.34;

const rupa = (g: BufferGeometry, warna: number, o: Partial<Parameters<typeof olah>[1]> = {}) => olah(g, { warna, goyang: 0.006, ragam: 0.35, ...o });
const RUPA_BAHAN: Record<Bahan, () => BufferGeometry[]> = {
  makanan: () => [rupa(new ConeGeometry(0.028, 0.12, 7), 0xb8622a, { putar: [Math.PI, 0, 0] }), rupa(new ConeGeometry(0.018, 0.05, 5), 0x5a7a3a, { posisi: [0, 0.08, 0] })],
  herbal: () => [0, 2.1, 4.2].map((s) => rupa(new ConeGeometry(0.026, 0.11, 4), 0x5f8a45, { putar: [0.7, s, 0], posisi: [Math.sin(s) * 0.03, 0.03, Math.cos(s) * 0.03] })),
  kulit: () => [rupa(new BoxGeometry(0.1, 0.012, 0.075, 3, 1, 2), 0x7a5234, { goyang: 0.014 })],
  bijih: () => [rupa(new IcosahedronGeometry(0.05, 0), 0x8a8f96, { goyang: 0.014 })],
  batu: () => [rupa(new IcosahedronGeometry(0.05, 0), 0x6a7076, { goyang: 0.014 })],
  kayu: () => [rupa(new CylinderGeometry(0.022, 0.026, 0.13, 6), 0x6e5334, { putar: [0, 0, 1.1] })],
  inti: () => [rupa(new OctahedronGeometry(0.045, 0), 0x9a4fd0)],
  kristal: () => [rupa(new OctahedronGeometry(0.045, 0), 0xd05a6a)],
  jantung: () => [rupa(new IcosahedronGeometry(0.05, 1), 0x8e1f1f)],
  serpihan: () => [rupa(new OctahedronGeometry(0.03, 0), 0x8e1f1f)],
};
const palu = () => gabungBersama('olahan:palu', () => [rupa(new CylinderGeometry(0.014, 0.017, 0.34, 6), 0x6e5334, { posisi: [0, 0, 0.17], putar: [Math.PI / 2, 0, 0] }), rupa(new BoxGeometry(0.07, 0.075, 0.13), 0x70767c, { posisi: [0, 0, 0], putar: [0, Math.PI / 2, 0] })]);

interface Jatuhan {
  mesh: Mesh;
  tunda: number;
  laju: number;
  putar: number;
}

/** Yang bergerak di bangunan selama layarnya terbuka: bahan yang jatuh, kuah yang berganti warna, palu, dan jiwa yang naik. */
export class Olahan {
  readonly grup = new Group();
  private readonly pusat: Vector3;
  private readonly isi: Mesh<BufferGeometry, MeshLambertMaterial> | null = null;
  private readonly warna = new Color();
  private readonly tujuan = new Color();
  private readonly palu: Mesh | null = null;
  private jatuhan: Jatuhan[] = [];
  /** Sisa waktu mendidih kuat setelah bahannya masuk. */
  private didih = 0;
  private pukul = 0;
  private jiwa = 0;
  private fase = 0;

  constructor(private readonly tempat: TempatOlah, p: Potongan) {
    const { titik, jari, warna } = TITIK_OLAH[tempat];
    this.grup.position.set(p.x, p.y, p.z);
    this.grup.rotation.y = sudutPutar(p.putar);
    this.pusat = new Vector3(...titik);
    this.warna.setHex(warna);
    this.tujuan.copy(this.warna);
    if (tempat === 'dapur' || tempat === 'alkimia') {
      const g = tempat === 'dapur' ? new CylinderGeometry(jari, jari, 0.012, 22) : new SphereGeometry(jari, 14, 10);
      this.isi = new Mesh(g, new MeshLambertMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.1 }));
      this.isi.position.copy(this.pusat);
      this.grup.add(this.isi);
    }
    if (tempat === 'bengkel') {
      this.palu = palu();
      this.palu.visible = false;
      this.grup.add(this.palu);
    }
  }

  terima(k: KejadianOlah): void {
    if (k.jenis === 'makan') this.didih = 2.4;
    else if (k.jenis === 'jiwa') this.jiwa = 1.5;
    else if (this.tempat === 'bengkel') this.pukul = PUKULAN * LAMA_PUKUL;
    else {
      this.tujuan.setHex(k.warna);
      const isi = BAHAN.flatMap((b) => Array<Bahan>(Math.min(5, k.resep[b] ?? 0)).fill(b)).slice(0, JATUH_MAKS);
      const antre = Math.max(0, ...this.jatuhan.map((j) => j.tunda));
      // Pembuatan beruntun tidak menumpuk bahan lebih dari dua kali.
      if (this.jatuhan.length > JATUH_MAKS * 2) return;
      isi.forEach((b, i) => {
        const mesh = gabungBersama(`olahan:${b}`, RUPA_BAHAN[b]);
        const [s, r] = [Math.random() * 6.28, Math.random() * TITIK_OLAH[this.tempat].jari * 0.6];
        mesh.position.set(this.pusat.x + Math.cos(s) * r, this.pusat.y + TINGGI_JATUH, this.pusat.z + Math.sin(s) * r);
        mesh.visible = false;
        this.grup.add(mesh);
        this.jatuhan.push({ mesh, tunda: antre + (i + 1) * JEDA_JATUH, laju: 0, putar: (Math.random() - 0.5) * 9 });
      });
    }
  }

  gerak(dt: number, pendar: KumpulanPendar): void {
    this.fase += dt;
    this.grup.updateMatrixWorld();
    const { pusat, tempat } = this;
    const { jari } = TITIK_OLAH[tempat];
    const acak = (n: number) => (Math.random() - 0.5) * n;
    const pancar = (x: number, y: number, z: number, o: Omit<Parameters<KumpulanPendar['pancar']>[0], 'x' | 'y' | 'z'>) => {
      const v = this.grup.localToWorld(new Vector3(x, y, z));
      pendar.pancar({ x: v.x, y: v.y, z: v.z, ...o });
    };
    this.didih = Math.max(0, this.didih - dt);
    this.jatuhan = this.jatuhan.filter((j) => {
      if ((j.tunda -= dt) > 0) return true;
      j.mesh.visible = true;
      j.laju += GAYA * dt;
      j.mesh.position.y -= j.laju * dt;
      j.mesh.rotation.x += j.putar * dt;
      j.mesh.rotation.z += j.putar * dt * 0.7;
      if (j.mesh.position.y > pusat.y) return true;
      const { x, z } = j.mesh.position;
      j.mesh.removeFromParent();
      this.didih = Math.max(this.didih, 1.6);
      const warna = this.tujuan.getHex();
      pancar(x, pusat.y + 0.015, z, { lama: 0.5, besar: 0.02, akhir: jari * 0.8, warna, kuat: 0.5, bentuk: 'cincinLantai' });
      for (let i = 0; i < 5; i++) pancar(x, pusat.y + 0.02, z, { vx: acak(0.7), vy: 0.7 + Math.random() * 0.5, vz: acak(0.7), naik: -3.4, lama: 0.4, besar: 0.014, akhir: 0.006, warna, kuat: 0.8, asap: true });
      return false;
    });
    if (this.isi) {
      this.warna.lerp(this.tujuan, Math.min(1, dt * (this.didih ? 2.6 : 0.6)));
      this.isi.material.color.copy(this.warna).multiplyScalar(GELAP_CAIRAN);
      this.isi.material.emissive.copy(this.warna);
      this.isi.position.y = pusat.y + Math.sin(this.fase * 3.1) * 0.003;
      const giat = this.didih > 0 ? 1 : 0.28;
      if (Math.random() < dt * 14 * giat) pancar(pusat.x + acak(jari * 1.4), pusat.y + 0.012, pusat.z + acak(jari * 1.4), { vy: 0.05, lama: 0.35, besar: 0.008, akhir: 0.026, warna: this.warna.getHex(), kuat: 0.55 });
      if (tempat === 'dapur' && Math.random() < dt * 9 * giat) pancar(pusat.x + acak(jari), pusat.y + 0.05, pusat.z + acak(jari), { vx: acak(0.08), vy: 0.32 + Math.random() * 0.15, vz: acak(0.08), seret: 0.4, lama: 1.9, besar: 0.07, akhir: 0.26, warna: 0xb8aa98, warnaAkhir: 0x6a6058, kuat: 0.1, asap: true });
    }
    if (this.palu) this.gerakPalu(dt, pancar);
    if (this.jiwa > 0) {
      this.jiwa -= dt;
      for (let i = 0; i < 2; i++) {
        const s = this.fase * 7 + i * Math.PI;
        const r = 0.34 * (this.jiwa / 1.5) + 0.06;
        pancar(pusat.x + Math.cos(s) * r, pusat.y + (1.5 - this.jiwa) * 0.45, pusat.z + Math.sin(s) * r, { vy: 0.35, lama: 0.8, besar: 0.05, akhir: 0.012, warna: 0xa8dcff, warnaAkhir: 0x2a5a9a, kuat: 0.8 });
      }
    } else if (tempat === 'altarJiwa' && Math.random() < dt * 3) pancar(pusat.x + acak(0.5), pusat.y, pusat.z + acak(0.4), { vy: 0.16, lama: 2.2, besar: 0.014, akhir: 0.006, warna: 0x8fc8f0, kuat: 0.6 });
  }

  lepas(): void {
    this.grup.removeFromParent();
    this.isi?.geometry.dispose();
    this.isi?.material.dispose();
  }

  /** Tiga pukulan di landasan. Percikannya keluar tepat saat palunya menyentuh. */
  private gerakPalu(dt: number, pancar: (x: number, y: number, z: number, o: Omit<Parameters<KumpulanPendar['pancar']>[0], 'x' | 'y' | 'z'>) => void): void {
    const palu = this.palu!;
    const dulu = this.pukul;
    this.pukul = Math.max(0, this.pukul - dt);
    palu.visible = this.pukul > 0;
    if (!palu.visible) return;
    const t = 1 - (this.pukul % LAMA_PUKUL) / LAMA_PUKUL;
    // Naik pelan, lalu turun cepat di seperempat terakhir.
    const angkat = t < 0.7 ? Math.sin((t / 0.7) * Math.PI * 0.5) : Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5);
    const { pusat } = this;
    palu.position.set(pusat.x, pusat.y + 0.04 + angkat * 0.26, pusat.z + 0.02);
    palu.rotation.x = -angkat * 0.9;
    if (Math.floor(dulu / LAMA_PUKUL) === Math.floor(this.pukul / LAMA_PUKUL)) return;
    const acak = (n: number) => (Math.random() - 0.5) * n;
    pancar(pusat.x, pusat.y + 0.03, pusat.z, { lama: 0.16, besar: 0.2, akhir: 0.05, warna: 0xffd9a0, kuat: 1.2, bentuk: 'kilau' });
    for (let i = 0; i < 14; i++) pancar(pusat.x, pusat.y + 0.03, pusat.z, { vx: acak(2.4), vy: 0.5 + Math.random() * 1.3, vz: acak(2.4), naik: -4.2, lama: 0.45 + Math.random() * 0.3, besar: 0.014, akhir: 0.004, warna: 0xffc060, warnaAkhir: 0xc03808, kuat: 1.3 });
  }
}

/** Bibir kuali besar di dapur. */
export const BIBIR_KUALI = (): BufferGeometry => new TorusGeometry(0.315, 0.034, 5, 18).rotateX(Math.PI / 2);
