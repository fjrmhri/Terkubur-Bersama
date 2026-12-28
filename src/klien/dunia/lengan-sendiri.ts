import { Group, Matrix4, Vector3 } from 'three';
import { BAHAN_PEGANG } from './bahan-pegang';
import { gabung } from './bentuk';
import { lenganAtas, lenganBawah } from './tubuh-manusia';

/** Bahu dari mata, dalam meter. Jauh di luar layar di semua sudut pandang. */
const BAHU = { x: 0.23, y: -0.4, z: 0.14 };
const PANJANG_BAWAH = 0.37;
/** Siku selalu lebih rendah dan lebih dekat ke badan daripada tangannya, sekurangnya sebesar ini. */
const SIKU = { samping: 0.03, turun: 0.1, mundur: 0.13 };

/** Lengan sendiri dari pergelangan sampai bahu. Bahunya diam di badan, jadi ujung lengannya tidak pernah terlihat putus. */
export class LenganSendiri {
  readonly grup = new Group();
  private readonly bawah = gabung(lenganBawah(new Vector3(), new Vector3(0, 0, PANJANG_BAWAH), [1, 0, 0], 2), BAHAN_PEGANG);
  private readonly atas = gabung(lenganAtas(), BAHAN_PEGANG);
  private readonly bahu: Vector3;
  private readonly m = new Matrix4();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();

  /** `sisi` bernilai -1 untuk kiri dan 1 untuk kanan. */
  constructor(private readonly sisi: 1 | -1) {
    this.bahu = new Vector3(sisi * BAHU.x, BAHU.y, BAHU.z);
    for (const m of [this.bawah, this.atas]) m.castShadow = m.receiveShadow = false;
    this.grup.add(this.bawah, this.atas);
  }

  /** `arah` menunjuk dari pergelangan ke siku, dan `lebar` arah lebar pergelangannya. Semuanya di ruang kamera. */
  pasang(pergelangan: Vector3, arah: Vector3, lebar: Vector3): void {
    arah.set(this.sisi * Math.max(SIKU.samping, this.sisi * arah.x), Math.min(-SIKU.turun, arah.y), Math.max(SIKU.mundur, arah.z)).normalize();
    this.hadapkan(this.bawah, pergelangan, arah, lebar);
    const siku = this.atas.position.copy(pergelangan).addScaledVector(arah, PANJANG_BAWAH);
    const keBahu = arah.subVectors(this.bahu, siku);
    this.atas.scale.z = keBahu.length();
    this.hadapkan(this.atas, siku, keBahu.normalize(), lebar);
  }

  private hadapkan(mesh: Group['children'][number], di: Vector3, arah: Vector3, lebar: Vector3): void {
    const { x, y, z } = this;
    z.copy(arah);
    x.copy(lebar).addScaledVector(z, -lebar.dot(z)).normalize();
    mesh.position.copy(di);
    mesh.quaternion.setFromRotationMatrix(this.m.makeBasis(x, y.crossVectors(z, x), z));
  }
}
