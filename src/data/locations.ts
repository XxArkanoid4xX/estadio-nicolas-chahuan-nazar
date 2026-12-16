import { FIELD, NORTH_BEARING, SECTORS, facing, standPoint, step, type Point, type SectorId } from '../model/layout.ts';

export interface Block {
  id: string;
  stand: SectorId;
  number: number;
  start: number;
  end: number;
}

export interface Seat {
  id: string;
  block: Block;
  row: number;
  number: number;
  position: Point;
  yaw: number;
  along: number;
}

const codes: Record<SectorId, string> = {
  'pacifico-bajo': 'PB', 'pacifico-alto': 'PA', 'andes-bajo': 'AB', 'andes-alto': 'AA', sur: 'GS',
};
const pad = (number: number) => String(number).padStart(2, '0');

export function blockBounds(block: Block) {
  return [block.start + .67, block.end - .67] as const;
}

export const locations = SECTORS.map(stand => {
  const sections: Block[] = [];
  for (const [start, end, count] of stand.spans) {
    const width = (end - start) / count;
    for (let index = 0; index < count; index++) {
      const number = sections.length + 1;
      sections.push({
        id: codes[stand.id] + '-B' + pad(number), stand: stand.id, number,
        start: start + index * width, end: start + (index + 1) * width,
      });
    }
  }

  const seats = sections.map(block => Array.from({ length: stand.rows }, (_, rowIndex) => {
    const row = rowIndex + 1;
    const { depth, height } = step(stand, row);
    const [start, end] = blockBounds(block);
    const count = Math.floor((end - start) / .51);
    return Array.from({ length: count }, (_, index): Seat => {
      const along = start + (end - start) * (index + .5) / count;
      return {
        id: block.id + '-F' + pad(row) + '-A' + pad(index + 1),
        block, row, number: index + 1, along,
        position: standPoint(stand, along, depth + stand.tread * .57, height),
        yaw: facing(stand, along),
      };
    });
  }));
  return { ...stand, sections, seats };
});

export function seatsInRow(block: Block, row: number) {
  return locations.find(stand => stand.id === block.stand)?.seats[block.number - 1]?.[row - 1] ?? [];
}

const addressBook = new Map(locations.flatMap(stand => stand.seats.flat(2)).map(seat => [seat.id, seat]));

export function findSeat(value: string): Seat | undefined {
  const match = value.trim().toUpperCase().match(/^(PB|PA|AB|AA|GS)[\s-]*B(\d{1,2})[\s-]*F(\d{1,2})[\s-]*A(\d{1,2})$/);
  if (!match) return;
  return addressBook.get(match[1] + '-B' + pad(Number(match[2])) + '-F' + pad(Number(match[3])) + '-A' + pad(Number(match[4])));
}

export const seatCount = addressBook.size;
export const SEATED_EYE_HEIGHT = 1.14;

export function eyeHeight(seat: Seat) {
  return seat.position[1] + SEATED_EYE_HEIGHT;
}

export function seatBearing(seat: Seat) {
  const [x, , z] = seat.position;
  return Math.round((Math.atan2(-x, z) * 180 / Math.PI + NORTH_BEARING + 360) % 360) % 360;
}

export function seatDistance(seat: Seat) {
  const [x, , z] = seat.position;
  return Math.hypot(Math.max(0, Math.abs(x) - FIELD.width / 2), Math.max(0, Math.abs(z) - FIELD.length / 2));
}
