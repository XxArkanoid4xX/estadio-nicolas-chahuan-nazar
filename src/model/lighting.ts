import * as T from 'three';
import { MeshBatch, metal } from './mesh.ts';
import { roofPoint } from './roof.ts';

export type LightMode = 'day' | 'night';

export function buildLighting(shadows: boolean) {
  const group = new T.Group(), frames = new MeshBatch(), lenses = new MeshBatch();
  const fill = new T.HemisphereLight('#e4eeff', '#b9a18e', 1.64);
  const sun = new T.DirectionalLight('#ffe7ca', 2.23);
  sun.position.set(-74, 120, -14);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left:-84, right:84, top:94, bottom:-94, near:1, far:260 });
  sun.shadow.bias = -.00021;
  sun.shadow.normalBias = .09;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const glow = new T.MeshStandardMaterial({ vertexColors:true, emissive:'#e1ebff', emissiveIntensity:0, roughness:.59 });
  const lights: T.SpotLight[] = [];

  for (const side of [-1, 1]) {
    for (let z = -43; z <= 43; z += 3.8) {
      const [x,y] = roofPoint(side, z, .05);
      frames.box([x, y-.44, z], [.52,.55,1.12], '#899395');
      lenses.box([x-side*.26, y-.46, z], [.14,.33,.95], '#e3e5dd');
    }
    for (const z of [-34, 0, 34]) {
      const [x,y] = roofPoint(side, z, .075);
      const lamp = new T.SpotLight('#e5eefe', 0, 155, .84, .79, 1.53);
      lamp.position.set(x-side*.28, y-.45, z);
      lamp.target.position.set(-side*9, .15, z*.82);
      group.add(lamp, lamp.target);
      lights.push(lamp);
    }
  }
  group.add(frames.mesh(metal, false), lenses.mesh(glow, false), fill, sun, sun.target);

  function setMode(mode: LightMode) {
    const night = mode === 'night';
    fill.intensity = night ? 1.03 : 1.64;
    fill.color.set(night ? '#a8bdf6' : '#e4eeff');
    fill.groundColor.set(night ? '#564b60' : '#b9a18e');
    sun.intensity = night ? .20 : 2.23;
    sun.color.set(night ? '#a8beda' : '#ffe7ca');
    for (const light of lights) light.intensity = night ? 980 : 0;
    glow.emissiveIntensity = night ? 3.8 : 0;
  }
  return { group, setMode };
}
