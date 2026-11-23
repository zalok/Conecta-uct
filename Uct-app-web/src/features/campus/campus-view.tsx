"use client";

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, Suspense } from 'react';
import { MdSearchOff, MdMeetingRoom, MdMap, MdClose } from 'react-icons/md';
import { RoomDetailDialog } from '@/components/campus/room-detail-dialog';
import { RoomLocationCard } from '@/components/campus/room-location-card';
import { fromCampusSala } from '@/lib/campus-room';
import { cn } from '@/lib/utils';
import { useCampusSearch } from './hooks/use-campus-search';
import { ClassroomSearch } from './components/classroom-search';
import { ClassroomCard } from './components/classroom-card';
import { ClassroomPagination } from './components/classroom-pagination';
import { BuildingDetailCard, BuildingDirectory } from './components/building-card';
import { CampusMapWrapper } from './components/campus-map-wrapper';
import { ROOMS_PER_PAGE } from './room-pagination';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function subscribeDesktopLg(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(min-width: 1024px)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getIsDesktopLg(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
}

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
  const [paginationAnnouncement, setPaginationAnnouncement] = useState('');
  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);
  const resultsHeadingRef = useRef<HTMLSpanElement | null>(null);

  const {
    query,
    setQuery,
    selectedEdificioId,
    setSelectedEdificioId,
    setSelectedSalaId,
    salaSeleccionada,
    salas,
    totalFilteredSalas,
    totalSalas,
    page,
    totalPages,
    rangeStart,
    rangeEnd,
    hasPrev,
    hasNext,
    setPage,
    edificios,
    roomCountByBuilding,
  } = useCampusSearch(
    '',
    salaParam ?? undefined,
    buildingParam
  );

  const selectedBuilding =
    edificios.find((edificio) => edificio.id === selectedEdificioId) ?? null;
  const isDesktopLg = useSyncExternalStore(subscribeDesktopLg, getIsDesktopLg, () => false);
  const resolvedSelectedLocation = salaSeleccionada ? fromCampusSala(salaSeleccionada) : null;
  const mapSelectedBuildingId = salaSeleccionada?.edificio.id ?? selectedEdificioId;

  useEffect(() => {
    if (!buildingParam) return;
    mapSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [buildingParam]);

  useEffect(() => {
    const canCloseRoom = isDesktopLg && Boolean(salaSeleccionada);
    const canCloseBuilding =
      !salaSeleccionada &&
      Boolean(selectedBuilding) &&
      (isDesktopLg || viewMode === 'mapa');
    if (!canCloseRoom && !canCloseBuilding) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (canCloseRoom) {
        setSelectedSalaId(null);
        setStatusMessage('Detalle de sala cerrado');
      } else {
        setSelectedEdificioId(null);
        setStatusMessage('Detalle de edificio cerrado');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDesktopLg, salaSeleccionada, selectedBuilding, viewMode, setSelectedSalaId, setSelectedEdificioId]);

  const handleSelectBuildingFromMap = (buildingId: string | null) => {
    setSelectedSalaId(null);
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
    setSelectedSalaId(null);
    setSelectedEdificioId(buildingId);
    setIsDirectoryOpen(false);
    const building = edificios.find((item) => item.id === buildingId);
    setStatusMessage(
      building
        ? `Edificio seleccionado: ${building.id} · ${building.nombre}`
        : 'Edificio seleccionado'
    );

    mapSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
    });
  };

  const handlePageChange = (nextPage: number, source: 'prev' | 'next' | 'page') => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === page) return;

    setPage(clamped);
    const nextStart = (clamped - 1) * ROOMS_PER_PAGE + 1;
    const nextEnd = Math.min(clamped * ROOMS_PER_PAGE, totalFilteredSalas);
    setPaginationAnnouncement(
      `Página ${clamped} de ${totalPages}, mostrando salas ${nextStart} a ${nextEnd} de ${totalFilteredSalas}.`
    );

    resultsSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });

    if ((source === 'prev' && clamped === 1) || (source === 'next' && clamped === totalPages)) {
      resultsHeadingRef.current?.focus({ preventScroll: true });
    }
  };

  const resultsCounterText =
    totalFilteredSalas === 0
      ? `0 de ${totalSalas} ${totalSalas === 1 ? 'sala' : 'salas'}`
      : totalPages > 1
        ? `${rangeStart}–${rangeEnd} de ${totalFilteredSalas} salas`
        : `${totalFilteredSalas} de ${totalSalas} ${totalSalas === 1 ? 'sala' : 'salas'}`;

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

      {/* Selector de modo M3 Expressive: Connected Button Group (< lg) */}
      <div
        role="tablist"
        aria-label="Vistas del campus"
        className="grid grid-cols-2 lg:hidden"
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div
          id="campus-panel-salas"
          role="tabpanel"
          aria-labelledby="campus-tab-salas"
          className={cn(
            'min-w-0 space-y-5 lg:col-span-5',
            viewMode === 'salas' ? 'block' : 'hidden lg:block'
          )}
        >
          <p role="status" aria-live="polite" className="sr-only">
            {paginationAnnouncement}
          </p>

          <ClassroomSearch
            query={query}
            onQueryChange={setQuery}
            edificios={edificios}
            selectedEdificioId={selectedEdificioId}
            onSelectEdificio={(buildingId) => {
              setSelectedSalaId(null);
              setSelectedEdificioId(buildingId);
            }}
          />

          <div ref={resultsSectionRef} className="scroll-mt-20">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-3 text-xs">
              <span
                ref={resultsHeadingRef}
                tabIndex={-1}
                className="font-semibold text-uct-text-secondary uppercase tracking-wider focus:outline-none"
              >
                {query || selectedEdificioId ? 'Salas encontradas' : 'Catálogo de salas'}
              </span>
              <span className="text-uct-text-secondary font-medium tabular-nums shrink-0">
                {resultsCounterText}
              </span>
            </div>

            {salas.length > 0 ? (
              <div className="space-y-4">
                <div className="space-y-3">
                  {salas.map((sala) => (
                    <ClassroomCard
                      key={sala.id}
                      sala={sala}
                      isSelected={isDesktopLg && salaSeleccionada?.id === sala.id}
                      onSelect={(s) => {
                        setSelectedSalaId(s.id);
                        if (isDesktopLg) {
                          setStatusMessage(`Detalle de sala ${s.codigo} abierto, edificio ${s.edificio.id}`);
                        }
                      }}
                    />
                  ))}
                </div>

                <ClassroomPagination
                  page={page}
                  totalPages={totalPages}
                  hasPrev={hasPrev}
                  hasNext={hasNext}
                  onPageChange={handlePageChange}
                />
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
                      ? `No se encontraron salas para “${query}”.`
                      : 'No se encontraron salas para el edificio seleccionado.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSalaId(null);
                    setQuery('');
                    setSelectedEdificioId(null);
                  }}
                  className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-all cursor-pointer"
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        </div>

        <div
          id="campus-panel-mapa"
          role="tabpanel"
          aria-labelledby="campus-tab-mapa"
          className={cn(
            'min-w-0 space-y-4 lg:col-span-7 lg:sticky lg:top-6',
            viewMode === 'mapa' ? 'block' : 'hidden lg:block'
          )}
        >
          <p role="status" aria-live="polite" className="sr-only">
            {statusMessage}
          </p>

          <div ref={mapSectionRef} className="space-y-3">
            <CampusMapWrapper
              selectedBuildingId={mapSelectedBuildingId}
              buildings={edificios}
              onSelectBuilding={handleSelectBuildingFromMap}
              className="h-80 sm:h-96 lg:h-[500px] xl:h-[540px]"
            />

            {isDesktopLg && resolvedSelectedLocation ? (
              <section
                role="region"
                aria-label={`Detalle de sala ${resolvedSelectedLocation.displayCode}`}
                className="rounded-xl bg-uct-card border border-uct-primary/40 ring-1 ring-uct-primary/15 shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3 border-b border-uct-border pb-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text">
                      <MdMeetingRoom aria-hidden="true" className="size-6 text-uct-primary" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-heading text-base font-bold leading-snug text-uct-base-text tabular-nums wrap-anywhere">
                        {resolvedSelectedLocation.displayCode}
                      </h2>
                      {(resolvedSelectedLocation.displayName ?? resolvedSelectedLocation.campusLabel) && (
                        <p className="mt-0.5 text-xs font-medium text-uct-text-secondary wrap-anywhere">
                          {resolvedSelectedLocation.displayName ?? resolvedSelectedLocation.campusLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSalaId(null);
                      setStatusMessage('Detalle de sala cerrado');
                    }}
                    className="size-11 -mr-2 -mt-1 shrink-0 rounded-xl flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
                    aria-label={`Cerrar detalle de sala ${resolvedSelectedLocation.displayCode}`}
                  >
                    <MdClose className="size-5" aria-hidden="true" />
                  </button>
                </div>

                <RoomLocationCard location={resolvedSelectedLocation} />
              </section>
            ) : (
              selectedBuilding && (
                <BuildingDetailCard
                  edificio={selectedBuilding}
                  roomCount={roomCountByBuilding[selectedBuilding.id] ?? 0}
                  onClose={() => handleSelectBuildingFromMap(null)}
                  onViewRooms={(buildingId) => {
                    setSelectedSalaId(null);
                    setSelectedEdificioId(buildingId);
                    setQuery('');
                    setUserViewMode('salas');
                    if (resultsHeadingRef.current && resultsHeadingRef.current.offsetParent !== null) {
                      resultsHeadingRef.current.focus({ preventScroll: true });
                    }
                  }}
                />
              )
            )}
          </div>

          <BuildingDirectory
            edificios={edificios}
            selectedBuildingId={mapSelectedBuildingId}
            roomCountByBuilding={roomCountByBuilding}
            isOpen={isDirectoryOpen}
            onToggleOpen={() => setIsDirectoryOpen((prev) => !prev)}
            onSelectBuilding={handleSelectBuildingFromDirectory}
          />
        </div>
      </div>

      <RoomDetailDialog
        location={!isDesktopLg ? resolvedSelectedLocation : null}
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
          <div className="h-11 w-full rounded-xl bg-uct-primary-light/60 animate-pulse lg:hidden" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="hidden lg:block lg:col-span-5 space-y-3">
              <div className="h-12 w-full rounded-xl bg-uct-primary-light/60 animate-pulse" />
              <div className="h-24 w-full rounded-2xl bg-uct-primary-light/60 animate-pulse" />
              <div className="h-24 w-full rounded-2xl bg-uct-primary-light/60 animate-pulse" />
            </div>
            <div className="lg:col-span-7 h-80 sm:h-96 lg:h-[500px] xl:h-[540px] w-full rounded-2xl bg-uct-primary-light/60 animate-pulse flex items-center justify-center">
              <span role="status" className="text-xs font-medium text-uct-text-secondary">
                Cargando campus…
              </span>
            </div>
          </div>
        </div>
      }
    >
      <CampusContent />
    </Suspense>
  );
}
