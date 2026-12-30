import { BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry } from 'three';
import type { IdMonster } from '../../data/monster';
import type { PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah } from './bentuk';
import { RupaBiarawan, RupaKepalaBiara, RupaLintah, RupaLoncengBerjalan, RupaPenjagaLonceng, RupaSisaKepalaBiara } from './rupa-biara';
import { RupaMonster } from './rupa-dasar';
import { RupaAlgojo, RupaAlgojoTanpaKepala, RupaAnakJelaga, RupaPeniru, RupaRatuJelaga, RupaSalinanAbu, RupaSisaRatuJelaga } from './rupa-kota';
import { RupaKelabang, RupaMandor, RupaMandorKembar, RupaPekerja, RupaPenggali, RupaSisaPenggali } from './rupa-tambang';
import { RupaRaja } from './rupa-takhta';
import { RupaAkarIkat, RupaIbuAkar, RupaPerayap, RupaRusa, RupaSisaIbuAkar, RupaTelinga, RupaTelingaRaksasa } from './rupa-hutan';

export { RupaMonster } from './rupa-dasar';

const JERAMI = 0x9a8246;
/** Sasaran latihan dari jerami. Badannya bergoyang setiap kali terkena. */
class RupaBoneka extends RupaMonster {
  private readonly badan: Group;
  private goyang = 0;
  override readonly berdarah = false;

  constructor() {
    super();
    const tiang = gabungBersama('boneka:tiang', () => [
      olah(new CylinderGeometry(0.05, 0.07, 1.1, 6), { warna: 0x4a3a28, goyang: 0.01, posisi: [0, 0.55, 0] }),
      olah(new BoxGeometry(0.8, 0.08, 0.12), { warna: 0x3f3122, goyang: 0.01, posisi: [0, 0.04, 0] }),
      olah(new BoxGeometry(0.12, 0.08, 0.8), { warna: 0x3f3122, goyang: 0.01, posisi: [0, 0.05, 0] }),
    ]);
    const jerami = gabungBersama('boneka:badan', () => [
      olah(new CylinderGeometry(0.2, 0.27, 0.62, 8, 3), { warna: JERAMI, goyang: 0.035, ragam: 0.4, posisi: [0, 0.32, 0] }),
      olah(new CylinderGeometry(0.075, 0.09, 1.15, 6, 4), { warna: JERAMI, goyang: 0.025, ragam: 0.4, putar: [0, 0, Math.PI / 2], posisi: [0, 0.52, 0] }),
      olah(new IcosahedronGeometry(0.17, 1), { warna: 0x8a7a58, goyang: 0.02, posisi: [0, 0.8, 0] }),
      ...[0.12, 0.5].map((y) => olah(new CylinderGeometry(0.24 - y * 0.05, 0.25 - y * 0.05, 0.05, 8), { warna: 0x5a4630, posisi: [0, y, 0] })),
      olah(new CylinderGeometry(0.12, 0.12, 0.03, 10), { warna: 0x8c2f22, putar: [Math.PI / 2, 0, 0], posisi: [0, 0.34, -0.24] }),
    ], this.bahan);
    this.badan = new Group();
    this.badan.position.y = 0.95;
    this.badan.add(jerami);
    this.grup.add(tiang, this.badan);
  }

  override kena(): void {
    super.kena();
    this.goyang = 1;
  }

  protected animasi(_m: PotretMonster, waktu: number, dt: number): void {
    this.goyang = Math.max(0, this.goyang - dt * 1.4);
    this.badan.rotation.x = Math.sin(waktu * 17) * 0.24 * this.goyang ** 2;
    this.badan.rotation.z = Math.sin(waktu * 13) * 0.1 * this.goyang ** 2;
  }
}

/** Wakil pemain di arena tidak pernah dikirim ke layar, jadi rupanya memakai boneka. */
const RUPA: Record<IdMonster, new () => RupaMonster> = {
  perayapAkar: RupaPerayap,
  rusaTanpaKulit: RupaRusa,
  siTelinga: RupaTelinga,
  ibuAkar: RupaIbuAkar,
  sisaIbuAkar: RupaSisaIbuAkar,
  telingaRaksasa: RupaTelingaRaksasa,
  lintahDoa: RupaLintah,
  biarawanKembung: RupaBiarawan,
  penjagaLonceng: RupaPenjagaLonceng,
  kepalaBiara: RupaKepalaBiara,
  sisaKepalaBiara: RupaSisaKepalaBiara,
  loncengBerjalan: RupaLoncengBerjalan,
  kelabangBijih: RupaKelabang,
  pekerjaBeku: RupaPekerja,
  mandor: RupaMandor,
  siPenggali: RupaPenggali,
  sisaSiPenggali: RupaSisaPenggali,
  mandorKembar: RupaMandorKembar,
  anakJelaga: RupaAnakJelaga,
  peniru: RupaPeniru,
  algojoAbu: RupaAlgojo,
  ratuJelaga: RupaRatuJelaga,
  sisaRatuJelaga: RupaSisaRatuJelaga,
  algojoTanpaKepala: RupaAlgojoTanpaKepala, rajaTerkubur: RupaRaja,
  salinanAbu: RupaSalinanAbu,
  akarIkat: RupaAkarIkat,
  boneka: RupaBoneka,
  lawan: RupaBoneka,
};

export const buatRupaMonster = (jenis: IdMonster): RupaMonster => new RUPA[jenis]();
