"use client";

import { useState, useCallback, useSyncExternalStore } from 'react';
import { mockUser } from '@/mocks/user.mock';
import type { User } from '@/types/user';
import { toast } from 'sonner';

const PHOTO_STORAGE_KEY = 'uct.user.photo.v1';
const emptySubscribe = () => () => {};

export function useProfile() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [user, setUser] = useState<User>(mockUser);
  const [customPhoto, setCustomPhoto] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(PHOTO_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const setProfilePhoto = useCallback((photoData: string) => {
    try {
      localStorage.setItem(PHOTO_STORAGE_KEY, photoData);
      setCustomPhoto(photoData);
    } catch {
      toast.error('No se pudo guardar la foto. Prueba con una imagen más pequeña.');
      return false;
    }
    return true;
  }, []);

  const removeProfilePhoto = useCallback(() => {
    try {
      localStorage.removeItem(PHOTO_STORAGE_KEY);
      setCustomPhoto(null);
    } catch {
      toast.error('No se pudo quitar la foto del dispositivo.');
    }
  }, []);

  const copyToClipboard = useCallback((text: string, fieldName: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
      }).catch(() => toast.error('No se pudo copiar. Revisa los permisos del navegador.'));
    }
  }, []);

  // Foto efectiva (prioridad a la personalizada)
  const activePhoto = (mounted ? customPhoto : null) ?? user.photoUrl ?? null;

  // Iniciales del estudiante
  const initials = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();

  return {
    user,
    setUser,
    activePhoto,
    initials,
    setProfilePhoto,
    removeProfilePhoto,
    copyToClipboard,
    copiedField,
  };
}
