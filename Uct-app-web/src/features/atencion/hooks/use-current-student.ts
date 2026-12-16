"use client";

import { useSession } from '@/components/app/session-provider';
import { sessionProfile, type ProfileUser } from '@/features/perfil/profile';

/**
 * Hook para obtener los datos del estudiante logueado en la sesión activa.
 * Provee fallback para entornos de prueba o componentes aislados.
 */
export function useCurrentStudent(): ProfileUser {
  try {
    const session = useSession();
    return sessionProfile(session);
  } catch {
    return {
      id: 'demo-student',
      email: 'demo.estudiante@alu.uct.cl',
      name: 'Estudiante Demo (Estudiante)',
      rut: '19.876.543-2',
      registration: '',
      program: 'Ingeniería Civil en Informática',
      faculty: 'Facultad de Ingeniería',
      campus: 'Campus San Juan Pablo II (Norte)',
      academicStatus: 'Alumno Regular',
    };
  }
}
