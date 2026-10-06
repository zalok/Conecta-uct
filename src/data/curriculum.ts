export interface Course {
  code: string;
  name: string;
  credits: number | null;
  row?: number;
}

// Datos locales transcritos de la referencia aportada por Estudiante.
export const firstSemester: Course[] = [
  { code: 'FIS1102', name: 'Física', credits: 6 },
  { code: 'INFO1120', name: 'Programación I', credits: 6 },
  { code: 'INFO1122', name: 'Introducción a los sistemas de base de datos', credits: 6 },
  { code: 'INFO1139', name: 'Programación de robot', credits: 6 },
  { code: 'MAT1184', name: 'Tópicos de matemática para la programación', credits: 6 },
];

export const semesters: { semester: number; courses: Course[] }[] = [
  { semester: 1, courses: firstSemester },
  { semester: 2, courses: [
    { code: 'INFO1116', name: 'Mantención y administración de sistemas', credits: 6 },
    { code: 'INFO1118', name: 'Desarrollo web', credits: 6 },
    { code: 'INFO1123', name: 'Programación II', credits: 6 },
    { code: 'INFO1170', name: 'Taller de integración I', credits: 3 },
    { code: 'MAT1185', name: 'Álgebra para la computación', credits: 6 },
    { code: 'ELAC', name: 'Electivo antropológico cristiano', credits: 3 },
  ] },
  { semester: 3, courses: [
    { code: 'INFO1126', name: 'Programación III', credits: 6 },
    { code: 'INFO1154', name: 'Interconexión de redes', credits: 3 },
    { code: 'INFO1155', name: 'Arquitectura de hardware', credits: 4 },
    { code: 'INFO1156', name: 'Diseño de software', credits: 6 },
    { code: 'MAT1186', name: 'Introducción al cálculo', credits: 6 },
    { code: 'MAT1187', name: 'Álgebra lineal para la computación', credits: 6 },
  ] },
  { semester: 4, courses: [
    { code: 'INFO1128', name: 'Interfaces de gráfica de usuarios', credits: 6 },
    { code: 'INFO1157', name: 'Sistemas inteligentes', credits: 6 },
    { code: 'INFO1158', name: 'Teoría de grafos', credits: 5 },
    { code: 'INFO1171', name: 'Taller de integración II', credits: 3 },
    { code: 'MAT1188', name: 'Cálculo intermedio', credits: 6 },
    { code: 'ELTE', name: 'Electivo teológico', credits: 3 },
  ] },
  { semester: 5, courses: [
    { code: 'INFO1108', name: 'Sistemas de computación y plataforma', credits: 5 },
    { code: 'INFO1159', name: 'Algoritmos de optimización', credits: 5 },
    { code: 'INFO1163', name: 'Desarrollo de aplicaciones empresariales', credits: 6 },
    { code: 'LEN1182', name: 'Inglés I', credits: 4 },
    { code: 'MAT1189', name: 'Cálculo avanzado', credits: 6 },
    { code: 'EI1', name: 'Electivo para la diversidad', credits: 3, row: 8 },
  ] },
  { semester: 6, courses: [
    { code: 'INFO1165', name: 'Estadística computacional', credits: 4 },
    { code: 'FIS1115', name: 'Física eléctrica', credits: 6 },
    { code: 'INFO1166', name: 'Taller de integración III', credits: 3 },
    { code: 'LEN1183', name: 'Inglés II', credits: 3 },
    { code: 'MAT1190', name: 'Ecuaciones diferenciales', credits: 6 },
    { code: 'INFO1164', name: 'Práctica inicial', credits: null },
    { code: 'EI2', name: 'Electivo para la diversidad', credits: 3, row: 8 },
  ] },
  { semester: 7, courses: [
    { code: 'INFO1167', name: 'Robótica', credits: 6 },
    { code: 'INFO1168', name: 'Aseguramiento de la información y seguridad', credits: null },
    { code: 'INFO1169', name: 'Teoría de sistemas', credits: null },
    { code: 'INFO1184', name: 'Inteligencia de negocios', credits: null },
    { code: 'LEN1184', name: 'Inglés III', credits: 3 },
    { code: 'EI3', name: 'Electivo para la diversidad', credits: 3, row: 8 },
  ] },
  { semester: 8, courses: [
    { code: 'INFO1148', name: 'Teoría de la computación', credits: 5 },
    { code: 'INFO1162', name: 'Planificación estratégica', credits: null },
    { code: 'INFO1173', name: 'Taller de integración IV', credits: 3 },
    { code: 'INFO1185', name: 'Inteligencia artificial', credits: null },
    { code: 'INFO1186', name: 'Tópicos avanzados de tecnología información I', credits: null },
    { code: 'INFO1187', name: 'Tópicos avanzados de tecnología información II', credits: null },
    { code: 'INFO1188', name: 'Tópicos avanzados de desarrollo de software I', credits: null },
    { code: 'INFO1189', name: 'Tópicos avanzados de desarrollo de software II', credits: null },
  ] },
  { semester: 9, courses: [
    { code: 'IET1433', name: 'Ética profesional', credits: null },
    { code: 'INFO1190', name: 'Taller de preparación para vida laboral', credits: 4 },
    { code: 'INFO1191', name: 'Simulación', credits: null },
    { code: 'INFO1192', name: 'Tópico avanzado de tecnología de información III', credits: null },
    { code: 'INFO1193', name: 'Tópico avanzado de tecnología de información IV', credits: null },
    { code: 'INFO1194', name: 'Tópicos avanzado de desarrollo de software III', credits: null },
    { code: 'INFO1195', name: 'Tópicos avanzado de desarrollo de software IV', credits: null },
    { code: 'INFO1196', name: 'Evaluación de proyectos y plan de negocios', credits: null },
  ] },
  { semester: 10, courses: [
    { code: 'INFO1198', name: 'Práctica profesional', credits: null },
    { code: 'INFO1197', name: 'Trabajo de título', credits: null },
  ] },
];
