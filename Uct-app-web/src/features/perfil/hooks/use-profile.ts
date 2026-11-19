"use client";

import { useState, useCallback, useSyncExternalStore } from 'react';
import { useSession } from '@/components/app/session-provider';
import { sessionProfile } from '../profile';
import { toast } from 'sonner';

const photoChangeEvent = 'uct.profile.photo.changed';

function subscribePhotos(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(photoChangeEvent, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(photoChangeEvent, callback);
  };
}

export function useProfile() {
  const session = useSession();
  const user = sessionProfile(session);
  const photoStorageKey = `uct.user.photo.v1.${user.id}`;
  const activePhoto = useSyncExternalStore(subscribePhotos, () => {
    try {
      return localStorage.getItem(photoStorageKey);
    } catch {
      return null;
    }
  }, () => null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const setProfilePhoto = useCallback((photoData: string) => {
    try {
      localStorage.setItem(photoStorageKey, photoData);
      window.dispatchEvent(new Event(photoChangeEvent));
    } catch {
      toast.error('No se pudo guardar la foto. Prueba con una imagen más pequeña.');
      return false;
    }
    return true;
  }, [photoStorageKey]);

  const removeProfilePhoto = useCallback(() => {
    try {
      localStorage.removeItem(photoStorageKey);
      window.dispatchEvent(new Event(photoChangeEvent));
      return true;
    } catch {
      toast.error('No se pudo quitar la foto del dispositivo.');
      return false;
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
