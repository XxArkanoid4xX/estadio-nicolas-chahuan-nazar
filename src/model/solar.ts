import { Temporal } from '@js-temporal/polyfill';
import SunCalc from 'suncalc';

export const stadiumLocation = { latitude: -32.784201, longitude: -71.199599, northEndBearing: -7.30 };
export const stadiumTimeZone = 'America/Santiago';
const radians = Math.PI / 180;
const hour = new Intl.DateTimeFormat('es-CL', {
  timeZone: stadiumTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export interface MatchTime { date: string; time: string }
export interface SolarReading {
  direction: [number, number, number];
  altitude: number;
  azimuth: number;
  sunrise: string;
  sunset: string;
  offset: string;
}

export function currentMatchTime(): MatchTime {
  const now = Temporal.Now.zonedDateTimeISO(stadiumTimeZone);
  return { date: now.toPlainDate().toString(), time: now.toPlainTime().toString({ smallestUnit: 'minute' }) };
}

export function readSun({ date, time }: MatchTime): SolarReading {
  // Chilean wall time deliberately uses Temporal's compatible DST resolution.
  const local = Temporal.PlainDateTime.from(date + 'T' + time).toZonedDateTime(stadiumTimeZone);
  const { latitude, longitude, northEndBearing } = stadiumLocation;
  const instant = new Date(local.epochMilliseconds);
  const position = SunCalc.getPosition(instant, latitude, longitude);
  // SunCalc v1 expresses the azimuth in radians, clockwise from south.
  const azimuth = (position.azimuth / radians + 540) % 360;
  const modelAngle = (azimuth - northEndBearing) * radians;
  const horizon = Math.cos(position.altitude);
  const noon = new Date(local.with({ hour: 12, minute: 0 }).epochMilliseconds);
  const times = SunCalc.getTimes(noon, latitude, longitude);
  return {
    direction: [Math.sin(modelAngle) * horizon, Math.sin(position.altitude), -Math.cos(modelAngle) * horizon],
    altitude: position.altitude / radians,
    azimuth,
    sunrise: hour.format(times.sunrise),
    sunset: hour.format(times.sunset),
    offset: local.offset,
  };
}

export function artificialPower(altitude: number) {
  return Math.min(1, Math.max(0, (1 - altitude) / 7));
}
