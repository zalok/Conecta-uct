export interface CourseTone {
  surface: string;
  accent: string;
  title: string;
  meta: string;
  canvasBg: string;
  canvasBorder: string;
  canvasAccent: string;
  canvasTitle: string;
  canvasMeta: string;
}

const PALETTE: readonly CourseTone[] = [
  {
    surface:
      'bg-sky-500/12 border-sky-600/30 hover:bg-sky-500/20 dark:bg-sky-500/20 dark:border-sky-400/35 dark:hover:bg-sky-500/30',
    accent: 'bg-uct-primary',
    title: 'text-sky-950 dark:text-sky-100',
    meta: 'text-sky-800 dark:text-sky-200',
    canvasBg: '#EBF5FA',
    canvasBorder: '#94C8E3',
    canvasAccent: '#007DBC',
    canvasTitle: '#003855',
    canvasMeta: '#0B557A',
  },
  {
    surface:
      'bg-indigo-500/12 border-indigo-600/30 hover:bg-indigo-500/20 dark:bg-indigo-500/20 dark:border-indigo-400/35 dark:hover:bg-indigo-500/30',
    accent: 'bg-indigo-600 dark:bg-indigo-400',
    title: 'text-indigo-950 dark:text-indigo-100',
    meta: 'text-indigo-800 dark:text-indigo-200',
    canvasBg: '#EEF2FF',
    canvasBorder: '#A5B4FC',
    canvasAccent: '#4F46E5',
    canvasTitle: '#1E1B4B',
    canvasMeta: '#3730A3',
  },
  {
    surface:
      'bg-emerald-500/12 border-emerald-600/30 hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:border-emerald-400/35 dark:hover:bg-emerald-500/30',
    accent: 'bg-emerald-600 dark:bg-emerald-400',
    title: 'text-emerald-950 dark:text-emerald-100',
    meta: 'text-emerald-800 dark:text-emerald-200',
    canvasBg: '#ECFDF5',
    canvasBorder: '#86EFAC',
    canvasAccent: '#059669',
    canvasTitle: '#064E3B',
    canvasMeta: '#065F46',
  },
  {
    surface:
      'bg-teal-500/12 border-teal-600/30 hover:bg-teal-500/20 dark:bg-teal-500/20 dark:border-teal-400/35 dark:hover:bg-teal-500/30',
    accent: 'bg-teal-600 dark:bg-teal-400',
    title: 'text-teal-950 dark:text-teal-100',
    meta: 'text-teal-800 dark:text-teal-200',
    canvasBg: '#F0FDFA',
    canvasBorder: '#5EEAD4',
    canvasAccent: '#0D9488',
    canvasTitle: '#134E4A',
    canvasMeta: '#115E59',
  },
  {
    surface:
      'bg-violet-500/12 border-violet-600/30 hover:bg-violet-500/20 dark:bg-violet-500/20 dark:border-violet-400/35 dark:hover:bg-violet-500/30',
    accent: 'bg-violet-600 dark:bg-violet-400',
    title: 'text-violet-950 dark:text-violet-100',
    meta: 'text-violet-800 dark:text-violet-200',
    canvasBg: '#F5F3FF',
    canvasBorder: '#C4B5FD',
    canvasAccent: '#7C3AED',
    canvasTitle: '#2E1065',
    canvasMeta: '#5B21B6',
  },
  {
    surface:
      'bg-amber-500/14 border-amber-700/30 hover:bg-amber-500/22 dark:bg-amber-500/20 dark:border-amber-400/35 dark:hover:bg-amber-500/30',
    accent: 'bg-amber-600 dark:bg-amber-400',
    title: 'text-amber-950 dark:text-amber-100',
    meta: 'text-amber-900 dark:text-amber-200',
    canvasBg: '#FFFBEB',
    canvasBorder: '#FCD34D',
    canvasAccent: '#D97706',
    canvasTitle: '#451A03',
    canvasMeta: '#78350F',
  },
  {
    surface:
      'bg-rose-500/12 border-rose-600/30 hover:bg-rose-500/20 dark:bg-rose-500/20 dark:border-rose-400/35 dark:hover:bg-rose-500/30',
    accent: 'bg-rose-600 dark:bg-rose-400',
    title: 'text-rose-950 dark:text-rose-100',
    meta: 'text-rose-800 dark:text-rose-200',
    canvasBg: '#FFF1F2',
    canvasBorder: '#FDA4AF',
    canvasAccent: '#E11D48',
    canvasTitle: '#4C0519',
    canvasMeta: '#9F1239',
  },
];

/** Asigna un tono estable según el código de asignatura. */
export function courseTone(courseCode: string): CourseTone {
  let hash = 0;
  for (let i = 0; i < courseCode.length; i += 1) {
    hash = (hash * 31 + courseCode.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}
