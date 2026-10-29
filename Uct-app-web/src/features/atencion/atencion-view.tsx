"use client";

import { useState } from 'react';
import {
  MdPersonSearch,
  MdCalendarMonth,
  MdSearch,
  MdClose,
  MdShield,
  MdCheckCircle,
} from 'react-icons/md';
import { useAcademicAttention } from './hooks/use-academic-attention';
import { FacultyCard } from './components/faculty-card';
import { ScheduleSlotPicker } from './components/schedule-slot-picker';
import { RequestModal } from './components/request-modal';
import { MyRequestsList } from './components/my-requests-list';
import { AppointmentScheduleModal } from './components/appointment-schedule-modal';
import type { Docente, BloqueHorario } from '@/types/atencion';

export function AtencionView() {
  const [activeTab, setActiveTab] = useState<'directorio' | 'solicitudes'>('directorio');
  const [selectedDocente, setSelectedDocente] = useState<Docente | null>(null);
  const [selectedBloque, setSelectedBloque] = useState<BloqueHorario | null>(null);
  const [calendarModalDocente, setCalendarModalDocente] = useState<Docente | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const {
    query,
    setQuery,
    cargoFilter,
    setCargoFilter,
    docentes,
    totalDocentes,
    solicitudes,
    getBloquesDocente,
    registrarSolicitud,
    cancelarSolicitud,
  } = useAcademicAttention();

  const handleConfirmRequest = (motivo: string) => {
    if (selectedDocente && selectedBloque) {
      registrarSolicitud(selectedDocente, selectedBloque, motivo);
      setSelectedDocente(null);
      setSelectedBloque(null);
      setActiveTab('solicitudes');
      setSuccessToast(`Cita agendada con ${selectedDocente.nombre} (Simulación).`);
      setTimeout(() => setSuccessToast(null), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-uct-bg text-uct-base-text pb-28">
      <div className="max-w-md mx-auto px-4 pt-4 space-y-5">
        {/* Encabezado del Módulo con Aviso de Simulación */}
        <div>
          <div className="flex items-center gap-1.5 text-xs text-uct-primary font-bold uppercase tracking-wider mb-1">
            <MdPersonSearch className="size-4" />
            <span>Atención Académica</span>
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight">
            Agenda con Docentes
          </h1>
          <p className="text-xs text-uct-text-muted mt-1 leading-relaxed">
            Reserva horas de consulta con tus profesores y jefaturas de carrera.
          </p>
        </div>

        {/* Banner de Simulación Obligatorio Anexo D */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <MdShield className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold block">Módulo en Simulación Local</span>
            Las citas se registran únicamente en tu navegador. No reemplazan la confirmación presencial con secretaría.
          </div>
        </div>

        {/* Mensaje de éxito temporal */}
        {successToast && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <MdCheckCircle className="size-4 shrink-0 text-emerald-600" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Selector de Pestañas: Directorio vs Mis Solicitudes */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-uct-card border border-uct-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setActiveTab('directorio');
              setSelectedDocente(null);
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'directorio'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdPersonSearch className="size-4" />
            <span>Directorio Docente</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('solicitudes');
              setSelectedDocente(null);
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'solicitudes'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdCalendarMonth className="size-4" />
            <span>Mis Solicitudes</span>
            {solicitudes.length > 0 && (
              <span
                className={`text-xs px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
                  activeTab === 'solicitudes'
                    ? 'bg-white/20 text-white'
                    : 'bg-uct-primary/10 text-uct-primary'
                }`}
              >
                {solicitudes.length}
              </span>
            )}
          </button>
        </div>

        {/* Contenido según pestaña */}
        {activeTab === 'solicitudes' ? (
          <MyRequestsList
            solicitudes={solicitudes}
            onCancelRequest={cancelarSolicitud}
            onGoToDirectory={() => setActiveTab('directorio')}
          />
        ) : selectedDocente ? (
          /* Paso de selección de horario del docente */
          <ScheduleSlotPicker
            docente={selectedDocente}
            bloques={getBloquesDocente(selectedDocente.id)}
            onSelectSlot={(bloque) => setSelectedBloque(bloque)}
            onBack={() => setSelectedDocente(null)}
          />
        ) : (
          /* Directorio general de docentes */
          <div className="space-y-4">
            {/* Buscador de docentes */}
            <div className="space-y-2.5">
              <div className="relative flex items-center">
                <MdSearch className="absolute left-3.5 size-5 text-uct-text-muted pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar profesor, jefatura o área..."
                  className="w-full h-12 pl-10 pr-10 rounded-xl bg-uct-card border border-uct-border text-uct-base-text placeholder:text-uct-text-muted text-sm font-sans focus:outline-none focus:ring-2 focus:ring-uct-primary focus:border-transparent transition-all shadow-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 p-1 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/5 transition-colors"
                    aria-label="Limpiar búsqueda de docentes"
                  >
                    <MdClose className="size-4" />
                  </button>
                )}
              </div>

              {/* Chips de filtro de rol */}
              <div className="flex items-center gap-1.5 text-xs">
                {(['Todos', 'Jefatura de Carrera', 'Profesor'] as const).map((filtro) => {
                  const isSelected = cargoFilter === filtro;
                  return (
                    <button
                      key={filtro}
                      type="button"
                      onClick={() => setCargoFilter(filtro)}
                      className={`px-3 py-1.5 rounded-full font-medium transition-all ${
                        isSelected
                          ? 'bg-uct-primary text-white shadow-xs'
                          : 'bg-uct-card text-uct-text-secondary border border-uct-border hover:bg-uct-primary/5'
                      }`}
                    >
                      {filtro === 'Todos' ? 'Todos los docentes' : filtro}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Listado de docentes */}
            <div>
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="font-semibold text-uct-text-secondary uppercase tracking-wider">
                  {query || cargoFilter !== 'Todos' ? 'Docentes Encontrados' : 'Docentes y Jefaturas'}
                </span>
                <span className="text-uct-text-muted">
                  {docentes.length} de {totalDocentes}
                </span>
              </div>

              {docentes.length > 0 ? (
                <div className="space-y-3">
                  {docentes.map((docente) => (
                    <FacultyCard
                      key={docente.id}
                      docente={docente}
                      bloques={getBloquesDocente(docente.id)}
                      onSelectDocente={(d) => setSelectedDocente(d)}
                      onOpenCalendarModal={(d) => setCalendarModalDocente(d)}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3">
                  <div className="size-12 rounded-full bg-uct-primary/10 text-uct-primary flex items-center justify-center">
                    <MdSearch className="size-6" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-uct-base-text">
                      Sin coincidencias
                    </h3>
                    <p className="text-xs text-uct-text-muted mt-1 max-w-xs">
                      No encontramos docentes para &ldquo;{query}&rdquo;.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCargoFilter('Todos');
                    }}
                    className="px-4 py-2 rounded-lg bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all"
                  >
                    Restablecer filtros
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de confirmación de motivo */}
      {selectedDocente && selectedBloque && (
        <RequestModal
          docente={selectedDocente}
          bloque={selectedBloque}
          onConfirm={handleConfirmRequest}
          onCancel={() => setSelectedBloque(null)}
          onOpenCalendarModal={() => {
            const doc = selectedDocente;
            setSelectedBloque(null);
            setCalendarModalDocente(doc);
          }}
        />
      )}

      {/* Modal interactivo con Appointment Schedule oficial de Google Workspace */}
      {calendarModalDocente && (
        <AppointmentScheduleModal
          docente={calendarModalDocente}
          onClose={() => setCalendarModalDocente(null)}
        />
      )}
    </div>
  );
}
