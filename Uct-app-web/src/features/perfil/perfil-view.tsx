"use client";

import { useState } from 'react';
import { MdPerson } from 'react-icons/md';
import { useProfile } from './hooks/use-profile';
import { ProfileHero } from './components/profile-hero';
import { AppSettingsSection } from './components/app-settings-section';
import { InstitutionalLinks } from './components/institutional-links';
import { AvatarModal } from './components/avatar-modal';
import { useSession } from '@/components/app/session-provider';
import Link from 'next/link';

export function PerfilView() {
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
          Consulta tu información académica, credenciales y configuración del portal.
        </p>
      </div>

      {/* 1. Hero del Estudiante con Avatar y Preparación de Foto Futura */}
      <ProfileHero
        user={user}
        photoUrl={activePhoto}
        initials={initials}
        onOpenPhotoModal={() => setIsPhotoModalOpen(true)}
        onCopy={copyToClipboard}
        copiedField={copiedField}
      />
      <p className="text-xs text-uct-text-secondary">Última sincronización: {new Date(session.syncedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}. <Link href="/login" className="inline-flex min-h-11 items-center font-semibold text-uct-primary underline">Gestionar sesión y actualizar datos</Link></p>

      {/* 3. Portales Institucionales */}
      <InstitutionalLinks />

      {/* 4. Preferencias y Ajustes de la App */}
      <AppSettingsSection onClearPhoto={removeProfilePhoto} />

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
