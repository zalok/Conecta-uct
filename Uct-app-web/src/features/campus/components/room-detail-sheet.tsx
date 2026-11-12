"use client";

import { MdClose, MdMeetingRoom, MdLayers, MdDirectionsWalk, MdPlace } from 'react-icons/md';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface RoomDetailSheetProps {
  sala: SalaEnriquecida | null;
  onClose: () => void;
  onLocateBuilding?: (buildingId: string) => void;
}

export function RoomDetailSheet({ sala, onClose, onLocateBuilding }: RoomDetailSheetProps) {
  if (!sala) return null;

  const handleLocate = () => {
    if (onLocateBuilding) {
      onLocateBuilding(sala.edificio.id);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-modal flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md bg-uct-card rounded-t-3xl sm:rounded-2xl border border-uct-border shadow-2xl overflow-hidden flex flex-col">
        {/* Cabecera limpia y jerárquica */}
        <div className="px-5 pt-5 pb-4 border-b border-uct-border flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0">
              <MdMeetingRoom className="size-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                Ficha de Recinto
              </span>
              <h3 className="font-heading font-extrabold text-xl text-uct-base-text leading-tight tracking-tight">
                {sala.codigo}
              </h3>
              <p className="text-xs font-medium text-uct-text-secondary mt-0.5">
                {sala.nombre}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
            aria-label="Cerrar ficha"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Contenido sin ruido visual */}
        <div className="p-5 space-y-4">
          {/* Ubicación Institucional: Edificio y Piso */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-uct-bg border border-uct-border">
              <span className="text-uct-text-muted block text-xs">Edificio</span>
              <span className="font-bold text-uct-base-text text-sm mt-0.5 block truncate">
                {sala.edificio.nombre.split('(')[0].trim()}
              </span>
              <span className="text-uct-primary font-semibold text-xs mt-0.5 block">
                {sala.edificio.sector}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-uct-bg border border-uct-border">
              <span className="text-uct-text-muted block text-xs">Ubicación Interior</span>
              <span className="font-bold text-uct-base-text text-sm mt-0.5 flex items-center gap-1">
                <MdLayers className="size-4 text-uct-primary" />
                {sala.piso.nivel}
              </span>
              <span className="text-uct-text-muted text-xs mt-0.5 block">
                {sala.tipo ? sala.tipo : sala.capacidad ? `${sala.capacidad} asientos` : 'Aula general'}
              </span>
            </div>
          </div>

          {/* Referencia física de acceso */}
          <div className="p-3.5 rounded-xl bg-uct-primary/5 border border-uct-primary/15 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-uct-primary uppercase tracking-wider">
              <MdDirectionsWalk className="size-4" />
              <span>¿Cómo llegar a la sala?</span>
            </div>
            <p className="text-xs text-uct-base-text leading-relaxed">
              {sala.referenciaAcceso ?? 'Ingreso habitual por el acceso principal del edificio.'}
            </p>
          </div>
        </div>

        {/* Botón único y prominente: Ver edificio en el mapa */}
        <div className="p-4 bg-uct-bg border-t border-uct-border space-y-2">
          <button
            type="button"
            onClick={handleLocate}
            className="w-full h-12 rounded-xl bg-uct-primary text-white font-bold text-sm hover:opacity-90 active:scale-98 transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <MdPlace className="size-5 text-uct-accent" />
            <span>Ver {sala.edificio.codigoCorto} en el mapa del campus</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full h-9 rounded-lg text-xs font-medium text-uct-text-muted hover:text-uct-base-text transition-colors text-center"
          >
            Cerrar ficha
          </button>
        </div>
      </div>
    </div>
  );
}
