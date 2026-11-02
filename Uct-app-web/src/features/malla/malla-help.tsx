"use client";

import { Dialog } from '@base-ui/react/dialog';

export function MallaHelp({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Backdrop className="malla-backdrop fixed inset-0 z-modal bg-black/60" />
      <Dialog.Popup className="malla-dialog fixed left-1/2 top-1/2 z-modal max-h-[85dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-y-auto rounded-xl bg-uct-card p-5 text-uct-base-text shadow-xl outline-none">
        <Dialog.Title className="font-heading text-xl font-bold">Cómo funciona Mi malla</Dialog.Title>
        <Dialog.Description className="text-sm text-uct-text-secondary">Consulta tu avance y los ramos disponibles para los próximos dos semestres con datos de demostración.</Dialog.Description>
        <ul className="space-y-3 text-sm leading-relaxed">
          <li><strong>Toca un ramo.</strong> Se destacan sus prerrequisitos y dependientes, sin flechas. Los prerrequisitos, dependientes y el aviso de semestres posteriores se consultan dentro del detalle. Los demás ramos se oscurecen; toca el mismo para volver a verlos todos.</li>
          <li><strong>Ver detalle.</strong> Mantén presionado un ramo hasta completar la barra. Con teclado, usa F2.</li><li><strong>Consulta ambos semestres.</strong> La disponibilidad se limita a los dos períodos siguientes. Las tarjetas apagadas dependen de aprobar lo que cursas. Tócalas para abrir su información en un modal.</li>
          <li><strong>Notas ficticias.</strong> Los aprobados tienen nota desde 4.0 hasta 7.0; los reprobados, inferior a 4.0. En curso y pendientes no tienen nota final.</li>
        </ul>
        <details className="text-sm"><summary className="min-h-11 cursor-pointer py-3 font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary">Indicadores y límites</summary><div className="space-y-3 text-uct-text-secondary"><p>Avance, egreso y carga usan el registro académico. Egreso estima los años restantes: dos semestres equivalen a un año; ≥ y parcial indican un mínimo cuando hay pendientes sin resolver. No garantiza fecha de término. La malla es de consulta: no permite cambiar aprobaciones, reprobaciones, créditos ni elegir ramos.</p><p>La carga suma los créditos en curso: baja hasta 15, media hasta 24, alta hasta 30 y sobrecarga sobre 30. Es una referencia del prototipo, no normativa institucional.</p><p>La disponibilidad respeta requisitos, mención y oferta impar o par. Las tarjetas apagadas indican una condición futura, no una aprobación registrada. Los requisitos o créditos desconocidos permanecen por confirmar.</p></div></details>
        <Dialog.Close className="min-h-11 w-full rounded-xl bg-uct-primary text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">Entendido</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
