"use client";

import { MdLocationOn, MdPlace } from 'react-icons/md';
import type { Edificio } from '@/types/campus';

interface BuildingCardProps {
  edificio: Edificio;
  onFilterByBuilding: (edificioId: string) => void;
}

export function BuildingCard({ edificio, onFilterByBuilding }: BuildingCardProps) {
  return (
    <div className="p-4 rounded-xl bg-uct-card border border-uct-border shadow-xs hover:border-uct-primary/30 transition-all flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs px-2 py-0.5 rounded-md bg-uct-primary/10 text-uct-primary font-bold">
            {edificio.codigoCorto}
          </span>
          <span className="text-xs text-uct-text-muted flex items-center gap-1">
            <MdPlace className="size-3 text-uct-primary" />
            {edificio.sector}
          </span>
        </div>
        <h4 className="font-heading font-bold text-sm text-uct-base-text mt-2">
          {edificio.nombre}
        </h4>
        <p className="text-xs text-uct-text-muted mt-1 leading-relaxed line-clamp-2">
          {edificio.descripcion}
        </p>
      </div>

      <div className="pt-2 border-t border-uct-border flex items-center justify-between">
        <span className="text-xs text-uct-text-muted tabular-nums">
          {edificio.coordenadas.lat.toFixed(4)}, {edificio.coordenadas.lng.toFixed(4)}
        </span>
        <button
          type="button"
          onClick={() => onFilterByBuilding(edificio.id)}
          className="text-xs font-semibold text-uct-primary hover:underline flex items-center gap-1"
        >
          <MdLocationOn className="size-3.5" />
          Ver salas
        </button>
      </div>
    </div>
  );
}
