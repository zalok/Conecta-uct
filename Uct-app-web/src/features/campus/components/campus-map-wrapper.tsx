"use client";

import dynamic from 'next/dynamic';
import type { Edificio } from '@/types/campus';

const CampusLeafletMap = dynamic(
  () => import('./campus-leaflet-map'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 sm:h-96 lg:h-full rounded-2xl lg:rounded-none border border-uct-border lg:border-0 bg-uct-primary-light/60 animate-pulse flex items-center justify-center">
        <span role="status" className="text-xs font-medium text-uct-text-secondary">
          Cargando mapa del campus…
        </span>
      </div>
    ),
  }
);

interface CampusMapWrapperProps {
  selectedBuildingId?: string | null;
  onSelectBuilding?: (buildingId: string | null) => void;
  className?: string;
  buildings?: Edificio[];
  desktopLeftInsetPx?: number;
}

export function CampusMapWrapper({
  selectedBuildingId,
  onSelectBuilding,
  className,
  buildings,
  desktopLeftInsetPx,
}: CampusMapWrapperProps) {
  return (
    <CampusLeafletMap
      selectedBuildingId={selectedBuildingId}
      onSelectBuilding={onSelectBuilding}
      className={className}
      buildings={buildings}
      desktopLeftInsetPx={desktopLeftInsetPx}
    />
  );
}
