"use client";

import { MdShield } from 'react-icons/md';

interface SimulationBadgeProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function SimulationBadge({ className = '', size = 'md' }: SimulationBadgeProps) {
  const isSm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/25 ${
        isSm ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'
      } ${className}`}
      title="Flujo simulado: los datos residen únicamente en tu dispositivo local"
    >
      <MdShield className={isSm ? 'size-3' : 'size-3.5'} />
      <span>Simulación · Registrada localmente</span>
    </span>
  );
}
