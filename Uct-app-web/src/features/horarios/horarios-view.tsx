"use client";

import { useState, useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { MdAccessTime, MdEventNote, MdMeetingRoom, MdPlace, MdInfoOutline } from 'react-icons/md';
import { useSession } from '@/components/app/session-provider';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { cn } from '@/lib/utils';
import { WEEKDAYS, classesForDay, currentScheduleDay } from './schedule';

const subscribe = () => () => {};

export function HorariosView() {
  const { academics, syncedAt } = useSession();
  const [registration, setRegistration] = useState('');
  const today = useSyncExternalStore(subscribe, currentScheduleDay, () => 1);
  const [selectedDay, setDay] = useState<number | null>(null);
  const day = selectedDay ?? today;
  const [direction, setDirection] = useState(1);
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState<'day' | 'week'>('day');
  const program = academics.programs.find(program => program.registration === registration) ?? academics.programs[0];
  const schedule = program?.schedule;
  const days = view === 'week' ? WEEKDAYS : WEEKDAYS.filter(item => item.value === day);

  return <div className="space-y-5">
    <header className="space-y-2">
      <h1 className="font-heading text-2xl font-bold tracking-tight text-uct-base-text">Mis horarios</h1>
      <p className="text-sm leading-relaxed text-uct-text-secondary">Tu semana de clases, según el portal UCT.</p>
    </header>

    {academics.programs.length > 1 ? <div className="space-y-2">
      <label htmlFor="schedule-program" className="block text-sm font-semibold text-uct-base-text">Carrera</label>
      <select id="schedule-program" value={program.registration} onChange={event => setRegistration(event.target.value)} className="min-h-12 w-full rounded-xl border border-uct-border bg-uct-card px-3 text-base text-uct-base-text focus-visible:outline-2 focus-visible:outline-uct-primary">
        {academics.programs.map(item => <option key={item.registration} value={item.registration}>{item.name} · Plan {item.plan} · Registro {item.registration}</option>)}
      </select>
    </div> : program && <p className="font-heading text-base font-semibold text-uct-base-text">{program.name}</p>}

    {schedule && <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold text-uct-base-text">{schedule.semester}° semestre · {schedule.academicYear}</p>
      {schedule.provisional && <Chip variant="gold">Horario provisional</Chip>}
    </div>}

    {!program ? <EmptySchedule title="Sin carreras asociadas" message="El portal no devolvió carreras para esta cuenta." />
      : !schedule ? <EmptySchedule title="Horario aún no disponible" message="Tu sesión todavía no incluye un horario. Vuelve a ingresar solicitando actualizar la información del portal." />
        : schedule.classes.length === 0 ? <EmptySchedule title="Sin clases registradas" message="El portal devolvió un horario vacío para esta carrera y período." />
          : <>
            {schedule.provisional && <p className="flex gap-2 text-sm leading-relaxed text-uct-text-secondary"><MdInfoOutline aria-hidden="true" className="mt-0.5 size-5 shrink-0" />El portal marca este horario como provisional. Sus bloques pueden cambiar.</p>}
            <div role="group" aria-label="Vista del horario" className="flex w-fit gap-1 rounded-xl border border-uct-border bg-uct-card p-1">
              {([{ value: 'day', label: 'Por día' }, { value: 'week', label: 'Semana completa' }] as const).map(option => <Button key={option.value} variant="ghost" aria-pressed={view === option.value} onClick={() => setView(option.value)} className={cn('min-h-11 rounded-lg px-4 motion-reduce:transition-none', view === option.value && 'bg-uct-primary-light text-uct-primary')}>{option.label}</Button>)}
            </div>
            {view === 'day' && <div role="group" aria-label="Día de la semana" className="flex gap-0.5 overflow-x-auto">
              {WEEKDAYS.map(item => <Button key={item.value} variant="ghost" aria-label={item.name} aria-pressed={day === item.value} onClick={() => { setDirection(item.value > day ? 1 : -1); setDay(item.value); }} className={cn('min-h-12 min-w-11 flex-1 rounded-xl px-0 text-sm motion-reduce:transition-none', day === item.value ? 'bg-uct-primary text-primary-foreground hover:bg-uct-primary/90 hover:text-primary-foreground' : 'text-uct-text-secondary')}>{item.short}</Button>)}
            </div>}
            <div className="space-y-6" aria-live="polite" aria-atomic="true">
              {days.map(item => {
                const blocks = classesForDay(schedule, item.value);
                return <motion.section key={`${view}-${item.value}`} initial={view === 'day' ? { opacity: 0.6, x: reducedMotion ? 0 : direction * 20 } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: reducedMotion ? 0.1 : 0.2, ease: [0.16, 1, 0.3, 1] }} aria-labelledby={`schedule-day-${item.value}`} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id={`schedule-day-${item.value}`} className="font-heading text-lg font-bold text-uct-base-text">{item.name}</h2>
                    <span className="text-xs text-uct-text-secondary">{blocks.length} {blocks.length === 1 ? 'bloque' : 'bloques'}</span>
                  </div>
                  {blocks.length === 0 ? <p className="rounded-xl border border-uct-border bg-uct-card p-5 text-sm text-uct-text-secondary">Sin clases registradas para este día.</p>
                    : <ol className="space-y-3">{blocks.map((block, index) => <li key={`${block.courseCode}-${block.startTime}-${block.section}-${block.group}-${index}`} className="space-y-3 rounded-xl border border-uct-border bg-uct-card p-5">
                      <p className="flex items-center gap-2 text-sm font-bold tabular-nums text-uct-primary"><MdAccessTime aria-hidden="true" className="size-4 shrink-0" /><time>{block.startTime}</time><span aria-hidden="true">–</span><span className="sr-only">hasta</span><time>{block.endTime}</time></p>
                      <div className="space-y-1">
                        <h3 className="break-words font-heading text-base font-semibold leading-snug text-uct-base-text">{block.courseName}</h3>
                        <p className="text-xs leading-relaxed text-uct-text-secondary">{[block.courseCode, block.section && `Sección ${block.section}`, block.group && `Grupo ${block.group}`].filter(Boolean).join(' · ')}</p>
                      </div>
                      <div className="space-y-1.5 text-sm text-uct-text-secondary">
                        <p className="flex items-start gap-2"><MdMeetingRoom aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span className="break-words">{block.room ? `Sala: ${block.room}` : 'Sala no informada'}{block.building && ` · ${block.building}`}</span></p>
                        {block.campus && <p className="flex items-start gap-2"><MdPlace aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span className="break-words">{block.campus}</span></p>}
                        {(block.periodStart || block.periodEnd) && <p className="text-xs">Período: {block.periodStart || 'Inicio no informado'} – {block.periodEnd || 'Término no informado'}</p>}
                      </div>
                    </li>)}</ol>}
                </motion.section>;
              })}
            </div>
          </>}

    <footer className="space-y-1 border-t border-uct-border pt-4 text-xs leading-relaxed text-uct-text-secondary">
      <p>Última sincronización: <time dateTime={syncedAt}>{new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Santiago' }).format(new Date(syncedAt))}</time>.</p>
      {schedule && <p>Horas locales de Santiago. Los bloques representan una semana del período indicado.</p>}
      <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-uct-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-uct-primary">Gestionar sesión y actualizar datos</Link>
    </footer>
  </div>;
}

function EmptySchedule({ title, message }: { title: string; message: string }) {
  return <section className="space-y-3 rounded-xl border border-uct-border bg-uct-card p-5">
    <MdEventNote aria-hidden="true" className="size-8 text-uct-primary" />
    <h2 className="font-heading text-lg font-semibold text-uct-base-text">{title}</h2>
    <p className="text-sm leading-relaxed text-uct-text-secondary">{message}</p>
  </section>;
}
