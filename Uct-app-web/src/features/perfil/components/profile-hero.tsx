"use client";

import Image from 'next/image';
import { MdCameraAlt, MdContentCopy, MdCheck, MdVerified, MdPlace } from 'react-icons/md';
import type { ProfileUser } from '../profile';

interface ProfileHeroProps {
  user: ProfileUser;
  photoUrl: string | null;
  initials: string;
  onOpenPhotoModal: () => void;
  onCopy: (text: string, label: string) => void;
  copiedField: string | null;
}

export function ProfileHero({
  user,
  photoUrl,
  initials,
  onOpenPhotoModal,
  onCopy,
  copiedField,
}: ProfileHeroProps) {
  return (
    <div className="relative isolate overflow-hidden p-5 pt-20 rounded-3xl bg-uct-card border border-uct-border shadow-xs space-y-4">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-44">
        <Image src="/images/profile-banner.jpg" alt="" fill sizes="(max-width: 512px) 100vw, 472px" priority className="object-cover object-center" />
        <div className="absolute inset-0 bg-linear-to-b from-uct-card/10 via-uct-card/60 to-uct-card" />
      </div>
      {/* Fila superior: Avatar interactivo + Estado */}
      <div className="flex items-start justify-between gap-3">
        <div className="relative group">
          {/* Avatar 88px */}
          <div className="size-22 rounded-full border-3 border-uct-primary/25 p-1 bg-uct-bg shadow-sm">
            <div className="size-full rounded-full overflow-hidden bg-uct-primary/10 flex items-center justify-center relative">
              {photoUrl ? (
                <Image
                  src={photoUrl}
                  alt={user.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <span className="font-heading font-black text-2xl text-uct-primary tracking-tight">
                  {initials}
                </span>
              )}
            </div>
          </div>

          {/* Badge interactivo de cámara para foto futura */}
          <button
            type="button"
            onClick={onOpenPhotoModal}
            aria-label="Actualizar foto de perfil"
            className="absolute bottom-0 right-0 size-11 rounded-full bg-uct-primary text-white border-2 border-uct-card shadow-md flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            title="Cambiar foto de perfil"
          >
            <MdCameraAlt className="size-3.5 text-uct-accent" />
          </button>
        </div>

        {/* Estado académico */}
        <div className="absolute top-5 right-5">
          <div className="inline-flex max-w-48 items-center gap-1.5 px-3 py-1 rounded-full bg-uct-card text-uct-base-text border border-uct-border text-xs font-bold shadow-2xs">
            <MdVerified className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{user.academicStatus}</span>
          </div>
        </div>
      </div>

      {/* Identidad del estudiante */}
      <div>
        <h2 className="font-heading font-extrabold text-xl text-uct-base-text tracking-tight leading-tight">
          {user.name}
        </h2>
        <p className="text-xs font-semibold text-uct-primary mt-0.5">
          {user.program}
        </p>
        <p className="text-xs text-uct-text-muted mt-0.5">
          {user.faculty}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-uct-text-secondary mt-2 font-medium">
          <div className="flex items-center gap-1">
            <MdPlace className="size-3.5 text-uct-primary shrink-0" />
            <span className="truncate">{user.campus}</span>
          </div>
        </div>
      </div>

      {/* Fila de Datos de Contacto Copiables */}
      <div className="pt-3 border-t border-uct-border grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {/* RUT */}
        <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border flex items-center justify-between">
          <div>
            <span className="text-xs text-uct-text-muted block">RUT</span>
            <span className="font-bold text-uct-base-text tabular-nums text-xs mt-0.5 block">
              {user.rut || 'No informado'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(user.rut, 'rut')}
            disabled={!user.rut}
            className="min-h-11 min-w-11 p-1.5 rounded-lg text-uct-text-muted hover:text-uct-primary hover:bg-uct-primary/10 transition-colors disabled:opacity-40"
            title="Copiar RUT"
            aria-label="Copiar RUT"
          >
            {copiedField === 'rut' ? (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-bold">
                <MdCheck className="size-4" />
                <span>Copiado</span>
              </span>
            ) : (
              <MdContentCopy className="size-4" />
            )}
          </button>
        </div>

        {/* Correo */}
        <div className="p-2.5 rounded-xl bg-uct-bg border border-uct-border flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <span className="text-xs text-uct-text-muted block">Correo Institucional</span>
            <span className="font-bold text-uct-base-text text-xs mt-0.5 block truncate">
              {user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(user.email, 'email')}
            className="min-h-11 min-w-11 p-1.5 rounded-lg text-uct-text-muted hover:text-uct-primary hover:bg-uct-primary/10 transition-colors shrink-0"
            title="Copiar correo"
            aria-label="Copiar correo"
          >
            {copiedField === 'email' ? (
              <span className="flex items-center gap-1 text-xs text-emerald-600 font-bold">
                <MdCheck className="size-4" />
                <span>Copiado</span>
              </span>
            ) : (
              <MdContentCopy className="size-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
