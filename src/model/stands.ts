import * as T from 'three';
import { blockBounds, locations, seatCount } from '../data/locations.ts';
import { standPoint, step, type SectorId, type Stand } from './layout.ts';
import { MeshBatch, mergedBoxes, metal } from './mesh.ts';

function terrace(batch: MeshBatch, stand: Stand, a: number, b: number, front: number, back: number, height: number, base: number, tint: string) {
  const p = (along: number, depth: number, y: number) => standPoint(stand, along, depth, y);
  const count = Math.max(1, Math.ceil((b - a) / 3.0));
  for (let i = 0; i < count; i++) {
    const start = T.MathUtils.lerp(a, b, i / count), end = T.MathUtils.lerp(a, b, (i + 1) / count);
    batch.quad(p(start, front, height), p(end, front, height), p(end, back, height), p(start, back, height), tint);
    batch.quad(p(start, front, base), p(end, front, base), p(end, front, height), p(start, front, height), tint);
    batch.quad(p(end, back, base), p(start, back, base), p(start, back, height), p(end, back, height), tint);
  }
  batch.quad(p(a, back, base), p(a, front, base), p(a, front, height), p(a, back, height), tint);
  batch.quad(p(b, front, base), p(b, back, base), p(b, back, height), p(b, front, height), tint);
}

export function buildStands() {
  const group = new T.Group(), circulation = new MeshBatch(), rails = new MeshBatch();
  const highlights = new Map<SectorId, T.Mesh>(), hitMeshes: T.Mesh[] = [];
  const chairGeometry = mergedBoxes([
    { size: [.43, .075, .42], position: [0, .32, .035] },
    { size: [.44, .35, .08], position: [0, .49, -.17], pitch: -.12 },
    { size: [.09, .27, .13], position: [0, .135, -.04] },
  ])!;
  const chairs = new T.InstancedMesh(chairGeometry, new T.MeshStandardMaterial({ roughness: .62 }), seatCount);
  const transform = new T.Object3D(), tone = new T.Color();
  const reds = ['#b41f31', '#aa2232', '#c02b3c', '#a72230'];
  let instance = 0;

  for (const stand of locations) {
    const tiers = new MeshBatch(), accent = new MeshBatch();
    const high = stand.id.endsWith('alto');
    const top = step(stand, stand.rows);
    const gaps = new Set<number>();

    for (const block of stand.sections) {
      const [a, b] = blockBounds(block);
      gaps.add(block.start);
      gaps.add(block.end);
      for (let row = 1; row <= stand.rows; row++) {
        const { depth, height } = step(stand, row);
        terrace(tiers, stand, a, b, depth, depth + stand.tread, height, high ? 4.74 : -.01,
          (row + block.number) % 4 === 0 ? '#c7bdb3' : '#b9afa7');
      }
      for (const seat of stand.seats[block.number - 1].flat()) {
        transform.position.set(...seat.position);
        transform.rotation.y = seat.yaw;
        transform.updateMatrix();
        chairs.setMatrixAt(instance, transform.matrix);
        const paleStripe = stand.id === 'sur' && Math.abs(seat.along) < 1.1;
        chairs.setColorAt(instance++, tone.set(paleStripe ? '#e3d9cb' : reds[(seat.number + seat.row + block.number) % reds.length]));
      }
    }

    for (const along of gaps) {
      for (let row = 1; row <= stand.rows; row++) {
        const { depth, height } = step(stand, row);
        const half = height - stand.rise * .5;
        terrace(tiers, stand, along - .65, along + .65, depth, depth + stand.tread * .5, half, high ? 4.74 : -.01, '#afa79e');
        terrace(tiers, stand, along - .65, along + .65, depth + stand.tread * .5, depth + stand.tread, height, high ? 4.74 : -.01, '#c2b9ae');
        terrace(circulation, stand, along - .6, along + .6, depth + .05, depth + .11, half + .012, half - .025, '#d5a75d');
      }
      rails.beam(standPoint(stand, along, stand.front + .19, stand.base + .9),
        standPoint(stand, along, top.depth + .49, top.height + .92), .026, '#8c827c');
      for (let row = 1; row <= stand.rows; row += 4) {
        const riser = step(stand, row);
        rails.beam(standPoint(stand, along, riser.depth + .43, riser.height),
          standPoint(stand, along, riser.depth + .43, riser.height + .88), .026, '#958b83');
      }
    }

    for (const [a, b] of stand.spans) {
      const frontHeight = stand.base - .13;
      terrace(circulation, stand, a, b, stand.front - .55, stand.front, frontHeight, high ? 4.7 : .03, '#eeebe3');
      terrace(accent, stand, a, b, stand.front - .48, stand.front - .26, frontHeight + .027, frontHeight + .007, '#ffcf86');
      terrace(accent, stand, a, b, top.depth + .55, top.depth + .68, top.height + .021, top.height + .006, '#ffcf86');

      for (let x = a; x < b; x += 2.9) {
        const y = frontHeight + (high ? 1.22 : .87);
        const end = Math.min(x + 2.9, b);
        rails.beam(standPoint(stand, x, stand.front - .42, frontHeight),
          standPoint(stand, x, stand.front - .42, y), .026, '#a3a1a0');
        rails.beam(standPoint(stand, x, stand.front - .42, y),
          standPoint(stand, end, stand.front - .42, y), .023, '#a7a5a2');
      }
    }

    const mesh = tiers.mesh();
    mesh.userData.sector = stand.id;
    hitMeshes.push(mesh);
    const highlight = accent.mesh(new T.MeshBasicMaterial({ vertexColors: true }), false);
    highlight.visible = false;
    highlights.set(stand.id, highlight);
    group.add(mesh, highlight);
  }

  chairs.instanceMatrix.needsUpdate = true;
  chairs.receiveShadow = true;
  group.add(chairs, circulation.mesh(), rails.mesh(metal, false));
  return { group, highlights, hitMeshes };
}
