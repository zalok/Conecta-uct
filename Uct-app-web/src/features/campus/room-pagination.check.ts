import assert from 'node:assert/strict';
import { ROOMS_PER_PAGE, getVisiblePages, paginateRooms } from './room-pagination';

assert.equal(ROOMS_PER_PAGE, 5, 'El catálogo debe mostrar 5 salas por página');

// 1. Lista vacía
const empty = paginateRooms([], 1);
assert.deepEqual(empty, {
  items: [],
  page: 1,
  totalPages: 1,
  totalItems: 0,
  rangeStart: 0,
  rangeEnd: 0,
  hasPrev: false,
  hasNext: false,
});

// 2. Exactamente 5 resultados (1 sola página)
const fiveItems = [1, 2, 3, 4, 5];
const fivePage = paginateRooms(fiveItems, 1);
assert.deepEqual(fivePage, {
  items: [1, 2, 3, 4, 5],
  page: 1,
  totalPages: 1,
  totalItems: 5,
  rangeStart: 1,
  rangeEnd: 5,
  hasPrev: false,
  hasNext: false,
});

// 3. 6 resultados (página 1 y página 2)
const sixItems = [1, 2, 3, 4, 5, 6];
const sixPage1 = paginateRooms(sixItems, 1);
assert.deepEqual(sixPage1, {
  items: [1, 2, 3, 4, 5],
  page: 1,
  totalPages: 2,
  totalItems: 6,
  rangeStart: 1,
  rangeEnd: 5,
  hasPrev: false,
  hasNext: true,
});

const sixPage2 = paginateRooms(sixItems, 2);
assert.deepEqual(sixPage2, {
  items: [6],
  page: 2,
  totalPages: 2,
  totalItems: 6,
  rangeStart: 6,
  rangeEnd: 6,
  hasPrev: true,
  hasNext: false,
});

// 4. 324 resultados (catálogo completo -> 65 páginas)
const allRooms = Array.from({ length: 324 }, (_, idx) => idx + 1);
const firstFull = paginateRooms(allRooms, 1);
assert.equal(firstFull.totalPages, 65);
assert.equal(firstFull.items.length, 5);
assert.equal(firstFull.rangeStart, 1);
assert.equal(firstFull.rangeEnd, 5);

const lastFull = paginateRooms(allRooms, 65);
assert.equal(lastFull.totalPages, 65);
assert.deepEqual(lastFull.items, [321, 322, 323, 324]);
assert.equal(lastFull.rangeStart, 321);
assert.equal(lastFull.rangeEnd, 324);
assert.equal(lastFull.hasPrev, true);
assert.equal(lastFull.hasNext, false);

// 5. Acotado de páginas inválidas o fuera de rango
assert.equal(paginateRooms(allRooms, 0).page, 1);
assert.equal(paginateRooms(allRooms, -3).page, 1);
assert.equal(paginateRooms(allRooms, 999).page, 65);
assert.equal(paginateRooms(allRooms, Number.NaN).page, 1);
assert.equal(paginateRooms(allRooms, 2.9).page, 2);

// 6. Ventana compacta de páginas visibles
assert.deepEqual(getVisiblePages(1, 1), [1]);
assert.deepEqual(getVisiblePages(3, 5), [1, 2, 3, 4, 5]);

assert.deepEqual(getVisiblePages(1, 10), [1, 2, 3, 'ellipsis', 10]);
assert.deepEqual(getVisiblePages(2, 10), [1, 2, 3, 'ellipsis', 10]);
assert.deepEqual(getVisiblePages(3, 10), [1, 'ellipsis', 3, 'ellipsis', 10]);
assert.deepEqual(getVisiblePages(5, 10), [1, 'ellipsis', 5, 'ellipsis', 10]);
assert.deepEqual(getVisiblePages(9, 10), [1, 'ellipsis', 8, 9, 10]);
assert.deepEqual(getVisiblePages(10, 10), [1, 'ellipsis', 8, 9, 10]);

assert.deepEqual(getVisiblePages(1, 65), [1, 2, 3, 'ellipsis', 65]);
assert.deepEqual(getVisiblePages(32, 65), [1, 'ellipsis', 32, 'ellipsis', 65]);
assert.deepEqual(getVisiblePages(65, 65), [1, 'ellipsis', 63, 64, 65]);

console.log('room-pagination.check.ts: OK');
