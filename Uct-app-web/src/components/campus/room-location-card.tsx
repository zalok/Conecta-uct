"use client";

import {
  MdDirectionsWalk,
  MdLayers,
  MdMeetingRoom,
  MdPlace,
} from 'react-icons/md';
import type { ResolvedRoomLocation } from '@/lib/campus-room';

interface RoomLocationCardProps {
  location: ResolvedRoomLocation;
  showRoomHeader?: boolean;
}

const rowClass = 'relative py-3 first:pt-0 last:pb-0 pl-7 space-y-0.5';
const rowIconClass = 'pointer-events-none absolute -left-7 top-0.5 size-4 shrink-0 text-uct-primary-text';

/**
 * Detalle plano de ubicación de una sala (edificio, piso/tipo y acceso) para modales y sheets.
 */
export function RoomLocationCard({
  location,
  showRoomHeader = false,
}: RoomLocationCardProps) {
  return (
    <div className="space-y-3">
      {showRoomHeader && (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-uct-base-text tabular-nums">
              <MdMeetingRoom
                aria-hidden="true"
                className="size-4 shrink-0 text-uct-primary-text"
              />
              <span>Sala {location.displayCode}</span>
            </span>
            {location.buildingShortCode && (
              <span className="rounded-full bg-uct-primary-light px-2 py-0.5 text-xs font-bold text-uct-navy dark:text-uct-base-text tabular-nums">
                {location.buildingShortCode}
              </span>
            )}
          </div>
          {location.displayName && (
            <p className="pl-5.5 text-xs text-uct-text-secondary wrap-anywhere">
              {location.displayName}
            </p>
          )}
        </div>
      )}

      <dl className="divide-y divide-uct-border">
        <div className={rowClass}>
          <dt className="relative text-xs font-medium text-uct-text-secondary">
            <MdPlace aria-hidden="true" className={rowIconClass} />
            Edificio
          </dt>
          <dd className="font-heading text-sm font-bold leading-snug text-uct-base-text wrap-anywhere">
            {location.buildingName ?? 'Por confirmar'}
          </dd>
          {location.campusLabel && (
            <dd className="text-xs text-uct-text-secondary">
              {location.campusLabel}
            </dd>
          )}
        </div>

        <div className={rowClass}>
          <dt className="relative text-xs font-medium text-uct-text-secondary">
            <MdLayers aria-hidden="true" className={rowIconClass} />
            {location.roomType ? 'Piso y tipo' : 'Piso'}
          </dt>
          <dd className="font-heading text-sm font-bold leading-snug text-uct-base-text tabular-nums">
            {location.floorLabel ?? 'Por confirmar'}
          </dd>
          {location.roomType && (
            <dd className="text-xs text-uct-text-secondary wrap-anywhere">
              {location.roomType}
            </dd>
          )}
        </div>

        {location.accessNote && (
          <div className={rowClass}>
            <dt className="relative text-xs font-medium text-uct-text-secondary">
              <MdDirectionsWalk aria-hidden="true" className={rowIconClass} />
              Acceso
            </dt>
            <dd className="text-sm leading-relaxed text-uct-base-text">
              {location.accessNote}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
