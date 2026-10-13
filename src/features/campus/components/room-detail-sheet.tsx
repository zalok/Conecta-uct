"use client";

import { MdClose, MdMeetingRoom, MdLayers, MdDirectionsWalk } from 'react-icons/md';
import { FloorPlanViewer } from './floor-plan-viewer';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface RoomDetailSheetProps {
  sala: SalaEnriquecida | null;
  onClose: () => void;
}

export function RoomDetailSheet({ sala, onClose }: RoomDetailSheetProps) {
  if (!sala) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-modal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-uct-card rounded-t-2xl sm:rounded-2xl border border-uct-border shadow-xl max-h-9/10 overflow-y-auto flex flex-col">
        {/* Cabecera del modal */}
        <div className="sticky top-0 z-10 bg-uct-card/95 backdrop-blur-md px-5 py-4 border-b border-uct-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-lg bg-uct-primary/10 text-uct-primary flex items-center justify-center">
              <MdMeetingRoom className="size-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-uct-primary uppercase tracking-wider block">
                Ficha de Recinto
              </span>
              <h3 className="font-heading font-bold text-lg text-uct-base-text leading-tight">
                {sala.codigo} · {sala.nombre}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/5 transition-colors"
            aria-label="Cerrar detalle de sala"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-5 space-y-4 flex-1">
          {/* Fila de metadatos de ubicación */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-uct-bg border border-uct-border">
              <span className="text-uct-text-muted block">Edificio</span>
              <span className="font-semibold text-uct-base-text text-sm mt-0.5 block truncate">
                {sala.edificio.nombre.split('(')[0].trim()}
              </span>
              <span className="text-uct-primary font-medium text-xs mt-0.5 block">
                {sala.edificio.sector}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-uct-bg border border-uct-border">
              <span className="text-uct-text-muted block">Nivel y Capacidad</span>
              <span className="font-semibold text-uct-base-text text-sm mt-0.5 flex items-center gap-1">
                <MdLayers className="size-4 text-uct-primary" />
                {sala.piso.nivel}
              </span>
              <span className="text-uct-text-muted text-xs mt-0.5 block">
                {sala.capacidad ? `${sala.capacidad} estudiantes` : 'Capacidad general'}
              </span>
            </div>
          </div>

          {/* Referencia física de acceso (Requisito clave Anexo C) */}
          <div className="p-3.5 rounded-xl bg-uct-primary/5 border border-uct-primary/15">
            <div className="flex items-center gap-1.5 text-xs font-bold text-uct-primary uppercase tracking-wider mb-1">
              <MdDirectionsWalk className="size-4" />
              Referencia de Acceso Físico
            </div>
            <p className="text-xs text-uct-base-text leading-relaxed">
              {sala.referenciaAcceso ?? 'Acceso habitual por el pasillo principal del edificio.'}
            </p>
          </div>

          {/* Visor de plano de planta o aviso */}
          <div>
            <span className="text-xs font-bold text-uct-text-secondary uppercase tracking-wider block mb-2">
              Ubicación en Plano de Planta
            </span>
            <FloorPlanViewer sala={sala} />
          </div>
        </div>

        {/* Footer con botón de retorno conservando búsqueda (C4 Anexo C) */}
        <div className="sticky bottom-0 bg-uct-card border-t border-uct-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-uct-primary text-white font-medium text-sm hover:opacity-90 active:scale-98 transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            ← Volver a la búsqueda
          </button>
        </div>
      </div>
    </div>
  );
}
