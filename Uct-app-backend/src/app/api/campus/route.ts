import { NextResponse } from 'next/server';
import { academicStore, backendConfig } from '@/lib/academic-store';
import { apiError } from '@/lib/api-errors';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const config = backendConfig();
  if (!config) return apiError(503, request, '/api/campus');

  try {
    const store = academicStore(config);
    const [rawBuildings, rawRooms] = await Promise.all([
      store.campusBuildings(),
      store.campusRooms(),
    ]);

    const campus = {
      id: 'cjp',
      nombre: 'Campus San Juan Pablo II',
      center: { lat: -38.7028, lng: -72.5488 },
      zoom: 17,
      bounds: {
        minLng: -72.553,
        maxLng: -72.545,
        minLat: -38.706,
        maxLat: -38.7,
      },
    };

    const buildings = rawBuildings
      .filter((b) => b.building_id.startsWith('CJP'))
      .map((b) => ({
        id: b.building_id,
        campusId: campus.id,
        nombre: b.name,
        codigoCorto: b.short_code,
        coordenadas: { lat: Number(b.latitude), lng: Number(b.longitude) },
        descripcion: b.description ?? '',
        sector: b.sector ?? 'Campus San Juan Pablo II',
      }));

    const rooms = rawRooms
      .filter((r) => r.building_id.startsWith('CJP'))
      .map((r) => ({
        id: `sala-${r.room_code.toLowerCase()}`,
        pisoId: `piso-${r.building_id.toLowerCase()}-${r.floor}`,
        edificioId: r.building_id,
        campusId: campus.id,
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
  } catch {
    return apiError(500, request, '/api/campus');
  }
}
