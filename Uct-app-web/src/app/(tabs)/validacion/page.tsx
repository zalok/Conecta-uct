import type { Metadata } from 'next';
import { ValidacionView } from '@/features/validacion/validacion-view';

export const metadata: Metadata = {
  title: 'Validación | Conecta UCT',
  description: 'Formulario de prueba y evaluación de Conecta UCT',
};

export default function ValidacionPage() {
  return <ValidacionView />;
}
