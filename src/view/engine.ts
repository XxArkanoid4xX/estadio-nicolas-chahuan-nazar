import * as T from 'three';
import { seatPose } from './seat-camera.ts';
import type { SolarReading } from '../model/solar.ts';
import { collectSolarBarriers, measureSun } from '../model/solar-exposure.ts';
import type { Block, Seat } from '../data/locations.ts';
import { buildArchitecture } from '../model/architecture.ts';
import { buildField } from '../model/field.ts';
import { buildEnvironment } from '../model/environment.ts';
import { buildRoofs } from '../model/roof.ts';
import { buildLighting, type LightMode } from '../model/lighting.ts';
import type { SectorId } from '../model/layout.ts';
import { buildStands } from '../model/stands.ts';
import { createCamera, type View } from './camera.ts';

export interface ViewState { view:View; light:LightMode; revision:number; seat:Seat|null; block?:Block }
interface Events { sector:(id:SectorId)=>void; lost:()=>void }

export function mountStadium(canvas:HTMLCanvasElement, callbacks:Events, initial:ViewState) {
  const mobile = window.matchMedia('(pointer: coarse)').matches || canvas.clientWidth < 600;
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.35:1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.setClearColor(0x000000,0);
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(initial.light==='day'?'#b0c0d0':'#202b3d',.00116);
  const mood=buildLighting(!mobile), terraces=buildStands();
  const seatMarker=new T.Group();
  const stem=new T.Mesh(new T.CylinderGeometry(.035,.035,.84,8),new T.MeshBasicMaterial({color:'#ffe5df'}));
  const pin=new T.Mesh(new T.OctahedronGeometry(.30),new T.MeshBasicMaterial({color:'#ffcf94'}));
  stem.position.y=.68;
  pin.position.y=1.32;
  seatMarker.add(stem,pin);
  const architecture = buildArchitecture(), environment = buildEnvironment();
  const roof = buildRoofs();
  scene.add(environment, buildField(), terraces.group, architecture, roof, mood.group, seatMarker);
  scene.updateMatrixWorld(true);
  const solarBarriers = collectSolarBarriers([architecture, terraces.group, environment, roof]);
  let solarReading: SolarReading | undefined;

  let frame=0, width=0, height=0, ended=false, state=initial;
  const control=createCamera(canvas,invalidate);
  function invalidate(){
    if(!frame&&!ended)frame=requestAnimationFrame(draw);
  }
  function draw(time:number){
    frame=0;
    const moving=control.update(time);
    if(width&&height)renderer.render(scene,control.camera);
    if(moving)invalidate();
  }
  const observer=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||w===width&&h===height)return;
    const frameChanged=!width||Math.abs(w/h-width/height)>.19;
    width=w;height=h;
    renderer.setSize(w,h,false);
    control.resize(w/h,state.seat);
    if(frameChanged&&state.view!=='seat'&&!control.moving)control.go(state.view,state.seat,true,state.block);
    invalidate();
  });
  observer.observe(canvas);

  function update(next:ViewState){
    if(state.revision!==next.revision)control.go(next.view,next.seat,false,next.block);
    if(state.light!==next.light){
      mood.setMode(next.light, solarReading);
      renderer.shadowMap.needsUpdate = true;
      scene.fog!.color.set(next.light==='day'?'#b0c0d0':'#202b3d');
    }
    for(const [id,marker] of terraces.highlights)marker.visible=id===(next.view==='block'?next.block?.stand:next.view);
    seatMarker.visible=next.seat!==null&&next.view!=='seat';
    if(next.seat)seatMarker.position.set(...next.seat.position);
    state=next;
    invalidate();
  }

  const pointer=new T.Vector2(), ray=new T.Raycaster();
  let start:{id:number;x:number;y:number}|null=null;
  function down(event:PointerEvent){
    start=event.isPrimary&&event.button===0?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
  }
  function up(event:PointerEvent){
    const origin=start;
    start=null;
    if(state.view==='seat')return;
    if(!origin||event.pointerId!==origin.id||Math.hypot(event.clientX-origin.x,event.clientY-origin.y)>5||control.moving)return;
    const bounds=canvas.getBoundingClientRect();
    pointer.set((event.clientX-bounds.left)*2/bounds.width-1,1-(event.clientY-bounds.top)*2/bounds.height);
    ray.setFromCamera(pointer,control.camera);
    const hit=ray.intersectObjects(terraces.hitMeshes,false)[0];
    if(hit)callbacks.sector(hit.object.userData.sector as SectorId);
  }
  function cancel(){start=null;}
  function lost(event:Event){event.preventDefault();callbacks.lost();}
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('webglcontextlost',lost);
  control.go(initial.view,initial.seat,true,initial.block);
  mood.setMode(initial.light);
  update(initial);

  return {
    setSolar(reading?: SolarReading, seat?: Seat | null) {
      if (reading !== solarReading) {
        solarReading = reading;
        mood.setMode(state.light, reading);
        const night = reading ? reading.altitude < -4 : state.light === 'night';
        scene.fog!.color.set(night ? '#202b3d' : '#b0c0d0');
        renderer.shadowMap.needsUpdate = true;
        invalidate();
      }
      return reading && seat ? measureSun(seatPose(seat, control.camera.aspect).position, reading, solarBarriers) : undefined;
    },
    update,zoom:control.zoom,dispose(){
    ended=true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    control.dispose();
    canvas.removeEventListener('pointerdown',down);
    canvas.removeEventListener('pointerup',up);
    canvas.removeEventListener('pointercancel',cancel);
    canvas.removeEventListener('webglcontextlost',lost);
    const used=new Set<T.Material|T.BufferGeometry|T.Texture>();
    scene.traverse(object=>{
      if (object instanceof T.DirectionalLight || object instanceof T.SpotLight) object.shadow.dispose();
      if(!(object instanceof T.Mesh||object instanceof T.LineSegments))return;
      if(object instanceof T.InstancedMesh)object.dispose();
      used.add(object.geometry);
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){
        used.add(material);
        if(material.map)used.add(material.map);
      }
    });
    for(const resource of used)resource.dispose();
    renderer.dispose();
  }};
}
