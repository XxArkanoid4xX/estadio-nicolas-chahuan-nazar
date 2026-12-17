import * as T from 'three';
import { MeshBatch } from './mesh.ts';
import type { Point } from './layout.ts';

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function valley(rand: () => number) {
  const geometry = new T.PlaneGeometry(1620, 1620, 88, 88).rotateX(-Math.PI / 2);
  const vertex = geometry.attributes.position, colors: number[] = [];
  const dirt = new T.Color('#9e9587'), hill = new T.Color('#777a63'), distant = new T.Color('#8798a9');
  const tint = new T.Color();
  for (let i = 0; i < vertex.count; i++) {
    const x = vertex.getX(i), z = vertex.getZ(i), radius = Math.hypot(x,z);
    const angle = Math.atan2(z, x);
    const near = T.MathUtils.smoothstep(radius, 235, 515);
    const far = T.MathUtils.smoothstep(radius, 463, 740);
    const lower = 17 + 18*Math.cos(angle*4.1) + 11*Math.sin(angle*9.2) + rand()*13;
    const peak = 48 + 20*Math.cos(angle*6.1) + 27*Math.sin(angle*7.9) + rand()*17;
    vertex.setY(i, -.3 + near*Math.max(0,lower)*(1-far) + far*Math.max(8,peak));
    tint.copy(dirt).lerp(hill,near).lerp(distant,far).multiplyScalar(.93+rand()*.14);
    colors.push(tint.r,tint.g,tint.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));
}

export function buildEnvironment() {
  const rand = random(10411), group = new T.Group(), site = new MeshBatch(), blocks = new MeshBatch();
  site.box([0,-.24,0], [390,.19,370], '#a49c90');
  site.box([0,-.17,0], [221,.29,158], '#c2baac');
  for (const side of [-1,1]) {
    site.box([side*36.6,-.055,0],[3.2,.10,114.9],'#678552');
    site.box([0,-.056,side*56.65],[70,.10,1.3],'#678552');
  }

  for (const z of [-66.3,80.2]) {
    site.box([0,-.09,z],[385,.105,8.6],'#717374');
    for (let x=-177;x<181;x+=7.3) site.box([x,-.029,z],[2.7,.014,.13],'#b5aaa0');
  }
  for (const x of [-116.0,112.0]) site.box([x,-.088,4],[8.7,.11,354],'#747575');

  // Municipal pool to the west, and the arched gym roof beside the south plaza.
  site.box([-82.4,-.011,59.3],[33.7,.14,19.5],'#d6c8ae');
  site.box([-82.4,.067,59.3],[28.6,.045,15.1],'#58bcc8');
  site.box([-89.3,.063,39.4],[11.4,.05,7.2],'#6cc2c8');
  for (const z of [50.75,67.86]) blocks.box([-82.4,.17,z],[32.9,.33,.30],'#d5d1c8');
  for (const x of [-65.1, 57.4]) {
    site.box([x,.054,75.7],[5.4,.13,10.1],'#cec4af');
    for (let j=-3;j<=3;j++) {
      site.box([x+j*.55,-.028,80.2],[.23,.014,6.2],'#e0d5c0');
    }
  }
  site.box([-59.2,.034,68.0],[18.55,.105,3.85],'#c8bca5');
  for (let lane=0;lane<6;lane++) {
    site.box([-94.2+lane*4.65,.099,59.3],[.055,.014,13.7],'#e0f3e3');
  }
  blocks.box([70.8,2.55,64.3],[22.9,5.1,27.0],'#bac0bd');
  for (let i=-2;i<=2;i++) {
    blocks.box([70.8+i*3.65,3.7,77.84],[2.1,1.08,.18],'#657d87');
  }
  blocks.box([70.8,1.18,77.90],[5.55,2.30,.25],'#707f82');
  blocks.box([70.8,2.42,78.65],[6.24,.23,1.68],'#a2a9a7');
  for (let cut=0;cut<12;cut++) {
    const x0=59.2+cut*1.94, x1=x0+1.94;
    const y=(x: number)=>5.17+2.72*Math.sin(Math.PI*(x-59.2)/23.28);
    blocks.quad([x0,y(x0),50.4],[x1,y(x1),50.4],[x1,y(x1),78.2],[x0,y(x0),78.2],
      cut%2===0?'#7492ad':'#879cb0');
  }
  for (const [x,z,w,d] of [[-89,-28,27,30],[-73,11,18,33],[82,-34,31,23],[83,-3,35,27],[82,32,31,21]]) {
    site.box([x,.003,z],[w,.055,d],'#859366');
    site.box([x+.8,.038,z],[2.5,.035,d],'#c9bfb0',[.20,-.30,.43][Math.round(rand()*2)]);
  }
  for (const [x,z] of [[-91,-40],[-91,-22]]) {
    site.box([x,.044,z],[20,.04,13.2],'#9f8178');
    site.box([x,.069,z],[.10,.02,12.8],'#e1d9c8');
  }

  const plaster=['#cbbcae','#ba9988','#dfd0c1','#c2b6a5','#aa9389'];
  const tile=['#91655e','#997363','#a56658','#b0a7a0'];
  for (let x=-168;x<=166;x+=12.7) {
    for (let z=-147;z<=157;z+=14.2) {
      if (Math.abs(x)<122 && z>-76 && z<87 || Math.abs(x-112)<8 || Math.abs(x+116)<8
        || Math.abs(z+66)<7 || Math.abs(z-80)<7 || rand()<.23) continue;
      const h=2.55+rand()*4, w=6.3+rand()*4, l=6+rand()*6;
      const xx=x+(rand()-.5)*3, zz=z+(rand()-.5)*3;
      blocks.box([xx,h/2,zz],[w,h,l],plaster[Math.floor(rand()*plaster.length)]);
      const roof=tile[Math.floor(rand()*tile.length)];
      if (rand()<.61) {
        const x0=xx-w*.52,x1=xx+w*.52,z0=zz-l*.52,z1=zz+l*.52,top=h+w*.14;
        blocks.quad([x0,h,z0],[x0,h,z1],[xx,top,z1],[xx,top,z0],roof);
        blocks.quad([xx,top,z0],[xx,top,z1],[x1,h,z1],[x1,h,z0],roof);
        blocks.quad([x0,h,z0],[xx,top,z0],[x1,h,z0],[x1,h,z0],'#9f8b7f');
        blocks.quad([x1,h,z1],[xx,top,z1],[x0,h,z1],[x0,h,z1],'#aa9989');
      } else blocks.box([xx,h+.10,zz],[w+.28,.20,l+.28],roof);
    }
  }

  const trees: Point[]=[];
  for (let z=-51;z<=56;z+=7.3) {
    trees.push([-67-rand()*8,0,z], [68+rand()*12,0,z+2]);
    if (rand()>.46) trees.push([89+rand()*13,0,z-1.7]);
  }
  for (let x=-98;x<102;x+=7.1) {
    if (Math.abs(x)>39 || rand()>.67) trees.push([x,0,-60.8+rand()*2]);
    if (Math.abs(x)>46 && rand()>.32) trees.push([x,0,75-rand()*3]);
  }
  const leaves = new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshStandardMaterial({roughness:1,flatShading:true}),trees.length*2);
  const transform = new T.Object3D();
  for (const [index,[x,,z]] of trees.entries()) {
    const h=2.9+rand()*3.9;
    blocks.box([x,h*.30,z],[.21,h*.60,.21],'#665243');
    for (let branch=0;branch<2;branch++) {
      transform.position.set(x+(branch-.5)*h*.31,h*(.70+branch*.15),z);
      transform.scale.set(h*.40,h*.54,h*.40);
      transform.rotation.y=rand()*6;
      transform.updateMatrix();
      leaves.setMatrixAt(index*2+branch,transform.matrix);
      leaves.setColorAt(index*2+branch,new T.Color().setHSL(.23+rand()*.055,.17+rand()*.22,.23+rand()*.13));
    }
  }
  leaves.receiveShadow=true;
  leaves.castShadow=true;
  group.add(valley(rand),site.mesh(undefined,false),blocks.mesh(undefined,false),leaves);
  return group;
}
