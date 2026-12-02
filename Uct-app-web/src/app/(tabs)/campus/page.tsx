import type { Metadata } from 'next';
import { CampusView } from '@/features/campus/campus-view';

export const metadata: Metadata = {
  title: 'Campus | Conecta UCT',
  description: 'Orientación y localización de salas en Campus San Juan Pablo II',
};

export default function CampusPage() {
  return <CampusView />;
}
