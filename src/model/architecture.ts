import * as T from 'three';
import type { Point } from './layout.ts';
import { MeshBatch, makeLineSegments, metal } from './mesh.ts';

function plaque(text: string, width: number, height: number, position: Point, yaw: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9c2236';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = '#faf0e9';
  ctx.font = 'bold 61px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 69, 970);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
  sign.position.set(...position);
  sign.rotation.y = yaw;
  return sign;
}

export function buildArchitecture() {
  const group = new T.Group(), concrete = new MeshBatch(), iron = new MeshBatch(), equipment = new MeshBatch();
  const plaza = '#c6c2bb', gray = '#a7a9a5', red = '#a82c41';

  // North has a closing truss and scoreboard, with an uninterrupted view of the city beyond.
  const zNorth = -59.5;
  for (let x = -37.5; x <= 35; x += 5) {
    const rise = (x: number) => 6.4 + 4 * (1 - (x / 43) ** 2);
    const next = x + 5;
    iron.beam([x, rise(x), zNorth], [next, rise(next), zNorth], .105, '#aeb9bf');
    iron.beam([x, rise(x) - 1.75, zNorth], [next, rise(next) - 1.75, zNorth], .092, '#bac1c1');
    iron.beam([x, rise(x)-1.75, zNorth], [next, rise(next), zNorth], .071, '#a6afb2');
  }
  for (const x of [-37.4, -27.5, 27.5, 37.4]) {
    concrete.box([x, .65, zNorth], [1.35, 1.3, 1.35], gray);
    iron.beam([x, 1, zNorth], [x, 7.55, zNorth], .13, '#909da4');
  }
  equipment.box([0, 8.25, zNorth+.31], [15.6, 5.0, .7], '#858a8e');
  equipment.box([0, 8.24, zNorth+.70], [14.7, 4.43, .13], '#16191e');
  group.add(plaque('NICOLÁS CHAHUÁN NAZAR', 13.6, .58, [0, 10.31, zNorth+.78], 0));

  // Uncovered south end and Calle Teresa forecourt.
  concrete.box([0, -.08, 71], [102, .12, 17.1], plaza);
  for (const side of [-1, 1]) {
    concrete.box([side*37, 1.3, 64.7], [4.25, 2.6, 3.8], gray);
    equipment.box([side*37, 2.69, 64.7], [4.85, .17, 4.47], '#797f82');
    equipment.box([side*37, 1.47, 66.64], [1.95, .64, .09], '#473f40');
    for (const x of [side*26, side*19.2, side*11.4]) {
      concrete.box([x, .47, 77.25], [1.18, .94, .95], '#a7a5a0');
      iron.beam([x, .94, 77.25], [x, 3, 77.25], .049, '#777f80');
    }
  }
  for (const x of [-26, 0, 26]) {
    concrete.box([x, .51, 68.25], [12.7, 1.02, 1.8], '#b8b6b0');
    iron.beam([x-6.1, 1.1, 69.14], [x+6.1, 1.1, 69.14], .052, '#899396');
  }
  group.add(plaque('ESTADIO MUNICIPAL', 13.8, .76, [0, 1.23, 69.21], 0));

  // Dugouts on the west touchline, with red seat pans.
  for (const center of [-14.9, 14.9]) {
    concrete.box([-36.0, .17, center], [1.65, .34, 8.8], plaza);
    equipment.box([-36.17, 1.72, center], [1.46, .125, 9.08], '#c0c6ca');
    equipment.box([-36.78, .89, center], [.095, 1.57, 8.6], '#7a8288');
    for (const z of [center-4.35, center+4.35]) concrete.box([-36.0,.41,z], [1.4,.81,.20], '#b8b4ae');
    for (let i=0;i<12;i++) {
      const z = center - 3.78 + i*.69;
      equipment.box([-36.19,.60,z], [.43,.11,.47], red);
      equipment.box([-36.38,.78,z], [.10,.34,.47], '#ad2f43');
    }
  }

  const net: [Point, Point][] = [];
  function rail(a: Point, b: Point, n: number) {
    const at = (i: number, y: number): Point => [T.MathUtils.lerp(a[0], b[0], i/n), y, T.MathUtils.lerp(a[2], b[2], i/n)];
    for (let i=0; i<=n; i++) iron.beam(at(i, .08), at(i, 1.43), .027, '#747e80');
    for (const y of [.15, .76, 1.38]) iron.beam(at(0, y), at(n, y), .025, '#9ba0a3');
    for (let i=0; i<n*7; i++) net.push([at(i/7,.16), at(i/7,1.40)]);
  }
  rail([-36.9,0,-51.8],[-37.1,0,51.8],25);
  rail([36.9,0,-51.8],[37.1,0,51.8],25);
  rail([-35,0,54.9],[35,0,54.9],18);
  rail([-36.8,0,-56.6],[36.8,0,-56.6],18);

  group.add(concrete.mesh(), iron.mesh(metal), equipment.mesh(), makeLineSegments(net, 0x7e8b91, .32));
  return group;
}
