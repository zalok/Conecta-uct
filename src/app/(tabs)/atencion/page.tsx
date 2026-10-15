import type { Metadata } from 'next';
import { AtencionView } from '@/features/atencion/atencion-view';

export const metadata: Metadata = {
  title: 'Atención Académica | UCT Móvil',
  description: 'Solicitud y agenda de atención con profesores y jefaturas de carrera',
};

export default function AtencionPage() {
  return <AtencionView />;
}
