import { Mesh, Raycaster, Vector3, type Object3D } from 'three';
import type { SolarReading } from './solar.ts';

export function collectSolarBarriers(groups: Object3D[]) {
  const solids: Mesh[] = [];
  for (const group of groups) {
    group.traverse(item => {
      if (item instanceof Mesh && item.castShadow) {
        item.geometry.computeBoundingBox();
        solids.push(item);
      }
    });
  }
  return solids;
}

export function measureSun(eye: readonly number[], sun: SolarReading, solids: Mesh[]) {
  if (sun.altitude <= 0) return 'Sol bajo el horizonte';
  if (!solids.length) return 'Exposición sin verificar';
  const [x, y, z] = eye;
  const point = new Vector3(x, y, z);
  const across = new Vector3(z, 0, -x).normalize();
  const direction = new Vector3(...sun.direction);
  const ray = new Raycaster(point, direction, .075, 290);
  const sampleOffsets = [[0, 0], [.18, 0], [-.18, 0], [.09, .16], [-.09, -.18]];
  let exposed = 0;
  for (const [side, height] of sampleOffsets) {
    ray.ray.origin.copy(point).addScaledVector(across, side);
    ray.ray.origin.y += height;
    if (ray.intersectObjects(solids, false).length === 0) exposed++;
  }
  if (!exposed) return 'Sombra del recinto';
  const horizontal = Math.atan2(z * direction.x - x * direction.z, -x * direction.x - z * direction.z);
  const degree = Math.abs(horizontal) * 180 / Math.PI;
  const incidence = sun.altitude >= 80 ? 'desde arriba' : degree <= 45 ? 'de frente'
    : degree >= 135 ? 'por detrás' : horizontal > 0 ? 'por la derecha' : 'por la izquierda';
  return (exposed === sampleOffsets.length ? 'Sol directo ' : 'Sol parcial ') + incidence;
}
