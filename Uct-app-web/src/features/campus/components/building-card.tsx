"use client";

import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePrefersReducedMotion } from '@/components/theme-provider';
import {
  MdChevronRight,
  MdClose,
  MdDomain,
  MdExpandMore,
  MdMeetingRoom,
  MdPlace,
} from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { Edificio } from '@/types/campus';
import { getBuildingPhotos } from '../building-photos';
import { BuildingPhotoCarousel } from './building-photo-carousel';

function formatRoomsLabel(count: number): string {
  return `${count} ${count === 1 ? 'sala' : 'salas'}`;
}

function hasInformativeDescription(edificio: Edificio): boolean {
  const desc = edificio.descripcion.trim().toLowerCase();
  if (!desc) return false;
  const sector = edificio.sector.trim().toLowerCase();
  return desc !== `edificio en ${sector}` && desc !== `edificio en campus ${sector}`;
}

interface BuildingDetailCardProps {
  edificio: Edificio;
  roomCount: number;
  onClose: () => void;
  onViewRooms: (edificioId: string) => void;
  showViewRooms?: boolean;
  className?: string;
}

export function BuildingDetailCard({
  edificio,
  roomCount,
  onClose,
  onViewRooms,
  showViewRooms = true,
  className,
}: BuildingDetailCardProps) {
  const showDescription = hasInformativeDescription(edificio);
  const photos = getBuildingPhotos(edificio.id);

  return (
    <section
      aria-label={`Detalle de ${edificio.nombre}`}
      className={cn(
        'rounded-xl bg-uct-card border border-uct-primary/40 ring-1 ring-uct-primary/15 shadow-sm p-4 space-y-3',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-uct-primary-light text-uct-navy dark:text-uct-base-text text-xs font-bold tabular-nums">
              {edificio.id}
            </span>
            <span className="text-xs font-medium text-uct-text-secondary flex items-center gap-1">
              <MdPlace className="size-3.5 text-uct-primary-text shrink-0" aria-hidden="true" />
              <span>{edificio.sector}</span>
            </span>
          </div>
          <h2 className="font-heading font-bold text-base text-uct-base-text leading-snug">
            {edificio.nombre}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="size-11 -mr-2 -mt-2 shrink-0 rounded-xl flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors"
          aria-label={`Cerrar detalle de ${edificio.nombre}`}
        >
          <MdClose className="size-5" aria-hidden="true" />
        </button>
      </div>

      {photos?.length ? (
        <BuildingPhotoCarousel key={edificio.id} buildingName={edificio.nombre} photos={photos} />
      ) : null}

      {showDescription && (
        <p className="text-sm text-uct-text-secondary leading-relaxed">
          {edificio.descripcion}
        </p>
      )}

      <div className="pt-3 border-t border-uct-border flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-uct-text-secondary tabular-nums flex items-center gap-1.5">
          <MdMeetingRoom className="size-4 text-uct-primary-text shrink-0" aria-hidden="true" />
          <span>{roomCount > 0 ? formatRoomsLabel(roomCount) : 'Sin salas registradas'}</span>
        </span>

        {showViewRooms && (
          <button
            type="button"
            onClick={() => onViewRooms(edificio.id)}
            className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-98 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MdMeetingRoom className="size-4" aria-hidden="true" />
            <span>Ver salas</span>
          </button>
        )}
      </div>
    </section>
  );
}

interface BuildingDirectoryProps {
  edificios: Edificio[];
  selectedBuildingId: string | null;
  roomCountByBuilding: Record<string, number>;
  isOpen: boolean;
  onToggleOpen: () => void;
  onSelectBuilding: (edificioId: string) => void;
}

export function BuildingDirectory({
  edificios,
  selectedBuildingId,
  roomCountByBuilding,
  isOpen,
  onToggleOpen,
  onSelectBuilding,
}: BuildingDirectoryProps) {
  const panelId = useId();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="rounded-xl bg-uct-card border border-uct-border shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={onToggleOpen}
        data-tour="directory"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        className="w-full min-h-12 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <MdDomain className="size-5 text-uct-primary-text shrink-0" aria-hidden="true" />
          <span className="font-heading font-semibold text-sm text-uct-base-text">
            Edificios
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-uct-primary-light text-uct-navy dark:text-uct-base-text text-xs font-bold tabular-nums">
            {edificios.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-xs font-medium text-uct-text-secondary">
          <span>{isOpen ? 'Ocultar' : 'Ver lista'}</span>
          <MdExpandMore
            className={cn(
              'size-5 transition-transform duration-200 motion-reduce:transition-none',
              isOpen && 'rotate-180'
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="buildings-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            className="overflow-hidden"
          >
            <ul
              id={panelId}
              className="divide-y divide-uct-border border-t border-uct-border max-h-80 overflow-y-auto"
            >
              {edificios.map((edificio) => {
                const isSelected = selectedBuildingId === edificio.id;
                const count = roomCountByBuilding[edificio.id] ?? 0;

                return (
                  <li key={edificio.id}>
                    <button
                      type="button"
                      onClick={() => onSelectBuilding(edificio.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'w-full min-h-12 px-4 py-2.5 flex items-center gap-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary cursor-pointer',
                        isSelected ? 'bg-uct-primary/10' : 'hover:bg-uct-primary/5'
                      )}
                    >
                      <span
                        className={cn(
                          'min-w-10 px-2 h-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums',
                          isSelected
                            ? 'bg-uct-primary text-white'
                            : 'bg-uct-primary-light text-uct-navy dark:text-uct-base-text'
                        )}
                      >
                        {edificio.id}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-uct-base-text truncate">
                          {edificio.nombre}
                        </p>
                        <p className="text-xs text-uct-text-secondary truncate tabular-nums">
                          {edificio.sector} · {formatRoomsLabel(count)}
                        </p>
                      </div>

                      <MdChevronRight
                        className="size-5 shrink-0 text-uct-text-secondary"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
