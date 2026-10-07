import type { Building } from '../data/campus.ts';

export async function openBuildingStore(factory: IDBFactory = indexedDB): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open('uct.buildings.v1', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore('buildings', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onblocked = () => { blocked = true; reject(new Error('Cierra otras pestañas para abrir el almacenamiento.')); };
    request.onsuccess = () => {
      if (blocked) { request.result.close(); return; }
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

export function readBuildings(db: IDBDatabase, mapId: string): Promise<Building[]> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('buildings', 'readonly');
    const request = transaction.objectStore('buildings').getAll();
    transaction.oncomplete = () => resolve((request.result as Building[]).filter((item) => item.mapId === mapId));
    transaction.onabort = () => reject(transaction.error ?? new Error('No se pudo leer los edificios.'));
    transaction.onerror = () => reject(transaction.error);
  });
}

export function writeBuilding(db: IDBDatabase, building: Building | string): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('buildings', 'readwrite');
    const store = transaction.objectStore('buildings');
    if (typeof building === 'string') store.delete(building);
    else store.put(building);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('No se pudo guardar el cambio.'));
    transaction.onerror = () => reject(transaction.error);
  });
}
