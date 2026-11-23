"use client";

import Image from 'next/image';
import { MdContentCopy, MdCheck, MdVerified, MdPlace } from 'react-icons/md';
import type { ProfileUser } from '../profile';

interface ProfileHeroProps {
  user: ProfileUser;
  photoUrl: string | null;
  initials: string;
  onCopy: (text: string, label: string) => void;
  copiedField: string | null;
}

export function ProfileHero({
  user,
  photoUrl,
  initials,
  onCopy,
  copiedField,
}: ProfileHeroProps) {
  const copyAnnouncement =
    copiedField === 'rut'
      ? 'RUT copiado al portapapeles.'
      : copiedField === 'email'
        ? 'Correo institucional copiado al portapapeles.'
        : '';

  return (
    <div className="relative isolate overflow-hidden p-5 pt-20 rounded-3xl bg-uct-card border border-uct-border shadow-xs space-y-4">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-44">
        <Image src="/images/profile-banner.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 768px" priority className="object-cover object-center" />
        <div className="absolute inset-0 bg-linear-to-b from-uct-card/10 via-uct-card/60 to-uct-card" />
      </div>
      {/* Fila superior: Avatar + Estado */}
      <div className="flex items-start justify-between gap-3">
        {/* Avatar 88px */}
        <div className="size-22 rounded-full border-3 border-uct-primary/25 p-1 bg-uct-bg shadow-sm">
          <div className="size-full rounded-full overflow-hidden bg-uct-primary/10 flex items-center justify-center relative">
            {photoUrl ? (
              <Image
                src={photoUrl}
                alt={`Foto de perfil de ${user.name}`}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <span aria-hidden="true" className="font-heading font-black text-2xl text-uct-primary tracking-tight">
                {initials}
              </span>
            )}
          </div>
        </div>

        {/* Estado académico */}
        <div className="absolute top-5 right-5">
          <div className="inline-flex max-w-48 items-center gap-1.5 px-3 py-1 rounded-full bg-uct-card text-uct-base-text border border-uct-border text-xs font-bold shadow-2xs">
            <MdVerified aria-hidden="true" className="size-3.5 text-uct-success-text shrink-0" />
            <span>{user.academicStatus}</span>
          </div>
        </div>
      </div>

      {/* Identidad del estudiante */}
      <div>
        <h2 className="font-heading font-extrabold text-xl text-uct-base-text tracking-tight leading-tight wrap-anywhere">
          {user.name}
        </h2>
        <p className="text-xs font-semibold text-uct-primary mt-0.5 wrap-anywhere">
          {user.program}
        </p>
        <p className="text-xs text-uct-text-secondary mt-0.5">
          {user.faculty}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-uct-text-secondary mt-2 font-medium">
          <div className="flex items-center gap-1">
            <MdPlace aria-hidden="true" className="size-3.5 text-uct-primary shrink-0" />
            <span className="truncate">{user.campus}</span>
          </div>
        </div>
      </div>

      {/* Fila de Datos de Contacto Copiables (Plana en tarjeta padre) */}
      <div className="pt-3 border-t border-uct-border grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5 text-xs">
        {/* RUT */}
        <div className="flex items-center justify-between gap-2 py-0.5">
          <div className="min-w-0">
            <span className="text-xs font-medium text-uct-text-secondary block">RUT</span>
            <span className="font-bold text-uct-base-text tabular-nums text-xs mt-0.5 block">
              {user.rut || 'No informado'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(user.rut, 'rut')}
            disabled={!user.rut}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-uct-border/80 bg-uct-bg/50 hover:bg-uct-primary/10 hover:border-uct-primary/40 text-uct-text-secondary hover:text-uct-primary transition-colors disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer flex items-center gap-1.5 shrink-0 text-xs font-semibold"
            title="Copiar RUT al portapapeles"
            aria-label="Copiar RUT al portapapeles"
          >
            {copiedField === 'rut' ? (
              <>
                <MdCheck aria-hidden="true" className="size-3.5 text-uct-success-text shrink-0" />
                <span className="text-uct-success-text font-bold">Copiado</span>
              </>
            ) : (
              <>
                <MdContentCopy aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>

        {/* Correo */}
        <div className="flex items-center justify-between gap-2 py-0.5">
          <div className="min-w-0 pr-1">
            <span className="text-xs font-medium text-uct-text-secondary block">Correo Institucional</span>
            <span className="font-bold text-uct-base-text text-xs mt-0.5 block truncate">
              {user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onCopy(user.email, 'email')}
            className="min-h-11 px-3 py-1.5 rounded-lg border border-uct-border/80 bg-uct-bg/50 hover:bg-uct-primary/10 hover:border-uct-primary/40 text-uct-text-secondary hover:text-uct-primary transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary motion-reduce:transition-none cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
            title="Copiar correo institucional al portapapeles"
            aria-label="Copiar correo institucional al portapapeles"
          >
            {copiedField === 'email' ? (
              <>
                <MdCheck aria-hidden="true" className="size-3.5 text-uct-success-text shrink-0" />
                <span className="text-uct-success-text font-bold">Copiado</span>
              </>
            ) : (
              <>
                <MdContentCopy aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {copyAnnouncement}
      </p>
    </div>
  );
}
