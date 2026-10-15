export type CourseType = 'mathematics' | 'science' | 'computing' | 'systems' | 'formation' | 'professional';

/** Agrupación visual del mockup; no representa una clasificación oficial UCT. */
export const courseTypeLabels: Record<CourseType, string> = {
  mathematics: 'Matemática',
  science: 'Ciencias',
  computing: 'Programación y software',
  systems: 'Sistemas y tecnología',
  formation: 'Formación general',
  professional: 'Formación profesional',
};

const groups: Record<CourseType, string[]> = {
  mathematics: ['MAT1184', 'MAT1185', 'MAT1186', 'MAT1187', 'MAT1188', 'MAT1189', 'MAT1190', 'INFO1158', 'INFO1165'],
  science: ['FIS1102', 'FIS1115'],
  computing: ['INFO1120', 'INFO1122', 'INFO1139', 'INFO1118', 'INFO1123', 'INFO1170', 'INFO1126', 'INFO1156', 'INFO1128', 'INFO1157', 'INFO1171', 'INFO1159', 'INFO1163', 'INFO1166', 'INFO1148', 'INFO1173', 'INFO1185', 'INFO1188', 'INFO1189', 'INFO1191', 'INFO1194', 'INFO1195'],
  systems: ['INFO1116', 'INFO1154', 'INFO1155', 'INFO1108', 'INFO1167', 'INFO1168', 'INFO1169', 'INFO1184', 'INFO1186', 'INFO1187', 'INFO1192', 'INFO1193'],
  formation: ['ELAC', 'ELTE', 'EI1', 'EI2', 'EI3', 'LEN1182', 'LEN1183', 'LEN1184', 'IET1433'],
  professional: ['INFO1164', 'INFO1162', 'INFO1190', 'INFO1196', 'INFO1198', 'INFO1197'],
};

export const courseTypes = Object.fromEntries(Object.entries(groups).flatMap(([type, codes]) => codes.map((code) => [code, type]))) as Record<string, CourseType>;
