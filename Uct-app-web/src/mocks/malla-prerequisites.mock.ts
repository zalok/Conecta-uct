import { semesters } from './malla.mock';
import type { Mention, Requirements } from '@/types/malla';

export const mentionLabels: Record<Mention, string> = {
  information: 'Tecnologías de la información',
  software: 'Desarrollo de software',
};

// Cada alumno cursa únicamente una de las dos menciones.
export const mentionCourses: Record<Mention, string[]> = {
  information: ['INFO1186', 'INFO1187', 'INFO1192', 'INFO1193'],
  software: ['INFO1188', 'INFO1189', 'INFO1194', 'INFO1195'],
};

const coursesThroughSemester = (lastSemester: number): string[] => semesters
  .filter(({ semester }) => semester <= lastSemester)
  .flatMap(({ courses }) => courses.map(({ code }) => code));

const withoutPrerequisites = [
  ...semesters[0].courses.map(({ code }) => code),
  'LEN1182', 'INFO1190', 'ELAC', 'ELTE', 'EI1', 'EI2', 'EI3',
];

// Prerrequisitos del JSON y aclaraciones confirmados por Estudiante.
const confirmedRequirements: Requirements = {
  INFO1116: { allOf: ['INFO1120', 'INFO1122', 'INFO1139'] },
  INFO1123: { allOf: ['INFO1120', 'INFO1139', 'INFO1122'] },
  INFO1118: { allOf: ['INFO1122'] },
  MAT1185: { allOf: ['MAT1184'] },
  INFO1170: { allOf: ['INFO1139', 'INFO1120', 'INFO1122'] },
  INFO1108: { allOf: ['INFO1157', 'INFO1154', 'INFO1116'] },
  INFO1126: { allOf: ['INFO1123'] },
  INFO1154: { allOf: ['INFO1116'] },
  INFO1155: { allOf: ['INFO1123'] },
  INFO1156: { allOf: ['INFO1123'] },
  MAT1186: { allOf: ['MAT1185'] },
  MAT1187: { allOf: ['MAT1185'] },
  INFO1157: { allOf: ['INFO1116', 'INFO1154', 'INFO1155'] },
  INFO1128: { allOf: ['INFO1126'] },
  INFO1158: { allOf: ['MAT1187'] },
  MAT1188: { allOf: ['MAT1186'] },
  INFO1171: { allOf: ['INFO1170'] },
  INFO1159: { allOf: ['MAT1188'] },
  INFO1163: { allOf: ['INFO1128'] },
  MAT1189: { allOf: ['MAT1188'] },
  MAT1190: { allOf: ['MAT1189'] },
  FIS1115: { allOf: ['MAT1189'] },
  INFO1165: { allOf: ['MAT1189'] },
  LEN1183: { allOf: ['LEN1182'] },
  INFO1166: { allOf: ['INFO1171'] },
  INFO1167: { allOf: ['MAT1190', 'FIS1115'] },
  // Ambos pertenecen al VII semestre; Robótica debe estar aprobada previamente.
  INFO1168: { allOf: ['INFO1108', 'INFO1167'] },
  INFO1169: { allOf: ['MAT1190', 'INFO1165'] },
  INFO1184: { allOf: ['INFO1165'] },
  LEN1184: { allOf: ['LEN1183'] },
  INFO1148: { allOf: ['INFO1158'] },
  INFO1185: { allOf: ['INFO1169'] },
  INFO1162: { allOf: ['INFO1184'] },
  INFO1173: { allOf: ['INFO1166'] },
  INFO1191: { allOf: ['INFO1185'] },
  INFO1196: { allOf: ['INFO1162'] },
  IET1433: { allOf: ['INFO1173'] },
};

for (const code of withoutPrerequisites) confirmedRequirements[code] = { allOf: [] };

// Nota (1): aprobar todas las actividades hasta el V semestre.
// Producción escrita no está en el catálogo y Estudiante confirmó que no cuenta.
confirmedRequirements.INFO1164 = { allOf: coursesThroughSemester(5), throughSemester: 5 };

// Nota (2): aprobar todas las actividades hasta el VII semestre.
// Oferta: VIII (segundo período) y IX (primero), sin inferir continuidad entre tópicos.
for (const mention of Object.keys(mentionCourses) as Mention[]) {
  for (const code of mentionCourses[mention]) {
    confirmedRequirements[code] = { allOf: coursesThroughSemester(7), mention, throughSemester: 7 };
  }
}

// Nota (3): aprobar hasta IX, incluyendo solamente la mención elegida.
const mentionCodes = new Set(Object.values(mentionCourses).flat());
const commonCoursesThroughNine = coursesThroughSemester(9).filter((code) => !mentionCodes.has(code));
for (const code of ['INFO1197', 'INFO1198']) {
  confirmedRequirements[code] = {
    allOf: [...commonCoursesThroughNine],
    throughSemester: 9,
    byMention: {
      information: [...mentionCourses.information],
      software: [...mentionCourses.software],
    },
  };
}

export const prerequisites: Requirements = Object.fromEntries(
  semesters.flatMap(({ courses }) => courses.map(({ code }) => [code, confirmedRequirements[code] ?? null])),
);
