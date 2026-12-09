"use client";

import { useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, Suspense } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdMeetingRoom,
  MdSearch,
  MdSearchOff,
} from 'react-icons/md';
import { isReducedMotionActive, usePrefersReducedMotion } from '@/components/theme-provider';
import { SheetDialog } from '@/components/ui/sheet-dialog';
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

const TABLET_QUERY = '(min-width: 768px)';
const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribeMedia(query: string, callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia(query);
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function subscribeTabletOrDesktop(callback: () => void) {
  return subscribeMedia(TABLET_QUERY, callback);
}

function getIsTabletOrDesktop(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(TABLET_QUERY).matches;
}

function subscribeDesktopLg(callback: () => void) {
  return subscribeMedia(DESKTOP_QUERY, callback);
}

function getIsDesktopLg(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches;
}

function CampusContent() {
  const searchParams = useSearchParams();
  const salaParam = searchParams.get('sala');
  const buildingParam = searchParams.get('building');

  const isTabletOrDesktop = useSyncExternalStore(
    subscribeTabletOrDesktop,
    getIsTabletOrDesktop,
    () => false
  );
  const isDesktopLg = useSyncExternalStore(subscribeDesktopLg, getIsDesktopLg, () => false);
  const reducedMotion = usePrefersReducedMotion();

  const [userPanelOpen, setUserPanelOpen] = useState<boolean | null>(null);
  const isSidePanelOpen = userPanelOpen ?? isDesktopLg;
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [paginationAnnouncement, setPaginationAnnouncement] = useState('');
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);
  const resultsHeadingRef = useRef<HTMLSpanElement | null>(null);
  const lastDetailTriggerRef = useRef<HTMLElement | null>(null);
  const mobileSearchTriggerRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => () => {
    setIsMobileSearchOpen(false);
    lastDetailTriggerRef.current = null;
  }, [buildingParam, salaParam]);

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
    campus,
    edificios,
    roomCountByBuilding,
  } = useCampusSearch('', salaParam ?? undefined, buildingParam);

  const selectedBuilding =
    edificios.find((edificio) => edificio.id === selectedEdificioId) ?? null;
  const resolvedSelectedLocation = salaSeleccionada ? fromCampusSala(salaSeleccionada) : null;
  const mapSelectedBuildingId = salaSeleccionada?.edificio.id ?? selectedEdificioId;
  const hasDetailCardOpen = Boolean(resolvedSelectedLocation || selectedBuilding);

  const captureDetailTrigger = () => {
    if (typeof document === 'undefined') return;
    lastDetailTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  };

  const restoreDetailFocus = () => {
    const trigger = lastDetailTriggerRef.current;
    lastDetailTriggerRef.current = null;
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
        return;
      }
      if (!getIsTabletOrDesktop()) {
        mobileSearchTriggerRef.current?.focus();
      } else {
        resultsHeadingRef.current?.focus({ preventScroll: true });
      }
    });
  };

  useEffect(() => {
    if (isMobileSearchOpen) return;
    const canCloseRoom = Boolean(salaSeleccionada);
    const canCloseBuilding = !salaSeleccionada && Boolean(selectedBuilding);
    if (!canCloseRoom && !canCloseBuilding) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.body.classList.contains('driver-active')) return;
      event.preventDefault();
      if (canCloseRoom) {
        setSelectedSalaId(null);
        setStatusMessage('Detalle de sala cerrado');
      } else {
        setSelectedEdificioId(null);
        setStatusMessage('Detalle de edificio cerrado');
      }
      restoreDetailFocus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isMobileSearchOpen,
    salaSeleccionada,
    selectedBuilding,
    setSelectedSalaId,
    setSelectedEdificioId,
  ]);

  const handleSelectBuildingFromMap = (buildingId: string | null) => {
    if (buildingId) {
      captureDetailTrigger();
    }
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
    captureDetailTrigger();
    setSelectedSalaId(null);
    setSelectedEdificioId(buildingId);
    setIsDirectoryOpen(false);
    if (!isTabletOrDesktop) {
      setIsMobileSearchOpen(false);
    }
    const building = edificios.find((item) => item.id === buildingId);
    setStatusMessage(
      building
        ? `Edificio seleccionado: ${building.id} · ${building.nombre}`
        : 'Edificio seleccionado'
    );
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
      behavior: isReducedMotionActive() ? 'auto' : 'smooth',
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

  const mobileSearchSummary = query.trim()
    ? query.trim()
    : selectedBuilding
      ? `${selectedBuilding.id} · ${selectedBuilding.nombre}`
      : 'Buscar sala o edificio…';

  const hasActiveFilter = Boolean(query.trim() || selectedEdificioId);
  const desktopLeftInsetPx =
    isTabletOrDesktop && isSidePanelOpen ? (isDesktopLg ? 384 : 336) : 0;
  const mobileBottomInsetPx = !isTabletOrDesktop
    ? hasDetailCardOpen
      ? 290
      : 88
    : 0;

  const panelTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  const renderSearchPanelContent = (closeAfterSelect: boolean) => (
    <div className="space-y-4">
      <p role="status" aria-live="polite" className="sr-only">
        {paginationAnnouncement}
      </p>
      {closeAfterSelect === !isTabletOrDesktop && (
        <p role="status" aria-live="polite" className="sr-only">
          {hasActiveFilter
            ? `${totalFilteredSalas} ${totalFilteredSalas === 1 ? 'sala encontrada' : 'salas encontradas'}.`
            : ''}
        </p>
      )}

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

      <div
        ref={closeAfterSelect === !isTabletOrDesktop ? resultsSectionRef : undefined}
        className="scroll-mt-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-3 text-xs">
          <span
            ref={closeAfterSelect === !isTabletOrDesktop ? resultsHeadingRef : undefined}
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
                  isSelected={salaSeleccionada?.id === sala.id}
                  onSelect={(s) => {
                    captureDetailTrigger();
                    setSelectedSalaId(s.id);
                    setStatusMessage(`Detalle de sala ${s.codigo} abierto, edificio ${s.edificio.id}`);
                    if (closeAfterSelect) {
                      setIsMobileSearchOpen(false);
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
            <div className="size-12 rounded-full bg-uct-primary-light text-uct-primary-text flex items-center justify-center">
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
              className="min-h-11 px-4 rounded-xl bg-uct-primary text-white text-xs font-semibold hover:bg-uct-primary-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      <div className="pt-1">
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
  );

  return (
    <div className="campus-surface relative isolate flex-1 min-h-0 w-full overflow-hidden">
      <header className="sr-only">
        <h1>Campus</h1>
        <p>Mapa de edificios y buscador de salas</p>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>

      {/* Capa 0: Mapa protagonista full-screen en móvil, tablet y escritorio */}
      <div data-tour="map" className="absolute inset-0 z-0">
        <CampusMapWrapper
          selectedBuildingId={mapSelectedBuildingId}
          campus={campus}
          buildings={edificios}
          onSelectBuilding={handleSelectBuildingFromMap}
          desktopLeftInsetPx={desktopLeftInsetPx}
          bottomInsetPx={mobileBottomInsetPx}
          className="h-full w-full rounded-none border-0 shadow-none"
        />
      </div>

      {/* Capa 1A: Barra buscadora flotante en móvil (< 768 px) */}
      <div className="absolute top-3 inset-x-3 z-10 flex items-center gap-2 md:hidden">
        <button
          ref={mobileSearchTriggerRef}
          type="button"
          data-tour="campus-launcher"
          onClick={() => setIsMobileSearchOpen(true)}
          aria-expanded={isMobileSearchOpen}
          aria-label={
            hasActiveFilter
              ? `Buscador de salas y edificios. Filtro activo: ${mobileSearchSummary}. ${totalFilteredSalas} resultados`
              : 'Buscar sala o edificio'
          }
          className="flex-1 min-w-0 min-h-12 px-3.5 rounded-2xl bg-uct-card/95 backdrop-blur-md border border-uct-border shadow-lg flex items-center gap-2.5 text-left hover:bg-uct-primary-light/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
        >
          <MdSearch className="size-5 shrink-0 text-uct-primary-text" aria-hidden="true" />
          <span
            className={cn(
              'min-w-0 flex-1 truncate text-sm',
              hasActiveFilter
                ? 'font-medium text-uct-base-text'
                : 'font-normal text-uct-text-secondary'
            )}
          >
            {mobileSearchSummary}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-uct-primary-light text-uct-navy dark:text-uct-base-text text-xs font-bold tabular-nums shrink-0">
            {totalFilteredSalas}
          </span>
        </button>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setSelectedSalaId(null);
              setQuery('');
              setSelectedEdificioId(null);
              setStatusMessage('Filtros limpiados');
            }}
            aria-label="Limpiar búsqueda y filtro"
            className="size-12 shrink-0 rounded-2xl bg-uct-card/95 backdrop-blur-md border border-uct-border shadow-lg flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
          >
            <MdClose className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Capa 1B: Panel flotante colapsable en tablet y escritorio (≥ 768 px) */}
      <AnimatePresence mode="wait" initial={false}>
        {isSidePanelOpen ? (
          <motion.aside
            key="campus-side-expanded"
            aria-label="Buscador de salas y edificios"
            initial={{ opacity: 0, x: -12, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -12, scale: 0.98 }}
            transition={panelTransition}
            className="hidden md:flex md:flex-col md:absolute md:top-4 md:left-4 md:bottom-4 md:z-10 md:w-80 lg:w-88 xl:w-96 rounded-2xl border border-uct-border bg-uct-card/95 backdrop-blur-md shadow-xl overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-uct-border px-4 py-2.5">
              <div className="min-w-0">
                <span className="block font-heading text-base font-bold leading-tight text-uct-base-text truncate">
                  Campus
                </span>
                <span className="block text-xs font-medium text-uct-text-secondary truncate">
                  Mapa y salas
                </span>
              </div>

              <button
                type="button"
                onClick={() => setUserPanelOpen(false)}
                aria-expanded={true}
                aria-controls="campus-floating-panel-body"
                aria-label="Colapsar panel de salas"
                title="Colapsar panel de salas"
                className="size-11 -mr-1.5 shrink-0 rounded-xl flex items-center justify-center text-uct-text-secondary hover:text-uct-base-text hover:bg-uct-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
              >
                <MdChevronLeft className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div
              id="campus-floating-panel-body"
              className="min-h-0 flex-1 overflow-y-auto p-4"
            >
              {renderSearchPanelContent(false)}
            </div>
          </motion.aside>
        ) : (
          <motion.div
            key="campus-side-collapsed"
            initial={{ opacity: 0, x: -8, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -8, scale: 0.96 }}
            transition={panelTransition}
            className="hidden md:flex md:absolute md:top-4 md:left-4 md:z-10"
          >
            <button
              type="button"
              data-tour="campus-launcher"
              onClick={() => setUserPanelOpen(true)}
              aria-expanded={false}
              aria-label="Mostrar buscador de salas y edificios"
              className="min-h-11 px-3.5 py-2 flex items-center gap-2 rounded-2xl border border-uct-border bg-uct-card/95 backdrop-blur-md shadow-lg text-xs font-semibold text-uct-base-text hover:bg-uct-primary-light/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors cursor-pointer"
            >
              <MdSearch className="size-4 text-uct-primary-text shrink-0" aria-hidden="true" />
              <span>Salas y edificios</span>
              {hasActiveFilter && (
                <span className="px-2 py-0.5 rounded-full bg-uct-primary-light text-uct-navy dark:text-uct-base-text text-xs font-bold tabular-nums">
                  {totalFilteredSalas}
                </span>
              )}
              <MdChevronRight className="size-4 text-uct-text-secondary shrink-0" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Capa 2: Tarjeta flotante de detalle sobre el mapa en todas las pantallas */}
      <AnimatePresence key={JSON.stringify([buildingParam, salaParam])} mode="wait">
        {(resolvedSelectedLocation || selectedBuilding) && (
          <motion.div
            data-tour="campus-detail"
            data-building={mapSelectedBuildingId}
            key={
              resolvedSelectedLocation
                ? `room-${resolvedSelectedLocation.displayCode}`
                : `building-${selectedBuilding!.id}`
            }
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={panelTransition}
            className="absolute inset-x-3 bottom-[calc(6.5rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-8 md:right-4 z-20 md:w-76 lg:w-84 xl:w-96"
          >
            {resolvedSelectedLocation ? (
              <section
                aria-label={`Detalle de sala ${resolvedSelectedLocation.displayCode}`}
                className="rounded-2xl bg-uct-card/95 backdrop-blur-md border border-uct-primary/40 ring-1 ring-uct-primary/15 shadow-xl p-4 space-y-3 max-h-[42dvh] md:max-h-[calc(100dvh-7.5rem)] overflow-y-auto"
              >
                <div className="flex items-start justify-between gap-3 border-b border-uct-border pb-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text">
                      <MdMeetingRoom aria-hidden="true" className="size-6 text-uct-primary-text" />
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
                      restoreDetailFocus();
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
                  onClose={() => {
                    setSelectedEdificioId(null);
                    setStatusMessage('Detalle de edificio cerrado');
                    restoreDetailFocus();
                  }}
                  showViewRooms={!isTabletOrDesktop || !isSidePanelOpen}
                  onViewRooms={(buildingId) => {
                    setSelectedSalaId(null);
                    setSelectedEdificioId(buildingId);
                    setQuery('');
                    if (!isTabletOrDesktop) {
                      setIsMobileSearchOpen(true);
                    } else {
                      setUserPanelOpen(true);
                    }
                  }}
                  className="rounded-2xl bg-uct-card/95 backdrop-blur-md shadow-xl max-h-[60dvh] md:max-h-[calc(100dvh-7.5rem)] overflow-y-auto"
                />
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hoja buscadora en móvil (< 768 px) */}
      <SheetDialog
        open={!isTabletOrDesktop && isMobileSearchOpen}
        onOpenChange={setIsMobileSearchOpen}
        title="Salas y edificios"
        description={resultsCounterText}
        closeLabel="Cerrar buscador de salas"
        leading={
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-uct-primary-light text-uct-navy dark:text-uct-base-text">
            <MdSearch aria-hidden="true" className="size-6 text-uct-primary-text" />
          </span>
        }
      >
        {renderSearchPanelContent(true)}
      </SheetDialog>
    </div>
  );
}

export function CampusView() {
  return (
    <Suspense
      fallback={
        <div className="campus-surface relative flex-1 min-h-0 w-full overflow-hidden">
          <div className="h-full w-full bg-uct-primary-light/60 animate-pulse motion-reduce:animate-none flex items-center justify-center">
            <span role="status" className="text-xs font-medium text-uct-text-secondary">
              Cargando campus…
            </span>
          </div>
          <div className="absolute top-3 inset-x-3 h-12 rounded-2xl border border-uct-border bg-uct-card/95 shadow-lg md:hidden" />
          <div className="hidden lg:block lg:absolute lg:top-4 lg:left-4 lg:bottom-4 lg:w-88 xl:w-96 rounded-2xl border border-uct-border bg-uct-card/95 p-4 space-y-3 shadow-xl">
            <div className="h-10 w-full rounded-xl bg-uct-primary-light/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-24 w-full rounded-2xl bg-uct-primary-light/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-24 w-full rounded-2xl bg-uct-primary-light/60 animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      }
    >
      <CampusContent />
    </Suspense>
  );
}
