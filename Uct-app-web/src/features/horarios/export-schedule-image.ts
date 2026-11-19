import type { WeeklySchedule } from '@/types/schedule';
import { courseTone } from './course-palette';
import {
  classesForDay,
  layoutDayBlocks,
  scheduleHourBounds,
  visibleWeekdays,
} from './schedule';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxWidth <= 8 || maxLines <= 0) return [];

  const lines: string[] = [];
  let current = '';

  const fitWithEllipsis = (value: string) => {
    let trimmed = value.trimEnd();
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}…`;
  };

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = fitWithEllipsis(lines[maxLines - 1]);
        return lines;
      }
      current = word;
    } else {
      lines.push(fitWithEllipsis(word));
      if (lines.length === maxLines) return lines;
      current = '';
    }
  }

  if (current) {
    lines.push(
      ctx.measureText(current).width > maxWidth ? fitWithEllipsis(current) : current,
    );
  }
  return lines.slice(0, maxLines);
}

/** Genera una imagen PNG nítida del horario semanal usando Canvas nativo. */
export async function renderScheduleToPngBlob(
  schedule: WeeklySchedule,
  programName?: string,
): Promise<Blob> {
  const days = visibleWeekdays(schedule);
  const { startHour, endHour } = scheduleHourBounds(schedule);
  const totalHours = endHour - startHour;

  const width = 1080;
  const padX = 36;
  const padTop = 32;
  const headerHeight = 112;
  const gapAfterHeader = 22;
  const dayHeaderHeight = 46;
  const hourHeight = totalHours > 11 ? 62 : 70;
  const bodyHeight = totalHours * hourHeight;
  const footerHeight = 48;
  const height = padTop + headerHeight + gapAfterHeader + dayHeaderHeight + bodyHeight + footerHeight;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D no disponible');
  }
  ctx.scale(scale, scale);

  // Fondo base
  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(0, 0, width, height);

  // Cabecera institucional UCT
  const cardX = padX;
  const cardW = width - padX * 2;
  drawRoundedRect(ctx, cardX, padTop, cardW, headerHeight, 16);
  ctx.fillStyle = '#003855';
  ctx.fill();

  // Franja de acento lateral institucional
  ctx.save();
  drawRoundedRect(ctx, cardX, padTop, cardW, headerHeight, 16);
  ctx.clip();
  ctx.fillStyle = '#FEC601';
  ctx.fillRect(cardX, padTop, 6, headerHeight);
  ctx.fillStyle = '#007DBC';
  ctx.fillRect(cardX, padTop + headerHeight - 4, cardW, 4);
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Work Sans", system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('Horario semanal', cardX + 26, padTop + 24);

  const subtitle = programName?.trim() || 'Universidad Católica de Temuco';
  ctx.fillStyle = '#C7E2F0';
  ctx.font = '500 15px Roboto, system-ui, -apple-system, sans-serif';
  const subtitleLine = wrapTextLines(ctx, subtitle, cardW - 280, 1)[0] ?? subtitle;
  ctx.fillText(subtitleLine, cardX + 26, padTop + 62);

  // Pill de semestre y año
  const periodLabel = `${schedule.semester}° semestre · ${schedule.academicYear}`;
  ctx.font = '600 14px Roboto, system-ui, -apple-system, sans-serif';
  const pillW = ctx.measureText(periodLabel).width + 28;
  const pillX = cardX + cardW - pillW - 24;
  const pillY = padTop + 26;
  drawRoundedRect(ctx, pillX, pillY, pillW, 32, 16);
  ctx.fillStyle = '#007DBC';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(periodLabel, pillX + pillW / 2, pillY + 16);

  if (schedule.provisional) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FEC601';
    ctx.font = '600 13px Roboto, system-ui, -apple-system, sans-serif';
    ctx.fillText('Horario provisional', cardX + cardW - 26, padTop + 72);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Superficie del calendario
  const gridY = padTop + headerHeight + gapAfterHeader;
  const gridTotalH = dayHeaderHeight + bodyHeight;
  drawRoundedRect(ctx, cardX, gridY, cardW, gridTotalH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DCE3EA';
  ctx.lineWidth = 1;
  ctx.stroke();

  const timeColW = 74;
  const colsX = cardX + timeColW;
  const colsW = cardW - timeColW;
  const colW = colsW / days.length;
  const bodyY = gridY + dayHeaderHeight;

  ctx.save();
  drawRoundedRect(ctx, cardX, gridY, cardW, gridTotalH, 16);
  ctx.clip();

  // Fondo cabecera de días
  ctx.fillStyle = '#F3F7FA';
  ctx.fillRect(cardX, gridY, cardW, dayHeaderHeight);

  // Línea separadora cabecera días
  ctx.strokeStyle = '#DCE3EA';
  ctx.beginPath();
  ctx.moveTo(cardX, bodyY);
  ctx.lineTo(cardX + cardW, bodyY);
  ctx.stroke();

  // Etiquetas de días y líneas verticales
  for (let i = 0; i < days.length; i += 1) {
    const x = colsX + i * colW;
    ctx.strokeStyle = '#E9ECEF';
    ctx.beginPath();
    ctx.moveTo(x, gridY);
    ctx.lineTo(x, gridY + gridTotalH);
    ctx.stroke();

    ctx.fillStyle = '#003855';
    ctx.font = '700 15px "Work Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(days[i].name, x + colW / 2, gridY + dayHeaderHeight / 2);
  }

  // Eje horario y líneas horizontales
  for (let h = 0; h <= totalHours; h += 1) {
    const y = bodyY + h * hourHeight;
    if (h > 0 && h < totalHours) {
      ctx.strokeStyle = '#EEF2F6';
      ctx.beginPath();
      ctx.moveTo(colsX, y);
      ctx.lineTo(cardX + cardW, y);
      ctx.stroke();
    }
    if (h < totalHours) {
      const label = `${String(startHour + h).padStart(2, '0')}:00`;
      ctx.fillStyle = '#495057';
      ctx.font = '600 12px Roboto, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(label, colsX - 10, y + 6);
    }
  }
  ctx.textAlign = 'left';

  // Bloques por día
  const minBound = startHour * 60;
  const totalMinutes = totalHours * 60;

  for (let dayIdx = 0; dayIdx < days.length; dayIdx += 1) {
    const positioned = layoutDayBlocks(classesForDay(schedule, days[dayIdx].value));
    const dayX = colsX + dayIdx * colW;

    for (const item of positioned) {
      const tone = courseTone(item.block.courseCode);
      const subW = colW / item.colCount;
      const bx = dayX + item.colIndex * subW + 4;
      const bw = Math.max(24, subW - 8);
      const by = bodyY + ((item.startMin - minBound) / totalMinutes) * bodyHeight + 2;
      const bh = Math.max(
        26,
        ((item.endMin - item.startMin) / totalMinutes) * bodyHeight - 4,
      );

      drawRoundedRect(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = tone.canvasBg;
      ctx.fill();
      ctx.strokeStyle = tone.canvasBorder;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Barra lateral de color
      ctx.save();
      drawRoundedRect(ctx, bx, by, bw, bh, 8);
      ctx.clip();
      ctx.fillStyle = tone.canvasAccent;
      ctx.fillRect(bx, by, 4, bh);

      const textX = bx + 9;
      const textMaxW = bw - 14;
      let cursorY = by + 6;

      ctx.fillStyle = tone.canvasTitle;
      ctx.font = item.colCount > 1
        ? '700 11px "Work Sans", system-ui, -apple-system, sans-serif'
        : '700 12.5px "Work Sans", system-ui, -apple-system, sans-serif';
      const maxTitleLines = bh >= 76 ? 3 : bh >= 52 ? 2 : 1;
      const titleLines = wrapTextLines(ctx, item.block.courseName, textMaxW, maxTitleLines);
      const lineStep = item.colCount > 1 ? 13 : 15;
      for (const line of titleLines) {
        if (cursorY + lineStep > by + bh - 4) break;
        ctx.fillText(line, textX, cursorY);
        cursorY += lineStep;
      }

      if (cursorY + 14 <= by + bh - 4) {
        ctx.fillStyle = tone.canvasMeta;
        ctx.font = '500 11px Roboto, system-ui, -apple-system, sans-serif';
        const roomText = item.block.room.trim() ? ` · Sala ${item.block.room.trim()}` : '';
        const metaText = `${item.block.startTime}–${item.block.endTime}${roomText}`;
        const metaLine = wrapTextLines(ctx, metaText, textMaxW, 1)[0];
        if (metaLine) {
          ctx.fillText(metaLine, textX, cursorY + 2);
        }
      }

      ctx.restore();
    }
  }

  ctx.restore();

  // Pie de imagen
  const footerY = gridY + gridTotalH + 18;
  ctx.fillStyle = '#495057';
  ctx.font = '600 12px Roboto, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Conecta UCT · Horario semanal', cardX + 4, footerY);
  ctx.textAlign = 'right';
  ctx.fillText('Horas locales de Santiago', cardX + cardW - 4, footerY);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('No pudimos generar la imagen del horario'));
      }
    }, 'image/png');
  });
}

export function downloadSchedulePng(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
