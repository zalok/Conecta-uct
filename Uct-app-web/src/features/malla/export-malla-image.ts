import { canvasToPng, drawRoundedRect, wrapTextLines } from '@/lib/png-export';
import { semesters } from '@/mocks/malla.mock';
import { demoStudent } from '@/mocks/malla-student.mock';
import type { Progress } from '@/types/malla';
import type { MallaData } from './malla-data';
import { belongsToMention } from './route-planner';

const yearLabels = ['Primer año', 'Segundo año', 'Tercer año', 'Cuarto año', 'Quinto año'];
const courseTones: Record<Progress, { fill: string; label: string }> = {
  approved: { fill: '#a9dfa3', label: 'Aprobado' },
  failed: { fill: '#e79d91', label: 'Reprobado' },
  taking: { fill: '#b0daf0', label: 'En curso' },
  pending: { fill: '#ffffff', label: 'Pendiente' },
};

export async function renderMallaToPngBlob({ state, requirements }: MallaData): Promise<Blob> {
  const columns = semesters.map(({ semester, courses }) => ({
    semester,
    courses: courses
      .filter(({ code }) => belongsToMention(code, state, requirements))
      .map((course, index) => ({ ...course, row: course.row ?? index + 1 })),
  }));
  const yearCount = Math.ceil(columns.length / 2);
  const rows = Math.max(...columns.flatMap(({ courses }) => courses.map(({ row }) => row)));
  const padding = 18;
  const cardWidth = 148;
  const cardHeight = 102;
  const columnGap = 2;
  const yearGap = 6;
  const rowGap = 4;
  const headerHeight = 58;
  const gridTop = padding + headerHeight + rowGap;
  const footerTop = gridTop + rows * (cardHeight + rowGap) + 8;
  const width = padding * 2 + columns.length * cardWidth
    + (columns.length - yearCount) * columnGap + (yearCount - 1) * yearGap;
  const height = footerTop + 30;

  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D no disponible');

  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#17212b';
  ctx.lineWidth = 1.25;
  ctx.textBaseline = 'top';

  let x = padding;
  for (let year = 0; year < yearCount; year += 1) {
    const pair = columns.slice(year * 2, year * 2 + 2);
    const headerWidth = pair.length * cardWidth + (pair.length - 1) * columnGap;

    drawRoundedRect(ctx, x, padding, headerWidth, headerHeight, 11);
    ctx.fillStyle = '#569fe2';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#101820';
    ctx.textAlign = 'center';
    ctx.font = 'bold 23px Arial, sans-serif';
    ctx.fillText(yearLabels[year]?.toUpperCase() ?? `AÑO ${year + 1}`, x + headerWidth / 2, padding + 6);

    for (const { semester, courses } of pair) {
      const center = x + cardWidth / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#101820';
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.fillText(`SEMESTRE ${semester}`, center, padding + 34);

      for (const { code, name, credits, row } of courses) {
        const y = gridTop + (row - 1) * (cardHeight + rowGap);
        const tone = courseTones[state.progress[code] ?? 'pending'];
        const grade = demoStudent.finalGrades?.[code];

        drawRoundedRect(ctx, x, y, cardWidth, cardHeight, 6);
        ctx.fillStyle = tone.fill;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#101820';
        ctx.textAlign = 'center';
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.fillText(code, center, y + 6);
        ctx.font = '12px Arial, sans-serif';
        wrapTextLines(ctx, name.toUpperCase(), cardWidth - 12, 4).forEach((line, index) => {
          ctx.fillText(line, center, y + 22 + index * 12);
        });

        ctx.font = 'bold 12px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(tone.label, x + 6, y + 72);
        if (grade !== undefined) ctx.fillText(`Nota final: ${grade.toFixed(1)}`, x + 6, y + 87);
        ctx.textAlign = 'right';
        ctx.fillText(`Créditos: ${credits ?? '—'}`, x + cardWidth - 6, y + 72);
      }

      x += cardWidth + columnGap;
    }

    x += yearGap - columnGap;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#303e4e';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Ingeniería Civil Informática · Conecta UCT · Datos de demostración', padding, footerTop);
  return canvasToPng(canvas);
}
