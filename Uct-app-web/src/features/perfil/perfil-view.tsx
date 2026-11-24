"use client";

import { useProfile } from './hooks/use-profile';
import { ProfileHero } from './components/profile-hero';
import { ProfileQr } from './components/profile-qr';
import { useSession } from '@/components/app/session-provider';

export function PerfilView({ configuredQr }: { configuredQr?: { ownerId: string; ownerEmail: string; value: string } }) {
  const session = useSession();

  const {
    user,
    activePhoto,
    initials,
    copyToClipboard,
    copiedField,
  } = useProfile();
  const canGenerateQr = configuredQr?.ownerId === user.id && configuredQr.ownerEmail === user.email.toLowerCase();

  return (
    <div className="space-y-5 max-w-2xl lg:max-w-3xl mx-auto">
      {/* Cabecera de Página (sin eyebrow/kicker sobre el H1) */}
      <div>
        <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight wrap-anywhere">
          Mi Perfil
        </h1>
        <p className="text-xs text-uct-text-secondary mt-1 leading-relaxed">
          Consulta tu información académica y personal.
        </p>
      </div>

      <div className="space-y-4">
        <ProfileHero
          user={user}
          photoUrl={activePhoto}
          initials={initials}
          onCopy={copyToClipboard}
          copiedField={copiedField}
        />
        {canGenerateQr && <ProfileQr value={configuredQr.value} />}
      </div>

      <p className="text-xs text-uct-text-secondary">
        Última sincronización: {new Date(session.syncedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}.
      </p>

      {/* Footer Informativo */}
      <div className="text-center py-2 space-y-1">
        <p className="text-xs text-uct-text-secondary">
          Conecta UCT · Prototipo Estudiantil v2.1.0
        </p>
        <p className="text-xs text-uct-text-secondary">
          Universidad Católica de Temuco
        </p>
      </div>
    </div>
  );
}
