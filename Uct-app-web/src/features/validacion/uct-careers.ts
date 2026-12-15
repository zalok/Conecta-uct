export interface UctCareerGroup {
  faculty: string;
  careers: readonly string[];
}

export interface UctCareerOption {
  name: string;
  faculty: string;
}

export const UCT_CAREER_GROUPS: readonly UctCareerGroup[] = [
  {
    faculty: 'Arquitectura, Artes y Diseño',
    careers: [
      'Arquitectura',
      'Diseño',
      'Licenciatura en Artes Visuales',
      'Oficios Creativos',
    ],
  },
  {
    faculty: 'Ciencias de la Salud',
    careers: [
      'Fonoaudiología',
      'Kinesiología',
      'Medicina',
      'Nutrición y Dietética',
      'Psicología',
      'Química y Farmacia',
      'Tecnología Médica',
      'Terapia Ocupacional',
    ],
  },
  {
    faculty: 'Ciencias Jurídicas, Económicas y Administrativas',
    careers: [
      'Contador Auditor',
      'Derecho',
      'Ingeniería Comercial',
    ],
  },
  {
    faculty: 'Ciencias Religiosas y Filosofía',
    careers: [
      'Licenciatura en Ciencias Religiosas',
      'Licenciatura en Filosofía',
      'Pedagogía en Religión (Modalidad Paralela)',
    ],
  },
  {
    faculty: 'Ciencias Sociales y Humanidades',
    careers: [
      'Administración Pública',
      'Antropología',
      'Arqueología',
      'Ciencia Política',
      'Sociología',
      'Trabajo Social',
      'Traducción Inglés Español',
    ],
  },
  {
    faculty: 'Educación',
    careers: [
      'Educación de Párvulos',
      'Pedagogía en Artes Visuales',
      'Pedagogía en Educación Básica con Mención',
      'Pedagogía en Educación Diferencial',
      'Pedagogía en Educación Física',
      'Pedagogía en Historia, Geografía y Ciencias Sociales',
      'Pedagogía en Inglés',
      'Pedagogía en Lengua Castellana y Comunicación',
      'Pedagogía en Lengua y Cultura Mapuche',
      'Pedagogía Media en Matemática',
    ],
  },
  {
    faculty: 'Ingeniería',
    careers: [
      'Geología',
      'Ingeniería Civil Ambiental',
      'Ingeniería Civil Biomédica',
      'Ingeniería Civil en Informática',
      'Ingeniería Civil en Obras Civiles',
      'Ingeniería Civil Geológica',
      'Ingeniería Civil Industrial',
      'Ingeniería Civil Plan Común',
      'Ingeniería Eléctrica',
      'Ingeniería en Construcción',
    ],
  },
  {
    faculty: 'Recursos Naturales',
    careers: [
      'Agronomía',
      'Ingeniería en Recursos Naturales Renovables',
      'Medicina Veterinaria',
    ],
  },
  {
    faculty: 'Programas Especiales y Bachillerato',
    careers: ['Bachiller en Ciencias y Humanidades'],
  },
  {
    faculty: 'Instituto Tecnológico (TEC-UCT)',
    careers: [
      'Técnico Universitario en Educación Diferencial',
      'Técnico Universitario en Educación Parvularia y Nivel Básico 1',
      'Técnico Universitario en Electricidad y Eficiencia Energética',
      'Técnico Universitario en Gestión Contable',
      'Técnico Universitario en Gestión Logística',
      'Técnico Universitario en Gestión y Administración de Empresas',
      'Técnico Universitario en Informática',
      'Técnico Universitario en Producción Agropecuaria Sostenible',
      'Técnico Universitario en Salmonicultura',
    ],
  },
];

export const UCT_CAREERS_FLAT: readonly UctCareerOption[] = [
  ...UCT_CAREER_GROUPS.flatMap((group) =>
    group.careers.map((name) => ({ name, faculty: group.faculty }))
  ),
  { name: 'Otra / No aplica', faculty: 'Otros' },
];

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterUctCareers(query: string): UctCareerOption[] {
  const term = normalizeSearch(query);
  if (!term) {
    return [...UCT_CAREERS_FLAT];
  }
  return UCT_CAREERS_FLAT.filter(
    (item) =>
      normalizeSearch(item.name).includes(term) ||
      normalizeSearch(item.faculty).includes(term)
  );
}
