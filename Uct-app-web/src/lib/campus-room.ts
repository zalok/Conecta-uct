import {
  edificiosCampusNorte,
  pisosCampusNorte,
  salasCampusNorte,
} from '@/mocks/campus.mock';
import type { Edificio, Piso, Sala } from '@/types/campus';

const INSTITUTIONAL_ROOM_CODE_RE = /(cjp|csf|crc|cml|csc)\d{2}_\d+/i;
const REDUNDANT_ACCESS_NOTE_RE = /^edificio\s+[a-z0-9_-]+,\s*piso\s+[^.]+\.?$/i;

export interface ResolvedRoomLocation {
  sala: Sala | null;
  edificio: Edificio | null;
  piso: Piso | null;
  displayCode: string;
  displayName: string | null;
  buildingName: string | null;
  buildingShortCode: string | null;
  floorLabel: string | null;
  campusLabel: string | null;
  roomType: string | null;
  accessNote: string | null;
  campusHref: string;
}

export function normalizeCampusText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function hasUsefulAccessNote(note?: string): boolean {
  const trimmed = note?.trim();
  if (!trimmed) return false;
  if (REDUNDANT_ACCESS_NOTE_RE.test(trimmed)) return false;
  return (
    normalizeCampusText(trimmed) !==
    'ingreso habitual por el acceso principal del edificio.'
  );
}

function formatFloorLabel(piso: Piso | null, sala: Sala | null): string | null {
  if (piso?.nivel) return piso.nivel;
  const rawFloor = sala?.piso?.trim();
  if (!rawFloor) return null;
  return /^piso\b/i.test(rawFloor) ? rawFloor : `Piso ${rawFloor}`;
}

function findUnique<T>(items: T[], predicate: (item: T) => boolean): T | null {
  const matches = items.filter(predicate);
  return matches.length === 1 ? matches[0] : null;
}

export function matchCampusRoom<T extends Sala>(
  rawRoom: string,
  salas: T[] = salasCampusNorte as T[]
): T | null {
  const trimmed = rawRoom.trim();
  if (!trimmed) return null;

  const clean = trimmed.replace(/^sala-/i, '').trim();
  const cleanLower = clean.toLowerCase();
  const rawLower = trimmed.toLowerCase();

  // 1-2. Coincidencia exacta por id o código
  const exactIdOrCode = salas.find(
    (s) =>
      s.id.toLowerCase() === rawLower ||
      s.id.toLowerCase() === `sala-${cleanLower}` ||
      s.codigo.toLowerCase() === cleanLower
  );
  if (exactIdOrCode) return exactIdOrCode;

  // 3. Código institucional embebido (ej. CJP10_125 dentro de otro texto)
  const embeddedMatch = clean.match(INSTITUTIONAL_ROOM_CODE_RE);
  if (embeddedMatch) {
    const embeddedCode = embeddedMatch[0].toLowerCase();
    const byEmbedded = salas.find((s) => s.codigo.toLowerCase() === embeddedCode);
    if (byEmbedded) return byEmbedded;
  }

  const normalizedTerm = normalizeCampusText(clean);
  if (!normalizedTerm) return null;

  // 4. Coincidencia por nombre completo o primer token del nombre (ej. FAAD-115, CT-101)
  const byFullName = salas.find(
    (s) => normalizeCampusText(s.nombre) === normalizedTerm
  );
  if (byFullName) return byFullName;

  const byFirstToken = findUnique(salas, (s) => {
    const firstToken = s.nombre.trim().split(/\s+/)[0] ?? '';
    return normalizeCampusText(firstToken) === normalizedTerm;
  });
  if (byFirstToken) return byFirstToken;

  // 5. Coincidencia parcial única para términos descriptivos ≥ 4 caracteres
  if (normalizedTerm.length >= 4) {
    return findUnique(
      salas,
      (s) =>
        normalizeCampusText(s.codigo).includes(normalizedTerm) ||
        normalizeCampusText(s.nombre).includes(normalizedTerm)
    );
  }

  return null;
}

function matchBuilding(
  rawBuilding: string,
  edificios: Edificio[]
): Edificio | null {
  const normalized = normalizeCampusText(rawBuilding);
  if (!normalized) return null;

  const byIdOrExactName = edificios.find(
    (e) =>
      e.id.toLowerCase() === normalized ||
      normalizeCampusText(e.nombre) === normalized ||
      normalizeCampusText(e.nombre.split('(')[0]) === normalized
  );
  if (byIdOrExactName) return byIdOrExactName;

  if (normalized.length >= 4) {
    return findUnique(edificios, (e) =>
      normalizeCampusText(e.nombre).includes(normalized)
    );
  }

  return null;
}

function buildResolvedLocation(params: {
  sala: Sala | null;
  edificio: Edificio | null;
  piso: Piso | null;
  displayCode: string;
  fallbackBuilding?: string;
  fallbackCampus?: string;
}): ResolvedRoomLocation {
  const { sala, edificio, piso, displayCode, fallbackBuilding, fallbackCampus } =
    params;

  const rawName = sala?.nombre.trim() || null;
  const displayName =
    rawName && rawName.toLowerCase() !== displayCode.toLowerCase()
      ? rawName
      : null;

  const buildingName = edificio
    ? edificio.nombre.split('(')[0].trim()
    : fallbackBuilding?.trim() || null;

  const roomType =
    sala?.tipo?.trim() ||
    (sala?.capacidad ? `${sala.capacidad} asientos` : null);

  const accessNote = hasUsefulAccessNote(sala?.referenciaAcceso)
    ? sala!.referenciaAcceso!.trim()
    : null;

  const campusHref = edificio
    ? `/campus?building=${encodeURIComponent(edificio.id)}`
    : `/campus?sala=${encodeURIComponent(displayCode.toLowerCase())}`;

  return {
    sala,
    edificio,
    piso,
    displayCode,
    displayName,
    buildingName,
    buildingShortCode: edificio?.codigoCorto ?? null,
    floorLabel: formatFloorLabel(piso, sala),
    campusLabel: edificio?.sector ?? (fallbackCampus?.trim() || null),
    roomType,
    accessNote,
    campusHref,
  };
}

export function resolveCampusRoom(options: {
  rawRoom?: string;
  fallbackBuilding?: string;
  fallbackCampus?: string;
  salas?: Sala[];
  edificios?: Edificio[];
  pisos?: Piso[];
}): ResolvedRoomLocation | null {
  const rawRoom = options.rawRoom?.trim() ?? '';
  const fallbackBuilding = options.fallbackBuilding?.trim() ?? '';
  if (!rawRoom && !fallbackBuilding) return null;

  const salas = options.salas ?? salasCampusNorte;
  const edificios = options.edificios ?? edificiosCampusNorte;
  const pisos = options.pisos ?? pisosCampusNorte;

  const sala = rawRoom ? matchCampusRoom(rawRoom, salas) : null;
  const edificio = sala
    ? edificios.find((e) => e.id === sala.edificioId) ?? null
    : fallbackBuilding
      ? matchBuilding(fallbackBuilding, edificios)
      : null;

  const piso = sala
    ? pisos.find((p) => p.id === sala.pisoId) ??
      (sala.piso
        ? {
            id: sala.pisoId,
            edificioId: sala.edificioId,
            nivel: formatFloorLabel(null, sala) ?? 'Piso 1',
            tienePlano: false,
          }
        : null)
    : null;

  return buildResolvedLocation({
    sala,
    edificio,
    piso,
    displayCode: sala?.codigo ?? (rawRoom || fallbackBuilding),
    fallbackBuilding,
    fallbackCampus: options.fallbackCampus,
  });
}

export function getCampusMapActionLabel(location: ResolvedRoomLocation): string {
  if (location.buildingShortCode) {
    return `Ver edificio ${location.buildingShortCode} en el mapa`;
  }
  if (location.edificio) {
    return 'Ver edificio en el mapa';
  }
  return 'Buscar sala en Campus';
}

export function fromCampusSala(
  sala: Omit<Sala, 'piso'> & { edificio: Edificio; piso: Piso }
): ResolvedRoomLocation {
  const { edificio, piso, ...base } = sala;
  return buildResolvedLocation({
    sala: { ...base, piso: piso.nivel },
    edificio,
    piso,
    displayCode: base.codigo,
  });
}
