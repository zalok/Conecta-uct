"use client";

import { useEffect, useRef, useState } from 'react';
import { MdShare } from 'react-icons/md';
import { downloadPng } from '@/lib/png-export';

interface ShareSpeedDialProps {
  label: string;
  filename: string;
  renderImage: () => File;
}

/**
 * Botón flotante M3 de acción directa para compartir la imagen generada
 * (con respaldo automático a descarga PNG si el navegador no soporta compartir archivos).
 */
export function ShareSpeedDial({ label, filename, renderImage }: ShareSpeedDialProps) {
  const [sharing, setSharing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const actionInProgress = useRef(false);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function handleShare() {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setSharing(true);
    setFeedback(null);

    try {
      const file = renderImage();
      const shareData = { files: [file] };

      if (typeof navigator.share === 'function' && navigator.canShare?.(shareData)) {
        try {
          await navigator.share(shareData);
          setFeedback('Imagen compartida');
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') {
            return;
          }
        }
      }

      downloadPng(file, filename);
      setFeedback('Imagen PNG descargada');
    } catch {
      setFeedback('No se pudo generar la imagen');
    } finally {
      actionInProgress.current = false;
      setSharing(false);
    }
  }

  return (
    <>
      <div className="fixed bottom-[calc(6.25rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-40 sm:right-8 md:bottom-6 select-none">
        <button
          data-tour="share"
          type="button"
          aria-label={label}
          title={label}
          aria-busy={sharing}
          disabled={sharing}
          onClick={() => void handleShare()}
          className="flex size-14 cursor-pointer items-center justify-center rounded-2xl bg-uct-primary text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-uct-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary active:scale-95 disabled:cursor-wait disabled:opacity-75 motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
        >
          <MdShare aria-hidden="true" className="size-6" />
        </button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {feedback ?? ''}
      </p>

      {feedback && (
        <div
          aria-hidden="true"
          className="fixed bottom-[calc(10.5rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-50 max-w-[min(22rem,calc(100%_-_2.5rem))] rounded-2xl border border-uct-border bg-uct-card px-4 py-2 text-xs font-semibold text-uct-base-text shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150 sm:right-8 md:bottom-24 motion-reduce:animate-none"
        >
          {feedback}
        </div>
      )}
    </>
  );
}
