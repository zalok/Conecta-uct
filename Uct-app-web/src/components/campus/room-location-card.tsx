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
                className="size-4 shrink-0 text-uct-primary"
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
            <p className="pl-5.5 text-xs text-uct-text-secondary">
              {location.displayName}
            </p>
          )}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-uct-border bg-uct-bg p-3 space-y-1">
          <dt className="text-xs font-medium text-uct-text-secondary">
            Edificio
          </dt>
          <dd className="font-heading text-sm font-bold leading-snug text-uct-base-text">
            {location.buildingName ?? 'Por confirmar'}
          </dd>
          {location.campusLabel && (
            <dd className="flex items-center gap-1 text-xs font-medium text-uct-text-secondary">
              <MdPlace
                aria-hidden="true"
                className="size-3.5 shrink-0 text-uct-primary"
              />
              <span className="truncate">{location.campusLabel}</span>
            </dd>
          )}
        </div>

        <div className="rounded-xl border border-uct-border bg-uct-bg p-3 space-y-1">
          <dt className="text-xs font-medium text-uct-text-secondary">
            Piso
          </dt>
          <dd className="flex items-center gap-1 font-heading text-sm font-bold text-uct-base-text tabular-nums">
            <MdLayers
              aria-hidden="true"
              className="size-4 shrink-0 text-uct-primary"
            />
            <span>{location.floorLabel ?? 'Por confirmar'}</span>
          </dd>
          {location.roomType && (
            <dd className="truncate text-xs text-uct-text-secondary">
              {location.roomType}
            </dd>
          )}
        </div>
      </dl>

      {location.accessNote && (
        <div className="rounded-xl border border-uct-primary/20 bg-uct-primary-light/60 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-uct-navy dark:text-uct-base-text">
            <MdDirectionsWalk aria-hidden="true" className="size-4 shrink-0 text-uct-primary" />
            <span>Acceso</span>
          </div>
          <p className="text-xs leading-relaxed text-uct-base-text">
            {location.accessNote}
          </p>
        </div>
      )}
    </div>
  );
}
