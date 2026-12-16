import * as T from 'three';
import type { Point } from './layout.ts';
import { MeshBatch, metal } from './mesh.ts';

export const ROOF_END = 57.1;

export function roofPoint(side: number, z: number, depth: number): Point {
  const shell = Math.sqrt(Math.max(0, 1 - (z / ROOF_END) ** 2));
  const front = 36.25 + 1.65 * shell;
  const back = 39.8 + 23.6 * shell;
  const yFront = 7.4 + 15.3 * shell;
  const yBack = 6.7 + 13.65 * shell;
  return [
    side * T.MathUtils.lerp(front, back, depth),
    T.MathUtils.lerp(yFront, yBack, depth) + Math.sin(depth * Math.PI) * 1.28 * shell,
    z,
  ];
}

export function buildRoofs() {
  const group = new T.Group(), fabric = new MeshBatch(), frame = new MeshBatch();
  const skin = new MeshBatch(), structure = new MeshBatch(), glazed = new MeshBatch();
  const end = ROOF_END - .15;
  const segments = 76;

  for (const side of [-1, 1]) {
    const point = (z: number, d: number) => roofPoint(side, z, d);
    for (let i = 0; i < segments; i++) {
      const a = T.MathUtils.lerp(-end, end, i / segments), b = T.MathUtils.lerp(-end, end, (i + 1) / segments);
      for (let strip = 0; strip < 7; strip++) {
        const lo = strip / 7, hi = (strip + 1) / 7;
        fabric.quad(point(a, lo), point(b, lo), point(b, hi), point(a, hi), i % 3 === 0 ? '#e1e3e4' : '#ecebe6');
      }
      for (const depth of [0, .45, 1]) frame.beam(point(a, depth), point(b, depth), depth === .45 ? .064 : .13, '#bfc3c4');
      if (i % 4 === 0) {
        for (let rib = 0; rib < 7; rib++) frame.beam(point(a, rib / 7), point(a, (rib + 1) / 7), .055, '#cbd0cf');
      }
    }

    for (let part = 0; part < 27; part++) {
      const a = T.MathUtils.lerp(-54, 54, part / 27), b = T.MathUtils.lerp(-54, 54, (part + 1) / 27);
      const A = point(a, 1), B = point(b, 1);
      const bottom = (top: Point, y: number): Point => [side * (Math.abs(top[0]) * .89 + 3.4), y, top[2]];
      const cap = (top: Point): Point => [top[0], top[1] - .60, top[2]];
      const baseA = bottom(A, .42), baseB = bottom(B, .42);
      const sillA = bottom(A, 2.88), sillB = bottom(B, 2.88);
      const topA = cap(A), topB = cap(B);
      const gap = Math.min(1.8, (Math.min(A[1], B[1]) - 4) * .17);
      const bandA: Point = [A[0] - side * .19, A[1] - .70 - gap, a];
      const bandB: Point = [B[0] - side * .19, B[1] - .70 - gap, b];

      skin.quad(sillA, sillB, bandB, bandA, ['#d7d7d3', '#cbd0cf', '#dfe0da'][part % 3]);
      glazed.quad(bandA, bandB, topB, topA, '#46505b');
      if (part % 4 !== 0) skin.quad(baseA, baseB, sillB, sillA, '#c3c6c4');
      structure.beam(baseA, topA, .145, '#b1b9b9');
      structure.beam(sillA, bandB, .10, '#c1c7c6');
      structure.beam(sillB, bandA, .078, '#e4e2dc');
      structure.beam(topA, topB, .10, '#d1d4d2');
      structure.beam(sillA, sillB, .085, '#afbab9');
      for (const height of [.24, .47, .70]) {
        const edge = (base: Point, top: Point): Point => [
          T.MathUtils.lerp(base[0], top[0], height) + side * .034,
          T.MathUtils.lerp(base[1], top[1], height),
          base[2],
        ];
        frame.beam(edge(sillA, bandA), edge(sillB, bandB), .016, '#abb4b4');
      }
    }
  }

  const membrane = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .80, side: T.DoubleSide,
  });
  const canopy = fabric.mesh(membrane);
  canopy.receiveShadow = false;
  group.add(canopy, frame.mesh(metal, false), skin.mesh(), structure.mesh(metal), glazed.mesh(metal, false));
  return group;
}
