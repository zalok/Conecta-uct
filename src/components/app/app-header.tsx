"use client";

import Image from "next/image";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { MdDarkMode, MdLightMode } from "react-icons/md";
import { mockUser } from "@/mocks/user.mock";

const emptySubscribe = () => () => {};

export function AppHeader() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const initials = `${mockUser.firstName?.[0] ?? ""}${mockUser.lastName?.[0] ?? ""}`.toUpperCase();
  const isDark = (mounted ? resolvedTheme ?? theme : "light") === "dark";

  return (
    <header className="sticky top-0 z-40 bg-uct-navy text-white pt-safe shadow-sm border-b border-white/10">
      <div className="max-w-lg mx-auto w-full px-5 py-3 flex items-center justify-between">
        <div className="relative h-8 w-28 flex items-center">
          <Image
            src="/images/logouct_blanco.png"
            alt="UCT Logo"
            width={112}
            height={32}
            className="object-contain"
            priority
          />
        </div>

        <div className="flex items-center gap-2">
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-label="Cambiar tema"
              className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              {isDark ? (
                <MdLightMode className="w-5 h-5 text-uct-accent" />
              ) : (
                <MdDarkMode className="w-5 h-5 text-white" />
              )}
            </button>
          )}

          <div
            title={`${mockUser.name} · ${mockUser.program}`}
            className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xs font-bold text-white tracking-wider cursor-pointer hover:bg-white/20 transition-colors"
          >
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}
