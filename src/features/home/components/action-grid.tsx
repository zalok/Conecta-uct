import { MdCreditCard, MdCalendarMonth, MdReceiptLong } from "react-icons/md";

export function ActionGrid() {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
        Servicios Frecuentes
      </h2>

      <div className="grid grid-cols-3 gap-2.5">
        {/* Pago Web */}
        <a
          href="https://pagosweb.uct.cl/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-sm flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-colors group cursor-pointer active:scale-95 duration-100"
        >
          <div className="w-10 h-10 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdCreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Pago Web</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Aranceles</p>
          </div>
        </a>

        {/* Calendario Académico */}
        <a
          href="https://www.uct.cl/calendario-academico/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-sm flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-colors group cursor-pointer active:scale-95 duration-100"
        >
          <div className="w-10 h-10 rounded-xl bg-uct-accent/20 text-uct-accent-text flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdCalendarMonth className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Calendario</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Oficial</p>
          </div>
        </a>

        {/* Mis Cuotas */}
        <button
          type="button"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-sm flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-colors group cursor-pointer active:scale-95 duration-100"
        >
          <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdReceiptLong className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Mis Cuotas</p>
            <p className="text-xs text-uct-success-text font-semibold mt-0.5">Al día</p>
          </div>
        </button>
      </div>
    </section>
  );
}
