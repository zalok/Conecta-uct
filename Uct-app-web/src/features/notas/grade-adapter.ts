import type { AcademicProgram, ProgramEvaluation } from '@/features/auth/client';
import type { CourseGrades, Grade, TermGrades } from '@/types/grade';

export interface EnrichedCourseGrade extends CourseGrades {
  section?: string;
  teacherName?: string;
  totalClasses?: number;
  attendedClasses?: number;
  rawEvaluations: ProgramEvaluation[];
}

export function calculateCourseAverage(evaluations: ProgramEvaluation[]): number | undefined {
  const graded = evaluations.filter(e => typeof e.grade === 'number' && Number.isFinite(e.grade));
  if (graded.length === 0) return undefined;

  const totalWeight = graded.reduce((sum, e) => sum + (e.percentage ?? 0), 0);
  if (totalWeight === 0) {
    const sum = graded.reduce((acc, e) => acc + (e.grade ?? 0), 0);
    return Math.round((sum / graded.length) * 10) / 10;
  }

  const weightedSum = graded.reduce((sum, e) => sum + ((e.grade ?? 0) * (e.percentage ?? 0)), 0);
  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

export function computeAttendanceStats(attendanceRows?: string[][]): { percentage?: number; total: number; attended: number } {
  if (!attendanceRows || attendanceRows.length === 0) {
    return { total: 0, attended: 0 };
  }
  const validSessions = attendanceRows.filter(row => row[3] && row[3].trim().toUpperCase() !== 'NO INGRESADA');
  if (validSessions.length === 0) return { total: 0, attended: 0 };

  const attended = validSessions.filter(row => {
    const status = (row[3] || '').trim().toUpperCase();
    return status === 'PRESENTE' || status === 'JUSTIFICADO';
  }).length;

  return {
    percentage: Math.round((attended / validSessions.length) * 100),
    total: validSessions.length,
    attended,
  };
}

export function getEnrichedGradesFromProgram(
  program?: (Pick<AcademicProgram, 'grades'> & Partial<Pick<AcademicProgram, 'courses'>>) | null
): EnrichedCourseGrade[] {
  if (!program?.grades || program.grades.length === 0) {
    return [];
  }

  return program.grades.map(courseGrade => {
    const section = courseGrade.sections?.[0];
    const evaluations = section?.evaluations ?? [];
    const teacherName = section?.teachers?.[0]?.name;
    const avg = calculateCourseAverage(evaluations);

    // Encuentra tabla de asistencia en program.courses
    const matchCourse = program.courses?.find(c => c.code === courseGrade.code);
    const attendanceStats = computeAttendanceStats(matchCourse?.attendance?.[0]?.rows);

    const grades: Grade[] = evaluations.map((ev, idx) => ({
      id: `${courseGrade.code}-ev-${idx}`,
      name: ev.description || ev.type || `Evaluación ${idx + 1}`,
      value: ev.grade ?? 0,
      weight: (ev.percentage ?? 0) / 100,
      date: ev.date,
    }));

    const totalWeightEvaluated = evaluations
      .filter(e => typeof e.grade === 'number')
      .reduce((sum, e) => sum + (e.percentage ?? 0), 0);

    let status: 'aprobado' | 'reprobado' | 'en_curso' = 'en_curso';
    if (avg !== undefined && totalWeightEvaluated >= 100) {
      status = avg >= 4.0 ? 'aprobado' : 'reprobado';
    } else if (avg !== undefined && totalWeightEvaluated >= 70 && avg >= 4.0) {
      status = 'en_curso';
    }

    return {
      courseCode: courseGrade.code,
      courseName: courseGrade.name,
      section: section?.section,
      teacherName,
      grades,
      average: avg,
      status,
      requiredAttendance: 75,
      currentAttendance: attendanceStats.percentage,
      totalClasses: attendanceStats.total,
      attendedClasses: attendanceStats.attended,
      rawEvaluations: evaluations,
    };
  });
}

export function getTermGradesFromProgram(program?: AcademicProgram | null): TermGrades {
  const courses = getEnrichedGradesFromProgram(program);
  const coursesWithAvg = courses.filter(c => typeof c.average === 'number');
  const termAverage = coursesWithAvg.length > 0
    ? Math.round((coursesWithAvg.reduce((sum, c) => sum + (c.average ?? 0), 0) / coursesWithAvg.length) * 10) / 10
    : undefined;

  const sem = program?.schedule?.semester ?? 1;
  const year = program?.schedule?.academicYear ?? 2026;
  const termName = `${sem === 1 ? 'Primer' : 'Segundo'} Semestre ${year}`;

  return {
    termName,
    courses,
    termAverage,
  };
}
