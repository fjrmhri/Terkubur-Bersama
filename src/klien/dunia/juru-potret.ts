import { Box3, Color, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Vector3, Vector4, type Mesh, type WebGLRenderer } from 'three';
import { adalahIdArmor, type IdPerlengkapan } from '../../bersama/simpanan';
import type { IdKostum } from '../../data/hadiah';
import type { IdPotongan } from '../../data/markas';
import { gabung } from './bentuk';
import { armorDiMeja } from './rupa-armor';
import { bentuk } from './rupa-markas';
import { tegakkanSenjata } from './rupa-meja';
import { RupaPemain } from './rupa-pemain';

/** Yang bisa dipotret untuk halaman buku. `warna` adalah warna nama pemakai kostumnya. */
export type Potretan = { perlengkapan: IdPerlengkapan } | { kostum: IdKostum | null; warna: string } | { potongan: IdPotongan; tingkat: number };

const LATAR = new Color(0x2b1e14);
/** Rancangan bangunan digambar di atas kertasnya, dilihat sedikit dari atas. */
const LATAR_KERTAS = new Color(0xcfa86d);
const DARI_ATAS = 0.42;
/** Gambar persegi di daftar: benda yang kurus dimiringkan supaya mengisi kotaknya. */
const MIRING_KECIL = -0.62;
/** Digambar sebesar ini kali ukuran tujuannya, lalu dikecilkan supaya tepinya halus. */
const HALUS = 2;

/**
 * Menggambar satu benda ke kanvas kecil dengan penggambar yang sama, jadi tidak butuh konteks WebGL kedua.
 * Hasilnya disalin sebelum dunia digambar menimpanya di bingkai yang sama.
 */
export class JuruPotret {
  private readonly panggung = new Scene();
  private readonly kamera = new PerspectiveCamera(26, 1, 0.1, 12);
  private readonly tiang = new Group();
  private readonly simpanan = new Map<string, Group>();
  private readonly pemain = new Map<string, RupaPemain>();

  constructor(private readonly penggambar: WebGLRenderer) {
    const depan = new DirectionalLight(0xffdcae, 7);
    depan.position.set(-1.2, 1.6, 2.2);
    const tepi = new DirectionalLight(0x8fb4e0, 5);
    tepi.position.set(2, 1, -2);
    this.panggung.background = LATAR;
    this.panggung.add(new HemisphereLight(0xb8a88e, 0x4a3828, 4), depan, tepi, this.tiang);
    this.kamera.position.set(0, 0.12, 2.75);
    this.kamera.lookAt(0, 0, 0);
  }

  gambar(tujuan: HTMLCanvasElement, apa: Potretan, sudut: number, waktu: number): void {
    const { penggambar: p } = this;
    const sumber = p.domElement;
    const rasio = tujuan.width / tujuan.height;
    const tinggi = Math.floor(Math.min(sumber.height, tujuan.height * HALUS, sumber.width / rasio));
    const lebar = Math.floor(tinggi * rasio);
    if (tinggi < 8) return;
    this.tiang.clear();
    this.tiang.add(this.ambil(apa, waktu));
    const kecil = rasio === 1 && 'perlengkapan' in apa;
    this.tiang.rotation.set(0, sudut, kecil ? MIRING_KECIL : 0, 'ZYX');
    this.tiang.scale.setScalar(kecil ? 1.18 : 1);
    const rancangan = 'potongan' in apa;
    if (rancangan) this.tiang.rotation.set(DARI_ATAS, sudut, 0, 'XYZ');
    this.panggung.background = rancangan ? LATAR_KERTAS : LATAR;
    this.kamera.aspect = rasio;
    this.kamera.updateProjectionMatrix();
    const lama = p.getViewport(new Vector4());
    const kali = p.getPixelRatio();
    p.setRenderTarget(null);
    p.setViewport(0, 0, lebar / kali, tinggi / kali);
    p.setScissor(0, 0, lebar / kali, tinggi / kali);
    p.setScissorTest(true);
    p.render(this.panggung, this.kamera);
    p.setScissorTest(false);
    p.setViewport(lama);
    tujuan.getContext('2d')!.drawImage(sumber, 0, sumber.height - tinggi, lebar, tinggi, 0, 0, tujuan.width, tujuan.height);
  }

  private ambil(apa: Potretan, waktu: number): Group {
    const kunci = JSON.stringify(apa);
    if ('kostum' in apa) {
      let r = this.pemain.get(kunci);
      if (!r) {
        this.pemain.set(kunci, (r = new RupaPemain(apa.warna, '', null)));
        r.aturKostum(apa.kostum);
      }
      r.gerak({ x: 0, y: 0, z: 0, putar: Math.PI, angguk: 0, jongkok: false }, waktu, 0.016, this.kamera.position, 1, 0);
    }
    const ada = this.simpanan.get(kunci);
    if (ada) return ada;
    const isi = new Group();
    if ('kostum' in apa) isi.add(this.pemain.get(kunci)!.grup);
    else if ('potongan' in apa) isi.add(gabung(bentuk(apa.potongan, apa.tingkat)));
    else if (adalahIdArmor(apa.perlengkapan)) isi.add(armorDiMeja(apa.perlengkapan));
    else {
      const badan = new Group();
      badan.rotation.y = tegakkanSenjata(apa.perlengkapan, badan).hadap;
      isi.add(badan);
    }
    // Semua benda dipaskan ke tinggi yang sama dan berputar di tengahnya.
    // Papan nama dan tanda bicara di atas kepala tidak ikut dihitung.
    isi.updateWorldMatrix(true, true);
    const kotak = new Box3();
    isi.traverse((o) => (o as Mesh).isMesh && kotak.expandByObject(o));
    const ukuran = kotak.getSize(new Vector3());
    const skala = 1.02 / Math.max(ukuran.y, Math.hypot(ukuran.x, ukuran.z) * 0.86);
    const bungkus = new Group();
    isi.position.copy(kotak.getCenter(new Vector3())).multiplyScalar(-skala);
    isi.scale.setScalar(skala);
    bungkus.add(isi);
    this.simpanan.set(kunci, bungkus);
    return bungkus;
  }
}
