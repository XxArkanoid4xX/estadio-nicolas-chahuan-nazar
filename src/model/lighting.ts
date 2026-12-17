import * as T from 'three';
import { artificialPower, type SolarReading } from './solar.ts';
import { MeshBatch, metal } from './mesh.ts';
import { roofPoint } from './roof.ts';

export type LightMode = 'day' | 'night';

export function buildLighting(shadows: boolean) {
  const group = new T.Group(), frames = new MeshBatch(), lenses = new MeshBatch();
  const fill = new T.HemisphereLight('#e4eeff', '#b9a18e', 1.64);
  const sun = new T.DirectionalLight('#ffe7ca', 2.23);
  sun.position.set(-74, 120, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadows ? 1536 : 1024);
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
      const lamp = new T.SpotLight('#eff4ff', 0, 155, .81, .92, 1.49);
      lamp.position.set(x-side*.28, y-.45, z);
      lamp.target.position.set(-side * 10, 0, z * .93);
      lamp.castShadow = z === 0;
      if (lamp.castShadow) {
        lamp.shadow.mapSize.setScalar(shadows ? 1024 : 512);
        lamp.shadow.camera.near = 2.5;
        lamp.shadow.camera.far = 125;
        lamp.shadow.normalBias = 0.08;
        lamp.shadow.bias = -.00027;
        lamp.shadow.intensity = .67;
      }
      group.add(lamp, lamp.target);
      lights.push(lamp);
    }
  }
  group.add(frames.mesh(metal, false), lenses.mesh(glow, false), fill, sun, sun.target);

  function setMode(mode: LightMode, light?: SolarReading) {
    const power = light ? artificialPower(light.altitude) : mode === 'night' ? 1 : 0;
    const daylight = light ? T.MathUtils.smoothstep(light.altitude, -7, 14) : 1 - power;
    fill.color.set('#b0c2eb').lerp(new T.Color('#e4eeff'), daylight);
    fill.groundColor.set('#5b5361').lerp(new T.Color('#b9a18e'), daylight);
    fill.intensity = T.MathUtils.lerp(1.11, 1.64, daylight);
    if (light) sun.position.set(...light.direction).multiplyScalar(155);
    else sun.position.set(-74, 120, -14);
    sun.visible = light ? light.altitude > 0 : mode === 'day';
    sun.intensity = light ? 2.78 * Math.pow(Math.max(0, light.direction[1]), .52) : 2.23;
    sun.color.set(light && light.altitude < 15 ? '#ffd4ae' : '#ffe7ca');
    sun.shadow.needsUpdate = sun.visible;
    glow.emissiveIntensity = 3.8 * power;
    for (const projector of lights) {
      projector.visible = power > .002;
      projector.intensity = (projector.castShadow ? 840 : 820) * power;
    }
  }
  return { group, setMode };
}
