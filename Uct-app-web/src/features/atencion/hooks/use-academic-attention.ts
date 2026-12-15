"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { docentesUCT, bloquesHorariosUCT } from '@/mocks/atencion.mock';
import { buildGoogleCalendarUrl } from '@/lib/google-calendar';
import {
  santiagoLocalToIso,
  useAppointments,
  type CreateAppointmentResult,
} from '@/hooks/use-appointments';
import type { ProfileUser } from '@/features/perfil/profile';
import type {
  Docente,
  BloqueHorario,
  CargoDocente,
} from '@/types/atencion';
import {
  estadoToCanonicalStatus,
  isRealGoogleEventId,
  reconcileSolicitudWithGoogle,
  type GoogleEventCheck,
} from '../reconcile-solicitud';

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
  const {
    solicitudes,
    occupiedSlots,
    isLoading: isLoadingAppointments,
    error: appointmentsError,
    refreshAppointments,
    createAppointment,
    syncAppointmentStatus,
    cancelAppointment,
  } = useAppointments();

  const solicitudesRef = useRef(solicitudes);
  useEffect(() => {
    solicitudesRef.current = solicitudes;
  }, [solicitudes]);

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

  const fetchGoogleEventChecks = useCallback(
    async (docenteId: string): Promise<Map<string, GoogleEventCheck>> => {
      const checks = new Map<string, GoogleEventCheck>();
      const activeGoogleRequests = solicitudesRef.current.filter(
        (req) =>
          req.docenteId === docenteId &&
          req.bloqueId.startsWith('gcal-') &&
          req.estado !== 'Cancelada' &&
          req.estado !== 'Declinada por docente' &&
          req.estado !== 'Realizada' &&
          req.estado !== 'Sin respuesta' &&
          isRealGoogleEventId(req.googleEventId)
      );

      if (activeGoogleRequests.length === 0) return checks;

      await Promise.all(
        activeGoogleRequests.map(async (req) => {
          if (!req.googleEventId) return;
          try {
            const params = new URLSearchParams({ eventId: req.googleEventId });
            const res = await fetch(
              `/api/atencion/google-book?${params.toString()}`,
              { cache: 'no-store', credentials: 'same-origin' }
            );
            if (!res.ok) return;
            const payload = (await res.json()) as GoogleEventCheck;
            checks.set(req.id, payload);
          } catch {
            // Mantener respaldo por bloques disponibles si falla la consulta al evento
          }
        })
      );

      return checks;
    },
    []
  );

  const reconcileDocenteRequests = useCallback(
    async (
      docenteId: string,
      liveBloques: BloqueHorario[],
      eventChecks: ReadonlyMap<string, GoogleEventCheck>
    ) => {
      const freeIds = new Set(liveBloques.map((b) => b.id));
      const ahora = new Date().toLocaleTimeString('es-CL', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      const targets = solicitudesRef.current.filter(
        (req) =>
          req.docenteId === docenteId &&
          req.bloqueId.startsWith('gcal-') &&
          req.estado !== 'Cancelada' &&
          req.estado !== 'Declinada por docente' &&
          req.estado !== 'Realizada' &&
          req.estado !== 'Sin respuesta'
      );

      await Promise.all(
        targets.map(async (req) => {
          const eventCheck = eventChecks.get(req.id);
          const updated = reconcileSolicitudWithGoogle(
            req,
            freeIds,
            eventCheck,
            ahora
          );
          const statusChanged = updated.estado !== req.estado;
          const syncChanged =
            Boolean(updated.sincronizadaConGoogle) !==
            Boolean(req.sincronizadaConGoogle);
          if (!statusChanged && !syncChanged) return;

          const toStatus = estadoToCanonicalStatus(updated.estado);
          if (toStatus === 'cancelled') return;

          await syncAppointmentStatus(req.id, {
            toStatus,
            googleSynced: Boolean(updated.sincronizadaConGoogle),
            source: eventCheck ? 'google_rsvp' : 'google_slots',
            metadata: {
              slotKey: req.bloqueId,
              ...(eventCheck?.rsvpStatus
                ? { rsvpStatus: eventCheck.rsvpStatus }
                : {}),
            },
          });
        })
      );
    },
    [syncAppointmentStatus]
  );

  // Cargar horarios reales desde Google Appointment Schedule para un docente específico
  const refreshGoogleSlots = useCallback(
    async (docente: Docente) => {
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
          await reconcileDocenteRequests(docente.id, data.bloques, eventChecks);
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
    },
    [fetchGoogleEventChecks, reconcileDocenteRequests]
  );

  // Sincronizar todos los docentes vinculados con Google Calendar + reloj de citas
  const syncAllGoogleSlots = useCallback(async () => {
    const googleDocs = docentesUCT.filter((d) => Boolean(d.googleCalendarUrl));
    if (googleDocs.length === 0) {
      await refreshAppointments();
      return;
    }

    setIsSyncingGoogle(true);
    try {
      await Promise.all([
        refreshAppointments(),
        ...googleDocs.map(async (doc) => {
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
            await reconcileDocenteRequests(doc.id, data.bloques, eventChecks);
          }
        }),
      ]);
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
  }, [fetchGoogleEventChecks, reconcileDocenteRequests, refreshAppointments]);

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

  // Combinar bloques mock con bloques en vivo desde Google Calendar y cupos activos en Supabase
  const bloques = useMemo(() => {
    const reservedKeys = new Set<string>([
      ...occupiedSlots.map((slot) => `${slot.docenteId}|${slot.slotKey}`),
      ...solicitudes
        .filter(
          (s) =>
            s.estado !== 'Declinada por docente' &&
            s.estado !== 'Cancelada' &&
            s.estado !== 'Sin respuesta'
        )
        .map((s) => `${s.docenteId}|${s.bloqueId}`),
    ]);

    const googleDocenteIds = new Set(
      docentesUCT.filter((d) => Boolean(d.googleCalendarUrl)).map((d) => d.id)
    );

    const baseMock = bloquesHorariosUCT.filter(
      (b) => !googleDocenteIds.has(b.docenteId)
    );
    const liveGoogle = Object.values(googleSchedules).flatMap((g) => g.bloques);

    return [...liveGoogle, ...baseMock].map((b) => ({
      ...b,
      disponible: !reservedKeys.has(`${b.docenteId}|${b.id}`),
    }));
  }, [occupiedSlots, solicitudes, googleSchedules]);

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

  const getBloquesDocente = useCallback(
    (docenteId: string): BloqueHorario[] => {
      return bloques.filter((b) => b.docenteId === docenteId && b.disponible);
    },
    [bloques]
  );

  // Registrar nueva solicitud en Supabase con evento inicial de trazabilidad
  const registrarSolicitud = useCallback(
    async (
      docente: Docente,
      bloque: BloqueHorario,
      motivo: string,
      student?: ProfileUser,
      bookedInGoogle = false,
      googleEventId?: string
    ): Promise<CreateAppointmentResult> => {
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

      const startsAt = bloque.unixTimestamp
        ? new Date(bloque.unixTimestamp * 1000).toISOString()
        : santiagoLocalToIso(bloque.fecha, bloque.inicio);
      const endsAt = bloque.unixTimestamp
        ? new Date(
            (bloque.unixTimestamp + bloque.duracionMinutos * 60) * 1000
          ).toISOString()
        : santiagoLocalToIso(bloque.fecha, bloque.fin);

      return createAppointment({
        docenteId: docente.id,
        slotKey: bloque.id,
        startsAt,
        endsAt,
        modality: bloque.modalidad,
        location: locationStr,
        buildingId: docente.buildingId ?? null,
        reason: motivo.trim(),
        googleEventId: bookedInGoogle ? googleEventId ?? null : null,
        googleCalendarSyncUrl,
      });
    },
    [createAppointment]
  );

  // Cancelar solicitud (soft-cancel en Supabase y libera Google Calendar si aplica)
  const cancelarSolicitud = useCallback(
    async (solicitudId: string) => {
      const target = solicitudesRef.current.find((s) => s.id === solicitudId);
      if (target?.googleEventId) {
        try {
          await fetch('/api/atencion/google-book', {
            method: 'DELETE',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ googleEventId: target.googleEventId }),
          });
        } catch {
          // Ignorar fallo de red puntual en Google
        }
      }

      await cancelAppointment(solicitudId);

      if (target?.docenteId) {
        const doc = docentesUCT.find((d) => d.id === target.docenteId);
        if (doc?.googleCalendarUrl) {
          void refreshGoogleSlots(doc);
        }
      }
    },
    [cancelAppointment, refreshGoogleSlots]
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
    isLoadingAppointments,
    appointmentsError,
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
