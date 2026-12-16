import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Point } from './layout.ts';

export const concrete = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide });
export const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .65, metalness: .19, side: T.DoubleSide });
const cube = new T.BoxGeometry(1, 1, 1);
const rod = new T.CylinderGeometry(1, 1, 1, 5);

export class MeshBatch {
  private vertices: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private color = new T.Color();

  private add(geometry: T.BufferGeometry, matrix: T.Matrix4, color: T.ColorRepresentation) {
    const vertices = geometry.getAttribute('position');
    const normals = geometry.getAttribute('normal');
    const offset = this.vertices.length / 3;
    const position = new T.Vector3();
    const normal = new T.Vector3();
    const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
    this.color.set(color);
    for (let i = 0; i < vertices.count; i++) {
      position.fromBufferAttribute(vertices, i).applyMatrix4(matrix);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
      this.vertices.push(position.x, position.y, position.z);
      this.normals.push(normal.x, normal.y, normal.z);
      this.colors.push(this.color.r, this.color.g, this.color.b);
    }
    if (geometry.index) {
      for (let i = 0; i < geometry.index.count; i++) this.indices.push(offset + geometry.index.getX(i));
    } else {
      for (let i = 0; i < vertices.count; i++) this.indices.push(offset + i);
    }
  }

  box(position: Point, size: Point, color: T.ColorRepresentation, yaw = 0) {
    const matrix = new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(...size)).setPosition(...position);
    this.add(cube, matrix, color);
  }

  beam(a: Point, b: Point, radius: number, color: T.ColorRepresentation) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const length = from.distanceTo(to);
    if (length < .001) return;
    const orientation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    const matrix = new T.Matrix4().compose(from.lerp(to, .5), orientation, new T.Vector3(radius, length, radius));
    this.add(rod, matrix, color);
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: T.ColorRepresentation) {
    const base = this.vertices.length / 3;
    const normal = new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...c).sub(new T.Vector3(...a))).normalize();
    this.color.set(color);
    for (const p of [a, b, c, d]) {
      this.vertices.push(...p);
      this.normals.push(normal.x, normal.y, normal.z);
      this.colors.push(this.color.r, this.color.g, this.color.b);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  geometry() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }

  mesh(material: T.Material = concrete, cast = true) {
    const mesh = new T.Mesh(this.geometry(), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  }
}

export function mergedBoxes(parts: { size: Point; position: Point; pitch?: number }[]) {
  const boxes = parts.map(p => new T.BoxGeometry(...p.size).rotateX(p.pitch ?? 0).translate(...p.position));
  const geometry = mergeGeometries(boxes);
  boxes.forEach(box => box.dispose());
  return geometry;
}

export function makeLineSegments(lines: Point[][], color: number, opacity = 1) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(lines.flat(2), 3));
  return new T.LineSegments(geometry, new T.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}
