import { AdditiveBlending, CatmullRomCurve3, type Mesh, type PerspectiveCamera, type Scene, Sprite, SpriteMaterial, Vector3 } from 'three';
import type { KeadaanTim } from '../../bersama/perlengkapan';
import type { Ruangan } from '../../bersama/ruangan';
import { simpulKini } from '../../bersama/tempat';
import { LAMA_ADEGAN } from '../../data/adegan';
import { bosAsli, type IdBos } from '../../data/bos';
import { dataMonster } from '../../data/monster';
import type { JenisBahaya, Kejadian } from '../jaringan/kejadian';
import { EFEK, type Potret, type PotretMonster } from '../jaringan/simulasi';
import { teksturPendar } from './bentuk';
import { HIASAN } from './hiasan';
import { buatRupaMonster, type RupaMonster } from './rupa-monster';
import { TEMA } from './tema';

type Adegan = NonNullable<KeadaanTim['adegan']>;

/** Bahaya yang meletus di sekitar bos saat ia memperkenalkan diri. */
const CIRI_BOS: Record<IdBos, JenisBahaya> = { ibuAkar: 'akar', sisaIbuAkar: 'akar', telingaRaksasa: 'teriakan', kepalaBiara: 'air', sisaKepalaBiara: 'air', loncengBerjalan: 'teriakan', siPenggali: 'batu', sisaSiPenggali: 'batu', mandorKembar: 'batu', ratuJelaga: 'bara', sisaRatuJelaga: 'bara', algojoTanpaKepala: 'teriakan', rajaTerkubur: 'batu' };
const RAPAL_DI = 2.6;
const LETUS_DI = 3.6;

const pendarBelakang = (warna: number) => new Sprite(new SpriteMaterial({ map: teksturPendar(), color: warna, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }));

const halus = (t: number) => {
  const n = Math.min(1, Math.max(0, t));
  return n * n * (3 - 2 * n);
};

/** Kamera tiga dimensi untuk dua cutscene: pertama masuk wilayah, dan bos muncul. */
export class KameraAdegan {
  private mulai = -1;
  private jalur: CatmullRomCurve3 | null = null;
  private bayangan: { rupa: RupaMonster; pendar: Sprite; monster: PotretMonster } | null = null;
  private letus = false;
  /** Cahaya di belakang bos, supaya siluetnya terbaca sebelum wajahnya. */
  private sorot: Sprite | null = null;
  private belok = 0;
  private arahLalu: number | null = null;
  /** Lebar pandang yang diminta, dalam derajat. */
  pandangan = 58;
  private readonly pandang = new Vector3();

  constructor(private readonly dunia: Scene, private readonly kamera: PerspectiveCamera, private readonly terima: (k: Kejadian) => void) {}

  /** Mengembalikan keadaan monster yang dipakai untuk menggambar. */
  gerak(a: Adegan, tim: KeadaanTim, ruangan: Ruangan, dunia: Potret | null, waktu: number, dt: number): Potret | null {
    const t = dunia ? Math.max(0, (dunia.waktu - a.mulai) / 1000) : 0;
    if (a.mulai !== this.mulai) {
      this.selesai();
      this.mulai = a.mulai;
    }
    return a.jenis === 'bos' ? this.bos(tim, dunia, t, waktu) : this.wilayah(a, ruangan, dunia, t, waktu, dt);
  }

  selesai(): void {
    this.mulai = -1;
    this.jalur = null;
    this.letus = false;
    this.belok = 0;
    this.arahLalu = null;
    this.sorot?.removeFromParent();
    this.sorot?.material.dispose();
    this.sorot = null;
    if (!this.bayangan) return;
    this.bayangan.rupa.lepas();
    this.bayangan.pendar.removeFromParent();
    this.bayangan.pendar.material.dispose();
    this.bayangan = null;
  }

  private bos(tim: KeadaanTim, dunia: Potret | null, t: number, waktu: number): Potret | null {
    const jenis = simpulKini(tim)?.bos;
    const m = dunia?.monster.find((n) => n.jenis === jenis);
    if (!dunia || !jenis || !m) return dunia;
    const n = Math.max(1, dunia.pemain.length);
    const px = dunia.pemain.reduce((j, p) => j + p.x / n, 0);
    const pz = dunia.pemain.reduce((j, p) => j + p.z / n, 0);
    const jarak = Math.max(1, Math.hypot(px - m.x, pz - m.z));
    const [ux, uz] = [(px - m.x) / jarak, (pz - m.z) / jarak];
    const { tinggi, jariJari: radius } = dataMonster(jenis);
    // Dari belakang punggung pemain, mendekat, lalu menunduk di kaki bos.
    const dekat = halus(t / 3.2);
    const jauh = Math.min(jarak + 3.2, 14) * (1 - dekat) + (radius + 2.6 + tinggi * 0.55) * dekat;
    const sisi = 0.5 * (1 - dekat) - 0.35 * dekat + Math.sin(waktu * 0.3) * 0.03;
    const [c, s] = [Math.cos(sisi), Math.sin(sisi)];
    const getar = t > LETUS_DI ? Math.max(0, 1 - (t - LETUS_DI) / 1.3) * 0.08 : 0;
    this.kamera.position.set(
      m.x + (ux * c - uz * s) * jauh + Math.sin(waktu * 61) * getar,
      2.5 * (1 - dekat) + 0.75 * dekat + Math.sin(waktu * 53) * getar,
      m.z + (ux * s + uz * c) * jauh,
    );
    this.kamera.lookAt(this.pandang.set(m.x, tinggi * (0.5 + 0.18 * dekat), m.z));
    this.kamera.rotateZ(0.05 * (1 - dekat) - 0.035 * dekat + Math.sin(waktu * 0.7) * 0.006);
    // Lensa menyempit saat mendekat, lalu melebar begitu ia meletus.
    this.pandangan = t < LETUS_DI ? 62 - 20 * dekat : 58;
    if (!this.sorot) this.dunia.add((this.sorot = pendarBelakang(TEMA[tim.ekspedisi?.wilayah ?? 1].api)));
    this.sorot.position.set(m.x - ux * (radius + 1.6), tinggi * 0.62, m.z - uz * (radius + 1.6));
    this.sorot.scale.setScalar(tinggi * (2 + 0.6 * dekat));
    this.sorot.material.opacity = 0.3 * halus((t - 0.8) / 2) + (t > LETUS_DI ? 0.6 * Math.exp(-(t - LETUS_DI) * 1.9) : 0);
    if (t > LETUS_DI && !this.letus) {
      this.letus = true;
      const bahaya = CIRI_BOS[jenis];
      const titik = bahaya === 'teriakan' ? [[0, 0, 7]] : Array.from({ length: 6 }, (_, i) => [Math.sin(i * 1.05 + 0.4) * (radius + 1.8), Math.cos(i * 1.05 + 0.4) * (radius + 1.8), 1.1]);
      for (const [x, z, r] of titik) this.terima({ j: 'bahaya', jenis: bahaya, x: m.x + x!, z: m.z + z!, r: r!, lama: 0.05 });
    }
    const merapal = t > RAPAL_DI && t < 6 ? EFEK.merapal : 0;
    // Tubuh rupa menghadap ke -z, jadi arahnya diputar menghadap pemain.
    const lihat: PotretMonster = { ...m, arah: Math.atan2(-ux, -uz), laju: 0, efek: m.efek | merapal };
    return { ...dunia, monster: dunia.monster.map((o) => (o === m ? lihat : o)) };
  }

  private wilayah(a: Adegan, ruangan: Ruangan, dunia: Potret | null, t: number, waktu: number, dt: number): Potret | null {
    const awal = ruangan.munculPemain[0]!;
    const [dx, dz] = [-Math.sin(ruangan.arahMuncul), -Math.cos(ruangan.arahMuncul)];
    if (!this.jalur) {
      // Di bawah langit-langit, kamera terbang di antara puncak tembok dan ujung es.
      const { hiasan } = TEMA[ruangan.wilayah];
      const atap = !!HIASAN[hiasan].atap;
      // Atap rumah kota lebih tinggi daripada tembok wilayah lain.
      const naik = hiasan === 'kota' ? 1.5 : 0;
      const titik = [new Vector3(awal.x - dx * 6, atap ? 5.5 : 7.5 + naik, awal.z - dz * 6), ...ruangan.bagian.slice(0, 4).map((b, i) => new Vector3(b.x, atap ? 5.5 : 6.4 + naik - i * 0.3, b.z))];
      this.jalur = new CatmullRomCurve3(titik, false, 'centripetal');
      this.pasangBayangan(a);
    }
    const panjang = halus(t / (LAMA_ADEGAN.wilayah - 1.5));
    this.jalur.getPointAt(panjang, this.kamera.position);
    const arah = this.jalur.getTangentAt(Math.min(1, panjang + 0.02), this.pandang.clone()).setY(0).normalize();
    // Miring ke arah belokannya, seperti burung yang melayang.
    const hadap = Math.atan2(arah.x, arah.z);
    const beda = this.arahLalu === null ? 0 : Math.atan2(Math.sin(hadap - this.arahLalu), Math.cos(hadap - this.arahLalu));
    this.arahLalu = hadap;
    this.belok += (Math.max(-0.16, Math.min(0.16, (beda / Math.max(dt, 1e-3)) * 0.3)) - this.belok) * Math.min(1, dt * 1.6);
    this.pandangan = 66 - 18 * halus((t - 3) / 6);
    this.kamera.lookAt(this.pandang.copy(this.kamera.position).addScaledVector(arah, 9).setY(this.kamera.position.y - 2.4 + 1.6 * halus((t - 5) / 4)));
    this.kamera.rotateZ(-this.belok + Math.sin(waktu * 0.5) * 0.008);
    const b = this.bayangan!;
    const ujung = this.jalur.getPointAt(1, new Vector3());
    const arahUjung = this.jalur.getTangentAt(1, new Vector3()).setY(0).normalize();
    const dasar = ujung.addScaledVector(arahUjung, 13);
    Object.assign(b.monster, { x: dasar.x, z: dasar.z, arah: Math.atan2(arahUjung.x, arahUjung.z), efek: t > 7.4 ? EFEK.merapal : 0 });
    b.rupa.gerak(b.monster, 0, waktu, dt);
    b.rupa.grup.scale.setScalar(1.9);
    b.pendar.position.set(dasar.x + arahUjung.x * 4, 5, dasar.z + arahUjung.z * 4);
    b.pendar.material.opacity = 0.5 * halus((t - 4) / 3);
    return dunia;
  }

  /** Siluet bos yang menunggu di ujung wilayah, dengan cahaya redup di belakangnya. */
  private pasangBayangan(a: Adegan): void {
    const jenis = bosAsli(a.wilayah);
    const rupa = buatRupaMonster(jenis);
    rupa.grup.traverse((o) => ((o as Mesh).castShadow = false));
    rupa.gelapkan();
    const pendar = pendarBelakang(0xb8c79a);
    pendar.scale.set(26, 20, 1);
    this.dunia.add(rupa.grup, pendar);
    const nyawa = dataMonster(jenis).nyawa;
    this.bayangan = { rupa, pendar, monster: { id: -1, jenis, keadaan: 'patroli', x: 0, z: 0, arah: 0, laju: 0, ancang: 0, gerakan: 0, nyawa, nyawaMaks: nyawa, efek: 0, bagian: 0, lapis: 1, terkait: 0 } };
  }
}
