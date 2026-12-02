"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AppHeader } from "@/components/app/app-header";
import { NavigationRail } from "@/components/app/navigation-rail";
import { OfflineStatusBanner } from "@/components/app/session-provider";
import { TabBar } from "@/components/app/tab-bar";
import { cn } from "@/lib/utils";

/**
 * Contenedor adaptativo del shell autenticado.
 * Usa `usePathname()` en lugar de `:has()` porque Next.js 16 `<Activity>` mantiene rutas ocultas en el DOM.
 */
export function TabsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isCampus = pathname.startsWith("/campus");
  const isMalla = pathname.startsWith("/malla");
  const isHorarios = pathname.startsWith("/horarios");

  return (
    <div
      className={cn(
        "isolate min-h-dvh flex flex-col md:flex-row bg-uct-bg text-uct-base-text",
        isCampus && "h-dvh overflow-hidden",
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-uct-navy focus:px-4 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-uct-accent"
      >
        Ir al contenido principal
      </a>
      <NavigationRail overlay={isMalla} />
      {!isCampus && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
        >
          <Image
            src="/images/isotipo-watermark.png"
            alt=""
            width={512}
            height={512}
            loading="eager"
            className="absolute -right-20 -bottom-20 size-72 opacity-5 grayscale sm:-right-24 sm:-bottom-24 sm:size-96"
          />
        </div>
      )}
      <div className={cn("min-w-0 min-h-0 flex-1 flex flex-col", isMalla && "lg:ml-24")}>
        <OfflineStatusBanner />
        <AppHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            "flex-1 w-full mx-auto focus:outline-none",
            isCampus
              ? "max-w-none p-0 flex flex-col min-h-0"
              : cn(
                  "px-5 md:px-8 pt-5 md:pt-7 pb-[calc(7rem+var(--uct-tab-bar-extra-height)+env(safe-area-inset-bottom))] md:pb-10",
                  (isMalla || isHorarios) && "md:pb-24",
                  isMalla
                    ? "max-w-lg md:max-w-5xl xl:max-w-7xl"
                    : isHorarios
                      ? "max-w-lg md:max-w-4xl xl:max-w-5xl"
                      : "max-w-lg md:max-w-3xl lg:max-w-5xl xl:max-w-6xl",
                ),
          )}
        >
          {children}
        </main>
      </div>
      <TabBar />
    </div>
  );
}
