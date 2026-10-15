"use client";

import { useEffect } from 'react';
import { Dialog } from '@base-ui/react/dialog';

const TUTORIAL_KEY = 'uct.curriculum.tutorial.v1';

export function MallaHelp({ open, onOpenChange, ready }: { open: boolean; onOpenChange: (open: boolean) => void; ready: boolean }) {
  useEffect(() => {
    if (!ready) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try { if (window.localStorage.getItem(TUTORIAL_KEY) !== 'seen') onOpenChange(true); }
      catch { /* La guía sigue disponible desde el encabezado. */ }
    });
    return () => { active = false; };
  }, [ready, onOpenChange]);

  function changeOpen(value: boolean) {
    if (!value) { try { window.localStorage.setItem(TUTORIAL_KEY, 'seen'); } catch { /* Disponible en esta sesión. */ } }
    onOpenChange(value);
  }
  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog fixed z-modal left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md max-h-[85dvh] overflow-y-auto rounded-xl bg-uct-card p-5 text-uct-base-text shadow-xl outline-none space-y-4">
        <Dialog.Title className="font-heading font-bold text-xl">Organiza tu malla</Dialog.Title>
        <Dialog.Description className="text-sm text-uct-text-secondary">Explora el efecto de aprobar ramos y prepara tu próximo período con datos locales.</Dialog.Description>
        <ol className="list-decimal pl-5 space-y-3 text-sm leading-relaxed">
          <li><strong>Mi malla.</strong> Toca un ramo habilitado para considerarlo pasado. Sus dependientes se habilitan cuando cumples todos los requisitos.</li>
          <li><strong>Consulta los detalles.</strong> Mantén presionado o usa &ldquo;Ver requisitos y detalle&rdquo;. Los ramos bloqueados también se pueden consultar.</li>
          <li><strong>Planificar.</strong> Elige hasta 30 créditos por semestre, revisa los sugeridos y explora tu ruta futura. Los créditos desconocidos requieren revisión manual.</li>
          <li><strong>Guarda tu selección.</strong> Se conserva en este navegador. Seleccionar para cursar y considerar pasado son acciones distintas; tu expediente no cambia.</li>
        </ol>
        <Dialog.Close className="w-full min-h-11 rounded-xl bg-uct-primary text-primary-foreground text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">Entendido</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
