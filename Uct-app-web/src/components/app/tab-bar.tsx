"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "@/components/theme-provider";
import {
  MdHome,
  MdOutlineHome,
  MdEvent,
  MdOutlineEvent,
  MdLocationOn,
  MdOutlineLocationOn,
  MdGridView,
  MdOutlineGridView,
  MdPerson,
  MdOutlinePerson,
} from "react-icons/md";
import { cn } from "@/lib/utils";
import { useUserAvatar } from "@/features/perfil/hooks/use-profile";
import { UserAvatar } from "./user-avatar";

export const primaryNavItems = [
  { href: "/", label: "Inicio", icon: MdOutlineHome, activeIcon: MdHome },
  { href: "/horarios", label: "Horarios", icon: MdOutlineEvent, activeIcon: MdEvent },
  { href: "/campus", label: "Campus", icon: MdOutlineLocationOn, activeIcon: MdLocationOn },
  { href: "/malla", label: "Malla", icon: MdOutlineGridView, activeIcon: MdGridView },
  { href: "/perfil", label: "Perfil", icon: MdOutlinePerson, activeIcon: MdPerson },
];

/**
 * Determina si un destino de navegación principal coincide con la ruta activa.
 */
export function isNavItemActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function TabBar() {
  const pathname = usePathname();
  const reducedMotion = usePrefersReducedMotion();
  const avatar = useUserAvatar();
  const activeIndex = primaryNavItems.findIndex((tab) => isNavItemActive(pathname, tab.href));

  return (
    <nav
      data-tour="navigation"
      aria-label="Navegación principal"
      className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-11/12 max-w-md min-h-[calc(4rem+var(--uct-tab-bar-extra-height))] rounded-3xl bg-uct-card border border-uct-border shadow-md p-2 grid grid-cols-5 items-center z-40 select-none md:hidden"
    >
      {activeIndex >= 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-2">
          <motion.div
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
            className="h-full w-1/5 rounded-2xl bg-uct-primary-light ring-1 ring-uct-primary/25"
          />
        </div>
      )}
      {primaryNavItems.map((tab, index) => {
        const isActive = index === activeIndex;
        const Icon = isActive ? tab.activeIcon : tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              "relative h-full min-h-12 py-1 min-w-0 flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer active:scale-95 duration-100 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none motion-reduce:active:scale-100",
              isActive
                ? "text-uct-navy dark:text-uct-base-text"
                : "text-uct-text-secondary hover:text-uct-base-text"
            )}
          >
            <span className="relative z-10 flex w-full flex-col items-center">
              {tab.href === "/perfil" && avatar ? (
                <UserAvatar
                  photoUrl={avatar.photoUrl}
                  initials={avatar.initials}
                  size="nav"
                  active={isActive}
                  decorative
                />
              ) : (
                <Icon aria-hidden="true" className="size-5 shrink-0" />
              )}
              <span
                className={cn(
                  "px-0.5 text-center text-xs mt-0.5 leading-tight tracking-tight wrap-anywhere",
                  isActive
                    ? "font-bold text-uct-navy dark:text-uct-base-text"
                    : "font-semibold text-uct-text-secondary"
                )}
              >
                {tab.label}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
