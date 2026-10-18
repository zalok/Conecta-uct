"use client";

import { useState, useCallback, useSyncExternalStore } from 'react';
import { useSession } from '@/components/app/session-provider';
import { sessionProfile } from '../profile';
import { toast } from 'sonner';

const emptySubscribe = () => () => {};

export function useProfile() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const session = useSession();
  const user = sessionProfile(session);
  const photoStorageKey = `uct.user.photo.v1.${user.id}`;
  const [customPhoto, setCustomPhoto] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(photoStorageKey);
    } catch {
      return null;
    }
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const setProfilePhoto = useCallback((photoData: string) => {
    try {
      localStorage.setItem(photoStorageKey, photoData);
      setCustomPhoto(photoData);
    } catch {
      toast.error('No se pudo guardar la foto. Prueba con una imagen más pequeña.');
      return false;
    }
    return true;
  }, [photoStorageKey]);

  const removeProfilePhoto = useCallback(() => {
    try {
      localStorage.removeItem(photoStorageKey);
      setCustomPhoto(null);
    } catch {
      toast.error('No se pudo quitar la foto del dispositivo.');
    }
  }, [photoStorageKey]);

  const copyToClipboard = useCallback((text: string, fieldName: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
      }).catch(() => toast.error('No se pudo copiar. Revisa los permisos del navegador.'));
    }
  }, []);

  // Foto efectiva (prioridad a la personalizada)
  const activePhoto = mounted ? customPhoto : null;

  // Iniciales del estudiante
  const initials = 'UCT';

  return {
    user,
    activePhoto,
    initials,
    setProfilePhoto,
    removeProfilePhoto,
    copyToClipboard,
    copiedField,
  };
}
