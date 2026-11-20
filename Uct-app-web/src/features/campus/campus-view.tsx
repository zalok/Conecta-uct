"use client";

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, Suspense } from 'react';
import { MdSearchOff, MdMeetingRoom, MdMap } from 'react-icons/md';
import { RoomDetailDialog } from '@/components/campus/room-detail-dialog';
import { fromCampusSala } from '@/lib/campus-room';
import { cn } from '@/lib/utils';
import { useCampusSearch } from './hooks/use-campus-search';
import { ClassroomSearch } from './components/classroom-search';
import { ClassroomCard } from './components/classroom-card';
import { BuildingDetailCard, BuildingDirectory } from './components/building-card';
import { CampusMapWrapper } from './components/campus-map-wrapper';

function CampusContent() {
  const searchParams = useSearchParams();
  const salaParam = searchParams.get('sala');
  const buildingParam = searchParams.get('building');

  const [userViewMode, setUserViewMode] = useState<'salas' | 'mapa' | null>(null);
  const [prevBuildingParam, setPrevBuildingParam] = useState(buildingParam);
  if (buildingParam !== prevBuildingParam) {
    setPrevBuildingParam(buildingParam);
    if (buildingParam) {
      setUserViewMode('mapa');
    }
  }
  const [prevSalaParam, setPrevSalaParam] = useState(salaParam);
  if (salaParam !== prevSalaParam) {
    setPrevSalaParam(salaParam);
    if (salaParam) {
      setUserViewMode('salas');
    }
  }
  const viewMode = userViewMode ?? (salaParam ? 'salas' : 'mapa');
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  const {
    query,
    setQuery,
    selectedEdificioId,
    setSelectedEdificioId,
    setSelectedSalaId,
    salaSeleccionada,
    salas,
    totalSalas,
    edificios,
    roomCountByBuilding,
  } = useCampusSearch(
    '',
    salaParam ?? undefined,
    buildingParam
  );

  const selectedBuilding =
    edificios.find((edificio) => edificio.id === selectedEdificioId) ?? null;

  useEffect(() => {
    if (!buildingParam) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mapSectionRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [buildingParam]);

  useEffect(() => {
    if (viewMode !== 'mapa' || !selectedBuilding) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelectedEdificioId(null);
        setStatusMessage('Detalle de edificio cerrado');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, selectedBuilding, setSelectedEdificioId]);

  const handleSelectBuildingFromMap = (buildingId: string | null) => {
    setSelectedEdificioId(buildingId);
    if (buildingId) {
      const building = edificios.find((item) => item.id === buildingId);
      setStatusMessage(
        building
          ? `Edificio seleccionado: ${building.id} · ${building.nombre}`
          : 'Edificio seleccionado'
      );
    } else {
      setStatusMessage('Detalle de edificio cerrado');
    }
  };

  const handleSelectBuildingFromDirectory = (buildingId: string) => {
    setSelectedEdificioId(buildingId);
    setIsDirectoryOpen(false);
    const building = edificios.find((item) => item.id === buildingId);
    setStatusMessage(
      building
        ? `Edificio seleccionado: ${building.id} · ${building.nombre}`
        : 'Edificio seleccionado'
    );

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mapSectionRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  };

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-uct-base-text">
          Campus
        </h1>
        <p className="text-xs font-medium text-uct-text-secondary">
          Mapa de edificios y buscador de salas
        </p>
      </header>

      {/* Selector de modo M3 Expressive: Connected Button Group */}
      <div
        role="tablist"
        aria-label="Vistas del campus"
        className="grid grid-cols-2"
      >
        <button
          id="campus-tab-mapa"
          type="button"
          role="tab"
          aria-selected={viewMode === 'mapa'}
          aria-controls="campus-panel-mapa"
          onClick={() => setUserViewMode('mapa')}
          className={cn(
            'min-h-11 px-3 rounded-l-xl border border-uct-border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
            viewMode === 'mapa'
              ? 'bg-uct-primary border-uct-primary text-white shadow-xs'
              : 'bg-uct-card text-uct-base-text hover:bg-uct-primary/5'
          )}
        >
          <MdMap className="size-4" aria-hidden="true" />
          <span>Mapa</span>
        </button>

        <button
          id="campus-tab-salas"
          type="button"
          role="tab"
          aria-selected={viewMode === 'salas'}
          aria-controls="campus-panel-salas"
          onClick={() => setUserViewMode('salas')}
          className={cn(
            'min-h-11 px-3 rounded-r-xl border border-l-0 border-uct-border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary',
            viewMode === 'salas'
              ? 'bg-uct-primary border-uct-primary text-white shadow-xs'
              : 'bg-uct-card text-uct-base-text hover:bg-uct-primary/5'
          )}
        >
          <MdMeetingRoom className="size-4" aria-hidden="true" />
          <span>Salas</span>
        </button>
      </div>

      {viewMode === 'mapa' ? (
        <div
          id="campus-panel-mapa"
          role="tabpanel"
          aria-labelledby="campus-tab-mapa"
          className="space-y-4"
        >
          <p role="status" aria-live="polite" className="sr-only">
            {statusMessage}
          </p>

          <div ref={mapSectionRef} className="space-y-3">
            <CampusMapWrapper
              selectedBuildingId={selectedEdificioId}
              buildings={edificios}
              onSelectBuilding={handleSelectBuildingFromMap}
            />

            {selectedBuilding && (
              <BuildingDetailCard
                edificio={selectedBuilding}
                roomCount={roomCountByBuilding[selectedBuilding.id] ?? 0}
                onClose={() => handleSelectBuildingFromMap(null)}
                onViewRooms={(buildingId) => {
                  setSelectedEdificioId(buildingId);
                  setQuery('');
                  setUserViewMode('salas');
                }}
              />
            )}
          </div>

          <BuildingDirectory
            edificios={edificios}
            selectedBuildingId={selectedEdificioId}
            roomCountByBuilding={roomCountByBuilding}
            isOpen={isDirectoryOpen}
            onToggleOpen={() => setIsDirectoryOpen((prev) => !prev)}
            onSelectBuilding={handleSelectBuildingFromDirectory}
          />
        </div>
      ) : (
        <div
          id="campus-panel-salas"
          role="tabpanel"
          aria-labelledby="campus-tab-salas"
          className="space-y-5"
        >
          <ClassroomSearch
            query={query}
            onQueryChange={setQuery}
            edificios={edificios}
            selectedEdificioId={selectedEdificioId}
            onSelectEdificio={setSelectedEdificioId}
          />

          <div>
            <div className="flex items-center justify-between mb-3 text-xs">
              <span className="font-semibold text-uct-text-secondary uppercase tracking-wider">
                {query || selectedEdificioId ? 'Salas encontradas' : 'Catálogo de recintos'}
              </span>
              <span className="text-uct-text-secondary font-medium tabular-nums">
                {salas.length} de {totalSalas} recintos
              </span>
            </div>

            {salas.length > 0 ? (
              <div className="space-y-2.5">
                {salas.map((sala) => (
                  <ClassroomCard
                    key={sala.id}
                    sala={sala}
                    onSelect={(s) => setSelectedSalaId(s.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="p-8 rounded-xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3">
                <div className="size-12 rounded-full bg-uct-primary-light text-uct-primary flex items-center justify-center">
                  <MdSearchOff className="size-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-base text-uct-base-text">
                    Sin coincidencias
                  </h2>
                  <p className="text-xs text-uct-text-secondary mt-1 max-w-xs">
                    {query
                      ? `No se encontraron recintos para “${query}”.`
                      : 'No se encontraron recintos para el edificio seleccionado.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedEdificioId(null);
                  }}
                  className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-all"
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <RoomDetailDialog
        location={salaSeleccionada ? fromCampusSala(salaSeleccionada) : null}
        onClose={() => setSelectedSalaId(null)}
        onLocateBuilding={(buildingId) => {
          setSelectedEdificioId(buildingId);
          setUserViewMode('mapa');
        }}
      />
    </div>
  );
}

export function CampusView() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-36 rounded-lg bg-uct-primary-light/60 animate-pulse" />
          <div className="h-11 w-full rounded-xl bg-uct-primary-light/60 animate-pulse" />
          <div className="h-80 sm:h-96 w-full rounded-2xl bg-uct-primary-light/60 animate-pulse flex items-center justify-center">
            <span role="status" className="text-xs font-medium text-uct-text-secondary">
              Cargando campus…
            </span>
          </div>
        </div>
      }
    >
      <CampusContent />
    </Suspense>
  );
}
