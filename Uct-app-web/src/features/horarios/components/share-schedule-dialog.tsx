"use client";

import Image from 'next/image';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { MdContentCopy, MdDownload, MdShare, MdSms } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import type { WeeklySchedule } from '@/types/schedule';
import {
  downloadSchedulePng,
  renderScheduleToPngBlob,
} from '../export-schedule-image';
import { formatScheduleAsText } from '../schedule';

interface ShareScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: WeeklySchedule;
  programName?: string;
}

const subscribeNoop = () => () => {};

export function ShareScheduleDialog({
  open,
  onOpenChange,
  schedule,
  programName,
}: ShareScheduleDialogProps) {
  const [preview, setPreview] = useState<{
    key: string;
    blob: Blob;
    url: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const canWebShare = useSyncExternalStore(
    subscribeNoop,
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
    () => false,
  );

  const scheduleKey = `${schedule.academicYear}-${schedule.semester}-${schedule.classes.length}-${programName ?? ''}`;
  const activePreview = preview?.key === scheduleKey ? preview : null;
  const filename = `horario-uct-${schedule.academicYear}-s${schedule.semester}.png`;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    renderScheduleToPngBlob(schedule, programName)
      .then(blob => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview({ key: scheduleKey, blob, url: objectUrl });
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError('No pudimos generar la imagen del horario.');
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [open, programName, schedule, scheduleKey]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setStatus('');
      setError(null);
    }
    onOpenChange(nextOpen);
  }

  async function handleShareImage() {
    if (!activePreview) return;
    const file = new File([activePreview.blob], filename, { type: 'image/png' });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: 'Horario semanal UCT',
          files: [file],
        });
        setStatus('Horario compartido.');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    downloadSchedulePng(activePreview.blob, filename);
    setStatus('Imagen PNG descargada.');
  }

  function handleDownloadPng() {
    if (!activePreview) return;
    downloadSchedulePng(activePreview.blob, filename);
    setStatus('Imagen PNG descargada.');
  }

  async function handleCopyText() {
    try {
      const text = formatScheduleAsText(schedule, programName);
      await navigator.clipboard.writeText(text);
      setStatus('Horario copiado en texto.');
    } catch {
      setStatus('No pudimos copiar el texto.');
    }
  }

  async function handleShareText() {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: 'Horario semanal UCT',
        text: formatScheduleAsText(schedule, programName),
      });
      setStatus('Texto compartido.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatus('No pudimos compartir el texto.');
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-lg font-bold text-uct-base-text">
            Compartir horario semanal
          </DialogTitle>
          <DialogDescription className="text-xs text-uct-text-secondary">
            Descarga la imagen del calendario o comparte tus bloques en texto.
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border border-uct-border bg-uct-bg p-2">
          {error ? (
            <p role="alert" className="py-10 text-center text-xs text-uct-danger-text">
              {error}
            </p>
          ) : activePreview ? (
            <Image
              src={activePreview.url}
              alt="Vista previa del horario semanal"
              width={1080}
              height={840}
              unoptimized
              className="h-auto max-h-56 w-full rounded-lg object-contain"
            />
          ) : (
            <Skeleton className="h-44 w-full rounded-lg" />
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            disabled={!activePreview}
            onClick={handleShareImage}
            className="min-h-11 bg-uct-primary text-primary-foreground hover:bg-uct-primary/90 sm:col-span-2"
          >
            <MdShare aria-hidden="true" className="size-4" />
            <span>Compartir imagen</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={!activePreview}
            onClick={handleDownloadPng}
            className="min-h-11"
          >
            <MdDownload aria-hidden="true" className="size-4" />
            <span>Descargar PNG</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleCopyText}
            className="min-h-11"
          >
            <MdContentCopy aria-hidden="true" className="size-4" />
            <span>Copiar texto</span>
          </Button>

          {canWebShare && (
            <Button
              type="button"
              variant="outline"
              onClick={handleShareText}
              className="min-h-11 sm:col-span-2"
            >
              <MdSms aria-hidden="true" className="size-4" />
              <span>Compartir texto</span>
            </Button>
          )}
        </div>

        <p role="status" aria-live="polite" className="min-h-4 text-center text-xs font-medium text-uct-primary">
          {status}
        </p>

        <DialogFooter>
          <DialogClose render={<Button variant="outline" className="min-h-11" />}>
            Cerrar
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
