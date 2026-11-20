"use client";

import { MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { cn } from '@/lib/utils';
import { getVisiblePages } from '../room-pagination';

interface ClassroomPaginationProps {
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPageChange: (nextPage: number, source: 'prev' | 'next' | 'page') => void;
}

const baseButtonClass =
  'min-h-11 min-w-11 rounded-xl inline-flex items-center justify-center text-xs transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary cursor-pointer';
const outlinedButtonClass =
  'border border-uct-border bg-uct-card text-uct-base-text hover:bg-uct-primary/5 hover:border-uct-primary/40';
const arrowButtonClass = cn(
  baseButtonClass,
  outlinedButtonClass,
  'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-uct-card disabled:hover:border-uct-border'
);

/**
 * Controles accesibles de paginación para navegar resultados de salas de a 5 ítems.
 */
export function ClassroomPagination({
  page,
  totalPages,
  hasPrev,
  hasNext,
  onPageChange,
}: ClassroomPaginationProps) {
  if (totalPages <= 1) return null;

  const visiblePages = getVisiblePages(page, totalPages);

  return (
    <nav aria-label="Paginación de salas" className="pt-2 space-y-2">
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page - 1, 'prev')}
            disabled={!hasPrev}
            aria-label="Página anterior"
            className={arrowButtonClass}
          >
            <MdChevronLeft aria-hidden="true" className="size-5" />
          </button>
        </li>

        {visiblePages.map((token, index) =>
          token === 'ellipsis' ? (
            <li
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="min-w-6 text-center text-xs font-semibold text-uct-text-secondary select-none"
            >
              …
            </li>
          ) : (
            <li key={token}>
              <button
                type="button"
                onClick={() => onPageChange(token, 'page')}
                aria-label={`Página ${token}`}
                aria-current={token === page ? 'page' : undefined}
                className={cn(
                  baseButtonClass,
                  'px-2.5 tabular-nums',
                  token === page
                    ? 'bg-uct-primary text-white font-bold shadow-xs'
                    : cn(outlinedButtonClass, 'font-medium')
                )}
              >
                {token}
              </button>
            </li>
          )
        )}

        <li>
          <button
            type="button"
            onClick={() => onPageChange(page + 1, 'next')}
            disabled={!hasNext}
            aria-label="Página siguiente"
            className={arrowButtonClass}
          >
            <MdChevronRight aria-hidden="true" className="size-5" />
          </button>
        </li>
      </ul>

      <p className="text-center text-xs font-medium text-uct-text-secondary tabular-nums">
        Página {page} de {totalPages}
      </p>
    </nav>
  );
}
