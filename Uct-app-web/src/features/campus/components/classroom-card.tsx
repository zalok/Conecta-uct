"use client";

import { MdPlace, MdLayers, MdChevronRight } from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface ClassroomCardProps {
  sala: SalaEnriquecida;
  isSelected?: boolean;
  onSelect: (sala: SalaEnriquecida) => void;
}

/**
 * Tarjeta resumida de sala en el buscador de Campus con jerarquía aireada M3 y contraste WCAG AA.
 */
export function ClassroomCard({ sala, isSelected = false, onSelect }: ClassroomCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(sala)}
      aria-current={isSelected ? 'true' : undefined}
      className={cn(
        'w-full min-h-11 text-left p-4 rounded-2xl border hover:border-uct-primary/40 hover:bg-uct-primary-light/25 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors motion-reduce:transition-none group flex items-center justify-between gap-3 cursor-pointer',
        isSelected
          ? 'border-uct-primary bg-uct-primary-light/30 ring-1 ring-uct-primary/25'
          : 'bg-uct-card border-uct-border'
      )}
    >
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading font-bold text-base text-uct-base-text tracking-tight tabular-nums">
            {sala.codigo}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-uct-primary-light text-uct-navy dark:text-uct-base-text text-xs font-bold tabular-nums shrink-0">
            {sala.edificio.id}
          </span>
        </div>

        <p className="text-sm font-medium text-uct-base-text leading-snug line-clamp-2">
          {sala.nombre}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-uct-text-secondary">
          <span className="inline-flex items-center gap-1 min-w-0">
            <MdPlace aria-hidden="true" className="size-3.5 shrink-0 text-uct-primary-text" />
            <span className="truncate">{sala.edificio.nombre}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
            <MdLayers aria-hidden="true" className="size-3.5 shrink-0 text-uct-primary-text" />
            <span>{sala.piso.nivel}</span>
          </span>
        </div>
      </div>

      <MdChevronRight
        aria-hidden="true"
        className={cn(
          'size-5 shrink-0 transition-colors motion-reduce:transition-none',
          isSelected ? 'text-uct-primary-text' : 'text-uct-text-secondary group-hover:text-uct-primary-text'
        )}
      />
    </button>
  );
}
