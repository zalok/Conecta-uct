import type { PortalSession, ProgramCourseGrade } from "@/features/auth/client";
import type { WeeklySchedule } from "@/types/schedule";

export const OFFLINE_SNAPSHOT_KEY = "uct.offline.snapshot.v1";
export const OFFLINE_SNAPSHOT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export interface OfflineProgramSnapshot {
  registration: string;
  name: string;
  schedule?: WeeklySchedule;
  grades?: ProgramCourseGrade[];
}

export interface OfflineAcademicSnapshot {
  schemaVersion: 1;
  savedAt: string;
  syncedAt: string;
  studentName?: string;
  programs: OfflineProgramSnapshot[];
}

let cachedRaw: string | null | undefined;
let cachedValue: OfflineAcademicSnapshot | null = null;
const listeners = new Set<() => void>();
let storageListenerAttached = false;

function notifyListeners() {
  for (const listener of listeners) listener();
}

function getDefaultStorage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Proyecta únicamente datos académicos de solo lectura (horarios y notas) sin credenciales, RUT ni correo.
 */
export function buildOfflineSnapshot(
  session: PortalSession,
  now = Date.now(),
): OfflineAcademicSnapshot {
  const studentName = (
    session.academics.student?.fullName ?? session.user.fullName
  )?.trim();

  return {
    schemaVersion: 1,
    savedAt: new Date(now).toISOString(),
    syncedAt: session.syncedAt,
    ...(studentName ? { studentName } : {}),
    programs: session.academics.programs.map((program) => ({
      registration: program.registration,
      name: program.name,
      ...(program.schedule ? { schedule: program.schedule } : {}),
      ...(program.grades ? { grades: program.grades } : {}),
    })),
  };
}

/**
 * Valida esquema y vigencia temporal (máximo 14 días) del snapshot guardado localmente.
 */
export function parseOfflineSnapshot(
  raw: string | null,
  now = Date.now(),
): OfflineAcademicSnapshot | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<OfflineAcademicSnapshot>;
    if (candidate.schemaVersion !== 1) return null;
    if (
      typeof candidate.savedAt !== "string" ||
      typeof candidate.syncedAt !== "string"
    ) {
      return null;
    }

    const savedAtMs = Date.parse(candidate.savedAt);
    const syncedAtMs = Date.parse(candidate.syncedAt);
    if (!Number.isFinite(savedAtMs) || !Number.isFinite(syncedAtMs)) {
      return null;
    }

    const ageMs = now - savedAtMs;
    if (ageMs > OFFLINE_SNAPSHOT_MAX_AGE_MS || ageMs < -60_000) {
      return null;
    }

    if (!Array.isArray(candidate.programs)) return null;
    const validPrograms = candidate.programs.every(
      (program) =>
        program &&
        typeof program === "object" &&
        typeof program.registration === "string" &&
        typeof program.name === "string",
    );
    if (!validPrograms) return null;

    if (
      candidate.studentName !== undefined &&
      typeof candidate.studentName !== "string"
    ) {
      return null;
    }

    return candidate as OfflineAcademicSnapshot;
  } catch {
    return null;
  }
}

export function saveOfflineSnapshot(
  session: PortalSession,
  storage: Storage | undefined = getDefaultStorage(),
  now = Date.now(),
): OfflineAcademicSnapshot | null {
  const snapshot = buildOfflineSnapshot(session, now);
  if (!storage) return null;

  try {
    const serialized = JSON.stringify(snapshot);
    storage.setItem(OFFLINE_SNAPSHOT_KEY, serialized);
    cachedRaw = serialized;
    cachedValue = snapshot;
    notifyListeners();
    return snapshot;
  } catch {
    return null;
  }
}

export function readOfflineSnapshot(
  storage: Storage | undefined = getDefaultStorage(),
  now = Date.now(),
): OfflineAcademicSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(OFFLINE_SNAPSHOT_KEY);
    if (!raw) return null;
    const snapshot = parseOfflineSnapshot(raw, now);
    if (!snapshot) {
      storage.removeItem(OFFLINE_SNAPSHOT_KEY);
      cachedRaw = null;
      cachedValue = null;
      return null;
    }
    return snapshot;
  } catch {
    return null;
  }
}

export function clearOfflineSnapshot(
  storage: Storage | undefined = getDefaultStorage(),
): void {
  cachedRaw = null;
  cachedValue = null;
  if (storage) {
    try {
      storage.removeItem(OFFLINE_SNAPSHOT_KEY);
    } catch {
      // Silenciado en almacenamiento bloqueado (navegación privada o políticas estrictas).
    }
  }
  notifyListeners();
}

export function getOfflineSnapshotServer(): null {
  return null;
}

export function getOfflineSnapshotCache(): OfflineAcademicSnapshot | null {
  const storage = getDefaultStorage();
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(OFFLINE_SNAPSHOT_KEY);
  } catch {
    return null;
  }

  if (raw === cachedRaw) {
    return cachedValue;
  }

  const parsed = parseOfflineSnapshot(raw);
  if (raw && !parsed) {
    try {
      storage.removeItem(OFFLINE_SNAPSHOT_KEY);
    } catch {
      // Sin acceso de escritura.
    }
    cachedRaw = null;
    cachedValue = null;
    return null;
  }

  cachedRaw = raw;
  cachedValue = parsed;
  return cachedValue;
}

export function subscribeOfflineSnapshot(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== "undefined" && !storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener("storage", (event) => {
      if (event.key === null || event.key === OFFLINE_SNAPSHOT_KEY) {
        cachedRaw = undefined;
        notifyListeners();
      }
    });
  }

  return () => {
    listeners.delete(listener);
  };
}
