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
        <Dialog.Title className="font-heading font-bold text-xl">Cómo funciona Mi malla</Dialog.Title>
        <Dialog.Description className="text-sm text-uct-text-secondary">Calcula tu progreso y prepara tu próximo período con datos de demostración. La simulación no modifica tu avance registrado.</Dialog.Description>
        <ol className="list-decimal pl-5 space-y-3 text-sm leading-relaxed">
          <li><strong>Mi malla.</strong> Consulta las asignaturas por semestre y sus estados Aprobado, Reprobado o En curso. Los estados de demostración se transcribieron de la imagen proporcionada. Activa Habilitar edición para marcar aprobaciones simuladas; en un ramo en curso, el primer toque aprueba y el siguiente reprueba en simulación. En los demás, el segundo toque deshace la aprobación. Los disponibles aparecen en naranjo y se ofrecen en Planificar según su semestre. Mantén presionado hasta completar la barra para ver los requisitos.</li>
          <li><strong>Avance.</strong> En Mi malla solo cuenta los ramos aprobados del avance de demostración. Las aprobaciones simuladas cambian las tarjetas y la disponibilidad de Planificar; los indicadores conservan los datos del avance registrado.</li>
          <li><strong>Egreso y atrasos.</strong> En Mi malla, la estimación parte del período del avance de demostración. Los semestres restantes incluyen ese período inicial. La estimación supone aprobar al finalizar cada período y respeta requisitos, oferta par o impar y un máximo de 30 créditos. Si dejas ramos pendientes, sus cadenas pueden extender el egreso. Dos semestres de atraso equivalen a un año; más de dos, a más de un año. No garantiza la ruta más corta ni una fecha de término.</li>
          <li><strong>Egreso en años.</strong> La tarjeta convierte los semestres restantes a años: dos semestres equivalen a un año, y un semestre a medio año. Por ejemplo, ocho semestres se muestran como 4 años y siete como 3,5 años.</li>
          <li><strong>Proyección parcial.</strong> El símbolo ≥ indica un mínimo de años cuando quedan ramos sin proyectar. Consulta los requisitos en el detalle de cada ramo.</li>
          <li><strong>Carga académica.</strong> La tarjeta muestra los SCT cursando sobre una referencia de 30 y una badge con el nivel de carga. Solo suma los ramos cursando, por separado de las selecciones de Planificar. La escala es orientativa: baja de 0 a 15, media de 16 a 24, alta de 25 a 30 y sobrecarga sobre 30. Los créditos sin confirmar hacen que la carga sea parcial; estos umbrales no representan normativa institucional.</li>
          <li><strong>Consulta los detalles.</strong> Mantén presionado el nombre o toca el código de la asignatura. Los ramos bloqueados tienen borde discontinuo y fondo atenuado y también se pueden consultar.</li>
          <li><strong>Planificar.</strong> Elige Primer semestre o Segundo semestre. Puedes seleccionar ramos de cualquier nivel de la malla que cumplan sus prerrequisitos, correspondan a tu mención y se ofrezcan en ese período. La oferta del prototipo es impar en el primero y par en el segundo. El máximo es 30 créditos; los aprobados, incluso en simulación, y en curso no se seleccionan otra vez, salvo que simules reprobar uno en curso. Al cambiar de semestre se retiran las selecciones que no correspondan a su oferta.</li>
          <li><strong>Guarda tu selección.</strong> Se conserva en este navegador. Seleccionar no aprueba ni inscribe ramos y tu avance registrado no cambia.</li>
        </ol>
        <Dialog.Close className="w-full min-h-11 rounded-xl bg-uct-primary text-primary-foreground text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary">Entendido</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
