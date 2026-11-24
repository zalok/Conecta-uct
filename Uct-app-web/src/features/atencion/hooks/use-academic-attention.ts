"use client";

import { useState, useMemo, useEffect, useCallback, useSyncExternalStore } from 'react';
import {
  docentesUCT,
  bloquesHorariosUCT,
  solicitudesInicialesUCT,
} from '@/mocks/atencion.mock';
import { buildGoogleCalendarUrl } from '@/lib/google-calendar';
import {
  isRealGoogleEventId,
  reconcileSolicitudWithGoogle,
  type GoogleEventCheck,
} from '../reconcile-solicitud';
import type { ProfileUser } from '@/features/perfil/profile';
import type {
  Docente,
  BloqueHorario,
  SolicitudAtencion,
  CargoDocente,
} from '@/types/atencion';

const STORAGE_KEY = 'uct.solicitudes.v1';
const CHANGE_EVENT = 'uct.solicitudes.changed';

let cachedRaw: string | null = null;
let cachedParsed: SolicitudAtencion[] = solicitudesInicialesUCT;

function getSolicitudesSnapshot(): SolicitudAtencion[] {
  if (typeof window === 'undefined') return solicitudesInicialesUCT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      if (!raw) {
        cachedParsed = solicitudesInicialesUCT;
      } else {
        cachedParsed = JSON.parse(raw) as SolicitudAtencion[];
      }
    }
  } catch {
    // Mantener cachedParsed ante error de lectura
  }
  return cachedParsed;
}

function getServerSolicitudesSnapshot(): SolicitudAtencion[] {
  return solicitudesInicialesUCT;
}

function subscribeSolicitudes(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function persistSolicitudes(next: SolicitudAtencion[]) {
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Quota excedida o storage bloqueado
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

async function fetchGoogleEventChecks(
  docenteId: string
): Promise<Map<string, GoogleEventCheck>> {
  const checks = new Map<string, GoogleEventCheck>();
  const activeGoogleRequests = getSolicitudesSnapshot().filter(
    (req) =>
      req.docenteId === docenteId &&
      req.bloqueId.startsWith('gcal-') &&
      req.estado !== 'Cancelada' &&
      isRealGoogleEventId(req.googleEventId)
  );

  if (activeGoogleRequests.length === 0) return checks;

  await Promise.all(
    activeGoogleRequests.map(async (req) => {
      if (!req.googleEventId) return;
      try {
        const params = new URLSearchParams({ eventId: req.googleEventId });
        const res = await fetch(`/api/atencion/google-book?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const payload = (await res.json()) as GoogleEventCheck;
        checks.set(req.id, payload);
      } catch {
        // Mantener respaldo por bloques disponibles si falla la consulta al evento
      }
    })
  );

  return checks;
}

function reconcileSolicitudesWithGoogle(
  docenteId: string,
  liveBloques: BloqueHorario[],
  eventChecks: ReadonlyMap<string, GoogleEventCheck>
) {
  const current = getSolicitudesSnapshot();
  const freeIds = new Set(liveBloques.map((b) => b.id));
  const ahora = new Date().toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  let changed = false;
  const next = current.map((req) => {
    if (req.docenteId !== docenteId || !req.bloqueId.startsWith('gcal-')) {
      return req;
    }

    const updated = reconcileSolicitudWithGoogle(
      req,
      freeIds,
      eventChecks.get(req.id),
      ahora
    );
    if (
      updated.estado !== req.estado ||
      updated.sincronizadaConGoogle !== req.sincronizadaConGoogle ||
      updated.ultimaSincronizacion !== req.ultimaSincronizacion
    ) {
      changed = true;
      return updated;
    }

    return req;
  });

  if (changed) {
    persistSolicitudes(next);
  }
}

interface GoogleScheduleMeta {
  title: string;
  location: string;
  durationMinutes: number;
  bloques: BloqueHorario[];
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function useAcademicAttention() {
  const [query, setQuery] = useState('');
  const [cargoFilter, setCargoFilter] = useState<'Todos' | CargoDocente>('Todos');
  const [googleSchedules, setGoogleSchedules] = useState<
    Record<string, GoogleScheduleMeta>
  >({});
  const [loadingGoogleDocentes, setLoadingGoogleDocentes] = useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {};
    for (const doc of docentesUCT) {
      if (doc.googleCalendarUrl) {
        initial[doc.id] = true;
      }
    }
    return initial;
  });

  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);
  const [lastGoogleSync, setLastGoogleSync] = useState<string | null>(null);

  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const solicitudes = useSyncExternalStore(
    subscribeSolicitudes,
    getSolicitudesSnapshot,
    getServerSolicitudesSnapshot
  );

  // Cargar horarios reales desde Google Appointment Schedule para un docente específico
  const refreshGoogleSlots = useCallback(async (docente: Docente) => {
    if (!docente.googleCalendarUrl) return;
    setIsSyncingGoogle(true);
    try {
      const params = new URLSearchParams({
        url: docente.googleCalendarUrl,
        docenteId: docente.id,
        _t: String(Date.now()),
      });
      const [res, eventChecks] = await Promise.all([
        fetch(`/api/atencion/google-slots?${params.toString()}`, {
          cache: 'no-store',
        }),
        fetchGoogleEventChecks(docente.id),
      ]);
      if (!res.ok) return;
      const data = (await res.json()) as GoogleScheduleMeta;
      if (Array.isArray(data.bloques)) {
        setGoogleSchedules((prev) => ({
          ...prev,
          [docente.id]: data,
        }));
        reconcileSolicitudesWithGoogle(docente.id, data.bloques, eventChecks);
        setLastGoogleSync(
          new Date().toLocaleTimeString('es-CL', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      }
    } catch {
      // Mantener bloques de respaldo si falla la red
    } finally {
      setIsSyncingGoogle(false);
      setLoadingGoogleDocentes((prev) => ({ ...prev, [docente.id]: false }));
    }
  }, []);

  // Sincronizar todos los docentes vinculados con Google Calendar
  const syncAllGoogleSlots = useCallback(async () => {
    const googleDocs = docentesUCT.filter((d) => Boolean(d.googleCalendarUrl));
    if (googleDocs.length === 0) return;

    setIsSyncingGoogle(true);
    try {
      await Promise.all(
        googleDocs.map(async (doc) => {
          if (!doc.googleCalendarUrl) return;
          const params = new URLSearchParams({
            url: doc.googleCalendarUrl,
            docenteId: doc.id,
            _t: String(Date.now()),
          });
          const [res, eventChecks] = await Promise.all([
            fetch(`/api/atencion/google-slots?${params.toString()}`, {
              cache: 'no-store',
            }),
            fetchGoogleEventChecks(doc.id),
          ]);
          if (!res.ok) return;
          const data = (await res.json()) as GoogleScheduleMeta;
          if (Array.isArray(data.bloques)) {
            setGoogleSchedules((prev) => ({ ...prev, [doc.id]: data }));
            reconcileSolicitudesWithGoogle(doc.id, data.bloques, eventChecks);
          }
        })
      );
      setLastGoogleSync(
        new Date().toLocaleTimeString('es-CL', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch {
      // Mantener bloques de respaldo si falla la red
    } finally {
      setIsSyncingGoogle(false);
      setLoadingGoogleDocentes((prev) => {
        const next = { ...prev };
        for (const doc of googleDocs) {
          next[doc.id] = false;
        }
        return next;
      });
    }
  }, []);

  // Carga inicial + auto-revalidación al volver a la pestaña (focus/visibility) y polling cada 15s
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void syncAllGoogleSlots();
    }, 10);

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncAllGoogleSlots();
      }
    }, 15000);

    const handleFocus = () => {
      void syncAllGoogleSlots();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncAllGoogleSlots();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncAllGoogleSlots]);

  // Docentes enriquecidos con ubicación real de Google Calendar si existe
  const docentesEnriquecidos = useMemo(() => {
    return docentesUCT.map((doc) => {
      const gMeta = googleSchedules[doc.id];
      if (!gMeta) return doc;
      return {
        ...doc,
        ubicacion: gMeta.location || doc.ubicacion,
      };
    });
  }, [googleSchedules]);

  // Combinar bloques mock con los bloques en vivo obtenidos desde Google Calendar
  const bloques = useMemo(() => {
    const reservedBlockIds = new Set(
      solicitudes
        .filter(
          (s) =>
            s.estado !== 'Declinada por docente' && s.estado !== 'Cancelada'
        )
        .map((s) => s.bloqueId)
    );
    const googleDocenteIds = new Set(
      docentesUCT.filter((d) => Boolean(d.googleCalendarUrl)).map((d) => d.id)
    );

    const baseMock = bloquesHorariosUCT.filter(
      (b) => !googleDocenteIds.has(b.docenteId)
    );
    const liveGoogle = Object.values(googleSchedules).flatMap((g) => g.bloques);

    return [...liveGoogle, ...baseMock].map((b) => ({
      ...b,
      disponible: !reservedBlockIds.has(b.id),
    }));
  }, [solicitudes, googleSchedules]);

  // Filtrado de docentes
  const docentesFiltrados = useMemo(() => {
    const term = normalizeText(query);

    return docentesEnriquecidos.filter((docente) => {
      if (cargoFilter !== 'Todos' && docente.cargo !== cargoFilter) {
        return false;
      }

      if (!term) return true;

      const coincideNombre = normalizeText(docente.nombre).includes(term);
      const coincideUnidad = normalizeText(docente.unidadAcademica).includes(term);
      const coincideAreas = docente.areas.some((area) =>
        normalizeText(area).includes(term)
      );

      return coincideNombre || coincideUnidad || coincideAreas;
    });
  }, [query, cargoFilter, docentesEnriquecidos]);

  // Obtener bloques de un docente
  const getBloquesDocente = useCallback(
    (docenteId: string): BloqueHorario[] => {
      return bloques.filter((b) => b.docenteId === docenteId && b.disponible);
    },
    [bloques]
  );

  // Registrar nueva solicitud (Guarda en estado y genera enlace oficial a Google Calendar)
  const registrarSolicitud = useCallback(
    (
      docente: Docente,
      bloque: BloqueHorario,
      motivo: string,
      student?: ProfileUser,
      bookedInGoogle = false,
      googleEventId?: string
    ): SolicitudAtencion => {
      const ahora = new Date();
      const fechaFormateada = ahora.toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const locationStr =
        bloque.modalidad === 'Presencial'
          ? docente.ubicacion
          : 'Google Meet / Sesión Virtual UCT';

      const studentDetails = student
        ? `Estudiante: ${student.name} (${student.email})\nCarrera: ${student.program}\nRUT: ${student.rut}\n`
        : '';

      const googleCalendarSyncUrl = buildGoogleCalendarUrl({
        title: `Consulta Docente: ${docente.nombre}`,
        startDate: bloque.fecha,
        startTime: bloque.inicio,
        endTime: bloque.fin,
        location: locationStr,
        guestEmail: docente.email,
        details: `${studentDetails}Motivo: ${motivo.trim()}\nUnidad: ${docente.unidadAcademica}\nModalidad: ${bloque.modalidad}\nAgendado desde Conecta UCT`,
      });

      const isGoogleSlot =
        bloque.id.startsWith('gcal-') || Boolean(docente.googleCalendarUrl);

      const nueva: SolicitudAtencion = {
        id: `req-${Date.now()}`,
        docenteId: docente.id,
        docenteNombre: docente.nombre,
        docenteCargo: docente.cargo,
        unidadAcademica: docente.unidadAcademica,
        buildingId: docente.buildingId,
        bloqueId: bloque.id,
        fechaTexto: bloque.fechaTexto,
        horarioTexto: `${bloque.inicio} - ${bloque.fin} hrs`,
        modalidad: bloque.modalidad,
        motivo: motivo.trim(),
        creadaEn: fechaFormateada,
        estado: isGoogleSlot ? 'Pendiente en Google' : 'Registrada localmente',
        sincronizadaConGoogle: false,
        googleEventId: bookedInGoogle ? googleEventId : undefined,
        simulada: true,
        fechaIso: bloque.fecha,
        horaInicio: bloque.inicio,
        horaFin: bloque.fin,
        docenteEmail: docente.email,
        ubicacion: locationStr,
        googleCalendarSyncUrl,
        estudianteNombre: student?.name,
        estudianteEmail: student?.email,
        estudianteCarrera: student?.program,
        estudianteRut: student?.rut,
      };

      persistSolicitudes([nueva, ...cachedParsed]);
      return nueva;
    },
    []
  );

  // Cancelar solicitud (elimina del Google Calendar del docente y libera el bloque automáticamente)
  const cancelarSolicitud = useCallback(
    async (solicitudId: string) => {
      const target = cachedParsed.find((s) => s.id === solicitudId);
      if (target?.googleEventId) {
        try {
          await fetch('/api/atencion/google-book', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ googleEventId: target.googleEventId }),
          });
        } catch {
          // Ignorar fallo de red
        }
      }

      persistSolicitudes(cachedParsed.filter((s) => s.id !== solicitudId));

      if (target?.docenteId) {
        const doc = docentesUCT.find((d) => d.id === target.docenteId);
        if (doc?.googleCalendarUrl) {
          void refreshGoogleSlots(doc);
        }
      }
    },
    [refreshGoogleSlots]
  );

  return {
    query,
    setQuery,
    cargoFilter,
    setCargoFilter,
    docentes: docentesFiltrados,
    allDocentes: docentesEnriquecidos,
    totalDocentes: docentesEnriquecidos.length,
    solicitudes,
    isHydrated,
    isSyncingGoogle,
    lastGoogleSync,
    loadingGoogleDocentes,
    refreshGoogleSlots,
    syncAllGoogleSlots,
    getBloquesDocente,
    registrarSolicitud,
    cancelarSolicitud,
  };
}
