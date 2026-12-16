import type { PortalSession } from '@/features/auth/client';

function formatRut(value?: string): string {
  if (!value) return '';
  const match = value.replace(/[.\s]/g, '').toUpperCase().match(/^(\d{6,9})-([\dK])$/);
  if (!match) return value;
  return `${match[1].replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${match[2]}`;
}

export function sessionProfile(session: PortalSession) {
  // Las copias antiguas pueden omitir el nombre; el campus es fijo por ahora.
  const program = session.academics.programs[0];
  const status = program?.status?.trim();
  return {
    id: session.user.id, email: session.user.email, name: session.user.fullName || 'Cuenta UCT', rut: formatRut(session.user.rut),
    registration: program?.registration?.trim() ?? '',
    program: program?.name || 'Carrera no informada',
    faculty: program ? `Plan ${program.plan} · Ingreso ${program.admissionYear}` : 'Plan e ingreso no informados',
    campus: 'Campus San Juan Pablo II (Norte)',
    academicStatus: status?.toUpperCase() === 'VIGENTE' ? 'REGULAR' : status || 'Situación no informada',
  };
}

export type ProfileUser = ReturnType<typeof sessionProfile>;
