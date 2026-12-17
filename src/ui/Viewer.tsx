import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { currentMatchTime, readSun, type MatchTime, type SolarReading } from '../model/solar.ts';
import { SolarControls } from './SolarControls.tsx';
import { ArrowLeft, ArrowUpRight, Compass, Expand, Grid2X2, Minus, Moon, Plus, RotateCcw, Sun } from 'lucide-react';
import { seatsInRow, type Block, type Seat } from '../data/locations.ts';
import { SECTORS, type SectorId } from '../model/layout.ts';
import type { View } from '../view/camera.ts';
import type { ViewState, mountStadium } from '../view/engine.ts';
import { SeatPlan, type Placement } from './SeatPlan.tsx';
import { SeatDetails, SeatComparison } from './SeatComparison.tsx';

const presets=[
  {id:'overview',name:'General'}, {id:'aerial',name:'Aérea'},
  {id:'entrance',name:'Exterior'}, {id:'pitch',name:'Cancha'},
] as const;
const titles:Record<View,string>={
  overview:'Estadio completo',aerial:'Vista aérea',entrance:'Plaza de calle Teresa',pitch:'A nivel de cancha',
  'pacifico-bajo':'Pacífico Bajo','pacifico-alto':'Pacífico Alto','andes-bajo':'Andes Bajo','andes-alto':'Andes Alto',sur:'Galería Sur',
  seat:'Vista estimada desde el asiento',block:'Sector en el plano',
};

export function Viewer({planOpen,setPlanOpen}:{planOpen:boolean;setPlanOpen:(open:boolean)=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null),surface=useRef<HTMLDivElement>(null);
  const engine=useRef<ReturnType<typeof mountStadium>|null>(null);
  const [current,setCurrent]=useState<ViewState>({view:'overview',light:'day',revision:0,seat:null});
  const active=useRef(current);
  const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
  const [attempt,setAttempt]=useState(0);
  const [clock, setClock] = useState<MatchTime | null>(null);
  const sun = useMemo(() => clock ? readSun(clock) : null, [clock]);
  const [sample, setSample] = useState<{ sun: SolarReading; seat: string; exposure?: string }>();
  useEffect(() => {
    if (status !== 'ready') return;
    const request = requestAnimationFrame(() => {
      const exposure = engine.current?.setSolar(sun ?? undefined, current.seat);
      if (sun && current.seat) setSample({ sun, seat: current.seat.id, exposure });
    });
    return () => cancelAnimationFrame(request);
  }, [status, current.seat, sun]);
  const [placement,setPlacement]=useState<Placement>({stand:null,block:null,row:null});
  const [history,setHistory]=useState<{last:Seat|null;previous:Seat|null}>({last:null,previous:null});
  const selected=SECTORS.find(sector=>sector.id===(current.view==='block'?current.block?.stand:current.view));
  const seat=current.seat;
  const inside=current.view==='seat'&&seat!==null;
  const rowSeats=inside&&seat?seatsInRow(seat.block,seat.row):[];
  const previous=seat?rowSeats[seat.number-2]:undefined;
  const next=seat?rowSeats[seat.number]:undefined;

  const go=useCallback((view:View)=>setCurrent(state=>({...state,view,revision:state.revision+1})),[]);
  const chooseStand=useCallback((id:SectorId)=>{
    setPlacement(form=>form.stand===id?form:{stand:id,block:null,row:null});
    setCurrent(state=>({...state,view:id,block:undefined,revision:state.revision+1,
      seat:state.seat?.block.stand===id?state.seat:null}));
  },[]);

  useEffect(()=>{active.current=current;engine.current?.update(current);},[current]);
  useEffect(()=>{
    const target=canvas.current;
    if(!target)return;
    let mounted=true;
    import('../view/engine.ts').then(({mountStadium})=>{
      if(!mounted)return;
      engine.current=mountStadium(target,{sector:chooseStand,lost:()=>setStatus('unavailable')},active.current);
      setStatus('ready');
    }).catch(()=>{if(mounted)setStatus('unavailable');});
    return ()=>{mounted=false;engine.current?.dispose();engine.current=null;};
  },[attempt,chooseStand]);

  function chooseBlock(block:Block|null){
    setPlacement(form=>block?.id===form.block?.id?form:{stand:block?.stand??form.stand,block,row:null});
    setCurrent(state=>({...state,block:block??undefined,view:block?'block':placement.stand??'aerial',revision:state.revision+1,
      seat:state.seat?.block.id===block?.id?state.seat:null}));
  }

  function chooseRow(row:number|null){
    setPlacement(form=>({...form,row}));
    setCurrent(state=>({...state,seat:state.seat?.row===row?state.seat:null}));
  }

  function chooseSeat(chosen:Seat){
    setPlacement({stand:chosen.block.stand,block:chosen.block,row:chosen.row});
    setCurrent(state=>({...state,seat:chosen,block:chosen.block,view:'block',
      revision:state.revision+Number(state.view!=='block'||state.block?.id!==chosen.block.id)}));
  }

  function preview(chosen:Seat,focus=true){
    setPlacement({stand:chosen.block.stand,block:chosen.block,row:chosen.row});
    setCurrent(state=>({...state,seat:chosen,view:'seat',revision:state.revision+1}));
    setHistory(state=>state.last?.id===chosen.id?state:{last:chosen,previous:state.last});
    setPlanOpen(false);
    if(focus)requestAnimationFrame(()=>{
      surface.current?.scrollIntoView({block:'nearest'});
      canvas.current?.focus({preventScroll:true});
    });
  }

  function openPlan(){
    if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
    setPlanOpen(true);
    go('aerial');
    requestAnimationFrame(()=>document.getElementById('plano')?.focus());
  }

  function toggleFullscreen() {
    if(document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
    else void surface.current?.requestFullscreen().catch(()=>{});
  }

  return <section id="explorador" tabIndex={-1} className="explorer" data-plan={planOpen} aria-labelledby="explorer-title">
    <div className="viewer-head">
      <h2 id="explorer-title">Explorador 3D</h2>
      <div className="viewer-tabs" aria-label="Modo del explorador">
        <button type="button" aria-pressed={planOpen} aria-controls="plano" onClick={openPlan}><Grid2X2 size={15} aria-hidden="true"/>Plano</button>
        <button type="button" aria-pressed={!planOpen} onClick={()=>{setPlanOpen(false);go('overview');}}><Compass size={15} aria-hidden="true"/>Visor 3D</button>
      </div>
    </div>
    <div className="stage" ref={surface} data-render={status} data-view={current.view} data-light={sun ? (sun.altitude < -4 ? 'night' : 'day') : current.light}>
      <canvas key={attempt} ref={canvas} tabIndex={status==='ready'?0:-1} aria-label={inside?
        'Perspectiva 3D desde el asiento. Arrastra o usa las flechas para mirar alrededor.':
        'Modelo 3D del Estadio Nicolás Chahuán Nazar. Arrastra para girar y usa la rueda o pellizca para acercar.'}/>
      {status!=='ready'&&<div className="fallback" role="status">
        {!inside&&<img src="/estadio.webp" width="960" height="594" alt=""/>}
        <div><strong>{status==='loading'?'Cargando el estadio…':'El visor 3D requiere WebGL 2.'}</strong>
          {status==='unavailable'&&<button type="button" onClick={()=>{setStatus('loading');setAttempt(value=>value+1);}}>Reintentar</button>}</div>
      </div>}
      <div className="hud-top">
        <span className="view-label" aria-live="polite"><Compass size={16} aria-hidden="true"/>{titles[current.view]}</span>
        <div className="tool-group lights" aria-label="Iluminación">
          <button aria-label="Iluminación diurna" title="Día" aria-pressed={!clock && current.light==='day'} onClick={() => { setClock(null); setCurrent(state=>({...state,light:'day'})); }}><Sun size={17}/></button>
          <button aria-label="Iluminación nocturna" title="Noche" aria-pressed={!clock && current.light==='night'} onClick={() => { setClock(null); setCurrent(state=>({...state,light:'night'})); }}><Moon size={17}/></button>
        </div>
      </div>
    <SolarControls clock={clock} reading={sun} change={setClock} current={currentMatchTime} seatCode={current.seat?.id}
      exposure={sample?.sun === sun && sample?.seat === current.seat?.id ? sample?.exposure : undefined} />
      <div className="tool-group zoom" aria-label="Controles de cámara">
        <button aria-label="Acercar" title="Acercar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(.83)}><Plus size={19}/></button>
        <button aria-label="Alejar" title="Alejar" disabled={status!=='ready'} onClick={()=>engine.current?.zoom(1.2)}><Minus size={19}/></button>
        <button aria-label="Restablecer cámara" title="Restablecer cámara" onClick={()=>go(inside?'seat':'overview')}><RotateCcw size={17}/></button>
        {document.fullscreenEnabled&&<button aria-label="Pantalla completa" title="Pantalla completa" onClick={toggleFullscreen}><Expand size={17}/></button>}
      </div>
      <div className="hud-bottom">
        <div className="tool-group presets" aria-label="Vistas del estadio">{inside?
          <button type="button" onClick={openPlan}><ArrowLeft size={15} aria-hidden="true"/>Volver al plano</button>:
          presets.map(item=><button key={item.id} aria-pressed={current.view===item.id} onClick={()=>go(item.id)}>{item.name}</button>)}</div>
        <span>{inside?'Arrastra para mirar':'Arrastra para girar'} · Rueda o pellizca para acercar</span>
      </div>
    </div>
    <div className="plan-region" hidden={!planOpen}>
      <SeatPlan placement={placement} seat={seat} onStand={chooseStand} onBlock={chooseBlock}
        onRow={chooseRow} onSeat={chooseSeat} onPreview={preview}/>
    </div>
    {!planOpen&&(inside&&seat?
      <aside className="sector-panel seat-view" aria-labelledby="seat-view-title">
        <SeatDetails seat={seat}/>
        <SeatComparison current={seat} previous={history.previous} onSelect={point=>preview(point,false)}/>
        <div className="seat-actions">
          {previous&&<button type="button" className="button secondary" onClick={()=>preview(previous,false)}>Asiento anterior</button>}
          {next&&<button type="button" className="button secondary" onClick={()=>preview(next,false)}>Asiento siguiente</button>}
          <button type="button" className="button primary" onClick={openPlan}>Cambiar ubicación</button>
        </div>
      </aside>:
      <aside className="sector-panel" aria-labelledby="sector-title">
        <div className="panel-head"><h2 id="sector-title">Tribunas</h2><p>Elige una tribuna para acercarte.</p></div>
        <div className="sector-list">{SECTORS.map(sector=>
          <button type="button" key={sector.id} aria-pressed={current.view===sector.id} onClick={()=>{
            chooseStand(sector.id);
            if(window.matchMedia('(max-width: 700px)').matches)surface.current?.scrollIntoView({block:'nearest'});
          }}><span>{sector.name}</span><ArrowUpRight size={16} aria-hidden="true"/></button>
        )}</div>
        <p className="sector-description" aria-live="polite">{selected?.detail??'Elige un nivel de tribuna o abre el plano para buscar una localidad.'}</p>
        {seat&&<button type="button" className="button primary" onClick={()=>preview(seat)}>Ver desde esta ubicación</button>}
        <p className="panel-note">Reconstrucción visual</p>
      </aside>)}
  </section>;
}
