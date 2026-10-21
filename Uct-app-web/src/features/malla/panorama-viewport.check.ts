import assert from 'node:assert/strict';
import { boundViewport, moveViewport, viewportPoint } from './panorama-viewport';

const view = { x: -80, y: -30, scale: 0.5 };
const from = { x: 120, y: 100 };
const to = { x: 150, y: 110 };
const zoomed = moveViewport(view, from, to, 1.5);
// El mismo punto del catálogo permanece bajo el centro de los dedos.
assert.equal((from.x - view.x) / view.scale, (to.x - zoomed.x) / zoomed.scale);
assert.equal((from.y - view.y) / view.scale, (to.y - zoomed.y) / zoomed.scale);
assert.deepEqual(moveViewport(view, from, to, view.scale), { ...view, x: -50, y: -20 });
// El desplazamiento no pierde el mapa; el ajuste centra los ejes que caben.
assert.deepEqual(boundViewport({ x: 900, y: -900, scale: 1 }, 800, 400, 1400, 1000), { x: 0, y: -600, scale: 1 });
assert.deepEqual(boundViewport({ x: 900, y: -900, scale: 0.25 }, 800, 400, 1400, 1000), { x: 225, y: 75, scale: 0.25 });
const rect = { left: 10, top: 20, right: 410 };
assert.deepEqual(viewportPoint(rect, { x: 110, y: 220 }, false), { x: 100, y: 200 });
assert.deepEqual(viewportPoint(rect, { x: 110, y: 220 }, true), { x: 200, y: 300 });
// En el visor girado, bajar el dedo desplaza a la derecha en la malla.
const rotatedStart = viewportPoint(rect, { x: 110, y: 220 }, true);
const rotatedEnd = viewportPoint(rect, { x: 110, y: 250 }, true);
assert.deepEqual(moveViewport(view, rotatedStart, rotatedEnd, view.scale), { ...view, x: -50 });
console.log('Panorama: zoom anclado, límites y gestos con giro de 90° correctos.');
