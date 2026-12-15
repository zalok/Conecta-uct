import type { IconType } from "react-icons";
import {
  MdCalendarMonth,
  MdCreditCard,
  MdEmail,
  MdEvent,
  MdLocationOn,
  MdMenuBook,
  MdPersonSearch,
  MdRateReview,
  MdSchool,
} from "react-icons/md";

export type Shortcut = {
  title: string;
  subtitle: string;
  href: string;
  icon: IconType;
};

export const shortcutGroups = [
  {
    id: "frecuentes",
    title: "Servicios frecuentes",
    items: [
      { title: "Buscar sala", subtitle: "Campus Norte", href: "/campus", icon: MdLocationOn },
      { title: "Atención docente", subtitle: "Agendar cita", href: "/atencion", icon: MdPersonSearch },
      { title: "Malla curricular", subtitle: "Avance y ramos", href: "/malla", icon: MdSchool },
      { title: "Mis horarios", subtitle: "Semana y salas", href: "/horarios", icon: MdEvent },
      { title: "Validar app", subtitle: "Encuesta prueba", href: "/validacion", icon: MdRateReview },
    ],
  },
  {
    id: "portales",
    title: "Portales institucionales",
    items: [
      { title: "Portal Educa", subtitle: "Aulas virtuales", href: "https://educa.uct.cl/", icon: MdSchool },
      { title: "Correo institucional", subtitle: "Gmail UCT", href: "https://mail.google.com/", icon: MdEmail },
      { title: "Calendario académico", subtitle: "Fechas oficiales", href: "https://www.uct.cl/calendario-academico/", icon: MdCalendarMonth },
      { title: "Pago Web UCT", subtitle: "Aranceles y cuotas", href: "https://pagosweb.uct.cl/", icon: MdCreditCard },
      { title: "Biblioteca Central UCT", subtitle: "Catálogo y reservas", href: "https://biblioteca.uct.cl/", icon: MdMenuBook },
    ],
  },
] as const satisfies readonly { id: string; title: string; items: readonly Shortcut[] }[];
