import Image from "next/image";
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

        <div
          title={mockUser.name}
          className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xs font-bold text-white tracking-wider cursor-pointer hover:bg-white/20 transition-colors"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
