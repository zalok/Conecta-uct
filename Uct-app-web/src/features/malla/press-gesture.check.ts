import { strict as assert } from 'node:assert';
import { createPressGesture, HOLD_MS } from './press-gesture';

let holds = 0;
let pressing = false;
let nextTimer = 0;
const timers = new Map<number, () => void>();
const gesture = createPressGesture(() => { holds++; }, (callback, duration) => {
  assert.equal(duration, HOLD_MS);
  timers.set(++nextTimer, callback);
  return nextTimer;
}, (timer) => { timers.delete(timer); }, (active) => { pressing = active; });

gesture.start(0, 0);
assert.equal(pressing, true);
gesture.release();
gesture.cancel(); // Salir después de soltar conserva el toque corto.
assert.equal(pressing, false);
assert.equal(timers.size, 0);
assert.equal(gesture.allowClick(), true);

gesture.start(0, 0);
assert.equal(gesture.move(20, 0), true);
assert.equal(pressing, false);
assert.equal(timers.size, 0);
assert.equal(gesture.allowClick(), false);

gesture.start(0, 0);
gesture.cancel(); // Scroll, pérdida de foco o cancelación del puntero.
assert.equal(pressing, false);
assert.equal(timers.size, 0);
assert.equal(gesture.allowClick(), false);

gesture.start(0, 0);
timers.get(nextTimer)!();
timers.clear();
assert.equal(pressing, false);
assert.equal(holds, 1);
gesture.release();
assert.equal(gesture.allowClick(), false); // Mantener no selecciona ni cambia estados.
assert.equal(gesture.allowClick(), true);
// El tiempo mínimo por sí solo no abre el detalle: también debe terminar la barra.
const animatedGesture = createPressGesture(() => { holds++; }, (callback) => {
  timers.set(++nextTimer, callback);
  return nextTimer;
}, (timer) => { timers.delete(timer); }, (active) => { pressing = active; }, true);
animatedGesture.start(0, 0);
timers.get(nextTimer)!();
timers.clear();
assert.equal(holds, 1);
assert.equal(pressing, true);
animatedGesture.animationEnd();
assert.equal(holds, 2);
assert.equal(pressing, false);
assert.equal(animatedGesture.allowClick(), false);

animatedGesture.start(0, 0);
animatedGesture.release();
animatedGesture.animationEnd();
assert.equal(holds, 2); // Un fin de animación tardío no reabre un gesto cancelado.
assert.equal(timers.size, 0);
console.log('Pulsación prolongada: progreso, cancelación y toque corto verificados.');
