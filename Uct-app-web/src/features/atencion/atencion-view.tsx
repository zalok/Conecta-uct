"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePrefersReducedMotion } from '@/components/theme-provider';
import {
  MdPersonSearch,
  MdCalendarMonth,
  MdSearch,
  MdClose,
  MdCheckCircle,
  MdErrorOutline,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import { useAcademicAttention } from './hooks/use-academic-attention';
import { useCurrentStudent } from './hooks/use-current-student';
import { FacultyCard } from './components/faculty-card';
import { ScheduleSlotPicker } from './components/schedule-slot-picker';
import { RequestModal } from './components/request-modal';
import { MyRequestsList } from './components/my-requests-list';
import { getNextRadioIndex } from './radio-keyboard';
import type { Docente, BloqueHorario } from '@/types/atencion';

const CARGO_FILTERS = ['Todos', 'Jefatura de Carrera', 'Profesor'] as const;

export function AtencionView() {
  const student = useCurrentStudent();
  const reducedMotion = usePrefersReducedMotion();
  const [activeTab, setActiveTab] = useState<'directorio' | 'solicitudes'>('directorio');
  const [selectedDocente, setSelectedDocente] = useState<Docente | null>(null);
  const [selectedBloque, setSelectedBloque] = useState<BloqueHorario | null>(null);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cargoRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const docenteButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pickerContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedDocenteIdRef = useRef<string | null>(null);
  const successToastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(successToastTimerRef.current);
  }, []);

  const {
    query,
    setQuery,
    cargoFilter,
    setCargoFilter,
    docentes,
    allDocentes,
    totalDocentes,
    solicitudes,
    isLoadingAppointments,
    appointmentsError,
    isSyncingGoogle,
    loadingGoogleDocentes,
    refreshGoogleSlots,
    syncAllGoogleSlots,
    getBloquesDocente,
    registrarSolicitud,
    cancelarSolicitud,
  } = useAcademicAttention();

  const handleSelectDocente = (doc: Docente) => {
    lastSelectedDocenteIdRef.current = doc.id;
    if (doc.googleCalendarUrl && selectedDocente?.id !== doc.id) {
      void refreshGoogleSlots(doc);
    }
    setSelectedDocente(doc);
    setSelectedBloque(null);
    if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
      window.requestAnimationFrame(() => pickerContainerRef.current?.focus());
    }
  };

  const closeDocentePicker = useCallback(() => {
    const returnId = lastSelectedDocenteIdRef.current ?? selectedDocente?.id ?? null;
    setSelectedDocente(null);
    setSelectedBloque(null);
    if (returnId) {
      window.requestAnimationFrame(() => docenteButtonRefs.current[returnId]?.focus());
    }
  }, [selectedDocente]);

  const handleRescheduleDocente = (docenteId: string) => {
    const doc = allDocentes.find((d) => d.id === docenteId);
    if (!doc) return;
    handleSelectDocente(doc);
    setActiveTab('directorio');
  };

  useEffect(() => {
    if (!selectedDocente || selectedBloque || activeTab !== 'directorio') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeDocentePicker();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, closeDocentePicker, selectedBloque, selectedDocente]);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const nextIndex = index === 0 ? 1 : 0;
    const nextTab = nextIndex === 0 ? 'directorio' : 'solicitudes';
    setActiveTab(nextTab);
    setSelectedDocente(null);
    setSelectedBloque(null);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleConfirmRequest = async (motivo: string) => {
    if (!selectedDocente || !selectedBloque) return;

    setBookingError(null);
    const docenteTarget = selectedDocente;
    const bloqueTarget = selectedBloque;
    const tieneGoogle = Boolean(docenteTarget.googleCalendarUrl);
    let bookedInGoogle = false;
    let googleEventId: string | undefined;

    setIsSubmittingBooking(true);
    try {
      if (tieneGoogle && bloqueTarget.unixTimestamp) {
        try {
          const res = await fetch('/api/atencion/google-book', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              scheduleUrl: docenteTarget.googleCalendarUrl,
              unixTimestamp: bloqueTarget.unixTimestamp,
              durationMinutes: bloqueTarget.duracionMinutos,
              docenteNombre: docenteTarget.nombre,
              docenteEmail: docenteTarget.email,
              ubicacion: docenteTarget.ubicacion,
              studentName: student.name,
              studentEmail: student.email,
              studentRut: student.rut,
              studentProgram: student.program,
              motivo,
            }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              bookedInGoogle?: boolean;
              googleEventId?: string;
            };
            bookedInGoogle = Boolean(data.bookedInGoogle);
            googleEventId = data.googleEventId;
          }
        } catch {
          // Fallback a registro directo en backend
        }
      }

      const result = await registrarSolicitud(
        docenteTarget,
        bloqueTarget,
        motivo,
        student,
        bookedInGoogle,
        googleEventId
      );

      if (!result.ok) {
        if (googleEventId) {
          void fetch('/api/atencion/google-book', {
            method: 'DELETE',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ googleEventId }),
          }).catch(() => {});
        }
        setBookingError(result.message);
        setSelectedBloque(null);
        if (tieneGoogle) {
          void refreshGoogleSlots(docenteTarget);
        }
        return;
      }

      if (tieneGoogle) {
        void refreshGoogleSlots(docenteTarget);
      }

      const docName = docenteTarget.nombre;
      setSelectedDocente(null);
      setSelectedBloque(null);
      setActiveTab('solicitudes');
      setSuccessToast(
        bookedInGoogle
          ? `Solicitud enviada a ${docName}. Queda pendiente hasta que el docente confirme la cita.`
          : `Solicitud registrada con ${docName}. Queda pendiente de confirmación.`
      );
      clearTimeout(successToastTimerRef.current);
      successToastTimerRef.current = setTimeout(() => setSuccessToast(null), 10000);
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        {/* Encabezado M3 sin kicker/eyebrow */}
        <header className="min-w-0 space-y-1">
          <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight">
            Agenda con Docentes
          </h1>
          <p className="text-xs text-uct-text-secondary leading-relaxed">
            Reserva horas de consulta con tus profesores y jefaturas de carrera.
          </p>
        </header>

        {/* Connected Button Group M3 - Selector de Pestañas accesible */}
        <div
          role="tablist"
          aria-label="Secciones de atención académica"
          className="grid grid-cols-2 p-1 rounded-2xl bg-uct-card border border-uct-border text-xs font-semibold shadow-2xs md:w-96 md:shrink-0"
        >
          <button
            ref={(el) => {
              tabRefs.current[0] = el;
            }}
            type="button"
            role="tab"
            id="tab-directorio"
            aria-selected={activeTab === 'directorio'}
            aria-controls={activeTab === 'directorio' ? 'panel-directorio' : undefined}
            tabIndex={activeTab === 'directorio' ? 0 : -1}
            onClick={() => {
              setActiveTab('directorio');
              setSelectedDocente(null);
              setSelectedBloque(null);
            }}
            onKeyDown={(e) => handleTabKeyDown(e, 0)}
            className={cn(
              'min-h-11 rounded-xl flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
              activeTab === 'directorio'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/5'
            )}
          >
            <MdPersonSearch className="size-4 shrink-0" aria-hidden="true" />
            <span>Directorio Docente</span>
          </button>

          <button
            ref={(el) => {
              tabRefs.current[1] = el;
            }}
            type="button"
            role="tab"
            id="tab-solicitudes"
            aria-selected={activeTab === 'solicitudes'}
            aria-controls={activeTab === 'solicitudes' ? 'panel-solicitudes' : undefined}
            tabIndex={activeTab === 'solicitudes' ? 0 : -1}
            onClick={() => {
              setActiveTab('solicitudes');
              setSelectedDocente(null);
              setSelectedBloque(null);
            }}
            onKeyDown={(e) => handleTabKeyDown(e, 1)}
            className={cn(
              'min-h-11 rounded-xl flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
              activeTab === 'solicitudes'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/5'
            )}
          >
            <MdCalendarMonth className="size-4 shrink-0" aria-hidden="true" />
            <span>Mis Solicitudes</span>
            {solicitudes.length > 0 && (
              <span
                suppressHydrationWarning
                className={cn(
                  'text-xs px-2 py-0.5 rounded-full font-bold tabular-nums',
                  activeTab === 'solicitudes'
                    ? 'bg-uct-navy text-white'
                    : 'bg-uct-primary/10 text-uct-primary-text'
                )}
              >
                {solicitudes.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mensaje de estado temporal accesible */}
      <p role="status" aria-live="polite" className="sr-only">
        {successToast ?? ''}
      </p>
      {successToast && (
        <div
          className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between gap-2.5 motion-safe:animate-in motion-safe:fade-in"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MdCheckCircle className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{successToast}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearTimeout(successToastTimerRef.current);
              setSuccessToast(null);
            }}
            aria-label="Cerrar aviso"
            className="size-11 -mr-2 rounded-xl flex items-center justify-center hover:bg-emerald-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer shrink-0"
          >
            <MdClose className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {(bookingError || appointmentsError) && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-900 dark:text-red-200 text-xs font-semibold flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <MdErrorOutline className="size-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>{bookingError || appointmentsError}</span>
          </div>
          {bookingError && (
            <button
              type="button"
              onClick={() => setBookingError(null)}
              aria-label="Cerrar aviso"
              className="size-11 -mr-2 rounded-xl flex items-center justify-center hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer shrink-0"
            >
              <MdClose className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Panel Mis Solicitudes */}
      {activeTab === 'solicitudes' ? (
        <section
          role="tabpanel"
          id="panel-solicitudes"
          aria-labelledby="tab-solicitudes"
        >
          <MyRequestsList
            solicitudes={solicitudes}
            isLoading={isLoadingAppointments}
            isSyncingGoogle={isSyncingGoogle}
            onSyncGoogle={() => void syncAllGoogleSlots()}
            onRescheduleDocente={handleRescheduleDocente}
            onCancelRequest={cancelarSolicitud}
            onGoToDirectory={() => setActiveTab('directorio')}
          />
        </section>
      ) : (
        /* Panel Directorio general de docentes (Master-Detail en lg+) */
        <section
          role="tabpanel"
          id="panel-directorio"
          aria-labelledby="tab-directorio"
        >
          <div
            className={cn(
              'space-y-5',
              selectedDocente && 'lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0'
            )}
          >
            {/* Columna lista de docentes */}
            <div
              className={cn(
                'min-w-0 space-y-4',
                selectedDocente && 'hidden lg:block lg:col-span-6 xl:col-span-7'
              )}
            >
              {/* Buscador y Chips M3 */}
              <div
                className={cn(
                  'flex flex-col gap-2.5',
                  !selectedDocente && 'md:flex-row md:items-center md:justify-between md:gap-3'
                )}
              >
                <div className={cn('relative flex items-center', !selectedDocente && 'md:flex-1')}>
                  <MdSearch className="absolute left-3.5 size-5 text-uct-text-secondary pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar profesor, jefatura o área..."
                    aria-label="Buscar profesor, jefatura o área"
                    className="w-full h-12 pl-10 pr-12 rounded-2xl bg-uct-card border border-uct-control-border text-uct-base-text placeholder:text-uct-text-secondary text-sm font-sans focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors shadow-2xs"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-0.5 size-11 rounded-xl flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer"
                      aria-label="Limpiar búsqueda de docentes"
                    >
                      <MdClose className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* M3 Filter Chips */}
                <div
                  role="radiogroup"
                  aria-label="Filtrar docentes por rol"
                  className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none shrink-0"
                >
                  {CARGO_FILTERS.map((filtro, index) => {
                    const isSelected = cargoFilter === filtro;
                    const activeCargoIndex = Math.max(0, CARGO_FILTERS.indexOf(cargoFilter));
                    return (
                      <button
                        key={filtro}
                        ref={(el) => {
                          cargoRadioRefs.current[index] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={index === activeCargoIndex ? 0 : -1}
                        onClick={() => setCargoFilter(filtro)}
                        onKeyDown={(event) => {
                          const nextIndex = getNextRadioIndex(event.key, index, CARGO_FILTERS.length);
                          if (nextIndex === null) return;
                          event.preventDefault();
                          setCargoFilter(CARGO_FILTERS[nextIndex]);
                          cargoRadioRefs.current[nextIndex]?.focus();
                        }}
                        className={cn(
                          'min-h-11 px-3.5 rounded-full text-xs font-semibold shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
                          isSelected
                            ? 'bg-uct-primary text-white shadow-xs'
                            : 'bg-uct-card text-uct-text-secondary border border-uct-border hover:bg-uct-primary/5 hover:text-uct-base-text'
                        )}
                      >
                        {filtro === 'Todos' ? 'Todos los docentes' : filtro}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Listado de docentes */}
              <div>
                <p role="status" aria-live="polite" className="sr-only">
                  {query || cargoFilter !== 'Todos'
                    ? `${docentes.length} ${docentes.length === 1 ? 'docente encontrado' : 'docentes encontrados'}.`
                    : ''}
                </p>
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="font-bold text-uct-text-secondary uppercase tracking-wider">
                    {query || cargoFilter !== 'Todos' ? 'Docentes Encontrados' : 'Docentes y Jefaturas'}
                  </span>
                  <span className="text-uct-text-secondary tabular-nums font-medium">
                    {docentes.length} de {totalDocentes}
                  </span>
                </div>

                {docentes.length > 0 ? (
                  <div
                    className={cn(
                      'grid grid-cols-1 gap-4',
                      !selectedDocente && 'md:grid-cols-2'
                    )}
                  >
                    {docentes.map((docente) => (
                      <FacultyCard
                        key={docente.id}
                        docente={docente}
                        bloques={getBloquesDocente(docente.id)}
                        isLoadingSlots={Boolean(loadingGoogleDocentes[docente.id])}
                        isSelected={selectedDocente?.id === docente.id}
                        triggerRef={(el) => {
                          docenteButtonRefs.current[docente.id] = el;
                        }}
                        onSelectDocente={handleSelectDocente}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3.5">
                    <div className="size-12 rounded-2xl bg-uct-primary/10 text-uct-primary-text flex items-center justify-center">
                      <MdSearch className="size-6" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-heading font-bold text-base text-uct-base-text">
                        Sin coincidencias
                      </h2>
                      <p className="text-xs text-uct-text-secondary mt-1 max-w-xs">
                        No encontramos docentes para &ldquo;{query}&rdquo;.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setCargoFilter('Todos');
                      }}
                      className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors shadow-xs cursor-pointer"
                    >
                      Restablecer filtros
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Columna detalle de horarios (móvil/tablet fullscreen, escritorio Master-Detail sticky) */}
            <AnimatePresence mode="wait">
              {selectedDocente && (
                <motion.div
                  key={selectedDocente.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="min-w-0 lg:col-span-6 xl:col-span-5 lg:sticky lg:top-20 lg:rounded-2xl lg:border lg:border-uct-border lg:bg-uct-card lg:p-5 lg:shadow-sm lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-y-auto"
                >
                  <ScheduleSlotPicker
                    key={selectedDocente.id}
                    docente={selectedDocente}
                    bloques={getBloquesDocente(selectedDocente.id)}
                    isLoadingGoogleSlots={Boolean(loadingGoogleDocentes[selectedDocente.id])}
                    containerRef={pickerContainerRef}
                    onSelectSlot={(bloque) => setSelectedBloque(bloque)}
                    onBack={closeDocentePicker}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* Modal / Bottom Sheet M3 de confirmación de motivo */}
      {selectedDocente && selectedBloque && (
        <RequestModal
          docente={selectedDocente}
          bloque={selectedBloque}
          student={student}
          isSubmitting={isSubmittingBooking}
          onConfirm={handleConfirmRequest}
          onCancel={() => setSelectedBloque(null)}
        />
      )}
    </div>
  );
}
