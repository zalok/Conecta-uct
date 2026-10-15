"use client";

import Image from 'next/image';
import { MdCameraAlt, MdContentCopy, MdCheck, MdVerified, MdPlace } from 'react-icons/md';
import type { User } from '@/types/user';

interface ProfileHeroProps {
  user: User;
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
    <div className="p-5 rounded-3xl bg-uct-card border border-uct-border shadow-xs space-y-4">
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

        {/* Badges de Estado Académico y Semestre */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20 text-xs font-bold shadow-2xs">
            <MdVerified className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Alumno Regular</span>
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-uct-primary/10 text-uct-primary border border-uct-primary/20 text-xs font-bold">
            <span>{user.currentSemester}° Semestre</span>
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
          <span className="text-uct-border">·</span>
          <div>
            <span className="text-uct-text-muted">Nivel: </span>
            <span className="font-semibold text-uct-base-text">
              {user.currentSemester}° Semestre (Año {Math.ceil(user.currentSemester / 2)})
            </span>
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
              {user.rut}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(user.rut, 'rut')}
            className="min-h-11 min-w-11 p-1.5 rounded-lg text-uct-text-muted hover:text-uct-primary hover:bg-uct-primary/10 transition-colors"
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
