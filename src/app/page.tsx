import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center p-6 bg-background">
      <main className="w-full max-w-sm flex flex-col items-center text-center gap-6 p-6 rounded-2xl bg-card border border-border shadow-sm">
        <div className="w-full h-16 relative flex items-center justify-center bg-uct-navy rounded-xl p-3">
          <Image
            src="/images/logouct_blanco.png"
            alt="Logo UCT"
            width={160}
            height={50}
            className="object-contain"
            priority
          />
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold font-heading text-foreground">
            Conecta UCT
          </h1>
          <p className="text-xs text-muted-foreground">
            Base Next.js 16 + Tailwind CSS v4 + PWA configurada.
          </p>
        </div>

        <div className="w-full flex flex-col gap-2 pt-2">
          <Button className="w-full bg-uct-primary hover:bg-[#00699E] text-white">
            Iniciar Sesión
          </Button>
        </div>
      </main>
    </div>
  );
}
