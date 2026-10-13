"use client";

import { MdInfoOutline, MdLayers } from 'react-icons/md';
import { planosEsquematicos } from '@/mocks/campus.mock';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface FloorPlanViewerProps {
  sala: SalaEnriquecida;
}

export function FloorPlanViewer({ sala }: FloorPlanViewerProps) {
  const plano = sala.piso.planoId ? planosEsquematicos[sala.piso.planoId] : null;

  // Caso Anexo C3: No existe plano disponible
  if (!sala.tienePlano || !plano) {
    return (
      <div className="p-5 rounded-xl bg-uct-card border border-uct-border flex flex-col items-center text-center gap-3">
        <div className="size-12 rounded-full bg-uct-border/40 text-uct-text-muted flex items-center justify-center">
          <MdInfoOutline className="size-6" />
        </div>
        <div>
          <h4 className="font-heading font-semibold text-sm text-uct-base-text">
            Plano de planta no disponible
          </h4>
          <p className="text-xs text-uct-text-muted mt-1 max-w-xs leading-relaxed">
            Este recinto no cuenta con plano esquemático digitalizado en el catálogo institucional. Sigue la referencia física descrita en la ficha.
          </p>
        </div>
        <div className="text-xs text-uct-primary font-medium bg-uct-primary/10 px-3 py-1 rounded-full flex items-center gap-1.5">
          <MdLayers className="size-3.5" />
          {sala.edificio.codigoCorto} · {sala.piso.nivel}
        </div>
      </div>
    );
  }

  // Caso Anexo C3: Plano disponible con sala destacada
  return (
    <div className="rounded-xl border border-uct-border bg-uct-card overflow-hidden">
      <div className="p-3 bg-uct-bg border-b border-uct-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-uct-text-secondary font-medium">
          <MdLayers className="size-4 text-uct-primary" />
          <span>{sala.edificio.nombre.split('(')[0].trim()} · {sala.piso.nivel}</span>
        </div>
        <span className="text-uct-primary font-semibold">
          Plano digital interactivo
        </span>
      </div>

      <div className="p-3 bg-uct-bg/50">
        <svg
          viewBox={`0 0 ${plano.ancho} ${plano.alto}`}
          className="w-full h-auto rounded-lg border border-uct-border bg-white dark:bg-slate-900 shadow-inner"
        >
          {/* Fondo de pasillo general */}
          <rect
            x="40"
            y="280"
            width={plano.ancho - 80}
            height="80"
            fill="currentColor"
            className="text-slate-100 dark:text-slate-800"
            rx="6"
          />
          <text
            x={plano.ancho / 2}
            y="325"
            textAnchor="middle"
            fontSize="14"
            fill="currentColor"
            className="text-slate-400 dark:text-slate-500 font-sans select-none"
          >
            ← Pasillo Central y Escaleras →
          </text>

          {/* Renderizado de recintos */}
          {plano.elementos.map((el) => {
            const isTarget = el.salaId === sala.id || el.label.includes(sala.codigo);

            return (
              <g key={el.salaId}>
                <rect
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  rx="10"
                  stroke={isTarget ? '#FEC601' : '#CBD5E1'}
                  strokeWidth={isTarget ? '4' : '1.5'}
                  fill={isTarget ? '#FEC601' : '#F8FAFC'}
                  fillOpacity={isTarget ? '0.22' : '1'}
                  className={isTarget ? 'transition-all' : 'dark:fill-slate-800 dark:stroke-slate-700'}
                />

                {/* Pin indicador si es la sala destacada */}
                {isTarget && (
                  <circle
                    cx={el.x + el.width / 2}
                    cy={el.y + 35}
                    r="8"
                    fill="#01568E"
                    className="animate-pulse"
                  />
                )}

                {/* Texto de sala */}
                <text
                  x={el.x + el.width / 2}
                  y={el.y + el.height / 2 + (isTarget ? 10 : 0)}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight={isTarget ? 'bold' : '500'}
                  fill={isTarget ? '#01568E' : '#334155'}
                  className={isTarget ? 'dark:fill-amber-400 font-sans' : 'dark:fill-slate-300 font-sans'}
                >
                  {el.label}
                </text>

                {isTarget && (
                  <text
                    x={el.x + el.width / 2}
                    y={el.y + el.height / 2 + 30}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="bold"
                    fill="#01568E"
                    className="dark:fill-amber-400 uppercase tracking-wider"
                  >
                    Tu destino aquí
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="p-2.5 bg-uct-card border-t border-uct-border flex items-center justify-between text-xs text-uct-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-uct-accent inline-block border border-uct-navy/20" />
          Sala seleccionada
        </span>
        <span>Aulas magnas y laboratorios UCT</span>
      </div>
    </div>
  );
}
