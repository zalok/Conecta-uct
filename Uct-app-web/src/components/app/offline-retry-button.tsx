"use client";

import { MdRefresh } from "react-icons/md";

export function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-uct-primary px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer"
    >
      <MdRefresh aria-hidden="true" className="size-5 shrink-0" />
      <span>Reintentar conexión</span>
    </button>
  );
}
