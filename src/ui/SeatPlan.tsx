import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { blockBounds, findSeat, locations, seatsInRow, type Block, type Seat } from '../data/locations.ts';
import { FIELD, standPoint, type SectorId } from '../model/layout.ts';

export interface Placement {
  stand:SectorId|null;
  block:Block|null;
  row:number|null;
}

interface Props {
  placement:Placement;
  seat:Seat|null;
  onStand:(id:SectorId)=>void;
  onBlock:(block:Block|null)=>void;
  onRow:(row:number|null)=>void;
  onSeat:(seat:Seat)=>void;
  onPreview:(seat:Seat)=>void;
}

const labels: Record<SectorId, { x: number; z: number }> = {
  'pacifico-bajo': { x: -49, z: 19 }, 'pacifico-alto': { x: -56, z: -26 },
  'andes-bajo': { x: 49, z: 19 }, 'andes-alto': { x: 56, z: -26 }, sur: { x: 0, z: 64 },
};
const bounds = { x: 83, z: 76 };
const example = 'AB-B03-F05-A07';

const diagram = locations.map(stand => ({
  id: stand.id,
  blocks: stand.sections.map(block => {
    const [start, end] = blockBounds(block);
    const rear = stand.front + stand.rows * stand.tread;
    const edge = Array.from({ length: 8 }, (_, i) => start + (end - start) * i / 7);
    const corners = [...edge.map(along => [along, stand.front]), ...edge.reverse().map(along => [along, rear])];
    const polygon = corners.map(([along, depth]) => {
      const [x, , z] = standPoint(stand, along, depth, 0);
      return x.toFixed(1) + ',' + z.toFixed(1);
    }).join(' ');
    return { block, polygon };
  }),
}));

export function SeatPlan({placement,seat,onStand,onBlock,onRow,onSeat,onPreview}:Props){
  const [query,setQuery]=useState('');
  const [error,setError]=useState(false);
  const {block,row}=placement;
  const stand=locations.find(item=>item.id===placement.stand);
  const seats=block&&row?seatsInRow(block,row):[];

  function search(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const chosen=findSeat(query);
    setError(!chosen);
    if(chosen){
      setQuery(chosen.id);
      onSeat(chosen);
      requestAnimationFrame(()=>document.getElementById('preview-seat')?.focus());
    }
  }

  return <aside id="plano" className="seat-plan" aria-labelledby="plan-title" tabIndex={-1}>
    <div className="panel-title"><h3 id="plan-title">Plano de localidades</h3><span>Referencial</span></div>
    <div className="map" role="group" aria-label="Tribunas en el plano">
      <svg viewBox={[-bounds.x,-bounds.z,bounds.x*2,bounds.z*2].join(' ')} aria-hidden="true">
        <path d="M-37 -59 C-76 -12 -71 42 -35 69 H35 C71 42 76 -12 37 -59 Z" fill="#182032" stroke="#68798d" strokeWidth=".75"/>
        <path d="M-22 -58 H22" stroke="#a2adc2" strokeWidth=".7" strokeDasharray="2 2"/>
        <text x="0" y="-63" textAnchor="middle" fontSize="6.4" fill="#aab6ca">NORTE ABIERTO</text>
        <rect x={-FIELD.width/2} y={-FIELD.length/2} width={FIELD.width} height={FIELD.length} fill="#394542" stroke="#939b93" strokeWidth=".70"/>
        <g fill="none" stroke="#939b93" strokeWidth=".60" pointerEvents="none">
          <path d={`M${-FIELD.width/2} 0 h${FIELD.width} M-20 -52.5 v16 h40 v-16 M-20 52.5 v-16 h40 v16`}/>
          <circle r="9.15"/>
        </g>
        {diagram.map(item=><g key={item.id} data-active={placement.stand===item.id}>
          {item.blocks.map(({ block: segment, polygon }) => <g key={segment.id} data-active={placement.block?.id===segment.id}>
            <polygon points={polygon} onClick={() => onBlock(segment)}/>
          </g>)}
        </g>)}
        {seat&&<circle className="map-pin" cx={seat.position[0]} cy={seat.position[2]} r="2.7"/>}
      </svg>
      {locations.map(item=>{
        const point=labels[item.id];
        return <button key={item.id} type="button" aria-label={item.name+' en el plano'} aria-pressed={item.id===placement.stand}
          onClick={()=>onStand(item.id)} style={{left:(point.x+bounds.x)/(bounds.x*2)*100+'%',top:(point.z+bounds.z)/(bounds.z*2)*100+'%'}}>
          {item.label}
        </button>;
      })}
    </div>
    <p className="map-note">{stand ? 'Escoge sector y fila para explorar sus vistas.' : 'Elige una tribuna en el plano.'}</p>
    <div className="plan-fields">
      <div><label htmlFor="plan-sector">Sector</label>
        <select id="plan-sector" value={block?.id??''} disabled={!stand}
          onChange={event=>onBlock(stand?.sections.find(item=>item.id===event.target.value)??null)}>
          <option value="">{stand?'Elige un sector':'Elige una tribuna'}</option>
          {stand?.sections.map(item=><option key={item.id} value={item.id}>Sector {item.number}</option>)}
        </select>
      </div>
      <div><label htmlFor="plan-row">Fila</label>
        <select id="plan-row" value={row??''} disabled={!block} onChange={event=>onRow(Number(event.target.value)||null)}>
          <option value="">Elige una fila</option>
          {block && stand && Array.from({ length: stand.rows }, (_, index) => index + 1).map(i => <option key={i} value={i}>Fila {i}</option>)}
        </select>
      </div>
    </div>
    {seats.length>0&&<div className="plan-seats">
      <p>Asientos · Fila {row}</p>
      <div className="plan-numbers" role="group" aria-label={`Ubicaciones de fila ${row}`}>
        {seats.map(item=><button key={item.id} type="button" aria-label={'Asiento '+item.number}
          aria-pressed={seat?.id===item.id} onClick={()=>onSeat(item)}>{item.number}</button>)}
      </div>
    </div>}
    {seat&&<div className="plan-selection">
      <div aria-live="polite"><strong>{stand?.name} · Sector {seat.block.number}</strong>
        <span>Fila {seat.row} · Asiento {seat.number} · {seat.id}</span></div>
      <button type="button" className="button primary" id="preview-seat" onClick={()=>onPreview(seat)}>Ver desde esta ubicación <ArrowUpRight size={15} aria-hidden="true"/></button>
    </div>}
    <form className="seat-search" onSubmit={search} role="search" aria-label="Buscar una ubicación">
      <label htmlFor="seat-code">Buscar por código</label>
      <div><input id="seat-code" value={query} required maxLength={32} autoCapitalize="characters" autoComplete="off" spellCheck={false}
        placeholder={example} aria-invalid={error} aria-describedby="code-help"
        onChange={event=>{setQuery(event.target.value);setError(false);}}/>
        <button type="submit" aria-label="Buscar asiento"><Search size={18} aria-hidden="true"/></button></div>
      <p id="code-help" role={error?'alert':undefined}>{error?'No encontramos esa ubicación. Revisa el código del plano.':'Ejemplo referencial: '+example}</p>
    </form>
  </aside>;
}
