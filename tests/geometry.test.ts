import assert from 'node:assert/strict';
import test from 'node:test';
import { blockBounds, eyeHeight, findSeat, locations, seatBearing, seatCount, seatDistance, seatsInRow } from '../src/data/locations.ts';
import { FIELD, SECTORS, standPoint, step } from '../src/model/layout.ts';
import { roofPoint, ROOF_END } from '../src/model/roof.ts';
import { pose } from '../src/view/camera.ts';
import { seatPose } from '../src/view/seat-camera.ts';

const all = locations.flatMap(stand => stand.seats.flat(2));

test('La reconstrucción tiene dos niveles laterales y una sola galería', () => {
  assert.deepEqual(locations.map(stand => stand.id), ['pacifico-bajo', 'pacifico-alto', 'andes-bajo', 'andes-alto', 'sur']);
  assert.ok(seatCount > 7000);
  assert.equal(new Set(all.map(seat => seat.id)).size, seatCount);
  assert.equal(new Set(all.map(seat => seat.position.join(','))).size, seatCount);
  for (const seat of all) assert.equal(findSeat(seat.id), seat);
});

test('Las localidades comparten el escalón curvo y respetan los pasillos', () => {
  for (const stand of locations) {
    for (const block of stand.sections) {
      const [start, end] = blockBounds(block);
      for (let row = 1; row <= stand.rows; row++) {
        const profile = step(stand, row);
        for (const seat of seatsInRow(block, row)) {
          assert.ok(seat.along > start && seat.along < end, seat.id);
          assert.deepEqual(seat.position, standPoint(stand, seat.along, profile.depth + stand.tread * .57, profile.height));
          assert.ok(seatDistance(seat) > 0);
        }
      }
      assert.deepEqual(seatsInRow(block, stand.rows + 1), []);
    }
  }
});

test('El buscador acepta códigos con separadores o mayúsculas y rechaza butacas fuera de rango', () => {
  assert.equal(findSeat(' ab b3 f5 a7 ')?.id, 'AB-B03-F05-A07');
  assert.equal(findSeat('AA-B99-F01-A01'), undefined);
  assert.equal(findSeat('GS-B01-F00-A01'), undefined);
  assert.equal(findSeat('PB-B01-F01-A99'), undefined);
  assert.equal(findSeat('PA-B01-F01-A01 extra'), undefined);
});

test('La cámara de Seat View cambia entre niveles, localidades contiguas y galería', () => {
  const low = findSeat('AB-B03-F01-A07')!, high = findSeat('AA-B03-F11-A07')!;
  const adjacent = findSeat('AB-B03-F01-A08')!, south = findSeat('GS-B02-F04-A06')!;
  const lowPose = seatPose(low, 1.6), highPose = seatPose(high, 1.6);
  assert.equal(lowPose.position[1], eyeHeight(low));
  assert.ok(highPose.position[1] > lowPose.position[1]);
  assert.ok(seatDistance(high) > seatDistance(low));
  assert.notDeepEqual(lowPose.position, seatPose(adjacent, 1.6).position);
  assert.notDeepEqual(lowPose.position, seatPose(south, 1.6).position);
  assert.notEqual(seatBearing(low), seatBearing(south));
  assert.ok(seatPose(low, .8).fov > lowPose.fov);
  assert.deepEqual(lowPose.target, [0, .35, 0]);
});

test('Las cubiertas son laterales y se elevan en el centro sin ocupar el campo', () => {
  for (const side of [-1, 1]) {
    const middle = roofPoint(side, 0, .4);
    assert.equal(Math.sign(middle[0]), side);
    assert.ok(middle[1] > roofPoint(side, ROOF_END, .4)[1] + 10);
    assert.ok(Math.abs(roofPoint(side, 0, 0)[0]) > FIELD.width / 2);
  }
});

test('Los encuadres por tribuna y bloque sitúan el objetivo en la grada elegida', () => {
  for (const stand of SECTORS) {
    const view = pose(stand.id, 1.6);
    const axis = stand.axis === 'x' ? 0 : 2;
    assert.equal(Math.sign(view.target[axis]), stand.side);
    assert.ok(Math.abs(view.position[axis]) < Math.abs(view.target[axis]));
  }
  const block = locations.find(stand => stand.id === 'sur')!.sections[0];
  const view = pose('block', 1.6, block);
  assert.ok(view.target[2] > FIELD.length / 2);
  assert.ok(view.target[0] < 0);
});
