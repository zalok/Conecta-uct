"use client";

import { useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';
import { MdLocationOn, MdDomain, MdSearchOff, MdMeetingRoom, MdMap } from 'react-icons/md';
import { useCampusSearch } from './hooks/use-campus-search';
import { ClassroomSearch } from './components/classroom-search';
import { ClassroomCard } from './components/classroom-card';
import { BuildingCard } from './components/building-card';
import { RoomDetailSheet } from './components/room-detail-sheet';
import { CampusMapWrapper } from './components/campus-map-wrapper';

function CampusContent() {
  const searchParams = useSearchParams();
  const salaParam = searchParams.get('sala');
  const buildingParam = searchParams.get('building');

  // Mapa del Campus es la opción principal por defecto
  const [userViewMode, setUserViewMode] = useState<'salas' | 'mapa' | null>(null);
  const viewMode = userViewMode ?? (salaParam ? 'salas' : 'mapa');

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
  } = useCampusSearch(
    '',
    salaParam ? `sala-${salaParam.replace('sala-', '')}` : undefined,
    buildingParam
  );

  return (
    <div className="min-h-screen bg-uct-bg text-uct-base-text pb-28">
      <div className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Encabezado del Módulo */}
        <div>
          <div className="flex items-center gap-1.5 text-xs text-uct-primary font-bold uppercase tracking-wider mb-1">
            <MdLocationOn className="size-4" />
            <span>Campus San Juan Pablo II</span>
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight">
            Orientación en Campus
          </h1>
          <p className="text-xs text-uct-text-muted mt-1 leading-relaxed">
            Localiza edificios y salas de clases en el Campus Norte de la UCT.
          </p>
        </div>

        {/* Selector de Modo: Mapa como opción primaria */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-uct-card border border-uct-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => setUserViewMode('mapa')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              viewMode === 'mapa'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdMap className="size-4" />
            <span>Mapa del Campus</span>
          </button>

          <button
            type="button"
            onClick={() => setUserViewMode('salas')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              viewMode === 'salas'
                ? 'bg-uct-primary text-white shadow-xs'
                : 'text-uct-text-secondary hover:text-uct-base-text'
            }`}
          >
            <MdMeetingRoom className="size-4" />
            <span>Buscador de Salas</span>
          </button>
        </div>

        {/* Vista Principal: Mapa Geográfico Real Leaflet */}
        {viewMode === 'mapa' ? (
          <div className="space-y-4">
            <CampusMapWrapper
              initialBuildingId={selectedEdificioId}
              buildings={edificios}
              onSelectBuildingForRooms={(bldId) => {
                setSelectedEdificioId(bldId);
                setUserViewMode('salas');
              }}
            />

            {/* Listado de edificios georreferenciados */}
            <div>
              <div className="flex items-center justify-between mb-2.5 text-xs text-uct-text-secondary font-semibold uppercase tracking-wider">
                <span>Edificios del Campus Norte</span>
                <span className="text-uct-text-muted">{edificios.length} ubicaciones</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {edificios.map((edificio) => (
                  <BuildingCard
                    key={edificio.id}
                    edificio={edificio}
                    onFilterByBuilding={(id) => {
                      setSelectedEdificioId(id);
                      setUserViewMode('salas');
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Vista Secundaria: Buscador y Catálogo de Salas */
          <div className="space-y-5">
            {/* Buscador de salas y filtros */}
            <ClassroomSearch
              query={query}
              onQueryChange={setQuery}
              edificios={edificios}
              selectedEdificioId={selectedEdificioId}
              onSelectEdificio={setSelectedEdificioId}
            />

            {/* Resultados de Salas */}
            <div>
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="font-semibold text-uct-text-secondary uppercase tracking-wider">
                  {query || selectedEdificioId ? 'Salas Encontradas' : 'Catálogo de Recintos'}
                </span>
                <span className="text-uct-text-muted">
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
                /* Caso sin coincidencias */
                <div className="p-8 rounded-xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3">
                  <div className="size-12 rounded-full bg-uct-primary/10 text-uct-primary flex items-center justify-center">
                    <MdSearchOff className="size-6" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-uct-base-text">
                      Sin coincidencias
                    </h3>
                    <p className="text-xs text-uct-text-muted mt-1 max-w-xs">
                      No se encontraron recintos para &ldquo;{query}&rdquo;.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSelectedEdificioId(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-uct-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all"
                  >
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>

            {/* Edificios institucionales */}
            <div>
              <div className="flex items-center gap-1.5 mb-3 text-xs text-uct-text-secondary font-semibold uppercase tracking-wider">
                <MdDomain className="size-4 text-uct-primary" />
                <span>Edificios del Campus Norte</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {edificios.map((edificio) => (
                  <BuildingCard
                    key={edificio.id}
                    edificio={edificio}
                    onFilterByBuilding={(id) => {
                      setSelectedEdificioId(id);
                      setQuery('');
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sheet de Detalle de Sala (Limpio y con CTA directo al mapa) */}
      <RoomDetailSheet
        sala={salaSeleccionada}
        onClose={() => setSelectedSalaId(null)}
        onLocateBuilding={(bldId) => {
          setSelectedEdificioId(bldId);
          setUserViewMode('mapa');
        }}
      />
    </div>
  );
}

export function CampusView() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-uct-text-muted">Cargando orientación en campus...</div>}>
      <CampusContent />
    </Suspense>
  );
}
