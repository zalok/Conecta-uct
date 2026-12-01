import { canvasToPngFile, drawRoundedRect, wrapTextLines } from '@/lib/png-export';
import type { SolicitudAtencion } from '@/types/atencion';
import type { WeeklySchedule, WeeklyScheduleClass } from '@/types/schedule';
import { courseTone } from './course-palette';
import {
  addDaysToIso,
  classesForDay,
  layoutDayTimeline,
  scheduleHourBounds,
  timeToMinutes,
  visibleWeekdays,
  weekDatesForGrid,
} from './schedule';

export interface ScheduleImageExportOptions {
  programName?: string;
  weekStartIso?: string;
  weekRangeLabel?: string;
  appointments?: readonly SolicitudAtencion[];
}

interface CanvasCardStyle {
  bg: string;
  border: string;
  accent: string;
  titleColor: string;
  metaColor: string;
  dashedBorder?: boolean;
}

type ExportTimelineItem =
  | {
      kind: 'class';
      block: WeeklyScheduleClass;
      startMin: number;
      endMin: number;
      sortKey: string;
    }
  | {
      kind: 'appointment';
      appointment: SolicitudAtencion;
      startMin: number;
      endMin: number;
      sortKey: string;
    };

function appointmentCanvasTone(estado: SolicitudAtencion['estado']): CanvasCardStyle & { tag: string } {
  if (estado === 'Realizada') {
    return {
      bg: '#EAF7F5',
      border: '#0F766E',
      accent: '#0F766E',
      titleColor: '#134E4A',
      metaColor: '#115E59',
      dashedBorder: true,
      tag: 'Realizada',
    };
  }
  if (estado === 'Confirmada') {
    return {
      bg: '#EAF8F0',
      border: '#047857',
      accent: '#047857',
      titleColor: '#064E3B',
      metaColor: '#065F46',
      dashedBorder: true,
      tag: 'Cita',
    };
  }
  if (estado === 'Reprogramada por docente') {
    return {
      bg: '#EBF4FE',
      border: '#1D4ED8',
      accent: '#1D4ED8',
      titleColor: '#1E3A8A',
      metaColor: '#1E40AF',
      dashedBorder: true,
      tag: 'Reprog.',
    };
  }
  return {
    bg: '#FEF7E6',
    border: '#B45309',
    accent: '#B45309',
    titleColor: '#78350F',
    metaColor: '#92400E',
    dashedBorder: true,
    tag: 'Pendiente',
  };
}

function drawTimelineCard(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  colCount: number,
  title: string,
  meta: string,
  style: CanvasCardStyle,
) {
  const { x: bx, y: by, w: bw, h: bh } = rect;

  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = style.bg;
  ctx.fill();

  ctx.save();
  if (style.dashedBorder) ctx.setLineDash([5, 3]);
  ctx.strokeStyle = style.border;
  ctx.lineWidth = style.dashedBorder ? 1.25 : 1;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, bx, by, bw, bh, 8);
  ctx.clip();
  ctx.fillStyle = style.accent;
  ctx.fillRect(bx, by, 4, bh);

  const textX = bx + 9;
  const textMaxW = bw - 14;
  let cursorY = by + 6;

  ctx.fillStyle = style.titleColor;
  ctx.font = colCount > 1
    ? '700 11px "Work Sans", system-ui, -apple-system, sans-serif'
    : '700 12.5px "Work Sans", system-ui, -apple-system, sans-serif';
  const maxTitleLines = bh >= 76 ? 3 : bh >= 52 ? 2 : 1;
  const titleLines = wrapTextLines(ctx, title, textMaxW, maxTitleLines);
  const lineStep = colCount > 1 ? 13 : 15;
  for (const line of titleLines) {
    if (cursorY + lineStep > by + bh - 4) break;
    ctx.fillText(line, textX, cursorY);
    cursorY += lineStep;
  }

  if (meta && cursorY + 14 <= by + bh - 4) {
    ctx.fillStyle = style.metaColor;
    ctx.font = '500 11px Roboto, system-ui, -apple-system, sans-serif';
    const metaLine = wrapTextLines(ctx, meta, textMaxW, 1)[0];
    if (metaLine) {
      ctx.fillText(metaLine, textX, cursorY + 2);
    }
  }

  ctx.restore();
}

/** Genera una imagen PNG nítida del horario semanal (clases + citas de la semana) usando Canvas nativo. */
export function renderScheduleToPngFile(
  schedule: WeeklySchedule,
  filename: string,
  options: ScheduleImageExportOptions = {},
): File {
  const appointments = options.appointments ?? [];
  const weekStartIso = options.weekStartIso ?? '';
  const sundayIso = weekStartIso ? addDaysToIso(weekStartIso, 6) : '';
  const hasSundayAppointment =
    Boolean(sundayIso) && appointments.some((app) => app.fechaIso === sundayIso);

  const days = weekDatesForGrid(
    weekStartIso,
    visibleWeekdays(schedule, hasSundayAppointment),
  );
  const weekIsoSet = new Set(days.map((d) => d.isoDate).filter(Boolean));
  const weekAppointments = appointments.filter(
    (app) => app.fechaIso && weekIsoSet.has(app.fechaIso) && app.horaInicio && app.horaFin,
  );

  const { startHour, endHour } = scheduleHourBounds(
    schedule,
    weekAppointments.map((app) => ({
      startTime: app.horaInicio!,
      endTime: app.horaFin!,
    })),
  );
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

  const baseSubtitle = options.programName?.trim() || 'Universidad Católica de Temuco';
  const subtitle = options.weekRangeLabel
    ? `${baseSubtitle} · Semana ${options.weekRangeLabel}`
    : baseSubtitle;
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
    const dayLabel = days[i].dayNumber ? `${days[i].name} ${days[i].dayNumber}` : days[i].name;
    ctx.fillText(dayLabel, x + colW / 2, gridY + dayHeaderHeight / 2);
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

  // Bloques (clases + citas docentes de la semana) por día
  const minBound = startHour * 60;
  const totalMinutes = totalHours * 60;

  for (let dayIdx = 0; dayIdx < days.length; dayIdx += 1) {
    const day = days[dayIdx];
    const dayClassItems: ExportTimelineItem[] = classesForDay(schedule, day.value).map((block) => ({
      kind: 'class',
      block,
      startMin: timeToMinutes(block.startTime),
      endMin: timeToMinutes(block.endTime),
      sortKey: `0-${block.startTime}-${block.courseCode}-${block.section}`,
    }));
    const dayAppointmentItems: ExportTimelineItem[] = day.isoDate
      ? weekAppointments
          .filter((app) => app.fechaIso === day.isoDate)
          .map((appointment) => ({
            kind: 'appointment',
            appointment,
            startMin: timeToMinutes(appointment.horaInicio!),
            endMin: timeToMinutes(appointment.horaFin!),
            sortKey: `1-${appointment.horaInicio}-${appointment.id}`,
          }))
      : [];

    const positioned = layoutDayTimeline([...dayClassItems, ...dayAppointmentItems]);
    const dayX = colsX + dayIdx * colW;

    for (const item of positioned) {
      const subW = colW / item.colCount;
      const rect = {
        x: dayX + item.colIndex * subW + 4,
        w: Math.max(24, subW - 8),
        y: bodyY + ((item.startMin - minBound) / totalMinutes) * bodyHeight + 2,
        h: Math.max(26, ((item.endMin - item.startMin) / totalMinutes) * bodyHeight - 4),
      };

      if (item.kind === 'appointment') {
        const { appointment } = item;
        const tone = appointmentCanvasTone(appointment.estado);
        const locationText = appointment.ubicacion?.trim() ? ` · ${appointment.ubicacion.trim()}` : '';
        drawTimelineCard(
          ctx,
          rect,
          item.colCount,
          `${tone.tag} · ${appointment.docenteNombre}`,
          `${appointment.horaInicio}–${appointment.horaFin}${locationText}`,
          tone,
        );
      } else {
        const tone = courseTone(item.block.courseCode);
        const roomText = item.block.room.trim() ? ` · Sala ${item.block.room.trim()}` : '';
        drawTimelineCard(
          ctx,
          rect,
          item.colCount,
          item.block.courseName,
          `${item.block.startTime}–${item.block.endTime}${roomText}`,
          {
            bg: tone.canvasBg,
            border: tone.canvasBorder,
            accent: tone.canvasAccent,
            titleColor: tone.canvasTitle,
            metaColor: tone.canvasMeta,
          },
        );
      }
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

  return canvasToPngFile(canvas, filename);
}
