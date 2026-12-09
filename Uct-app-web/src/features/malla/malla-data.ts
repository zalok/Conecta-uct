import type { Course, Mention, Progress, Requirements, StudentRecord } from '@/types/malla';
import { mapPrerequisites, type RequirementShape } from './malla-prerequisites';
import { emptyState } from './planner';
import { nextSemestersAvailability } from './next-semester';
import { nextPlanningPeriods } from './route-planner';

export const periodLabel = (year: number, term: 1 | 2) => `${term === 1 ? 'Primer' : 'Segundo'} semestre ${year}`;
type AcademicPeriod = { year: number; term: 1 | 2 };
type ScheduledCourse = Pick<Course, 'code' | 'name'>;
export type MallaResponse = {
  catalog: (Course & { semester: number; requirement: RequirementShape })[];
  mention: Mention | null;
  period: AcademicPeriod | null;
  scheduledCourses: ScheduledCourse[] | null;
  finalGrades?: Record<string, number>;
  prerequisites: unknown;
};

export function formatCourseName(name: string) {
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase()
    .replace(/\p{L}/u, (letter) => letter.toUpperCase())
    .replace(/\b(?:i|ii|iii|iv)$/u, (level) => level.toUpperCase());
}

export function mapCurriculum({ catalog, mention, period, prerequisites, scheduledCourses, finalGrades }: MallaResponse) {
  const requirements = mapPrerequisites(prerequisites, Object.fromEntries(catalog.map(({ code, requirement }) => [code, requirement])));
  if (!requirements || !catalog.length) return;
  const blocks = new Map<number, Course[]>();
  for (const { semester, requirement, name, ...course } of catalog) {
    if (!blocks.has(semester)) blocks.set(semester, []);
    if (!mention || !requirement.mention || requirement.mention === mention) {
      blocks.get(semester)!.push({ ...course, name: formatCourseName(name) });
    }
  }
  const semesters = [...blocks].map(([semester, courses]) => ({ semester, courses }));
  const visible = new Set(semesters.flatMap(({ courses }) => courses.map(({ code }) => code)));
  const taking = new Set(scheduledCourses?.map(({ code }) => code));
  const recordedGrades = finalGrades && Object.fromEntries(
    Object.entries(finalGrades).filter(([code]) => visible.has(code) && !taking.has(code)),
  );
  const progress = Object.fromEntries<Progress>([
    ...[...taking].map(code => [code, 'taking'] as const),
    ...Object.entries(recordedGrades ?? {}).map(([code, grade]) => [code, grade >= 4 ? 'approved' : 'failed'] as const),
  ]);
  return getMallaData({
    mention, progress,
    finalGrades: recordedGrades && Object.keys(recordedGrades).length ? recordedGrades : undefined,
  }, period, requirements, semesters, scheduledCourses);
}

/** Consulta exclusivamente el registro. No lee ni escribe borradores del navegador. */
export function getMallaData(student: Pick<StudentRecord, 'progress' | 'finalGrades'> & { mention: StudentRecord['mention'] | null },
  currentPeriod: AcademicPeriod | null, requirements: Requirements, semesters: { semester: number; courses: Course[] }[],
  scheduledCourses?: ScheduledCourse[] | null) {
  const state = { ...emptyState(), mention: student.mention, progress: { ...student.progress } };
  const effectiveCatalog = semesters.flatMap(({ courses }) => courses);
  const hasHistory = student.finalGrades !== undefined;
  const periods = currentPeriod ? nextPlanningPeriods(currentPeriod.year, currentPeriod.term) : [];
  const options = { startTerm: periods[0]?.term, hasHistory };
  const availability = currentPeriod && hasHistory
    ? nextSemestersAvailability(state, currentPeriod, semesters, requirements)
    : periods.map((period) => ({ ...period, courses: null }));
  const available = availability[0]?.courses?.filter(({ conditional }) => !conditional).map(({ course }) => course) ?? [];
  const taking = scheduledCourses === undefined
    ? effectiveCatalog.filter(({ code }) => state.progress[code] === 'taking')
    : scheduledCourses?.map(({ code, name }) => effectiveCatalog.find((course) => course.code === code)
      ?? { code, name: formatCourseName(name), credits: null }) ?? null;
  return { state, options, semesters, effectiveCatalog, finalGrades: student.finalGrades, taking, available, availability, requirements };
}

export type MallaData = ReturnType<typeof getMallaData>;
