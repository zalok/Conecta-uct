"use client";

import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { MdClose } from 'react-icons/md';

interface SheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  leading?: ReactNode;
  closeLabel: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function SheetDialog({
  open,
  onOpenChange,
  title,
  description,
  leading,
  closeLabel,
  footer,
  children,
}: SheetDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-modal bg-black/60 backdrop-blur-xs duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none" />
        <Dialog.Popup className="fixed bottom-0 left-1/2 z-modal flex max-h-[90dvh] w-full max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-t-2xl border border-uct-border bg-uct-card text-uct-base-text shadow-2xl outline-none pb-safe sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:-translate-y-1/2 sm:rounded-2xl sm:pb-0 duration-200 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-4 sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-bottom-4 sm:data-closed:slide-out-to-bottom-0 sm:data-closed:zoom-out-95 motion-reduce:animate-none">
          <div className="shrink-0 border-b border-uct-border px-5 pt-5 pb-4 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {leading}
              <div className="min-w-0 flex-1">
                <Dialog.Title className="font-heading text-lg font-bold leading-snug text-uct-base-text wrap-break-word">
                  {title}
                </Dialog.Title>
                {description && (
                  <Dialog.Description className="mt-1 text-xs font-medium text-uct-text-secondary">
                    {description}
                  </Dialog.Description>
                )}
              </div>
            </div>

            <Dialog.Close
              aria-label={closeLabel}
              className="grid size-11 -mr-2 -mt-1 shrink-0 place-items-center rounded-xl text-uct-text-secondary hover:bg-uct-primary/10 hover:text-uct-base-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary transition-colors motion-reduce:transition-none"
            >
              <MdClose aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-uct-border bg-uct-bg/80 px-5 py-4">
              {footer}
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
