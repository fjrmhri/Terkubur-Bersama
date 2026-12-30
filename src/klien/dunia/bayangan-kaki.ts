import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { teksturPendar } from './bentuk';

const MAKS = 48;
const MELAYANG = 0.03;

export interface JejakKaki {
  x: number;
  y: number;
  z: number;
  /** Jari-jari badannya dalam meter. */
  r: number;
}

/** Bulatan gelap di bawah pemain dan monster, pengganti bayangan bulan di mutu Rendah. */
export class BayanganKaki {
  readonly mesh = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: teksturPendar(), color: 0, transparent: true, opacity: 0.75, depthWrite: false }), MAKS);
  private readonly m = new Matrix4();

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.count = 0;
  }

  atur(jejak: readonly JejakKaki[]): void {
    this.mesh.count = Math.min(MAKS, jejak.length);
    for (let i = 0; i < this.mesh.count; i++) {
      const { x, y, z, r } = jejak[i]!;
      this.mesh.setMatrixAt(i, this.m.makeScale(r * 1.5, 1, r * 1.5).setPosition(x, y + MELAYANG, z));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
