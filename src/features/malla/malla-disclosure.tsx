"use client";

import type { ReactNode } from 'react';
import { Collapsible } from '@base-ui/react/collapsible';
import { cn } from '@/lib/utils';

export function MallaDisclosure({ title, children, className }: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Collapsible.Root className={cn('text-sm', className)}>
      <Collapsible.Trigger className="min-h-11 w-full text-left flex items-center cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-uct-primary">{title}</Collapsible.Trigger>
      <Collapsible.Panel className="malla-disclosure-panel">{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}
