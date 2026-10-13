"use client";

import { useState } from 'react';
import {
  MdInfoOutline,
  MdLayers,
  MdFullscreen,
  MdFullscreenExit,
  MdZoomIn,
  MdZoomOut,
  MdRestartAlt,
} from 'react-icons/md';
import { planosEsquematicos } from '@/mocks/campus.mock';
import type { SalaEnriquecida } from '../hooks/use-campus-search';

interface FloorPlanViewerProps {
  sala: SalaEnriquecida;
}

export function FloorPlanViewer({ sala }: FloorPlanViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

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

  const renderSvgPlan = (interactive = false) => (
    <svg
      viewBox={`0 0 ${plano.ancho} ${plano.alto}`}
      className={`rounded-lg border border-uct-border bg-white dark:bg-slate-900 shadow-inner transition-transform duration-200 ${
        interactive ? 'mx-auto' : 'w-full h-auto'
      }`}
      style={interactive ? { transform: `scale(${zoomLevel})`, transformOrigin: 'center center' } : undefined}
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
  );

  return (
    <>
      <div className="rounded-xl border border-uct-border bg-uct-card overflow-hidden">
        {/* Cabecera de la tarjeta de plano */}
        <div className="p-3 bg-uct-bg border-b border-uct-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-uct-text-secondary font-medium">
            <MdLayers className="size-4 text-uct-primary" />
            <span>{sala.edificio.nombre.split('(')[0].trim()} · {sala.piso.nivel}</span>
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="flex items-center gap-1 text-uct-primary font-bold hover:underline px-2 py-1 rounded-md hover:bg-uct-primary/5 transition-colors"
            title="Ver plano en pantalla completa"
          >
            <MdFullscreen className="size-4" />
            <span>Pantalla completa</span>
          </button>
        </div>

        {/* Visor SVG estándar */}
        <div className="p-3 bg-uct-bg/50">
          {renderSvgPlan(false)}
        </div>

        {/* Pie de tarjeta con leyenda */}
        <div className="p-2.5 bg-uct-card border-t border-uct-border flex items-center justify-between text-xs text-uct-text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-uct-accent inline-block border border-uct-navy/20" />
            Sala destacada ({sala.codigo})
          </span>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="text-uct-primary font-semibold hover:underline"
          >
            Ampliar plano ↗
          </button>
        </div>
      </div>

      {/* Modal Pantalla Completa Superpuesto (z-fullscreen) */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-fullscreen bg-black/85 backdrop-blur-md flex flex-col animate-in fade-in duration-200"
        >
          {/* Header Pantalla Completa */}
          <div className="p-4 bg-uct-card/95 border-b border-uct-border flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                Plano de Planta · Pantalla Completa
              </span>
              <h3 className="font-heading font-bold text-base text-uct-base-text">
                {sala.codigo} · {sala.edificio.nombre.split('(')[0].trim()} ({sala.piso.nivel})
              </h3>
            </div>

            {/* Controles de Zoom y Cerrar */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-uct-bg rounded-lg border border-uct-border p-0.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                  className="p-1.5 rounded-md text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
                  aria-label="Alejar mapa"
                >
                  <MdZoomOut className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(1)}
                  className="p-1.5 rounded-md text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
                  aria-label="Restablecer zoom"
                  title="Restablecer"
                >
                  <MdRestartAlt className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
                  className="p-1.5 rounded-md text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
                  aria-label="Acercar mapa"
                >
                  <MdZoomIn className="size-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setZoomLevel(1);
                }}
                className="h-9 px-3 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1.5 shadow-sm"
              >
                <MdFullscreenExit className="size-4" />
                <span>Cerrar</span>
              </button>
            </div>
          </div>

          {/* Área del plano con scroll y zoom */}
          <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center">
            <div className="w-full max-w-4xl">
              {renderSvgPlan(true)}
            </div>
          </div>

          {/* Footer Pantalla Completa */}
          <div className="p-3 bg-uct-card/95 border-t border-uct-border flex items-center justify-between text-xs text-uct-text-muted">
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-uct-accent inline-block border border-uct-navy/20" />
              Destino: <strong className="text-uct-base-text">{sala.codigo} - {sala.nombre}</strong>
            </span>
            <span>Zoom actual: {Math.round(zoomLevel * 100)}%</span>
          </div>
        </div>
      )}
    </>
  );
}
