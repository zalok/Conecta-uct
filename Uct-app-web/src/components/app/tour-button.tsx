"use client";

import { useEffect, useRef } from "react";
import type { DriveStep, Driver } from "driver.js";
import { MdOutlineHelpOutline } from "react-icons/md";
import { toast } from "sonner";
import { isReducedMotionActive } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

type Tour = {
  name: string;
  steps: [target: string, title: string, description: string][];
};

const tours: Record<string, Tour | undefined> = {
  "/": {
    name: "Inicio",
    steps: [
      ["agenda", "Tu jornada de hoy", "Consulta las clases de hoy y abre Horarios para ver la semana."],
      ["grades", "Mis notas", "En Salud Académica, «Ver detalle» abre tus notas y la asistencia disponible."],
      ["shortcuts", "Servicios y portales", "Cambia de pestaña para ver los servicios frecuentes o los portales institucionales."],
      ["navigation", "Muévete por la app", "Usa esta barra para volver a Inicio o ir a Horarios, Campus, Malla y Perfil."],
    ],
  },
  "/horarios": {
    name: "Horarios",
    steps: [
      ["week", "Cambia de semana", "Usa las flechas para consultar otra semana."],
      ["class", "Detalle de una clase", "Toca un bloque para consultar la asignatura, el horario y la sala cuando esté informada."],
      ["empty-schedule", "Disponibilidad del horario", "Aquí puedes ver si tu cuenta tiene una carrera y clases registradas para este período."],
      ["share", "Comparte tu horario", "Toca este botón para compartir o descargar tu horario semanal como imagen."],
    ],
  },
  "/malla": {
    name: "Mi malla",
    steps: [
      ["malla-semester", "Elige un semestre", "Usa las flechas o el selector para recorrer los semestres de tu malla."],
      ["malla-courses", "Consulta un ramo", "Toca un ramo para destacar los que habilita. Para ver el detalle, mantén presionado en móvil o tablet, usa «Ver detalle» en escritorio o pulsa F2 con el teclado."],
      ["malla-next", "Próximos dos semestres", "Aquí puedes consultar los próximos períodos y la disponibilidad de ramos según tu historial."],
      ["malla-help", "Practica los gestos", "Esta ayuda incluye una tarjeta de ejemplo para practicar y una leyenda de los estados."],
      ["share", "Comparte tu malla", "Toca este botón para compartir o descargar la malla completa como imagen."],
      ["malla-status", "Disponibilidad de Mi malla", "Este aviso te indica si hay una malla para tu plan o si debes volver a intentarlo."],
    ],
  },
  "/campus": {
    name: "Campus",
    steps: [
      ["campus-launcher", "Salas y edificios", "Abre el buscador para encontrar una sala. Al final del panel, «Edificios» despliega el directorio."],
      ["campus-input", "Busca una sala", "Escribe el código de la sala o el nombre del edificio para filtrar los resultados."],
      ["directory", "Directorio de edificios", "En «Edificios» puedes elegir un edificio de la lista para ubicarlo en el mapa."],
    ],
  },
};

function campusLocationSteps(): DriveStep[] {
  const detail = '[data-tour="campus-detail"]';
  const detailStep: DriveStep = {
    element: detail,
    waitForElement: 2000,
    popover: { title: "Detalle de la ubicación", description: "Aquí puedes consultar los datos de la ubicación seleccionada. Al finalizar, la ficha queda abierta para que sigas explorando." },
  };
  if (document.querySelector(detail)) return [detailStep];

  const map = document.querySelector('[data-tour="map"]');
  if (!map?.querySelector('[data-tour="campus-marker"]')) return [];
  return [{
    element: map,
    disableActiveInteraction: false,
    advanceOn: {
      event: "campus:building-selected",
      when: (_, __, { event }) => {
        // El detalle anterior puede seguir montado durante su animación de salida.
        detailStep.element = `${detail}[data-building="${CSS.escape((event as CustomEvent<string>).detail)}"]`;
        return true;
      },
    },
    popover: {
      title: "Ubica un edificio",
      instruction: "Toca un marcador del mapa o enfócalo y pulsa Enter.",
    },
  }, detailStep];
}

export function TourButton({ pathname, className }: { pathname: string; className?: string }) {
  const tour = tours[pathname];
  const active = useRef<Driver | null>(null);
  useEffect(() => () => active.current?.destroy(), []);
  if (!tour) return null;

  async function start(button: HTMLButtonElement, tour: Tour) {
    try {
      const { driver } = await import("driver.js");
      if (!button.isConnected || !button.getClientRects().length || active.current) return;

      const steps: DriveStep[] = tour.steps.flatMap(([target, title, description]) => {
        const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`);
        const element = Array.from(candidates).find((node) => node.getClientRects().length > 0);
        return element ? [{ element, popover: { title, description } }] : [];
      });
      if (pathname === "/campus") steps.push(...campusLocationSteps());
      if (!steps.length) {
        toast.info("El contenido aún se está cargando. Vuelve a abrir la ayuda en un momento.");
        return;
      }

      const reduceMotion = isReducedMotionActive();
      active.current = driver({
        steps,
        animate: !reduceMotion,
        smoothScroll: !reduceMotion,
        disableActiveInteraction: true,
        skipMissingElement: true,
        popoverClass: "uct-tour",
        showProgress: true,
        progressText: "Paso {{current}} de {{total}}",
        nextBtnText: "Siguiente",
        prevBtnText: "Anterior",
        doneBtnText: "Finalizar",
        closeBtnLabel: "Cerrar",
        onDestroyed() {
          active.current = null;
          if (button.isConnected) button.focus({ preventScroll: true });
        },
      });
      active.current.drive();
    } catch {
      if (button.isConnected) toast.error("No se pudo abrir el tutorial. Inténtalo de nuevo.");
    }
  }

  const label = `Ver tutorial de ${tour.name}`;
  return (
    <button type="button" aria-label={label} title={label}
      onClick={(event) => void start(event.currentTarget, tour)}
      className={cn("flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-uct-on-navy-muted hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent", className)}
    >
      <MdOutlineHelpOutline aria-hidden="true" className="size-6" />
    </button>
  );
}
