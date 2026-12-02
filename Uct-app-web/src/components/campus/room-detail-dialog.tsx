"use client";

import Link from 'next/link';
import { MdMap, MdMeetingRoom } from 'react-icons/md';
import { SheetDialog } from '@/components/ui/sheet-dialog';
import {
  getCampusMapActionLabel,
  type ResolvedRoomLocation,
} from '@/lib/campus-room';
import { RoomLocationCard } from './room-location-card';

interface RoomDetailDialogProps {
  location: ResolvedRoomLocation | null;
  onClose: () => void;
  onLocateBuilding?: (buildingId: string) => void;
}

const primaryActionClassName =
  'w-full min-h-11 rounded-xl bg-uct-primary px-4 text-sm font-semibold text-white hover:bg-uct-primary-hover active:scale-98 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-all motion-reduce:transition-none inline-flex items-center justify-center gap-2 shadow-xs';

export function RoomDetailDialog({
  location,
  onClose,
  onLocateBuilding,
}: RoomDetailDialogProps) {
  const edificioId = location?.edificio?.id ?? null;
  const actionLabel = location ? getCampusMapActionLabel(location) : '';

  const footer = location ? (
    onLocateBuilding && edificioId ? (
      <button
        type="button"
        onClick={() => {
          onLocateBuilding(edificioId);
          onClose();
        }}
        className={primaryActionClassName}
      >
        <MdMap aria-hidden="true" className="size-4 shrink-0" />
        <span>{actionLabel}</span>
      </button>
    ) : (
      <Link
        href={location.campusHref}
        onClick={onClose}
        className={primaryActionClassName}
      >
        <MdMap aria-hidden="true" className="size-4 shrink-0" />
        <span>{actionLabel}</span>
      </Link>
    )
  ) : undefined;

  return (
    <SheetDialog
      open={Boolean(location)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      leading={
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text">
          <MdMeetingRoom aria-hidden="true" className="size-6 text-uct-primary-text" />
        </span>
      }
      title={location?.displayCode ?? ''}
      description={
        location
          ? (location.displayName ?? location.campusLabel ?? undefined)
          : undefined
      }
      closeLabel={
        location
          ? `Cerrar detalle de sala ${location.displayCode}`
          : 'Cerrar detalle de sala'
      }
      footer={footer}
    >
      {location && <RoomLocationCard location={location} />}
    </SheetDialog>
  );
}
