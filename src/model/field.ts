import * as T from 'three';
import { FIELD, type Point } from './layout.ts';
import { makeLineSegments, MeshBatch } from './mesh.ts';

const { width, length } = FIELD;

function grassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 576;
  const context = canvas.getContext('2d')!;
  const pixels = context.createImageData(canvas.width, canvas.height);
  let seed = 655321;
  for (let y = 0; y < canvas.height; y++) {
    const stripe = Math.floor(y * 14 / canvas.height) % 2;
    for (let x = 0; x < canvas.width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const broad = 3.1 * Math.sin(x * .067 + y * .044) + 2.6 * Math.cos(x * .026 - y * .081);
      const noise = (seed / 4294967296 - .5) * 18 + broad;
      const offset = 4 * (y * canvas.width + x);
      pixels.data[offset] = 63 + stripe * 6 + noise;
      pixels.data[offset + 1] = 106 + stripe * 7 + noise;
      pixels.data[offset + 2] = 56 + stripe * 6 + noise * .6;
      pixels.data[offset + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function buildField() {
  const group = new T.Group(), markings = new MeshBatch(), fixtures = new MeshBatch();
  const field = new T.Mesh(new T.PlaneGeometry(70, 112), new T.MeshStandardMaterial({ map: grassTexture(), roughness: .97 }));
  field.rotation.x = -Math.PI / 2;
  field.position.y = .015;
  field.receiveShadow = true;
  group.add(field);


  const white = '#e8eedc', lineY = .060;
  function line(x1: number, z1: number, x2: number, z2: number, thickness = .144) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    markings.box([(x1 + x2) / 2, lineY, (z1 + z2) / 2], [thickness, .009, len], white, Math.atan2(dx, dz));
  }
  function rectangle(left: number, top: number, right: number, bottom: number) {
    line(left, top, right, top); line(right, top, right, bottom);
    line(right, bottom, left, bottom); line(left, bottom, left, top);
  }
  function arc(x: number, z: number, radius: number, start: number, end: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = T.MathUtils.lerp(start, end, i / count), b = T.MathUtils.lerp(start, end, (i + 1) / count);
      line(x + Math.cos(a) * radius, z + Math.sin(a) * radius, x + Math.cos(b) * radius, z + Math.sin(b) * radius);
    }
  }
  rectangle(-width / 2, -length / 2, width / 2, length / 2);
  line(-width / 2, 0, width / 2, 0);
  arc(0, 0, 9.15, 0, Math.PI * 2, 72);
  markings.box([0, lineY, 0], [.21, .01, .21], white);
  const nets: Point[][] = [];
  for (const end of [-1, 1]) {
    const z = end * length / 2;
    rectangle(-20.16, Math.min(z, z - end * 16.5), 20.16, Math.max(z, z - end * 16.5));
    rectangle(-9.16, Math.min(z, z - end * 5.5), 9.16, Math.max(z, z - end * 5.5));
    markings.box([0, lineY, z - end * 11], [.18, .012, .18], white);
    const goalArc = Math.asin(5.5 / 9.15);
    arc(0, z - end * 11, 9.15, end < 0 ? goalArc : Math.PI + goalArc, end < 0 ? Math.PI - goalArc : 2 * Math.PI - goalArc, 36);
    for (const side of [-1, 1]) {
      const x = side * width / 2;
      const angle = end < 0 ? side < 0 ? 0 : Math.PI / 2 : side < 0 ? -Math.PI / 2 : Math.PI;
      arc(x, z, 1, angle, angle + Math.PI / 2, 12);
      fixtures.beam([x, 0, z], [x, 1.62, z], .035, white);
      fixtures.quad([x, 1.59, z], [x + .43, 1.54, z + .16], [x + .34, 1.26, z + .14], [x, 1.27, z], '#be253a');

      const post = side * 3.66;
      fixtures.box([post, 1.22, z], [.115, 2.44, .115], white);
      for (let k = 0; k <= 10; k++) {
        const y = k * .244;
        nets.push([[post, y, z], [post, y, z + end * 2.1]]);
      }
      for (let k = 0; k <= 8; k++) {
        const d = end * k * 2.1 / 8;
        nets.push([[post, 0, z + d], [post, 2.44, z + d]]);
      }
    }
    fixtures.box([0, 2.44, z], [7.43, .115, .115], white);
    for (let k = 0; k <= 32; k++) {
      const x = -3.66 + 7.32 * k / 32;
      nets.push([[x, 2.44, z], [x, 2.44, z + end * 2.1]], [[x, 0, z + end * 2.1], [x, 2.44, z + end * 2.1]]);
    }
    for (let k = 0; k <= 10; k++) {
      nets.push([[-3.66, k * .244, z + end * 2.1], [3.66, k * .244, z + end * 2.1]]);
    }
  }
  group.add(markings.mesh(undefined, false), fixtures.mesh(), makeLineSegments(nets, 0xdce4d6, .33));
  return group;
}
