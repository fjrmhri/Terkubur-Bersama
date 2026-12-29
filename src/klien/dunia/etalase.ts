import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, type Object3D } from 'three';
import { teksturPendar } from './bentuk';
import { lapisi } from './efek-tanda';
import { BAHAN_SENJATA } from './rupa-senjata';

/**
 * Contoh setiap bahan yang baru muncul di tengah pertarungan: peluru, area jurus, bahaya, tali busur, dan senjata teman.
 * Tidak pernah terlihat. Gunanya hanya supaya shadernya ikut disusun selama layar gelap, bukan saat serangan pertama.
 */
export function etalase(): Group {
  const g = new PlaneGeometry(1e-4, 1e-4).toNonIndexed();
  const banyak = g.getAttribute('position').count;
  for (const n of ['color', 'tepi']) g.setAttribute(n, new Float32BufferAttribute(new Float32Array(banyak * 4), 4));
  g.setAttribute('bidang', new Float32BufferAttribute(new Float32Array(banyak * 2), 2));
  const lembar = { transparent: true, depthWrite: false, side: DoubleSide } as const;
  const senjata = new Mesh(g, BAHAN_SENJATA);
  const contoh: Object3D[] = [
    senjata,
    ...[{}, { fog: false }, { vertexColors: true, fog: false }, lembar, { ...lembar, fog: false }, { ...lembar, toneMapped: false }, { ...lembar, vertexColors: true }].map((o) => new Mesh(g, new MeshBasicMaterial(o))),
    ...[{}, { fog: false }].map((o) => new Line(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1e-4, 0, 0], 3)), new LineBasicMaterial(o))),
    ...[{}, { fog: false }, { fog: false, toneMapped: false }].map((o) => new Sprite(new SpriteMaterial({ map: teksturPendar(), transparent: true, depthWrite: false, opacity: 0, ...o }))),
  ];
  const grup = new Group();
  grup.name = 'etalase';
  grup.visible = false;
  grup.add(...contoh);
  lapisi(senjata, 'api', 'pedang');
  return grup;
}
