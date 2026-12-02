"use client";

import dynamic from 'next/dynamic';
import type { Campus, Edificio } from '@/types/campus';

const CampusLeafletMap = dynamic(
  () => import('./campus-leaflet-map'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-uct-primary-light/60 animate-pulse motion-reduce:animate-none flex items-center justify-center">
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
  campus?: Campus;
  buildings?: Edificio[];
  desktopLeftInsetPx?: number;
  bottomInsetPx?: number;
}

export function CampusMapWrapper({
  selectedBuildingId,
  onSelectBuilding,
  className,
  campus,
  buildings,
  desktopLeftInsetPx,
  bottomInsetPx,
}: CampusMapWrapperProps) {
  return (
    <CampusLeafletMap
      selectedBuildingId={selectedBuildingId}
      onSelectBuilding={onSelectBuilding}
      className={className}
      campus={campus}
      buildings={buildings}
      desktopLeftInsetPx={desktopLeftInsetPx}
      bottomInsetPx={bottomInsetPx}
    />
  );
}
