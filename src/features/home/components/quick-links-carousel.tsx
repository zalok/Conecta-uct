import { MdCreditCard, MdCalendarMonth, MdReceiptLong } from "react-icons/md";

export function QuickLinksCarousel() {
  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
        Accesos Rápidos
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 scrollbar-none snap-x">
        {/* Pago Web */}
        <a
          href="https://pagosweb.uct.cl/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-40 shrink-0 p-3.5 bg-uct-card rounded-xl border border-uct-border shadow-sm flex items-center gap-3 snap-start hover:border-uct-primary/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0">
            <MdCreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-uct-base-text truncate">Pago Web</p>
            <p className="text-xs text-uct-text-muted truncate">pagosweb.uct.cl</p>
          </div>
        </a>

        {/* Calendario Académico */}
        <a
          href="https://www.uct.cl/calendario-academico/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-40 shrink-0 p-3.5 bg-uct-card rounded-xl border border-uct-border shadow-sm flex items-center gap-3 snap-start hover:border-uct-primary/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-uct-accent/20 text-uct-accent-text flex items-center justify-center shrink-0">
            <MdCalendarMonth className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-uct-base-text truncate">Calendario</p>
            <p className="text-xs text-uct-text-muted truncate">Académico 2026</p>
          </div>
        </a>

        {/* Mis Cuotas */}
        <button
          type="button"
          className="w-40 shrink-0 p-3.5 bg-uct-card rounded-xl border border-uct-border shadow-sm flex items-center gap-3 snap-start hover:border-uct-primary/40 transition-colors text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
            <MdReceiptLong className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-uct-base-text truncate">Mis Cuotas</p>
            <p className="text-xs text-uct-text-muted truncate">Consultar estado</p>
          </div>
        </button>
      </div>
    </section>
  );
}
