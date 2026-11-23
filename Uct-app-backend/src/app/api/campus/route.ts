import { NextResponse } from 'next/server';
import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError, withApiErrors } from '@/lib/api-errors';

export const dynamic = 'force-dynamic';

export const GET = withApiErrors('/api/campus', async (request) => {
  const config = backendConfig();
  if (!config) return apiError(503, request, '/api/campus');

  const store = academicStore(config);
  const [rawBuildings, rawRooms] = await Promise.all([
    store.campusBuildings(),
    store.campusRooms(),
  ]);

  const centerBuilding = rawBuildings.find((b) => b.building_id === 'CJP08');
  const parsedLat = centerBuilding ? Number(centerBuilding.latitude) : NaN;
  const parsedLng = centerBuilding ? Number(centerBuilding.longitude) : NaN;
  const centerLat = Number.isFinite(parsedLat) ? parsedLat : -38.702385;
  const centerLng = Number.isFinite(parsedLng) ? parsedLng : -72.548181;
  const campus = {
    id: 'cjp',
    nombre: 'Campus San Juan Pablo II',
    center: { lat: centerLat, lng: centerLng },
    zoom: 16,
    bounds: {
      minLng: centerLng - 0.005,
      maxLng: centerLng + 0.005,
      minLat: centerLat - 0.005,
      maxLat: centerLat + 0.005,
    },
  };

  const buildings = rawBuildings
    .filter((b) => b.building_id.startsWith('CJP') || b.building_id.startsWith('CRC'))
    .map((b) => ({
      id: b.building_id,
      campusId: b.building_id.startsWith('CRC') ? 'clrc' : campus.id,
      nombre: b.name,
      codigoCorto: b.building_id,
      coordenadas: { lat: Number(b.latitude), lng: Number(b.longitude) },
      descripcion: b.description ?? '',
      sector: b.sector ?? (b.building_id.startsWith('CRC') ? 'Campus Dr. Luis Rivas del Canto' : 'Campus San Juan Pablo II'),
    }));

  const rooms = rawRooms
    .filter((r) => r.building_id.startsWith('CJP') || r.building_id.startsWith('CRC'))
    .map((r) => ({
      id: `sala-${r.room_code.toLowerCase()}`,
      pisoId: `piso-${r.building_id.toLowerCase()}-${r.floor}`,
      edificioId: r.building_id,
      campusId: r.building_id.startsWith('CRC') ? 'clrc' : campus.id,
      codigo: r.room_code,
      nombre: r.name,
      piso: r.floor,
      tipo: r.room_type,
      capacidad: r.capacity ?? 40,
      tienePlano: r.has_map ?? false,
    }));

  return NextResponse.json({
    campus,
    edificios: buildings,
    salas: rooms,
  }, {
    headers: {
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
    },
  });
});
