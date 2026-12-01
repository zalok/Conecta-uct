"use client";

import { useEffect, useId, useRef, useState } from 'react';
import { MdClose, MdContentCopy, MdDownload, MdShare } from 'react-icons/md';
import { cn } from '@/lib/utils';
import { downloadPng } from '@/lib/png-export';

interface ShareSpeedDialProps {
  label: string;
  title: string;
  filename: string;
  renderImage: () => Promise<Blob>;
  formatText?: () => string;
}

interface SpeedDialAction {
  id: string;
  label: string;
  icon: typeof MdShare;
  onClick: () => Promise<void>;
}

export function ShareSpeedDial({ label, title, filename, renderImage, formatText }: ShareSpeedDialProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<File | 'unavailable' | 'error' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const fabRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const actionInProgress = useRef(false);
  const imageRequest = useRef<Promise<File | 'error'> | null>(null);

  // Ocultar el aviso después de anunciar el resultado.
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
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

  function closeMenu() {
    setOpen(false);
    fabRef.current?.focus();
  }

  function openMenu() {
    setFocusedIndex(0);
    setFeedback(null);
    setOpen(true);
    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
      imageRequest.current = null;
      setImage('unavailable');
      return;
    }

    // Prepara el archivo antes del toque que abre el menú del sistema.
    setImage(null);
    const request = renderImage()
      .then(blob => new File([blob], filename, { type: 'image/png' }))
      .catch(() => 'error' as const);
    imageRequest.current = request;
    void request.then(file => {
      if (imageRequest.current === request) setImage(file);
    });
  }

  async function runAction(action: SpeedDialAction['onClick']) {
    // Bloquea la siguiente activación antes de que React deshabilite los botones.
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setLoading(true);
    try {
      await action();
    } finally {
      closeMenu();
      actionInProgress.current = false;
      setLoading(false);
    }
  }

  async function shareImage() {
    try {
      if (image === 'error') {
        setFeedback('No pudimos preparar la imagen. Inténtalo de nuevo.');
        return;
      }
      const files = image instanceof File ? [image] : [];
      if (!files.length || !navigator.canShare?.({ files })) {
        setFeedback(window.isSecureContext
          ? 'Este navegador no permite compartir imágenes. Usa «Descargar imagen».'
          : 'Para compartir desde el navegador, abre la app por HTTPS.');
        return;
      }
      await navigator.share({ title, files });
      setFeedback('Imagen compartida');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setFeedback('No se pudo compartir la imagen. Puedes descargarla.');
      }
    }
  }

  async function downloadImage() {
    try {
      downloadPng(image instanceof File ? image : await renderImage(), filename);
      setFeedback('Imagen PNG descargada');
    } catch {
      setFeedback('No se pudo generar la imagen');
    }
  }

  const preparingImage = image === null;
  const actions: SpeedDialAction[] = [
    { id: 'share-image', label: preparingImage ? 'Preparando imagen…' : 'Compartir imagen', icon: MdShare, onClick: shareImage },
    { id: 'download-image', label: 'Descargar imagen', icon: MdDownload, onClick: downloadImage },
  ];

  if (formatText) {
    actions.push({
      id: 'copy-text',
      label: 'Copiar texto',
      icon: MdContentCopy,
      onClick: async () => {
        try {
          await navigator.clipboard.writeText(formatText());
          setFeedback('Texto copiado');
        } catch {
          setFeedback('No se pudo copiar el texto');
        }
      },
    });
  }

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
          onClick={closeMenu}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-xs transition-opacity animate-in fade-in duration-150 motion-reduce:animate-none"
        />
      )}

      {/* Contenedor del Speed Dial (Material 3 Expressive FAB Menu) */}
      <div
        className="fixed bottom-[calc(6.25rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-40 flex flex-col items-end sm:right-8 md:bottom-6 select-none"
      >
        {/* Opciones desplegadas hacia arriba con ítems unificados squircle M3 */}
        {open && (
          <div
            id={`${id}-menu`}
            role="menu"
            aria-orientation="vertical"
            aria-labelledby={id}
            className="mb-3 flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none"
          >
            {actions.map((action, idx) => {
              const Icon = action.icon;
              const isFocused = focusedIndex === idx;
              const preparing = action.id === 'share-image' && preparingImage;

              return (
                <button
                  key={action.id}
                  ref={el => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={isFocused ? 0 : -1}
                  aria-disabled={loading || preparing}
                  onClick={() => { if (!preparing) void runAction(action.onClick); }}
                  onKeyDown={e => handleItemKeyDown(e, idx)}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-uct-border bg-uct-card px-4 py-2.5 text-sm font-semibold text-uct-base-text shadow-lg transition-all hover:border-uct-primary/60 hover:bg-uct-primary/5 focus-visible:outline-2 focus-visible:outline-uct-primary active:scale-98 aria-disabled:cursor-wait aria-disabled:opacity-70 motion-reduce:transition-none',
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
          id={id}
          ref={fabRef}
          data-tour="share"
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? `${id}-menu` : undefined}
          aria-label={open ? 'Cerrar opciones de compartir' : label}
          title={open ? 'Cerrar' : label}
          aria-disabled={loading}
          onClick={() => {
            if (loading) return;
            if (open) closeMenu();
            else openMenu();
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

      <div role="status">
        {open && preparingImage && <span className="sr-only">Preparando imagen…</span>}
        {feedback && (
          <div
            className="fixed bottom-[calc(10.5rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] right-5 z-50 max-w-[min(22rem,calc(100%_-_2.5rem))] rounded-2xl border border-uct-border bg-uct-card px-4 py-2 text-xs font-semibold text-uct-base-text shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150 sm:right-8 md:bottom-24 motion-reduce:animate-none"
          >
            {feedback}
          </div>
        )}
      </div>
    </>
  );
}
