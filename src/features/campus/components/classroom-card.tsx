"use client";

import { MdMeetingRoom, MdLayers, MdMap, MdChevronRight } from 'react-icons/md';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface ClassroomCardProps {
  sala: SalaEnriquecida;
  onSelect: (sala: SalaEnriquecida) => void;
}

export function ClassroomCard({ sala, onSelect }: ClassroomCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(sala)}
      className="w-full text-left p-4 rounded-xl bg-uct-card border border-uct-border hover:border-uct-primary/40 hover:shadow-md transition-all group flex items-start gap-3.5"
    >
      {/* Icono de sala / Recinto */}
      <div className="size-11 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0 group-hover:bg-uct-primary group-hover:text-white transition-colors">
        <MdMeetingRoom className="size-5" />
      </div>

      {/* Información principal */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-heading font-bold text-base text-uct-base-text tracking-tight">
            {sala.codigo}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-md bg-uct-primary/10 text-uct-primary font-medium">
            {sala.edificio.codigoCorto}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-md bg-uct-border/40 text-uct-text-secondary font-medium flex items-center gap-1">
            <MdLayers className="size-3" />
            {sala.piso.nivel}
          </span>
        </div>

        <p className="text-sm font-medium text-uct-base-text mt-1 truncate">
          {sala.nombre}
        </p>

        <p className="text-xs text-uct-text-muted mt-0.5 truncate">
          {sala.edificio.nombre}
        </p>

        {/* Badge de plano o referencia */}
        <div className="mt-2.5 flex items-center gap-2">
          {sala.tienePlano ? (
            <span className="inline-flex items-center gap-1 text-xs text-uct-primary font-medium bg-uct-primary/5 px-2 py-0.5 rounded-md">
              <MdMap className="size-3.5" />
              Plano disponible
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-uct-text-muted bg-uct-border/30 px-2 py-0.5 rounded-md">
              Solo referencia textual
            </span>
          )}
        </div>
      </div>

      <div className="self-center text-uct-text-muted group-hover:text-uct-primary transition-colors">
        <MdChevronRight className="size-5" />
      </div>
    </button>
  );
}
