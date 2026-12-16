import * as T from 'three';
import { eyeHeight, type Seat } from '../data/locations.ts';
import type { Point } from '../model/layout.ts';


export function seatPose(seat: Seat, aspect: number) {
  const [x, , z] = seat.position;
  const position: Point = [x + Math.sin(seat.yaw) * .12, eyeHeight(seat), z + Math.cos(seat.yaw) * .12];
  const target: Point = [0, .35, 0];
  return { position, target, fov: T.MathUtils.clamp(67 / Math.min(aspect, 1.2), 56, 90) };
}

export function createSeatLook(canvas: HTMLCanvasElement, rotate: (x: number, y: number) => void, zoom: (factor: number) => void) {
  const pointers = new Map<number, T.Vector2>();
  const point = (event: PointerEvent) => new T.Vector2(event.clientX, event.clientY);
  let active = false;

  function down(event: PointerEvent) {
    if (!active || event.pointerType === 'mouse' && event.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, point(event));
  }
  function move(event: PointerEvent) {
    const from = pointers.get(event.pointerId);
    if (!from) return;
    const to = point(event);
    if (pointers.size === 1) {
      rotate(to.x - from.x, to.y - from.y);
    } else {
      const other = [...pointers].find(([id]) => id !== event.pointerId)![1];
      const next = to.distanceTo(other);
      if (next > 8) zoom(from.distanceTo(other) / next);
    }
    pointers.set(event.pointerId, to);
  }
  function up(event: PointerEvent) { pointers.delete(event.pointerId); }
  function wheel(event: WheelEvent) {
    if (!active) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 180 : 1);
    zoom(Math.exp(T.MathUtils.clamp(delta * .0015, -.24, .24)));
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);
  canvas.addEventListener('wheel', wheel, { passive: false });

  return {
    setEnabled(enabled: boolean) {
      active = enabled;
      if (!enabled) pointers.clear();
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('wheel', wheel);
    },
  };
}
