import { ArrowLeftRight, Compass, Ruler } from 'lucide-react';
import { eyeHeight, seatBearing, seatDistance, type Seat } from '../data/locations.ts';
import { SECTORS } from '../model/layout.ts';

const directions=['N','NE','E','SE','S','SO','O','NO'];
const decimal=new Intl.NumberFormat('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1});
const nameOf=(seat:Seat)=>SECTORS.find(stand=>stand.id===seat.block.stand)!.name;

export function SeatDetails({seat}:{seat:Seat}){
  const heading=seatBearing(seat);
  return <div className="seat-details" aria-live="polite">
    <div className="place-head"><h2 id="seat-view-title">{nameOf(seat)}</h2><span>Referencial</span></div>
    <p>Sector {seat.block.number} · Fila {seat.row} · Asiento {seat.number}</p>
    <p className="place-code"><code>{seat.id}</code><span>Vista desde butaca</span></p>
    <dl>
      <div><dt><Ruler size={13} aria-hidden="true"/> Altura de la vista</dt><dd>{decimal.format(eyeHeight(seat))} m sobre el campo</dd></div>
      <div><dt>Distancia al borde del campo</dt><dd>{decimal.format(seatDistance(seat))} m</dd></div>
      <div><dt><Compass size={13} aria-hidden="true"/> Rumbo inicial</dt><dd>{heading}° {directions[Math.round(heading/45)%8]} · hacia el centro</dd></div>
    </dl>
  </div>;
}

export function SeatComparison({current,previous,onSelect}:{current:Seat;previous:Seat|null;onSelect:(seat:Seat)=>void}){
  if(!previous)return null;
  const choices=[current,previous].sort((a,b)=>a.id.localeCompare(b.id));
  return <section className="comparison" aria-labelledby="compare-title">
    <h3 id="compare-title"><ArrowLeftRight size={15} aria-hidden="true"/> Comparar vistas</h3>
    <div>{choices.map(seat=><button type="button" key={seat.id} aria-pressed={seat.id===current.id}
      aria-label={'Comparar '+seat.id} onClick={()=>onSelect(seat)}>
      <strong>{SECTORS.find(stand=>stand.id===seat.block.stand)?.label} · Fila {seat.row}</strong>
      <span>{seat.id}</span>
      <small>{decimal.format(eyeHeight(seat))} m alto · {decimal.format(seatDistance(seat))} m al campo</small>
    </button>)}</div>
  </section>;
}
