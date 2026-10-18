"use client";

import Image from "next/image";
import Link from "next/link";
import { mockUser } from "@/mocks/user.mock";

export function AppHeader() {
  const initials = `${mockUser.firstName?.[0] ?? ""}${mockUser.lastName?.[0] ?? ""}`.toUpperCase();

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
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground">
            Acceso UCT
          </Link>
          <Link
            href="/perfil"
            title={`${mockUser.name} · ${mockUser.program}`}
            className="size-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xs font-bold text-white tracking-wider hover:bg-white/20 transition-colors"
          >
            {initials}
          </Link>
        </div>
      </div>
    </header>
  );
}
