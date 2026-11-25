"use client";

import type { ReactNode } from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { MdExpandMore } from 'react-icons/md';
import { cn } from '@/lib/utils';

export function MallaDisclosure({ title, children, className, defaultOpen = false, open, onOpenChange, heading = false }: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  heading?: boolean;
}) {
  const trigger = (
    <Collapsible.Trigger className="group min-h-11 w-full text-left flex items-center justify-between gap-2 cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary">
      {title}
      <MdExpandMore aria-hidden="true" className="size-5 shrink-0 group-data-panel-open:rotate-180 motion-safe:transition-transform motion-safe:duration-200" />
    </Collapsible.Trigger>
  );
  return (
    <Collapsible.Root defaultOpen={defaultOpen} open={open} onOpenChange={onOpenChange} className={cn('text-sm', className)}>
      {heading ? <h3>{trigger}</h3> : trigger}
      <Collapsible.Panel className="malla-disclosure-panel">{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}
