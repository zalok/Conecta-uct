"use client";

import { MdSearch, MdClose } from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { Edificio } from '@/types/campus';

interface ClassroomSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
  edificios: Edificio[];
  selectedEdificioId: string | null;
  onSelectEdificio: (id: string | null) => void;
}

export function ClassroomSearch({
  query,
  onQueryChange,
  edificios,
  selectedEdificioId,
  onSelectEdificio,
}: ClassroomSearchProps) {
  return (
    <div className="space-y-3">
      {/* Input de búsqueda principal */}
      <div className="relative flex items-center">
        <MdSearch
          className="absolute left-3.5 size-5 text-uct-text-secondary pointer-events-none"
          aria-hidden="true"
        />
        <input
          data-tour="campus-input"
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Buscar sala, código o edificio"
          placeholder="Buscar sala, código o edificio (ej: CJP10_125, Waldo Marchant)..."
          className="w-full h-12 pl-10 pr-12 rounded-xl bg-uct-card border border-uct-control-border text-uct-base-text placeholder:text-uct-text-secondary text-sm font-sans focus:outline-none focus:ring-2 focus:ring-uct-primary focus:border-transparent transition-all shadow-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-0.5 size-11 rounded-xl flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors"
            aria-label="Limpiar búsqueda"
          >
            <MdClose className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Chips de filtro por edificio */}
      <div
        role="group"
        aria-label="Filtrar salas por edificio"
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs"
      >
        <button
          type="button"
          onClick={() => onSelectEdificio(null)}
          aria-pressed={selectedEdificioId === null}
          className={cn(
            'min-h-11 px-3.5 rounded-full font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
            selectedEdificioId === null
              ? 'bg-uct-primary text-white shadow-xs'
              : 'bg-uct-card text-uct-base-text border border-uct-border hover:bg-uct-primary/5'
          )}
        >
          Todos los edificios
        </button>
        {edificios.map((edificio) => {
          const isSelected = selectedEdificioId === edificio.id;
          return (
            <button
              key={edificio.id}
              type="button"
              onClick={() => onSelectEdificio(isSelected ? null : edificio.id)}
              aria-pressed={isSelected}
              className={cn(
                'min-h-11 px-3.5 rounded-full font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
                isSelected
                  ? 'bg-uct-primary text-white shadow-xs'
                  : 'bg-uct-card text-uct-base-text border border-uct-border hover:bg-uct-primary/5'
              )}
            >
              {edificio.id} · {edificio.nombre.split('(')[0].replace('Edificio', '').trim()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
