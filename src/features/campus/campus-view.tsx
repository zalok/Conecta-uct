"use client";

import { useSearchParams } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import { MdLocationOn, MdDomain, MdSearchOff } from 'react-icons/md';
import { useCampusSearch } from './hooks/use-campus-search';
import { ClassroomSearch } from './components/classroom-search';
import { ClassroomCard } from './components/classroom-card';
import { BuildingCard } from './components/building-card';
import { RoomDetailSheet } from './components/room-detail-sheet';

function CampusContent() {
  const searchParams = useSearchParams();
  const salaParam = searchParams.get('sala');
  const buildingParam = searchParams.get('building');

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
  } = useCampusSearch('', salaParam ? `sala-${salaParam.replace('sala-', '')}` : undefined);

  // Sincronizar parámetros de URL para deep-linking
  useEffect(() => {
    if (salaParam) {
      const match = salas.find(
        (s) => s.id === salaParam || s.codigo.toLowerCase() === salaParam.toLowerCase()
      );
      if (match) setSelectedSalaId(match.id);
    }
  }, [salaParam, salas, setSelectedSalaId]);

  useEffect(() => {
    if (buildingParam) {
      setSelectedEdificioId(buildingParam);
    }
  }, [buildingParam, setSelectedEdificioId]);

  return (
    <div className="min-h-screen bg-uct-bg text-uct-base-text pb-28">
      <div className="max-w-md mx-auto px-4 pt-4 space-y-5">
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
            Localiza aulas magnas, laboratorios, talleres y oficinas en Temuco Norte.
          </p>
        </div>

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
            /* Caso sin coincidencias Anexo C1 (E / F) */
            <div className="p-8 rounded-xl bg-uct-card border border-uct-border text-center flex flex-col items-center gap-3">
              <div className="size-12 rounded-full bg-uct-primary/10 text-uct-primary flex items-center justify-center">
                <MdSearchOff className="size-6" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-base text-uct-base-text">
                  Sin coincidencias
                </h3>
                <p className="text-xs text-uct-text-muted mt-1 max-w-xs">
                  No se encontraron recintos para &ldquo;{query}&rdquo;. Revisa el código o selecciona otro edificio.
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
                Limpiar búsqueda y filtros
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
                  window.scrollTo({ top: 120, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Sheet de Detalle de Sala */}
      <RoomDetailSheet
        sala={salaSeleccionada}
        onClose={() => setSelectedSalaId(null)}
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
