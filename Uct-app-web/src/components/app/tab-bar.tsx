"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  MdHome,
  MdEvent,
  MdLocationOn,
  MdGridView,
  MdPerson,
} from "react-icons/md";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", label: "Inicio", icon: MdHome },
  { href: "/horarios", label: "Horarios", icon: MdEvent },
  { href: "/campus", label: "Campus", icon: MdLocationOn },
  { href: "/malla", label: "Malla", icon: MdGridView },
  { href: "/perfil", label: "Perfil", icon: MdPerson },
];

export function TabBar() {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const activeIndex = tabs.findIndex(tab => tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href));

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-11/12 max-w-md h-[calc(4rem+var(--uct-tab-bar-extra-height))] rounded-3xl bg-uct-card border border-uct-border shadow-md p-2 grid grid-cols-5 items-center z-40 select-none"
    >
      {activeIndex >= 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-2">
          <motion.div
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
            className="h-full w-1/5 bg-uct-primary rounded-2xl shadow-sm"
          />
        </div>
      )}
      {tabs.map((tab, index) => {
        const isActive = index === activeIndex;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              "relative h-full min-w-0 flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer active:scale-95 duration-100",
              isActive
                ? "text-white"
                : "text-uct-text-secondary hover:text-uct-base-text"
            )}
          >
            <span className="relative z-10 flex w-full flex-col items-center">
              <Icon className="w-5 h-5" />
              <span
                className={cn(
                  "px-0.5 text-center text-xs mt-0.5 leading-tight tracking-tight wrap-anywhere",
                  isActive ? "font-bold text-white" : "font-semibold text-uct-text-secondary"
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
