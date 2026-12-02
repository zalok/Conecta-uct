"use client";

import dynamic from 'next/dynamic';


export const CampusMapWrapper = dynamic(
  () => import('./campus-google-map'),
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
