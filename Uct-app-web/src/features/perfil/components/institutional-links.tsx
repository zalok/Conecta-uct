"use client";

import { MdOpenInNew, MdSchool, MdMenuBook, MdEmail, MdCalendarMonth, MdCreditCard } from 'react-icons/md';

const institutionalLinks = [
  {
    title: 'Portal Educa (BlackBoard)',
    subtitle: 'Aulas virtuales y material de clases',
    url: 'https://educa.uct.cl/',
    icon: MdSchool,
  },
  {
    title: 'Correo Institucional (Google)',
    subtitle: 'Acceso a Gmail institucional UCT',
    url: 'https://mail.google.com/',
    icon: MdEmail,
  },
  {
    title: 'Calendario Académico',
    subtitle: 'Fechas oficiales, recesos y feriados',
    url: 'https://www.uct.cl/calendario-academico/',
    icon: MdCalendarMonth,
  },
  {
    title: 'Pago Web UCT',
    subtitle: 'Portal de aranceles y mensualidades',
    url: 'https://pagosweb.uct.cl/',
    icon: MdCreditCard,
  },
  {
    title: 'Biblioteca Central UCT',
    subtitle: 'Catálogo de libros, tesis y reservas',
    url: 'https://biblioteca.uct.cl/',
    icon: MdMenuBook,
  },
];

export function InstitutionalLinks() {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-bold font-heading text-uct-base-text uppercase tracking-wider">
        Portales Institucionales
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {institutionalLinks.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.title}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 rounded-2xl bg-uct-card border border-uct-border shadow-2xs hover:border-uct-primary/40 transition-all flex items-center justify-between group active:scale-98"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center shrink-0 group-hover:bg-uct-primary group-hover:text-white transition-colors">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-uct-base-text truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-uct-text-muted truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <MdOpenInNew className="size-4 text-uct-text-muted group-hover:text-uct-primary transition-colors shrink-0 ml-2" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
