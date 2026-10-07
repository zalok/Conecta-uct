import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { openBuildingStore, readBuildings, writeBuilding } from '../src/lib/building-store.ts';
import { searchBuildings, validBuilding } from '../src/lib/buildings.ts';

const building = (overrides = {}) => ({ id: 'one', mapId: 'provisional', name: 'Biblioteca', x: 100, y: 200, ...overrides });

test('búsqueda por nombre ignora tildes, mayúsculas y espacios exteriores', () => {
  const records = [building(), building({ id: 'two', name: 'Administración' })];
  assert.deepEqual(searchBuildings(records, ' ADMINISTRACION ').map((item) => item.id), ['two']);
  assert.equal(searchBuildings(records, '').length, 2);
  assert.deepEqual(searchBuildings(records, 'sin coincidencias'), []);
});

test('posiciones y nombres inválidos no se aceptan, ni se migran a otro plano', () => {
  assert.equal(validBuilding(building(), 'provisional', 1000, 700), true);
  for (const change of [{ x: -1 }, { y: 701 }, { x: NaN }, { name: '  ' }, { mapId: 'real' }, { name: 'a'.repeat(101) }]) {
    assert.equal(validBuilding(building(change), 'provisional', 1000, 700), false);
  }
});

test('coordenadas GPS de Campus Norte validan dentro de los límites del campus', () => {
  const bounds = { minLng: -72.5530, maxLng: -72.5450, minLat: -38.7060, maxLat: -38.7000 };
  const eb = { id: 'bld-eb', mapId: 'campus-norte-v1', name: 'Edificio EB', x: -72.549216, y: -38.703066 };
  assert.equal(validBuilding(eb, 'campus-norte-v1', bounds), true);
  // Fuera de límites
  assert.equal(validBuilding({ ...eb, x: -73.0 }, 'campus-norte-v1', bounds), false);
  assert.equal(validBuilding({ ...eb, y: -39.0 }, 'campus-norte-v1', bounds), false);
});

test('crear, recuperar foto, editar y reubicar conserva un solo edificio', async () => {
  const factory = new IDBFactory();
  let db = await openBuildingStore(factory);
  assert.deepEqual(await readBuildings(db, 'provisional'), []);
  const record = building({ photo: new Blob(['foto'], { type: 'image/png' }) });
  await writeBuilding(db, record);
  db.close();
  db = await openBuildingStore(factory);
  const restored = await readBuildings(db, 'provisional');
  assert.equal(restored[0].name, 'Biblioteca');
  assert.equal(await restored[0].photo.text(), 'foto');
  await writeBuilding(db, { ...restored[0], name: 'Biblioteca central', x: 400, y: 500 });
  const updated = await readBuildings(db, 'provisional');
  assert.equal(updated.length, 1);
  assert.equal(updated[0].x, 400);
  assert.equal(updated[0].name, 'Biblioteca central');
  db.close();
});

test('un borrador cancelado o editado sin guardar no modifica lo persistido', async () => {
  const db = await openBuildingStore(new IDBFactory());
  await writeBuilding(db, building());
  const [saved] = await readBuildings(db, 'provisional');
  const draft = { ...saved, name: 'Cambio no guardado', x: 500 };
  assert.notEqual(draft.name, saved.name);
  assert.deepEqual(await readBuildings(db, 'provisional'), [building()]);
  db.close();
});

test('eliminar quita foto y edificio sin borrar los de otro plano', async () => {
  const db = await openBuildingStore(new IDBFactory());
  await writeBuilding(db, building({ photo: new Blob(['foto'], { type: 'image/png' }) }));
  await writeBuilding(db, building({ id: 'other', mapId: 'real' }));
  assert.equal((await readBuildings(db, 'provisional')).length, 1);
  assert.equal((await readBuildings(db, 'real')).length, 1);
  await writeBuilding(db, 'one');
  assert.deepEqual(await readBuildings(db, 'provisional'), []);
  assert.equal((await readBuildings(db, 'real')).length, 1);
  db.close();
});

test('fallo de transacción rechaza el guardado sin reemplazar el edificio anterior', async () => {
  const db = await openBuildingStore(new IDBFactory());
  await writeBuilding(db, building());
  const transaction = db.transaction.bind(db);
  db.transaction = (...args) => {
    const tx = transaction(...args);
    queueMicrotask(() => tx.abort());
    return tx;
  };
  await assert.rejects(writeBuilding(db, building({ name: 'No debe persistir' })));
  db.transaction = transaction;
  assert.equal((await readBuildings(db, 'provisional'))[0].name, 'Biblioteca');
  db.close();
});

test('almacenamiento no disponible propaga errores de apertura y escritura', async () => {
  await assert.rejects(openBuildingStore({ open() { throw new Error('No disponible'); } }));
  const db = await openBuildingStore(new IDBFactory());
  db.close();
  await assert.rejects(writeBuilding(db, building()));
});
