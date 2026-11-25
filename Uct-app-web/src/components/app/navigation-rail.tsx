"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MdMenu, MdMenuOpen, MdOutlineSettings, MdSettings } from "react-icons/md";
import { cn } from "@/lib/utils";
import { useUserAvatar } from "@/features/perfil/hooks/use-profile";
import { isNavItemActive, primaryNavItems } from "./tab-bar";
import { UserAvatar } from "./user-avatar";

const railLinkBaseClass =
  "group relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none";

const railLinkExpandedClass =
  "lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-left";

function railLinkStateClass(isActive: boolean): string {
  return isActive
    ? "bg-uct-primary-light text-uct-navy before:absolute before:inset-y-3 before:left-0 before:w-1 before:rounded-full before:bg-uct-primary dark:bg-uct-primary/20 dark:text-uct-base-text dark:before:bg-uct-base-text"
    : "text-uct-text-secondary hover:bg-uct-bg hover:text-uct-base-text";
}

function railLabelClass(isActive: boolean, isCollapsed: boolean): string {
  return cn(
    "text-xs leading-tight tracking-tight wrap-anywhere",
    !isCollapsed && "lg:text-sm",
    isActive
      ? "font-bold text-uct-navy dark:text-uct-base-text"
      : "font-medium text-uct-text-secondary group-hover:text-uct-base-text",
  );
}

/**
 * Barra lateral adaptativa M3 Expressive: Navigation Rail colapsado en tablet (md) y expandido/colapsable en escritorio (lg).
 */
export function NavigationRail({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isCollapsed = overlay ? !overlayOpen : railCollapsed;
  useEffect(() => {
    if (!overlay || !overlayOpen) return;
    const dismissOutside = (event: Event) => {
      if (event.target instanceof Node && !railRef.current?.contains(event.target)) setOverlayOpen(false);
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [overlay, overlayOpen]);
  const avatar = useUserAvatar();
  const isSettings = pathname.startsWith("/configuracion");
  const SettingsIcon = isSettings ? MdSettings : MdOutlineSettings;

  return (
    <nav
      ref={railRef}
      onClick={(event) => { if (overlayOpen && event.target instanceof Element && event.target.closest('a')) setOverlayOpen(false); }}
      onKeyDown={(event) => {
        if (overlay && overlayOpen && event.key === 'Escape') {
          setOverlayOpen(false);
          toggleRef.current?.focus();
        }
      }}
      aria-label="Navegación principal"
      className={cn(
        "hidden md:flex sticky top-0 z-20 h-dvh w-24 shrink-0 flex-col justify-between overflow-hidden border-r border-uct-border bg-uct-card px-2 py-4 transition-[width] duration-250 ease-out motion-reduce:transition-none select-none",
        !isCollapsed && "lg:w-60 lg:px-3",
        overlay && "lg:fixed lg:left-0",
        overlay && overlayOpen && "lg:shadow-xl",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-1",
          isCollapsed ? "flex-col gap-2" : "justify-center lg:justify-between",
        )}
      >
        <Link
          href="/"
          aria-label="Conecta UCT, ir al inicio"
          aria-current={pathname === "/" ? "page" : undefined}
          className={cn(
            "flex min-h-11 min-w-0 items-center justify-center gap-2.5 rounded-2xl px-2 py-2 transition-colors hover:bg-uct-primary-light/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none",
            !isCollapsed && "lg:flex-1 lg:justify-start",
          )}
        >
          <Image
            src="/images/isotipo-uct.png"
            alt=""
            width={36}
            height={36}
            priority
            className="size-9 shrink-0"
          />
          <span className={cn("hidden min-w-0", !isCollapsed && "lg:block")}>
            <span className="block truncate font-heading text-base font-bold leading-tight tracking-tight text-uct-base-text">
              Conecta UCT
            </span>
          </span>
        </Link>

        <button
          ref={toggleRef}
          type="button"
          onClick={() => overlay ? setOverlayOpen((open) => !open) : setRailCollapsed((collapsed) => !collapsed)}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          title={isCollapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          className="hidden lg:inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-uct-text-secondary hover:bg-uct-bg hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors motion-reduce:transition-none cursor-pointer"
        >
          {isCollapsed ? (
            <MdMenu aria-hidden="true" className="size-5" />
          ) : (
            <MdMenuOpen aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      <ul className="mt-4 flex flex-1 flex-col gap-1.5 overflow-y-auto py-1">
        {primaryNavItems.map((tab) => {
          const isActive = isNavItemActive(pathname, tab.href);
          const Icon = isActive ? tab.activeIcon : tab.icon;

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                prefetch
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  railLinkBaseClass,
                  !isCollapsed && railLinkExpandedClass,
                  railLinkStateClass(isActive),
                )}
              >
                {tab.href === "/perfil" && avatar ? (
                  <UserAvatar
                    photoUrl={avatar.photoUrl}
                    initials={avatar.initials}
                    size="nav"
                    active={isActive}
                    decorative
                    className={cn(!isCollapsed && "lg:size-6")}
                  />
                ) : (
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                )}
                <span className={railLabelClass(isActive, isCollapsed)}>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 border-t border-uct-border pt-3">
        <Link
          href="/configuracion"
          prefetch
          aria-current={isSettings ? "page" : undefined}
          className={cn(
            railLinkBaseClass,
            !isCollapsed && railLinkExpandedClass,
            railLinkStateClass(isSettings),
          )}
        >
          <SettingsIcon aria-hidden="true" className="size-5 shrink-0" />
          <span className={railLabelClass(isSettings, isCollapsed)}>Configuración</span>
        </Link>
      </div>
    </nav>
  );
}
