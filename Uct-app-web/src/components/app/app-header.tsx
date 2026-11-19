import Image from "next/image";
import Link from "next/link";
import { MdSettings } from "react-icons/md";

export function AppHeader() {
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

        <Link
          href="/configuracion"
          aria-label="Configuración"
          title="Configuración"
          className="inline-flex size-11 items-center justify-center rounded-xl transition-colors hover:bg-white/10 active:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
        >
          <MdSettings aria-hidden="true" className="size-6" />
        </Link>
      </div>
    </header>
  );
}
