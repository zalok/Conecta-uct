"use client";

import { useEffect, useRef, useState } from 'react';
import { MdClose, MdContentCopy, MdDownload, MdShare } from 'react-icons/md';
import { cn } from '@/lib/utils';
import type { WeeklySchedule } from '@/types/schedule';
import {
  downloadSchedulePng,
  renderScheduleToPngBlob,
} from '../export-schedule-image';
import { formatScheduleAsText } from '../schedule';

interface ScheduleSpeedDialProps {
  schedule: WeeklySchedule;
  programName?: string;
}

interface SpeedDialAction {
  id: string;
  label: string;
  icon: typeof MdShare;
  onClick: () => Promise<void> | void;
}

export function ScheduleSpeedDial({ schedule, programName }: ScheduleSpeedDialProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const fabRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filename = `horario-uct-${schedule.academicYear}-s${schedule.semester}.png`;

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 2400);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Foco en el primer ítem al abrir
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        itemRefs.current[0]?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Cerrar con Escape en ventana
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        fabRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  async function handleShareImage() {
    setLoading(true);
    try {
      const blob = await renderScheduleToPngBlob(schedule, programName);
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'Horario semanal UCT',
          files: [file],
        });
        setFeedback('Horario compartido');
      } else {
        downloadSchedulePng(blob, filename);
        setFeedback('Imagen descargada');
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setFeedback('No se pudo compartir la imagen');
      }
    } finally {
      setLoading(false);
      setOpen(false);
      fabRef.current?.focus();
    }
  }

  async function handleDownloadImage() {
    setLoading(true);
    try {
      const blob = await renderScheduleToPngBlob(schedule, programName);
      downloadSchedulePng(blob, filename);
      setFeedback('Imagen PNG descargada');
    } catch {
      setFeedback('No se pudo generar la imagen');
    } finally {
      setLoading(false);
      setOpen(false);
      fabRef.current?.focus();
    }
  }

  async function handleCopyText() {
    try {
      const text = formatScheduleAsText(schedule, programName);
      await navigator.clipboard.writeText(text);
      setFeedback('Horario copiado en texto');
    } catch {
      setFeedback('No se pudo copiar el texto');
    } finally {
      setOpen(false);
      fabRef.current?.focus();
    }
  }

  const actions: SpeedDialAction[] = [
    {
      id: 'share-image',
      label: 'Compartir imagen',
      icon: MdShare,
      onClick: handleShareImage,
    },
    {
      id: 'download-image',
      label: 'Descargar imagen',
      icon: MdDownload,
      onClick: handleDownloadImage,
    },
    {
      id: 'copy-text',
      label: 'Copiar texto',
      icon: MdContentCopy,
      onClick: handleCopyText,
    },
  ];

  function handleItemKeyDown(event: React.KeyboardEvent, index: number) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % actions.length;
      setFocusedIndex(next);
      itemRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + actions.length) % actions.length;
      setFocusedIndex(prev);
      itemRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setFocusedIndex(0);
      itemRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = actions.length - 1;
      setFocusedIndex(last);
      itemRefs.current[last]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      fabRef.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <>
      {/* Backdrop tenue */}
      {open && (
        <div
          role="presentation"
          aria-hidden="true"
          onClick={() => {
            setOpen(false);
            fabRef.current?.focus();
          }}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        />
      )}

      {/* Contenedor del Speed Dial (Material 3 Expressive FAB Menu) */}
      <div
        className="fixed bottom-[calc(6.25rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-40 flex flex-col items-end sm:right-8 select-none"
      >
        {/* Opciones desplegadas hacia arriba con ítems unificados squircle M3 */}
        {open && (
          <div
            id="schedule-fab-menu"
            role="menu"
            aria-orientation="vertical"
            aria-labelledby="schedule-fab-trigger"
            className="mb-3 flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none"
          >
            {actions.map((action, idx) => {
              const Icon = action.icon;
              const isFocused = focusedIndex === idx;

              return (
                <button
                  key={action.id}
                  ref={el => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={isFocused ? 0 : -1}
                  disabled={loading}
                  onClick={action.onClick}
                  onKeyDown={e => handleItemKeyDown(e, idx)}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-uct-border bg-uct-card px-4 py-2.5 text-sm font-semibold text-uct-base-text shadow-lg transition-all hover:border-uct-primary/60 hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-98 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none',
                  )}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-uct-primary" />
                  <span className="whitespace-nowrap">{action.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* FAB Principal squircle M3 */}
        <button
          id="schedule-fab-trigger"
          ref={fabRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls="schedule-fab-menu"
          aria-label={open ? 'Cerrar opciones de compartir' : 'Compartir horario semanal'}
          title={open ? 'Cerrar' : 'Compartir horario semanal'}
          disabled={loading}
          onClick={() => {
            setOpen(prev => {
              const next = !prev;
              if (next) setFocusedIndex(0);
              return next;
            });
          }}
          className={cn(
            'flex size-14 cursor-pointer items-center justify-center rounded-2xl bg-uct-primary text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-uct-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary active:scale-95 motion-reduce:transition-none',
            open && 'border border-uct-border bg-uct-card text-uct-base-text hover:bg-uct-card',
          )}
        >
          {open ? (
            <MdClose aria-hidden="true" className="size-6 transition-transform rotate-0" />
          ) : (
            <MdShare aria-hidden="true" className="size-6" />
          )}
        </button>
      </div>

      {/* Región de estado accesible para lectores de pantalla */}
      {feedback && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(10.5rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-50 rounded-2xl border border-uct-border bg-uct-card px-4 py-2 text-xs font-semibold text-uct-base-text shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150 sm:right-8 motion-reduce:animate-none"
        >
          {feedback}
        </aside>
      )}
    </>
  );
}
