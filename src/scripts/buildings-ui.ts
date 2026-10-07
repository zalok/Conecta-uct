import { campus, defaultBuildings, type Building } from '../data/campus';
import { searchBuildings, validBuilding } from '../lib/buildings';
import { openBuildingStore, readBuildings, writeBuilding } from '../lib/building-store';
import { createBuildingMap } from './building-map';
import { withLoading } from './loading';

export async function initializeBuildings() {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(`building-${id}`) as T;
  const status = get('status');
  const controls = get<HTMLFieldSetElement>('controls');
  const search = get<HTMLInputElement>('search');
  const results = get('results');
  const editor = get('editor');
  const form = get<HTMLFormElement>('form');
  const name = get<HTMLInputElement>('name');
  const photo = get<HTMLInputElement>('photo');
  const detail = get('detail');
  const detailBadge = get('detail-badge');
  const detailDesc = get('detail-desc');
  const returnWrap = get('detail-return-wrap');
  const confirmation = get<HTMLDialogElement>('confirm');
  let db: IDBDatabase | undefined;
  let view: ReturnType<typeof createBuildingMap> | undefined;
  let buildings: Building[] = [];
  let selected: string | undefined;
  let draft: Building | undefined;
  let placing = false;
  let busy = false;
  let closingConfirmation = false;
  let returnFocus: HTMLElement = get('add');
  const photoUrls = new Map<string, string>();
  const announce = (message: string) => { status.textContent = message; };
  const reveal = (element: HTMLElement) => { element.hidden = false; };
  async function hidePanel(element: HTMLElement) {
    if (!element.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await element.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 160 }).finished;
    }
    element.hidden = true;
  }

  function showPhoto(target: 'preview' | 'detail', blob?: Blob) {
    const image = get<HTMLImageElement>(target === 'preview' ? 'photo-preview' : 'detail-photo');
    const previous = photoUrls.get(target);
    if (previous) URL.revokeObjectURL(previous);
    photoUrls.delete(target);
    image.removeAttribute('src');
    image.hidden = !blob;
    get(target === 'preview' ? 'photo-empty' : 'detail-empty').hidden = !!blob;
    if (blob) {
      const url = URL.createObjectURL(blob);
      photoUrls.set(target, url);
      image.src = url;
    }
    if (target === 'preview') get('photo-remove').hidden = !blob;
  }

  function render() {
    view?.render(buildings, select, selected);
    results.replaceChildren();
    const matches = searchBuildings(buildings, search.value);
    if (!matches.length) {
      const item = document.createElement('li');
      item.textContent = buildings.length ? 'Sin resultados.' : 'Aún no hay edificios. Agrega el primero en el mapa.';
      results.append(item);
    }
    matches.forEach((building) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = building.name + (building.isDefault ? ' (UCT)' : '');
      button.dataset.buildingId = building.id;
      button.disabled = placing || !!draft;
      button.addEventListener('click', () => select(building.id));
      item.append(button); results.append(item);
    });
  }

  function select(id: string) {
    if (busy || placing || draft) return;
    const building = buildings.find((item) => item.id === id);
    if (!building) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : get('add');
    selected = id;
    get('detail-title').textContent = building.name;
    if (detailBadge) detailBadge.hidden = !building.isDefault;
    if (detailDesc) {
      detailDesc.textContent = building.description || '';
      detailDesc.hidden = !building.description;
    }
    get('edit').hidden = !!building.isDefault;
    get('relocate').hidden = !!building.isDefault;
    get('delete').hidden = !!building.isDefault;
    get<HTMLImageElement>('detail-photo').alt = `Foto de ${building.name}`;
    showPhoto('detail', building.photo);
    reveal(detail);
    view?.center(building.x, building.y);
    render();
    get('detail-title').focus({ preventScroll: true });
    announce(`Edificio seleccionado: ${building.name}.`);
  }

  function setPosition(x: number, y: number) {
    if (!draft || !view) return;
    draft.x = Math.max(campus.bounds.minLng, Math.min(campus.bounds.maxLng, x));
    draft.y = Math.max(campus.bounds.minLat, Math.min(campus.bounds.maxLat, y));
    view.showDraft(draft.x, draft.y, setPosition);
    get('position').textContent = `Coordenadas: ${draft.y.toFixed(6)}, ${draft.x.toFixed(6)}.`;
  }

  function editingControls(active: boolean) {
    get<HTMLButtonElement>('add').disabled = active;
    search.disabled = active;
    get('place-center').hidden = !active;
    get('instructions').textContent = active
      ? 'Toca el mapa para colocar o ajustar el pin. También puedes colocarlo en el centro y moverlo con los controles.'
      : 'Selecciona un pin o busca un edificio para consultar su foto.';
    render();
  }

  function startDraft(x: number, y: number, existing?: Building) {
    placing = false;
    draft = existing ? { ...existing } : { id: crypto.randomUUID(), mapId: campus.id, name: '', x, y };
    detail.hidden = true;
    get('editor-title').textContent = existing ? 'Editar edificio' : 'Agregar edificio';
    name.value = draft.name;
    photo.value = '';
    showPhoto('preview', draft.photo);
    setPosition(x, y);
    reveal(editor);
    editingControls(true);
    name.focus({ preventScroll: true });
  }

  function finishDraft() {
    draft = undefined; placing = false;
    editor.hidden = true;
    view?.clearDraft();
    showPhoto('preview');
    editingControls(false);
    get('add').focus({ preventScroll: true });
  }

  async function persist(operation: () => Promise<void>, label: string) {
    if (busy) return false;
    busy = true;
    try { await withLoading(operation, label); return true; }
    catch { announce('No se pudo guardar el cambio. Conservamos tus datos para que puedas reintentarlo.'); return false; }
    finally { busy = false; }
  }

  async function load() {
    if (busy) return;
    busy = true; controls.disabled = true; get('retry').hidden = true;
    try {
      await withLoading(async () => {
        db?.close(); db = await openBuildingStore();
        const stored = await readBuildings(db, campus.id);
        const userBuildings = stored.filter((item) => validBuilding(item, campus.id, campus.bounds));
        const userIds = new Set(userBuildings.map((b) => b.id));
        buildings = [...defaultBuildings.filter((b) => !userIds.has(b.id)), ...userBuildings];
        view?.destroy(); view = createBuildingMap(get('map'));
        await view.ready;
        view.map.on('click', (event) => {
          if (busy) return;
          if (draft) setPosition(event.latlng.lng, event.latlng.lat);
          else if (placing) startDraft(event.latlng.lng, event.latlng.lat);
        });
      }, 'Cargando edificios…');
      controls.disabled = false;
      render();
      announce('Mapa listo. Puedes consultar o agregar edificios.');

      // Deep linking desde atención académica u otras secciones
      const params = new URLSearchParams(window.location.search);
      const targetBuilding = params.get('building') || params.get('highlight');
      const fromAtencion = params.get('from') === 'atencion';
      if (returnWrap && fromAtencion) {
        returnWrap.hidden = false;
      }
      if (targetBuilding) {
        const found = buildings.find((b) => b.id === targetBuilding);
        if (found) {
          select(found.id);
        }
      }
    } catch {
      db?.close(); db = undefined;
      view?.destroy(); view = undefined;
      announce('No se pudo cargar el plano o el almacenamiento local. Reintenta la carga.');
      reveal(get('retry'));
    } finally { busy = false; }
  }

  get('retry').addEventListener('click', () => void load());
  search.addEventListener('input', render);
  get('reset').addEventListener('click', () => view?.reset());
  get('add').addEventListener('click', () => {
    if (busy) return;
    placing = true; detail.hidden = true; selected = undefined;
    editingControls(true);
    // Cancelar también está disponible antes de colocar el primer pin.
    get('editor-title').textContent = 'Colocar edificio';
    editor.hidden = true;
    announce('Toca el mapa para colocar el pin o utiliza Colocar pin en el centro del mapa. Escape cancela.');
    get('place-center').focus({ preventScroll: true });
    reveal(get('cancel-placement'));
  });
  get('place-center').addEventListener('click', () => {
    const center = view?.map.getCenter();
    if (!center || busy) return;
    if (draft) setPosition(center.lng, center.lat);
    else startDraft(center.lng, center.lat);
  });
  const cancel = async () => {
    if (busy) return;
    busy = true;
    await hidePanel(editor);
    finishDraft(); get('cancel-placement').hidden = true;
    announce('Cambios descartados.');
    busy = false;
  };
  get('cancel').addEventListener('click', cancel);
  get('cancel-placement').addEventListener('click', cancel);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !confirmation.open && (draft || placing)) cancel(); });
  document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!draft || busy) return;
      const [x, y] = button.dataset.move!.split(',').map(Number);
      setPosition(draft.x + x, draft.y + y);
    });
  });

  photo.addEventListener('change', async () => {
    const file = photo.files?.[0];
    if (!draft || !file || busy) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      announce('Elige una foto JPEG, PNG, WebP o GIF de hasta 10 MB.'); photo.value = ''; return;
    }
    busy = true;
    try {
      await withLoading(async () => {
        const url = URL.createObjectURL(file);
        try { const image = new Image(); image.src = url; await image.decode(); }
        finally { URL.revokeObjectURL(url); }
      }, 'Preparando foto…');
      draft.photo = file;
      showPhoto('preview', file);
      announce('Foto preparada. Guarda el edificio para conservarla.');
    } catch { announce('No se pudo abrir esta foto. La foto anterior se conserva.'); }
    finally { busy = false; photo.value = ''; }
  });
  get('photo-remove').addEventListener('click', () => { if (draft && !busy) { delete draft.photo; showPhoto('preview'); } });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!draft || !db || busy) return;
    const saved = { ...draft, name: name.value.trim() };
    if (!validBuilding(saved, campus.id, campus.bounds)) { announce('Escribe un nombre válido para el edificio.'); name.focus(); return; }
    if (!await persist(() => writeBuilding(db!, saved), 'Guardando edificio…')) return;
    buildings = [...buildings.filter((item) => item.id !== saved.id), saved];
    finishDraft(); get('cancel-placement').hidden = true;
    select(saved.id); announce('Edificio guardado en este navegador.');
  });
  const edit = () => {
    const building = buildings.find((item) => item.id === selected);
    if (!building || busy) return;
    startDraft(building.x, building.y, building);
    announce('Edita el nombre, la foto o la ubicación y guarda los cambios.');
  };
  get('edit').addEventListener('click', edit);
  get('relocate').addEventListener('click', () => { edit(); if (draft) get<HTMLButtonElement>('place-center').focus({ preventScroll: true }); });
  get('close').addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const id = selected;
    await hidePanel(detail);
    selected = undefined; showPhoto('detail'); render();
    const result = Array.from(results.querySelectorAll<HTMLButtonElement>('button')).find((button) => button.dataset.buildingId === id);
    (returnFocus.isConnected ? returnFocus : result ?? get('add')).focus({ preventScroll: true });
    busy = false;
  });
  get('delete').addEventListener('click', () => { if (!busy) confirmation.showModal(); });
  const closeConfirmation = async () => {
    if (busy || closingConfirmation) return;
    closingConfirmation = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await confirmation.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).finished;
    }
    confirmation.close(); get('delete').focus({ preventScroll: true });
    closingConfirmation = false;
  };
  get('confirm-cancel').addEventListener('click', () => void closeConfirmation());
  confirmation.addEventListener('cancel', (event) => { event.preventDefault(); void closeConfirmation(); });
  confirmation.addEventListener('click', (event) => { if (event.target === confirmation) { const r = confirmation.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) void closeConfirmation(); } });
  get('confirm-delete').addEventListener('click', async () => {
    if (!selected || !db || busy || closingConfirmation) return;
    const id = selected;
    // Cerrar el diálogo antes del overlay para que el bloqueo cubra toda la interfaz.
    confirmation.close();
    if (!await persist(() => writeBuilding(db!, id), 'Eliminando edificio…')) { get('delete').focus({ preventScroll: true }); return; }
    buildings = buildings.filter((item) => item.id !== id);
    detail.hidden = true; selected = undefined; showPhoto('detail'); render();
    get('add').focus({ preventScroll: true }); announce('Edificio eliminado.');
  });
  window.addEventListener('pagehide', () => { db?.close(); photoUrls.forEach((url) => URL.revokeObjectURL(url)); });
  await load();
}
