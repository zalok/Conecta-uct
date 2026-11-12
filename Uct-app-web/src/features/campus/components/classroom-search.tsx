"use client";

import { MdSearch, MdClose } from 'react-icons/md';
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
        <MdSearch className="absolute left-3.5 size-5 text-uct-text-muted pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Buscar sala, código o edificio (ej: CJP10_125, Waldo Marchant)..."
          className="w-full h-12 pl-10 pr-10 rounded-xl bg-uct-card border border-uct-border text-uct-base-text placeholder:text-uct-text-muted text-sm font-sans focus:outline-none focus:ring-2 focus:ring-uct-primary focus:border-transparent transition-all shadow-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-3 p-1 rounded-lg text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/5 transition-colors"
            aria-label="Limpiar búsqueda"
          >
            <MdClose className="size-4" />
          </button>
        )}
      </div>

      {/* Chips de filtro por edificio */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <button
          type="button"
          onClick={() => onSelectEdificio(null)}
          className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all ${
            selectedEdificioId === null
              ? 'bg-uct-primary text-white shadow-xs'
              : 'bg-uct-card text-uct-text-secondary border border-uct-border hover:bg-uct-primary/5'
          }`}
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
              className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-uct-primary text-white shadow-xs'
                  : 'bg-uct-card text-uct-text-secondary border border-uct-border hover:bg-uct-primary/5'
              }`}
            >
              {edificio.codigoCorto} · {edificio.nombre.split('(')[0].replace('Edificio', '').trim()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
