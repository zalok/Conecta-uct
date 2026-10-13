"use client";

import Link from "next/link";
import { MdLocationOn, MdPersonSearch, MdSchool, MdCreditCard } from "react-icons/md";

export function ActionGrid() {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold font-heading text-uct-base-text tracking-wide uppercase">
        Servicios Frecuentes
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Buscar Sala / Campus */}
        <Link
          href="/campus"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-xs flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-all group active:scale-95 duration-100"
        >
          <div className="size-10 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdLocationOn className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Buscar Sala</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Campus Norte</p>
          </div>
        </Link>

        {/* Atención Docente */}
        <Link
          href="/atencion"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-xs flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-all group active:scale-95 duration-100"
        >
          <div className="size-10 rounded-xl bg-uct-accent/20 text-uct-accent-text flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdPersonSearch className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Atención Docente</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Agendar cita</p>
          </div>
        </Link>

        {/* Malla Curricular */}
        <Link
          href="/malla"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-xs flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-all group active:scale-95 duration-100"
        >
          <div className="size-10 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdSchool className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Malla Curricular</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Avance y ramos</p>
          </div>
        </Link>

        {/* Pago Web */}
        <a
          href="https://pagosweb.uct.cl/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-3.5 bg-uct-card rounded-2xl border border-uct-border shadow-xs flex flex-col items-center text-center gap-2 hover:border-uct-primary/40 transition-all group active:scale-95 duration-100"
        >
          <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <MdCreditCard className="size-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-uct-base-text leading-tight">Pago Web</p>
            <p className="text-xs text-uct-text-muted mt-0.5">Portal oficial</p>
          </div>
        </a>
      </div>
    </section>
  );
}
