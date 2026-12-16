"use client";

import Image from 'next/image';
import { MdContentCopy, MdCheck, MdVerified, MdPlace } from 'react-icons/md';
import { UserAvatar } from '@/components/app/user-avatar';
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
  const fields = [
    { key: 'rut', label: 'RUT', value: user.rut },
    { key: 'registration', label: 'Número de registro', value: user.registration },
    { key: 'email', label: 'Correo institucional', value: user.email },
  ];
  const copied = fields.find(({ key }) => key === copiedField);

  return (
    <div className="@container overflow-hidden rounded-3xl border border-uct-border bg-uct-card text-uct-base-text">
      <div className="relative isolate flex min-h-32 items-start justify-end p-5 pb-14">
        <Image src="/images/profile-banner.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 768px" priority className="-z-10 object-cover object-center" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-uct-card/10 via-uct-card/60 to-uct-card" />
        <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-uct-border bg-uct-card px-3 py-1 text-xs font-bold">
          <MdVerified aria-hidden="true" className="size-4 shrink-0 text-uct-success-text" />
          <span className="wrap-anywhere">{user.academicStatus}</span>
        </div>
      </div>

      <div className="px-5 @lg:px-7">
        <div className="flex flex-col gap-3 pb-5 @lg:flex-row @lg:gap-5">
          <div className="relative -mt-11 size-22 shrink-0 rounded-full bg-uct-card p-1">
            <UserAvatar photoUrl={photoUrl} initials={initials} alt={`Foto de perfil de ${user.name}`} size="hero" />
          </div>
          <div className="min-w-0 wrap-anywhere @lg:pt-4">
            <h2 className="font-heading text-xl font-bold leading-tight tracking-tight @lg:text-2xl">
              {user.name}
            </h2>
            <p className="mt-1 text-sm font-semibold text-uct-primary-text">{user.program}</p>
            <p className="mt-1 text-sm tabular-nums text-uct-text-secondary">{user.faculty}</p>
            <p className="mt-2 flex items-start gap-1.5 text-sm text-uct-text-secondary">
              <MdPlace aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {user.campus}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-x-8 pb-1 @lg:grid-cols-2">
          {fields.map(({ key, label, value }) => {
            const isCopied = copiedField === key;
            return (
              <div key={key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t border-uct-border py-3 last:col-span-full">
                <dt className="wrap-anywhere text-xs font-medium text-uct-text-secondary">{label}</dt>
                <dd className="col-start-1 mt-0.5 wrap-anywhere text-sm font-semibold tabular-nums">
                  {value || 'No informado'}
                </dd>
                {value && (
                  <dd className="col-start-2 row-span-2 row-start-1">
                    <button
                      type="button"
                      onClick={() => onCopy(value, key)}
                      aria-label={`Copiar ${label}`}
                      title={isCopied ? 'Copiado' : `Copiar ${label}`}
                      className="grid size-11 cursor-pointer place-items-center rounded-xl text-uct-primary-text hover:bg-uct-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary"
                    >
                      {isCopied
                        ? <MdCheck aria-hidden="true" className="size-5 text-uct-success-text" />
                        : <MdContentCopy aria-hidden="true" className="size-5" />}
                    </button>
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
        <p role="status" className="sr-only">{copied && `${copied.label} copiado al portapapeles.`}</p>
      </div>
    </div>
  );
}
