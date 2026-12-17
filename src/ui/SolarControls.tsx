import type { MatchTime, SolarReading } from '../model/solar.ts';
import './solar-controls.css';

interface SolarProps {
  clock: MatchTime | null;
  reading: SolarReading | null;
  change: (clock: MatchTime | null) => void;
  current: () => MatchTime;
  seatCode?: string;
  exposure?: string;
}

export function SolarControls({ clock, reading, change, current, seatCode, exposure }: SolarProps) {
  return (
    <details className="match-sun">
      <summary>Luz del partido</summary>
      <div className="match-sun-content">
        <label className="match-sun-toggle">
          <input type="checkbox" checked={Boolean(clock)} onChange={event => change(event.target.checked ? current() : null)} />
          Simular fecha y hora
        </label>
        {clock && reading && <>
          <div className="match-sun-inputs">
            <label>Fecha del partido<input type="date" min="1900-01-01" max="2100-12-31" value={clock.date} onChange={event => {
              if (event.target.validity.valid && event.target.value) change({ ...clock, date: event.target.value });
            }} /></label>
            <label>Hora del partido<input type="time" value={clock.time} onChange={event => {
              if (event.target.value) change({ ...clock, time: event.target.value });
            }} /></label>
          </div>
          <button type="button" onClick={() => change(current())}>Usar hora actual</button>
          <p>Hora local · UTC{reading.offset} · Sol a {reading.altitude.toFixed(1)}°</p>
          <p>Azimut {reading.azimuth.toFixed(1)}° · Sale {reading.sunrise} · Se pone {reading.sunset}</p>
          <output aria-live="polite">{seatCode ? seatCode + ' · ' + (exposure || 'Calculando exposición…') : 'Elige una localidad para consultar su exposición.'}</output>
          <small>Estimación según las cubiertas y obstáculos modelados. El modo nocturno del partido es una simulación visual.</small>
        </>}
      </div>
    </details>
  );
}
