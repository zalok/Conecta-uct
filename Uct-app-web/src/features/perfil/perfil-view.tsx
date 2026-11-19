"use client";

import { useState } from 'react';
import { MdPerson } from 'react-icons/md';
import { useProfile } from './hooks/use-profile';
import { ProfileHero } from './components/profile-hero';
import { AvatarModal } from './components/avatar-modal';
import { ProfileQr } from './components/profile-qr';
import { useSession } from '@/components/app/session-provider';

export function PerfilView({ configuredQr }: { configuredQr?: { ownerId: string; ownerEmail: string; value: string } }) {
  const session = useSession();
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);

  const {
    user,
    activePhoto,
    initials,
    setProfilePhoto,
    removeProfilePhoto,
    copyToClipboard,
    copiedField,
  } = useProfile();
  const canGenerateQr = configuredQr?.ownerId === user.id && configuredQr.ownerEmail === user.email.toLowerCase();

  return (
    <div className="space-y-5 pb-28">
      {/* Cabecera de Página */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-uct-primary font-bold uppercase tracking-wider mb-1">
          <MdPerson className="size-4" />
          <span>Ficha de Identidad</span>
        </div>
        <h1 className="font-heading font-extrabold text-2xl text-uct-base-text tracking-tight">
          Mi Perfil
        </h1>
        <p className="text-xs text-uct-text-muted mt-0.5 leading-relaxed">
          Consulta tu información académica y personal.
        </p>
      </div>

      <div className="space-y-3">
        <ProfileHero
          user={user}
          photoUrl={activePhoto}
          initials={initials}
          onOpenPhotoModal={() => setIsPhotoModalOpen(true)}
          onCopy={copyToClipboard}
          copiedField={copiedField}
        />
        {canGenerateQr && <ProfileQr value={configuredQr.value} />}
      </div>
      <p className="text-xs text-uct-text-secondary">Última sincronización: {new Date(session.syncedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}.</p>

      {/* Footer Informativo */}
      <div className="text-center py-2 space-y-1">
        <p className="text-xs text-uct-text-muted">
          Conecta UCT · Prototipo Estudiantil v2.1.0
        </p>
        <p className="text-xs text-uct-text-muted">
          Universidad Católica de Temuco
        </p>
      </div>

      {/* Modal de Carga de Foto de Perfil */}
      {isPhotoModalOpen && <AvatarModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        currentPhoto={activePhoto}
        initials={initials}
        onSavePhoto={setProfilePhoto}
        onRemovePhoto={removeProfilePhoto}
      />}
    </div>
  );
}
