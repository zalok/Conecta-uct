"use client";

import dynamic from 'next/dynamic';
import type { Edificio } from '@/types/campus';

const CampusLeafletMap = dynamic(
  () => import('./campus-leaflet-map'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 rounded-2xl border border-uct-border bg-uct-card flex flex-col items-center justify-center gap-2 text-uct-text-muted">
        <div className="size-8 rounded-full border-2 border-uct-primary border-t-transparent animate-spin" />
        <span className="text-xs font-medium">Cargando mapa interactivo de Campus Norte...</span>
      </div>
    ),
  }
);

interface CampusMapWrapperProps {
  initialBuildingId?: string | null;
  onSelectBuildingForRooms?: (buildingId: string) => void;
  className?: string;
  buildings?: Edificio[];
}

export function CampusMapWrapper({
  initialBuildingId,
  onSelectBuildingForRooms,
  className,
  buildings,
}: CampusMapWrapperProps) {
  return (
    <CampusLeafletMap
      initialBuildingId={initialBuildingId}
      onSelectBuildingForRooms={onSelectBuildingForRooms}
      className={className}
      buildings={buildings}
    />
  );
}
