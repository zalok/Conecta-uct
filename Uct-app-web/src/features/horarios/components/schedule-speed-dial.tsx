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
  const fabRef = useRef<HTMLButtonElement | null>(null);

  const filename = `horario-uct-${schedule.academicYear}-s${schedule.semester}.png`;

  // Auto-dismiss feedback toast
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 2400);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Cerrar con Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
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
    }
  }

  const actions: SpeedDialAction[] = [
    {
      id: 'copy-text',
      label: 'Copiar texto',
      icon: MdContentCopy,
      onClick: handleCopyText,
    },
    {
      id: 'download-image',
      label: 'Descargar imagen',
      icon: MdDownload,
      onClick: handleDownloadImage,
    },
    {
      id: 'share-image',
      label: 'Compartir imagen',
      icon: MdShare,
      onClick: handleShareImage,
    },
  ];

  return (
    <>
      {/* Backdrop tenue */}
      {open && (
        <div
          role="presentation"
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/25 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
        />
      )}

      {/* Contenedor del Speed Dial */}
      <div
        className="fixed bottom-[calc(6.25rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-40 flex flex-col items-end sm:right-8 select-none"
      >
        {/* Opciones desplegadas hacia arriba */}
        {open && (
          <div
            role="menu"
            aria-label="Opciones para compartir horario"
            className="mb-3 flex flex-col items-end gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200"
          >
            {actions.map(action => {
              const Icon = action.icon;
              return (
                <div key={action.id} className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="rounded-lg border border-uct-border bg-uct-card px-2.5 py-1 text-xs font-semibold text-uct-base-text shadow-md"
                  >
                    {action.label}
                  </span>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={loading}
                    onClick={action.onClick}
                    aria-label={action.label}
                    className={cn(
                      'flex size-11 items-center justify-center rounded-full border border-uct-border bg-uct-card text-uct-base-text shadow-md transition-all hover:border-uct-primary/60 hover:bg-uct-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-95 disabled:pointer-events-none disabled:opacity-50 sm:size-12',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* FAB Principal */}
        <button
          ref={fabRef}
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={open ? 'Cerrar opciones de compartir' : 'Compartir horario semanal'}
          title={open ? 'Cerrar' : 'Compartir horario semanal'}
          disabled={loading}
          onClick={() => setOpen(prev => !prev)}
          className={cn(
            'flex size-12 items-center justify-center rounded-full bg-uct-primary text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-uct-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary active:scale-95 sm:size-14',
            open && 'bg-uct-card text-uct-base-text border border-uct-border hover:bg-uct-card',
          )}
        >
          {open ? (
            <MdClose aria-hidden="true" className="size-6 transition-transform rotate-0" />
          ) : (
            <MdShare aria-hidden="true" className="size-5 sm:size-6" />
          )}
        </button>
      </div>

      {/* Pill de notificación breve / feedback */}
      {feedback && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(10.5rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-50 rounded-full border border-uct-border bg-uct-card px-3.5 py-1.5 text-xs font-semibold text-uct-base-text shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150 sm:right-8"
        >
          {feedback}
        </aside>
      )}
    </>
  );
}
