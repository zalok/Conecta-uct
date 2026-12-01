"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MdArrowBack, MdOutlineSettings, MdSettings } from "react-icons/md";
import { cn } from "@/lib/utils";

type HeaderMeta =
  | { title: string; backHref: null; backLabel: null }
  | { title: string; backHref: string; backLabel: string };

const configSectionTitles: Record<string, string> = {
  "/configuracion/apariencia": "Apariencia",
  "/configuracion/accesibilidad": "Accesibilidad",
  "/configuracion/notificaciones": "Notificaciones",
  "/configuracion/cuenta": "Cuenta",
  "/configuracion/datos-locales": "Datos locales",
};

function resolveHeaderMeta(pathname: string): HeaderMeta {
  if (pathname === "/") return { title: "Inicio", backHref: null, backLabel: null };
  if (pathname.startsWith("/horarios")) return { title: "Horarios", backHref: null, backLabel: null };
  if (pathname.startsWith("/campus")) return { title: "Campus", backHref: null, backLabel: null };
  if (pathname.startsWith("/malla")) return { title: "Malla", backHref: null, backLabel: null };
  if (pathname.startsWith("/perfil")) return { title: "Perfil", backHref: null, backLabel: null };
  if (pathname.startsWith("/notas")) {
    return { title: "Mis Notas", backHref: "/", backLabel: "Volver al inicio" };
  }
  if (pathname.startsWith("/atencion")) {
    return { title: "Atención docente", backHref: "/", backLabel: "Volver al inicio" };
  }
  if (configSectionTitles[pathname]) {
    return {
      title: configSectionTitles[pathname],
      backHref: "/configuracion",
      backLabel: "Volver a Configuración",
    };
  }
  if (pathname.startsWith("/configuracion")) {
    return { title: "Configuración", backHref: "/", backLabel: "Volver al inicio" };
  }
  return { title: "Conecta UCT", backHref: "/", backLabel: "Volver al inicio" };
}

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function getScrollStage(): 0 | 1 | 2 {
  if (window.scrollY > 28) return 2;
  if (window.scrollY > 4) return 1;
  return 0;
}

function getServerScrollStage(): 0 | 1 | 2 {
  return 0;
}

export function AppHeader() {
  const pathname = usePathname();
  const scrollStage = useSyncExternalStore(
    subscribeScroll,
    getScrollStage,
    getServerScrollStage,
  );
  const showTitle = scrollStage >= 2;
  const isSettings = pathname.startsWith("/configuracion");
  const meta = resolveHeaderMeta(pathname);

  const containerWidth = pathname.startsWith("/malla")
    ? "max-w-lg md:max-w-5xl xl:max-w-7xl"
    : pathname.startsWith("/horarios")
      ? "max-w-lg md:max-w-4xl xl:max-w-5xl"
      : "max-w-lg md:max-w-3xl lg:max-w-5xl xl:max-w-6xl";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b-2 border-uct-accent bg-uct-navy text-white pt-safe",
        !meta.backHref && "md:hidden",
      )}
    >
      <div
        className={cn(
          "mx-auto flex min-h-16 w-full items-center justify-between gap-3 px-5 py-2 md:px-8",
          containerWidth,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {meta.backHref ? (
            <Link
              href={meta.backHref}
              aria-label={meta.backLabel}
              title={meta.backLabel}
              className="-ml-1.5 inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full text-white transition-colors hover:bg-white/15 active:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none md:w-auto md:px-3"
            >
              <MdArrowBack aria-hidden="true" className="size-6 shrink-0" />
              <span className="hidden text-sm font-medium md:inline">
                {meta.backLabel}
              </span>
            </Link>
          ) : (
            <Link
              href="/"
              aria-label="Inicio"
              aria-current={pathname === "/" ? "page" : undefined}
              className="-ml-1.5 inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl px-1.5 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none"
            >
              <Image
                src="/images/logouct_blanco.png"
                alt=""
                width={118}
                height={42}
                priority
                className="h-7 w-auto shrink-0"
              />
            </Link>
          )}

          {!meta.backHref && (
            <span
              aria-hidden="true"
              className={cn(
                "h-4 w-px shrink-0 bg-white/25 transition-opacity duration-200 motion-reduce:transition-none",
                showTitle ? "opacity-100" : "opacity-0",
              )}
            />
          )}

          <span
            aria-hidden={!showTitle}
            className={cn(
              "truncate font-heading text-base font-bold tracking-tight text-white transition-[opacity,transform] duration-200 motion-reduce:transition-none",
              showTitle
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-1 opacity-0",
            )}
          >
            {meta.title}
          </span>
        </div>

        <Link
          href="/configuracion"
          aria-label="Configuración"
          title="Configuración"
          aria-current={isSettings ? "page" : undefined}
          className={cn(
            "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-accent motion-reduce:transition-none md:hidden",
            isSettings
              ? "bg-white/15 text-uct-accent ring-1 ring-uct-accent/50"
              : "text-uct-on-navy-muted hover:bg-white/15 hover:text-white active:bg-white/20",
          )}
        >
          {isSettings ? (
            <MdSettings aria-hidden="true" className="size-6" />
          ) : (
            <MdOutlineSettings aria-hidden="true" className="size-6" />
          )}
        </Link>
      </div>
    </header>
  );
}
