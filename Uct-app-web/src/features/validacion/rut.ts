/**
 * Formatea un RUT chileno mientras la persona escribe (`XX.XXX.XXX-K`).
 */
export function formatRutInput(raw: string): string {
  const clean = raw.replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
  if (clean.length <= 1) {
    return clean;
  }

  const dv = clean.slice(-1);
  const body = clean.slice(0, -1).replace(/K/g, '');
  if (!body) {
    return '';
  }

  const dotted = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${dotted}-${dv}`;
}

/**
 * Calcula el dígito verificador chileno según algoritmo Módulo 11.
 */
export function computeChileanRutDv(bodyDigits: string): string {
  let sum = 0;
  let multiplier = 2;
  for (let i = bodyDigits.length - 1; i >= 0; i -= 1) {
    sum += Number(bodyDigits[i]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }
  const remainder = 11 - (sum % 11);
  if (remainder === 11) return '0';
  if (remainder === 10) return 'K';
  return String(remainder);
}

/**
 * Valida formato y dígito verificador de un RUT chileno.
 */
export function isValidChileanRut(value: string): boolean {
  const clean = value.replace(/[.\-\s]/g, '').toUpperCase();
  const match = clean.match(/^(\d{6,8})([\dK])$/);
  if (!match) return false;

  const [, body, dv] = match;
  if (Number(body) < 100_000) return false;
  return dv === computeChileanRutDv(body);
}
