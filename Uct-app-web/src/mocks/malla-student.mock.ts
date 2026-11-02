import type { StudentRecord } from '@/types/malla';

// Período de demostración confirmado por Estudiante: segundo semestre, desde agosto de 2026.
export const demoAcademicPeriod = { year: 2026, term: 2 as const };

// Estados transcritos de la imagen aportada por Estudiante; solo demostración local.
const approvedCodes = [
  'FIS1102', 'INFO1120', 'INFO1122', 'INFO1139', 'MAT1184',
  'INFO1116', 'INFO1118', 'INFO1123', 'INFO1170', 'MAT1185', 'ELAC',
  'INFO1126', 'INFO1154', 'INFO1155', 'INFO1156', 'MAT1186', 'MAT1187',
  'INFO1128', 'INFO1157', 'INFO1158', 'INFO1171', 'MAT1188', 'ELTE',
  'INFO1163', 'LEN1182', 'MAT1189', 'EI1',
  'INFO1166', 'LEN1183', 'MAT1190', 'EI2',
  'INFO1167', 'LEN1184', 'EI3', 'INFO1148', 'INFO1190',
];

export const demoStudent: StudentRecord = {
  id: 'alumno-demo',
  mention: 'software',
  academicYear: 2,
  // Notas ficticias autorizadas por Estudiante; no provienen de UCT.
  finalGrades: {
    ...Object.fromEntries(approvedCodes.map((code, index) => [code, Number((4 + ((index * 7) % 31) / 10).toFixed(1))])),
    INFO1108: 3.2,
    INFO1159: 3.8,
  },
  progress: {
    ...Object.fromEntries(approvedCodes.map((code) => [code, 'approved' as const])),
    INFO1108: 'failed',
    INFO1159: 'failed',
    INFO1165: 'taking',
    FIS1115: 'taking',
    INFO1173: 'taking',
  },
};
