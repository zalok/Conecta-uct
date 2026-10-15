"use client";

import { useState, useCallback } from 'react';
import { mockUser } from '@/mocks/user.mock';
import type { User } from '@/types/user';

const PHOTO_STORAGE_KEY = 'uct.user.photo.v1';

export function useProfile() {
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
      // Fallback
    }
  }, []);

  const removeProfilePhoto = useCallback(() => {
    try {
      localStorage.removeItem(PHOTO_STORAGE_KEY);
      setCustomPhoto(null);
    } catch {
      // Fallback
    }
  }, []);

  const copyToClipboard = useCallback((text: string, fieldName: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
      });
    }
  }, []);

  // Foto efectiva (prioridad a la personalizada)
  const activePhoto = customPhoto ?? user.photoUrl ?? null;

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
