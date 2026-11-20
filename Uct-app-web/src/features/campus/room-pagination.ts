export const ROOMS_PER_PAGE = 5;

export type PaginationToken = number | 'ellipsis';

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
  rangeStart: number;
  rangeEnd: number;
  hasPrev: boolean;
  hasNext: boolean;
}

/**
 * Segmenta un listado de salas para la página solicitada, acotando el índice al rango válido.
 */
export function paginateRooms<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize = ROOMS_PER_PAGE
): PaginatedResult<T> {
  const safePageSize = Math.max(1, Math.trunc(pageSize) || ROOMS_PER_PAGE);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const parsed = Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1;
  const page = Math.min(Math.max(1, parsed), totalPages);

  const startIndex = (page - 1) * safePageSize;
  const slice = items.slice(startIndex, startIndex + safePageSize);
  const rangeStart = totalItems === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + safePageSize, totalItems);

  return {
    items: slice,
    page,
    totalPages,
    totalItems,
    rangeStart,
    rangeEnd,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}

/**
 * Genera una ventana compacta de páginas (máximo 5 slots) para navegación móvil-first.
 */
export function getVisiblePages(currentPage: number, totalPages: number): PaginationToken[] {
  const safeTotal = Math.max(1, Math.trunc(totalPages) || 1);
  const page = Math.min(Math.max(1, Math.trunc(currentPage) || 1), safeTotal);

  if (safeTotal <= 5) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1);
  }
  if (page <= 2) {
    return [1, 2, 3, 'ellipsis', safeTotal];
  }
  if (page >= safeTotal - 1) {
    return [1, 'ellipsis', safeTotal - 2, safeTotal - 1, safeTotal];
  }
  return [1, 'ellipsis', page, 'ellipsis', safeTotal];
}
