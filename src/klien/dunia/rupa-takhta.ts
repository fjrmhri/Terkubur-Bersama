import { BoxGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, IcosahedronGeometry, type Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three';
import { EFEK, type PotretMonster } from '../jaringan/simulasi';
import { gabungBersama, olah } from './bentuk';
import { kain, lengan } from './rupa-biara';
import { akarLancip, DAGING, RupaMonster, TULANG } from './rupa-dasar';
import { Pusaran } from './rupa-kota';

const JUBAH = 0x3d1118;
const JUBAH_TUA = 0x220a0f;
const TANAH = 0x2f2720;
const TANAH_BASAH = 0x1d1815;
const KAFAN = 0x9c907a;
const KULIT = 0x6d6259;
const EMAS = 0xa88036;
const EMAS_KUSAM = 0x614c28;
const BESI = 0x3f3e42;
const HITAM = 0x050406;

const BARA = new MeshBasicMaterial({ color: 0xff5a30, fog: false });
const TANGAN = 9;

/**
 * Raja yang Dikubur: jenazah raksasa dengan tanah kuburnya sebagai jubah.
 * Rongga dadanya makin terbuka setiap kali ia kehilangan nyawa, sampai jantung di dalamnya terlihat.
 */
export class RupaRaja extends RupaMonster {
  private readonly badan = new Group();
  private readonly kepala = new Group();
  private readonly rahang = new Group();
  private readonly tangan: { pangkal: Group; tengah: Group }[] = [];
  private readonly sekop = new Group();
  private readonly rusuk: Group[] = [];
  private readonly penggali: Group[] = [];
  private readonly jantung: Mesh;
  private readonly mata: Mesh;
  private readonly debu = new Pusaran(24, 1.9, 3.8, [0x2b241d, 0x46392d, 0x6a2a1c]);
  private lebur = 0;
  private buka = 0;

  constructor() {
    super();
    this.badan.add(gabungBersama('raja:badan', () => [
      kain([[1.5, 0], [1.32, 0.4], [0.98, 1.05], [0.66, 1.7], [0.5, 2.1], [0.6, 2.5], [0.78, 2.92], [0.62, 3.12], [0.24, 3.24]], JUBAH, 15, 0.08, 0),
      // Tanah kubur yang menempel di ujung jubah dan pundaknya.
      ...Array.from({ length: 13 }, (_, i) => {
        const a = (i / 13) * Math.PI * 2;
        return olah(new DodecahedronGeometry(0.34 + (i % 4) * 0.08, 1), { warna: i % 3 ? TANAH : TANAH_BASAH, goyang: 0.08, ragam: 0.35, skala: [1.1, 0.75, 1], posisi: [Math.sin(a) * 1.32, 0.16 + (i % 2) * 0.12, Math.cos(a) * 1.32], putar: [0, a, 0] });
      }),
      ...[-1, 1].flatMap((s) => [
        olah(new DodecahedronGeometry(0.4, 1), { warna: TANAH, goyang: 0.08, ragam: 0.35, skala: [1.2, 0.72, 1.05], posisi: [s * 0.62, 3.12, 0.1] }),
        olah(new IcosahedronGeometry(0.24, 1), { warna: EMAS, goyang: 0.03, ragam: 0.35, skala: [1.3, 0.6, 1.1], posisi: [s * 0.84, 2.98, -0.14] }),
        ...[0, 1, 2].map((i) => olah(akarLancip([[s * (0.5 + i * 0.12), 3.2, 0.16], [s * (0.7 + i * 0.16), 3.55 + i * 0.05, 0.2], [s * (0.72 + i * 0.26), 3.9 - i * 0.22, 0.34]], 0.045, 0.008, 6, 4), { warna: 0x2a2018, goyang: 0.012 })),
      ]),
      // Jubah luar yang tersibak di depan, bertepi emas.
      ...[-1, 1].flatMap((s) => [
        olah(akarLancip([[s * 0.55, 3.02, -0.42], [s * 0.6, 2.2, -0.52], [s * 0.86, 1.2, -0.86], [s * 1.12, 0.1, -1.1]], 0.2, 0.34, 9, 5), { warna: JUBAH_TUA, goyang: 0.04, ragam: 0.3 }),
        olah(akarLancip([[s * 0.36, 3.04, -0.56], [s * 0.4, 2.2, -0.66], [s * 0.64, 1.2, -1.04], [s * 0.86, 0.1, -1.36]], 0.045, 0.055, 9, 4), { warna: EMAS, goyang: 0.012, ragam: 0.35 }),
      ]),
      // Jubah panjang yang terseret di belakang, setengah terkubur tanah.
      ...Array.from({ length: 7 }, (_, i) => olah(akarLancip([[(i - 3) * 0.16, 3, 0.42], [(i - 3) * 0.3, 1.7, 0.92], [(i - 3) * 0.42, 0.4, 1.7], [(i - 3) * 0.5, 0.06, 2.6 - Math.abs(i - 3) * 0.2]], 0.2, 0.16, 10, 5), { warna: i % 2 ? JUBAH_TUA : JUBAH, goyang: 0.05, ragam: 0.3 })),
      // Rongga dada.
      olah(new IcosahedronGeometry(0.4, 2), { warna: HITAM, ragam: 0, skala: [0.86, 1.2, 0.5], posisi: [0, 2.56, -0.5] }),
      ...Array.from({ length: 5 }, (_, i) => olah(akarLancip([[Math.sin(i * 1.3) * 0.34, 2.2 + i * 0.18, -0.62], [Math.sin(i * 1.3 + 0.7) * 0.2, 2.35 + i * 0.12, -0.72], [0.02, 2.55, -0.64]], 0.035, 0.018, 7, 4), { warna: DAGING, goyang: 0.01 })),
    ], this.bahan));
    this.jantung = gabungBersama('raja:jantung', () => [
      olah(new IcosahedronGeometry(0.17, 2), { warna: 0xffffff, goyang: 0.02, ragam: 0.2, skala: [1, 1.2, 0.9] }),
      ...[-1, 1].map((s) => olah(new CylinderGeometry(0.035, 0.05, 0.2, 6), { warna: 0xdddddd, posisi: [s * 0.06, 0.22, 0], putar: [0, 0, s * -0.4] })),
    ], BARA);
    this.jantung.position.set(0, 2.55, -0.62);
    this.badan.add(this.jantung);
    // Tulang rusuk yang terbuka seperti sepasang pintu.
    for (const s of [-1, 1]) {
      const g = new Group();
      g.add(gabungBersama(`raja:rusuk${s}`, () => Array.from({ length: 5 }, (_, i) => olah(akarLancip([[0, 0.36 - i * 0.18, 0], [s * -0.12, 0.35 - i * 0.18, -0.24], [s * -0.36, 0.3 - i * 0.18, -0.28 + i * 0.012]], 0.036, 0.014, 7, 4), { warna: TULANG, goyang: 0.008 })), this.bahan));
      g.position.set(s * 0.37, 2.56, -0.5);
      this.rusuk.push(g);
      this.badan.add(g);
    }

    this.kepala.add(gabungBersama('raja:kepala', () => [
      olah(new CylinderGeometry(0.1, 0.14, 0.4, 8), { warna: KULIT, goyang: 0.014, posisi: [0, -0.1, 0.02] }),
      olah(new SphereGeometry(0.29, 11, 9), { warna: KULIT, goyang: 0.02, ragam: 0.22, skala: [0.84, 1.12, 1], posisi: [0, 0.3, 0] }),
      olah(new BoxGeometry(0.26, 0.18, 0.2, 2, 2, 2), { warna: KULIT, goyang: 0.02, posisi: [0, 0.12, -0.17] }),
      ...[-1, 1].flatMap((s) => [
        olah(new IcosahedronGeometry(0.085, 1), { warna: HITAM, ragam: 0, skala: [1, 1.1, 0.6], posisi: [s * 0.1, 0.31, -0.24] }),
        // Koin yang diletakkan di mata orang mati.
        olah(new CylinderGeometry(0.068, 0.068, 0.02, 10).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.004, posisi: [s * 0.1, 0.3, -0.285], putar: [0.12, s * 0.2, 0] }),
      ]),
      olah(new ConeGeometry(0.035, 0.1, 4), { warna: HITAM, ragam: 0, posisi: [0, 0.2, -0.275] }),
      ...Array.from({ length: 6 }, (_, i) => olah(new BoxGeometry(0.026, 0.05, 0.02), { warna: TULANG, posisi: [(i - 2.5) * 0.036, 0.055, -0.27] })),
      // Kain kafan yang terlepas dari wajahnya.
      olah(new TorusGeometry(0.27, 0.045, 5, 16).rotateX(Math.PI / 2), { warna: KAFAN, goyang: 0.02, ragam: 0.3, skala: [0.92, 1.2, 1.04], posisi: [0, 0.44, 0], putar: [0.12, 0, 0.1] }),
      ...[-0.17, 0.05, 0.2].map((x, i) => olah(akarLancip([[x, 0.42, 0.16], [x * 1.6, 0.05, 0.36], [x * 1.9, -0.5 - i * 0.12, 0.34], [x * 1.5, -0.95 - i * 0.1, 0.5]], 0.06, 0.02, 9, 4), { warna: KAFAN, goyang: 0.018, ragam: 0.3 })),
      // Mahkota yang tertancap di tengkoraknya, bukan dipakai.
      olah(new TorusGeometry(0.265, 0.05, 6, 16).rotateX(Math.PI / 2), { warna: EMAS, goyang: 0.014, ragam: 0.35, skala: [0.92, 1.4, 1], posisi: [0, 0.52, 0] }),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return olah(new ConeGeometry(0.05, i % 3 === 0 ? 0.62 : 0.4, 5), { warna: i % 4 === 3 ? EMAS_KUSAM : EMAS, goyang: 0.012, ragam: 0.35, posisi: [Math.sin(a) * 0.27, i % 3 === 0 ? 0.82 : 0.72, Math.cos(a) * 0.29], putar: [Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22] });
      }),
      ...[0.6, 2.4, 4.3].map((a) => olah(akarLancip([[Math.sin(a) * 0.25, 0.5, Math.cos(a) * 0.25], [Math.sin(a) * 0.29, 0.32, Math.cos(a) * 0.29], [Math.sin(a + 0.2) * 0.28, 0.1, Math.cos(a + 0.2) * 0.28]], 0.028, 0.006, 6, 4), { warna: DAGING, goyang: 0.006 })),
    ], this.bahan));
    this.mata = gabungBersama('raja:mata', () => [-1, 1].flatMap((s) => [
      olah(new TorusGeometry(0.075, 0.012, 4, 12), { warna: 0xffffff, ragam: 0, posisi: [s * 0.1, 0.3, -0.283], putar: [0.12, s * 0.2, 0] }),
    ]), BARA);
    this.rahang.add(gabungBersama('raja:rahang', () => [
      olah(new BoxGeometry(0.24, 0.09, 0.22, 2, 1, 2), { warna: KULIT, goyang: 0.02, posisi: [0, -0.02, -0.12] }),
      ...Array.from({ length: 5 }, (_, i) => olah(new BoxGeometry(0.024, 0.045, 0.018), { warna: TULANG, posisi: [(i - 2) * 0.038, 0.035, -0.225] })),
      ...[-0.07, 0.03].map((x, i) => olah(akarLancip([[x, -0.05, -0.16], [x * 1.4, -0.3, -0.18], [x, -0.55 - i * 0.14, -0.1]], 0.03, 0.005, 6, 4), { warna: 0x8b8378, goyang: 0.012 })),
    ], this.bahan));
    this.rahang.position.y = -0.005;
    this.kepala.add(this.rahang, this.mata);
    this.kepala.position.set(0, 3.3, -0.12);
    this.badan.add(this.kepala);

    for (const s of [-1, 1]) {
      const l = lengan('raja:lengan', this.bahan, 2.15, 0.115, JUBAH_TUA, KULIT);
      l.pangkal.position.set(s * 0.78, 2.95, -0.05);
      this.tangan.push(l);
      this.badan.add(l.pangkal);
    }
    // Sekop yang dipakai menguburnya, kini berlapis emas dan darah.
    this.sekop.add(gabungBersama('raja:sekop', () => [
      olah(new CylinderGeometry(0.045, 0.05, 2.7, 8, 5), { warna: 0x2e2118, goyang: 0.014, ragam: 0.35, posisi: [0, -0.45, 0] }),
      ...[0.4, -0.2, -0.9].map((y) => olah(new TorusGeometry(0.056, 0.018, 5, 10).rotateX(Math.PI / 2), { warna: EMAS, posisi: [0, y, 0] })),
      olah(new CylinderGeometry(0.05, 0.05, 0.42, 7).rotateZ(Math.PI / 2), { warna: EMAS_KUSAM, goyang: 0.01, posisi: [0, 0.92, 0] }),
      olah(new CylinderGeometry(0.09, 0.07, 0.36, 7), { warna: EMAS, goyang: 0.012, posisi: [0, -1.78, 0] }),
      olah(new CylinderGeometry(0.4, 0.34, 0.95, 5, 4), { warna: BESI, goyang: 0.03, ragam: 0.35, skala: [1, 1, 0.16], posisi: [0, -2.32, 0] }),
      olah(new ConeGeometry(0.34, 0.5, 5, 2).rotateX(Math.PI), { warna: BESI, goyang: 0.025, ragam: 0.35, skala: [1, 1, 0.16], posisi: [0, -3.02, 0] }),
      olah(new IcosahedronGeometry(0.22, 1), { warna: 0x3b1011, goyang: 0.05, ragam: 0.4, skala: [1.2, 1.5, 0.3], posisi: [0.05, -2.75, 0] }),
      olah(new DodecahedronGeometry(0.16, 0), { warna: TANAH_BASAH, goyang: 0.05, skala: [1.5, 0.8, 0.6], posisi: [-0.05, -2.02, 0.02] }),
    ], this.bahan));
    this.sekop.position.y = -1.18;
    this.sekop.rotation.x = 2.3;
    this.tangan[1]!.tengah.add(this.sekop);

    // Tangan para penggali yang menariknya kembali ke bawah.
    for (let i = 0; i < TANGAN; i++) {
      const g = new Group();
      const a = ((i + 0.5) / TANGAN) * Math.PI * 2;
      g.add(gabungBersama(`raja:penggali${i % 3}`, () => [
        olah(akarLancip([[0, 0, 0], [0.03, 0.3, -0.05], [0, 0.56 + (i % 3) * 0.12, -0.16]], 0.062, 0.04, 6, 6), { warna: [0x54493f, 0x43382f, 0x655a4e][i % 3]!, goyang: 0.01, ragam: 0.3 }),
        ...[-1.5, -0.5, 0.5, 1.5].map((x) => olah(akarLancip([[x * 0.022, 0.56 + (i % 3) * 0.12, -0.16], [x * 0.042, 0.66 + (i % 3) * 0.12, -0.24], [x * 0.036, 0.63 + (i % 3) * 0.12, -0.34]], 0.016, 0.007, 5, 4), { warna: 0x5b4f44 })),
      ], this.bahan));
      g.position.set(Math.sin(a) * 1.78, 0.02, Math.cos(a) * 1.78);
      g.rotation.y = a;
      this.penggali.push(g);
      this.badan.add(g);
    }
    this.grup.add(this.badan, this.debu.grup);
  }

  protected animasi(m: PotretMonster, waktu: number, dt: number): void {
    const terkubur = !!(m.efek & EFEK.terkubur);
    const tidur = !!(m.efek & EFEK.tidur);
    const terjang = !!(m.efek & EFEK.menerjang);
    const rapal = !!(m.efek & EFEK.merapal) && !terkubur;
    const cepat = (n: number) => Math.min(1, dt * n);
    this.lebur += ((terkubur ? 1 : 0) - this.lebur) * cepat(terkubur ? 2.6 : 3.6);
    const luka = 1 - m.nyawa / Math.max(1, m.nyawaMaks);
    this.buka += ((tidur ? 0 : 0.18 + luka * 0.82) - this.buka) * cepat(2);
    this.fase += dt * (0.7 + this.laju * 1.15);
    const { siap, hentak } = this.pukulan(m, dt);
    const s = Math.sin(this.fase);
    const ayun = Math.min(1, this.laju / 1.5);

    this.debu.gerak(waktu, Math.max(this.lebur > 0.05 && this.lebur < 0.95 ? 0.9 : this.lebur * 0.5, terjang ? 0.6 : rapal ? 0.3 : 0.08));
    this.badan.visible = this.lebur < 0.93;
    this.badan.position.y = -this.lebur * 4 + (tidur ? -0.55 : Math.abs(s) * 0.09 * ayun + Math.sin(waktu * 0.9) * 0.02);
    this.badan.rotation.x += ((tidur ? -0.16 : terjang ? -0.42 : 0) - Math.min(0.12, this.laju * 0.045) + siap * 0.2 - hentak * 0.46 - this.badan.rotation.x) * cepat(8);
    this.badan.rotation.z = s * 0.075 * ayun;
    this.kepala.rotation.x = tidur ? -0.62 : rapal ? 0.5 : -0.06 + Math.sin(waktu * 0.6) * 0.05 - siap * 0.2;
    this.kepala.rotation.y = tidur ? 0 : Math.sin(waktu * 0.41) * 0.16 * (1 - siap);
    this.kepala.rotation.z = Math.sin(waktu * 0.33) * 0.1 + (luka > 0.5 ? Math.sin(waktu * 31) * 0.018 : 0);
    this.rahang.rotation.x = tidur ? 0.06 : rapal ? 0.62 : 0.14 + hentak * 0.5 + Math.max(0, Math.sin(waktu * 1.3)) * 0.1;
    this.mata.visible = !tidur;

    // Detaknya makin cepat saat ia makin lemah.
    const tempo = 1.05 + luka * 1.5;
    const d = (waktu * tempo) % 1;
    const detak = Math.exp(-((d - 0.1) ** 2) * 260) + 0.7 * Math.exp(-((d - 0.33) ** 2) * 260);
    this.jantung.visible = !tidur;
    this.jantung.scale.setScalar((0.72 + this.buka * 0.6) * (1 + detak * 0.22));
    this.rusuk.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * (this.buka * 1.45 + detak * 0.05)));

    // Sekopnya dipegang tegak seperti tongkat di sampingnya, lalu diayunkan ke depan.
    const pakai = Math.min(1, siap + hentak + (terjang ? 1 : 0));
    this.tangan.forEach((l, i) => {
      const sisi = i ? 1 : -1;
      const langkah = Math.sin(this.fase + i * Math.PI) * 0.2 * ayun;
      const naik = tidur ? 0.12 : rapal ? (i ? 0.5 : 2.6 + Math.sin(waktu * 5) * 0.1) : i ? 0.42 + langkah + siap * 2.35 + hentak * 0.75 : 0.36 + langkah + siap * 0.7;
      l.pangkal.rotation.x += (naik - l.pangkal.rotation.x) * cepat(9);
      l.pangkal.rotation.z += (sisi * (i ? 0.5 - 0.34 * pakai : rapal ? 0.35 : 0.16) - l.pangkal.rotation.z) * cepat(6);
      l.tengah.rotation.x += ((i ? 0.34 + siap * 0.2 : rapal ? 0.2 : 0.72) - l.tengah.rotation.x) * cepat(9);
    });
    this.sekop.rotation.x += (2.3 * (1 - pakai) + 0.6 * siap - this.sekop.rotation.x) * cepat(10);
    this.sekop.rotation.z += (0.75 * (1 - pakai) - this.sekop.rotation.z) * cepat(10);
    this.penggali.forEach((g, i) => {
      const n = Math.sin(waktu * (1.3 + (i % 3) * 0.4) + i * 2.1);
      g.rotation.x = 0.35 + n * 0.32;
      g.rotation.z = Math.sin(waktu * 0.9 + i * 1.3) * 0.28;
      g.position.y = -0.2 + Math.max(0, Math.sin(waktu * 0.5 + i * 1.9)) * 0.26 + this.lebur * 2.4;
      g.visible = !tidur;
    });
  }

  override gelapkan(): void {
    super.gelapkan();
    this.debu.grup.visible = false;
  }

  override rebah(dt: number): boolean {
    this.debu.grup.visible = false;
    return super.rebah(dt);
  }
}
