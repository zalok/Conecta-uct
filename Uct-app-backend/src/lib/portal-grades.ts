import { load } from 'cheerio';

export type GradeSection = {
  section: string;
  evaluations: {
    description: string; date: string; percentage: number;
    grade: number | null; gradeText: string; flagged: boolean; type: string;
  }[];
  teachers: { name: string; participation: string }[];
};
export type CourseGrades = { code: string; name: string; semester: number; sections: GradeSection[] };

function requireValue(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid portal grades');
}
const text = (value: string) => value.replace(/\s+/g, ' ').trim();
const label = (value: string) => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function sectionNumber(value: string): string {
  const match = label(value).match(/\bseccion\s+([a-z0-9_-]{1,20})\b/);
  requireValue(match);
  return match[1];
}

// Read HTML only; DataTables and the teacher accordion need no execution.
export function gradeSections(html: string): GradeSection[] {
  const $ = load(html);
  $('script,style').remove();
  const sections = new Map<string, GradeSection>();
  const teacherSections = new Set<string>();
  let currentSection = '';
  $('h1,h2,h3,h4,h5,h6,table').each((_, element) => {
    const node = $(element);
    if (element.tagName !== 'table') {
      if (/^notas\s+seccion\s+/i.test(label(node.text()))) currentSection = sectionNumber(node.text());
      return;
    }
    const headers = node.find('thead').first().find('th').map((_, th) => label($(th).text())).get();
    if (node.attr('id') === 'notas_parciales') {
      requireValue(currentSection && !sections.has(currentSection));
      requireValue(headers.join('|') === 'descripcion|fecha|porcentaje|nota|tipo evaluacion');
      const evaluations: GradeSection['evaluations'] = [];
      requireValue(node.children('tbody').length === 1);
      node.children('tbody').children('tr').each((_, tr) => {
        const cells = $(tr).children('td').map((_, td) => text($(td).text())).get();
        requireValue(cells.length === 5 && cells.every(cell => cell.length <= 1000));
        const [description, date, percentageText, gradeText, type] = cells;
        requireValue(description && date && type && /^\d+(?:[.,]\d+)?\s*%?$/.test(percentageText));
        const percentage = Number(percentageText.replace('%', '').replace(',', '.').trim());
        requireValue(percentage >= 0 && percentage <= 100);
        const numericGrade = gradeText.replace(/\(\*\)|\*/g, '').trim();
        const grade = /^\d+(?:[.,]\d+)?$/.test(numericGrade) ? Number(numericGrade.replace(',', '.')) : null;
        requireValue(grade === null || Number.isFinite(grade));
        evaluations.push({ description, date, percentage, grade, gradeText, flagged: gradeText.includes('*'), type });
      });
      requireValue(evaluations.length <= 500);
      sections.set(currentSection, { section: currentSection, evaluations, teachers: [] });
    } else if (node.closest('.contents2').length) {
      requireValue(headers.join('|') === 'nombre|participacion');
      const heading = node.closest('.item2').find('.heading2').first().text();
      requireValue(/^ver docentes\s+seccion\s+/i.test(label(heading)));
      const section = sectionNumber(heading);
      const target = sections.get(section);
      requireValue(target && !teacherSections.has(section) && node.children('tbody').length === 1);
      node.children('tbody').children('tr').each((_, tr) => {
        const cells = $(tr).children('td').map((_, td) => text($(td).text())).get();
        requireValue(cells.length === 2 && cells[0] && cells[0].length <= 300 && cells[1] && cells[1].length <= 100);
        target.teachers.push({ name: cells[0], participation: cells[1] });
      });
      requireValue(target.teachers.length <= 20);
      teacherSections.add(section);
    }
  });
  requireValue(sections.size > 0 && sections.size <= 20 && teacherSections.size === sections.size);
  return [...sections.values()];
}
