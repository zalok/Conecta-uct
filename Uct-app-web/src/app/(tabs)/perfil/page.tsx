import type { Metadata } from 'next';
import { PerfilView } from '@/features/perfil/perfil-view';

export const metadata: Metadata = {
  title: 'Mi Perfil | UCT Móvil',
  description: 'Ficha académica, datos personales y configuración del estudiante',
};

export default function PerfilPage() {
  return <PerfilView />;
}
