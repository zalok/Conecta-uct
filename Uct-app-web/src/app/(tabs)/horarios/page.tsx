import type { Metadata } from 'next';
import { HorariosView } from '@/features/horarios/horarios-view';

export const metadata: Metadata = {
  title: 'Mis horarios · Conecta UCT',
  description: 'Horario semanal de clases del portal UCT.',
};

export default function HorariosPage() {
  return <HorariosView />;
}
