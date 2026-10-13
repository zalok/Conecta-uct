"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  MdHome,
  MdEvent,
  MdDescription,
  MdGridView,
  MdPerson,
} from "react-icons/md";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", label: "Inicio", icon: MdHome },
  { href: "/horarios", label: "Horarios", icon: MdEvent },
  { href: "/notas", label: "Notas", icon: MdDescription },
  { href: "/malla", label: "Malla", icon: MdGridView },
  { href: "/perfil", label: "Perfil", icon: MdPerson },
];

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 w-11/12 max-w-md h-16 rounded-3xl bg-uct-card border border-uct-border shadow-md px-2 flex items-center justify-around z-50 select-none pb-safe"
    >
      {tabs.map((tab) => {
        const isActive =
          tab.href === "/"
            ? pathname === "/"
            : pathname?.startsWith(tab.href);
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch
            className={cn(
              "relative flex-1 h-12 flex flex-col items-center justify-center rounded-2xl transition-colors cursor-pointer active:scale-95 duration-100",
              isActive
                ? "text-white"
                : "text-uct-text-secondary hover:text-uct-base-text"
            )}
          >
            {isActive && (
              <motion.div
                layoutId="active-tab-indicator"
                className="absolute inset-0 bg-uct-primary rounded-2xl shadow-sm z-0"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}

            <span className="relative z-10 flex flex-col items-center">
              <Icon className="w-5 h-5" />
              <span
                className={cn(
                  "text-xs mt-0.5 tracking-tight",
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
