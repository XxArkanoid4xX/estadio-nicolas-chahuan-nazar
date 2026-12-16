export type Point = [x: number, y: number, z: number];
export type SectorId = 'pacifico-bajo' | 'pacifico-alto' | 'andes-bajo' | 'andes-alto' | 'sur';

export const FIELD = { width: 68, length: 105 } as const;
export const NORTH_BEARING = 8;

export interface Stand {
  id: SectorId;
  label: string;
  name: string;
  axis: 'x' | 'z';
  side: -1 | 1;
  spans: readonly (readonly [start: number, end: number, blocks: number])[];
  front: number;
  rows: number;
  tread: number;
  rise: number;
  base: number;
  curve: number;
  detail: string;
}

const lower = {
  axis: 'x', spans: [[-51.8, 51.8, 5]], front: 37.6, rows: 10, tread: .79, rise: .37,
  base: .92, curve: 3.3,
} as const;

const upper = {
  ...lower, spans: [[-44.4, 44.4, 5]], front: 47.25, rows: 12, tread: .80, rise: .44, base: 6.12, curve: 4.25,
} as const;

export const SECTORS: readonly Stand[] = [
  { ...lower, id: 'pacifico-bajo', label: 'Pacífico bajo', name: 'Pacífico Bajo', side: -1,
    detail: 'Plateas bajas del costado poniente, próximas a las bancas y a la línea de banda.' },
  { ...upper, id: 'pacifico-alto', label: 'Pacífico alto', name: 'Pacífico Alto', side: -1,
    detail: 'Nivel superior poniente. Sus localidades miran al campo desde debajo de la cubierta de tensomembrana.' },
  { ...lower, id: 'andes-bajo', label: 'Andes bajo', name: 'Andes Bajo', side: 1,
    detail: 'Las primeras filas del costado oriente quedan cerca de la cancha.' },
  { ...upper, id: 'andes-alto', label: 'Andes alto', name: 'Andes Alto', side: 1,
    detail: 'Plateas altas del costado oriente con perspectiva hacia la cubierta de Pacífico.' },
  {
    id: 'sur', label: 'Galería Sur', name: 'Galería Sur', axis: 'z', side: 1,
    spans: [[-35, 35, 5]], front: 55.7, rows: 13, tread: .74, rise: .36, base: .84,
    curve: 2.2, detail: 'Galería descubierta detrás del arco sur. Desde sus filas se distingue la cabecera norte abierta.',
  },
];

export const STAND_BY_ID = new Map(SECTORS.map(stand => [stand.id, stand]));

export function standPoint(stand: Stand, along: number, depth: number, height: number): Point {
  const radius = stand.axis === 'x' ? 57 : 40;
  const setback = depth + stand.curve * (1 - (along / radius) ** 2);
  return stand.axis === 'x' ? [stand.side * setback, height, along] : [along, height, stand.side * setback];
}

export function facing(stand: Stand, along: number) {
  const radius = stand.axis === 'x' ? 57 : 40;
  const slope = -2 * stand.curve * along / radius ** 2;
  return stand.axis === 'x' ? Math.atan2(-stand.side, slope) : Math.atan2(slope, -stand.side);
}

export function step(stand: Stand, row: number) {
  return { depth: stand.front + (row - 1) * stand.tread, height: stand.base + (row - 1) * stand.rise };
}

export function focusPoint(stand: Stand): Point {
  const elevation = step(stand, Math.ceil(stand.rows * .48));
  return standPoint(stand, 0, elevation.depth, elevation.height);
}
