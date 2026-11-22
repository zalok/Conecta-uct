import type { Mention, Requirements } from '@/types/malla';

export const mentionLabels: Record<Mention, string> = {
  information: 'Tecnologías de la información',
  software: 'Desarrollo de software',
};

export type RequirementShape = { mention?: Mention; throughSemester?: number; byMention?: boolean; none?: boolean };

export function mapPrerequisites(rows: unknown, shapes: Record<string, RequirementShape>): Requirements | null {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const groups = new Map<string, Set<string>>();
  for (const row of rows) {
    if (!row || typeof row !== 'object') return null;
    const { asig_codigo: course, asig_codigo_prerrec: required, men_codigo: mention } = row;
    if (typeof course !== 'string' || typeof required !== 'string' || !required.trim()
      || ![0, 1, 2].includes(mention)) return null;
    const key = `${mention}:${course}`;
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(required);
  }

  return Object.fromEntries(Object.entries(shapes).map(([code, rule]) => {
    const common = groups.get(`0:${code}`);
    const information = groups.get(`1:${code}`);
    const software = groups.get(`2:${code}`);
    const through = rule?.throughSemester ? { throughSemester: rule.throughSemester } : {};
    if (rule?.byMention && information && software) {
      const allOf = [...new Set([...(common ?? []), ...[...information].filter((required) => software.has(required))])];
      const specific = (codes: Set<string>) => [...codes].filter((required) => !allOf.includes(required));
      return [code, { ...through, allOf, byMention: { information: specific(information), software: specific(software) } }];
    }
    const direct = rule?.mention === 'information' ? information : rule?.mention === 'software' ? software : common;
    if (direct && !rule?.byMention) {
      return [code, { ...through, allOf: [...new Set([...(common ?? []), ...direct])], ...(rule?.mention ? { mention: rule.mention } : {}) }];
    }
    return [code, rule.none ? { allOf: [] } : null];
  }));
}
