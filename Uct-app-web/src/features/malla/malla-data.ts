import { semesters } from '@/mocks/malla.mock';
import { prerequisites } from '@/mocks/malla-prerequisites.mock';
import { demoAcademicPeriod, demoStudent } from '@/mocks/malla-student.mock';
import type { Requirements, StudentRecord } from '@/types/malla';
import { emptyState } from './planner';
import { nextSemestersAvailability } from './next-semester';
import { nextPlanningPeriods } from './route-planner';

export const catalog = semesters.flatMap(({ courses }) => courses);
export const periodLabel = (year: number, term: 1 | 2) => `${term === 1 ? 'Primer' : 'Segundo'} semestre ${year}`;

/** Consulta exclusivamente el registro. No lee ni escribe borradores del navegador. */
export function getMallaData(student: StudentRecord = demoStudent, currentPeriod: { year: number; term: 1 | 2 } = demoAcademicPeriod, requirements: Requirements = prerequisites) {
  const state = { ...emptyState(), mention: student.mention, progress: { ...student.progress } };
  const next = nextPlanningPeriods(currentPeriod.year, currentPeriod.term)[0];
  const options = { startYear: student.academicYear + next.year - currentPeriod.year, startTerm: next.term, maxCredits: 30 };
  const availability = nextSemestersAvailability(state, currentPeriod, semesters, requirements);
  const available = availability[0].courses.filter(({ conditional }) => !conditional).map(({ course }) => course);
  return { state, options, effectiveCatalog: catalog, available, availability, requirements };
}

export type MallaData = ReturnType<typeof getMallaData>;
