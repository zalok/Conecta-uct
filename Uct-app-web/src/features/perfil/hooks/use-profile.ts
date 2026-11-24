"use client";

import { useState, useCallback } from 'react';
import { useOptionalSession, useSession } from '@/components/app/session-provider';
import { getInitials, resolveProfileAvatarUrl } from '../avatar';
import { sessionProfile } from '../profile';
import { toast } from 'sonner';

export function useProfile() {
  const session = useSession();
  const user = sessionProfile(session);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = useCallback((text: string, fieldName: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
      }).catch(() => toast.error('No se pudo copiar. Revisa los permisos del navegador.'));
    }
  }, []);

  const photoUrl = resolveProfileAvatarUrl(user.id);
  const initials = getInitials(user.name);

  return {
    user,
    photoUrl,
    initials,
    copyToClipboard,
    copiedField,
  };
}

/**
 * Entrega el avatar e iniciales del estudiante autenticado para la barra de navegación.
 */
export function useUserAvatar() {
  const session = useOptionalSession();
  if (!session) return null;

  const name = session.user.fullName || session.academics.student?.fullName || 'Cuenta UCT';
  return {
    photoUrl: resolveProfileAvatarUrl(session.user.id),
    initials: getInitials(name),
    name,
  };
}
