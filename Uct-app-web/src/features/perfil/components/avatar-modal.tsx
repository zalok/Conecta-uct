"use client";

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { MdClose, MdCameraAlt, MdDeleteOutline, MdUpload, MdCheck } from 'react-icons/md';

interface AvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPhoto: string | null;
  initials: string;
  onSavePhoto: (photoData: string) => boolean;
  onRemovePhoto: () => void;
}

export function AvatarModal({
  isOpen,
  onClose,
  currentPhoto,
  initials,
  onSavePhoto,
  onRemovePhoto,
}: AvatarModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(currentPhoto);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Por favor selecciona un archivo de imagen válido (JPEG, PNG o WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('La imagen es demasiado pesada (máximo 5 MB).');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onerror = () => setErrorMessage('No se pudo leer la imagen. Prueba con otro archivo.');
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    if (previewPhoto) {
      if (!onSavePhoto(previewPhoto)) return;
    }
    onClose();
  };

  const handleRemove = () => {
    setPreviewPhoto(null);
    onRemovePhoto();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto p-0 gap-0 sm:max-w-md" aria-describedby={undefined}>
      <div className="w-full max-w-md bg-uct-card rounded-t-3xl sm:rounded-2xl border border-uct-border shadow-2xl overflow-hidden flex flex-col">
        {/* Cabecera */}
        <div className="px-5 pt-5 pb-4 border-b border-uct-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-xl bg-uct-primary/10 text-uct-primary flex items-center justify-center">
              <MdCameraAlt className="size-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-uct-primary uppercase tracking-wider block">
                Foto de Perfil
              </span>
              <DialogTitle className="font-heading font-extrabold text-lg text-uct-base-text leading-tight">
                Actualizar Imagen
              </DialogTitle>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 p-1.5 rounded-xl text-uct-text-muted hover:text-uct-base-text hover:bg-uct-primary/10 transition-colors"
            aria-label="Cerrar modal"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          {/* Avatar Circular con Vista Previa */}
          <div className="relative size-24 rounded-full border-3 border-uct-primary/30 p-1 bg-uct-bg shadow-sm">
            <div className="size-full rounded-full overflow-hidden bg-uct-primary/10 flex items-center justify-center relative">
              {previewPhoto ? (
                <Image
                  src={previewPhoto}
                  alt="Vista previa de perfil"
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <span className="font-heading font-bold text-2xl text-uct-primary tracking-tight">
                  {initials}
                </span>
              )}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-uct-base-text">
              {previewPhoto ? 'Vista previa seleccionada' : 'Sin foto personalizada'}
            </p>
            <p className="text-xs text-uct-text-muted mt-1 max-w-xs leading-relaxed">
              Carga tu foto institucional o imagen personal. Se guardará de manera local en este dispositivo.
            </p>
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs text-red-600 font-semibold bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
              {errorMessage}
            </p>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Botones de acción de archivo */}
          <div className="w-full flex gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 h-11 rounded-xl bg-uct-primary/10 text-uct-primary font-bold text-xs hover:bg-uct-primary/20 transition-all flex items-center justify-center gap-1.5 active:scale-98"
            >
              <MdUpload className="size-4" />
              <span>{previewPhoto ? 'Cambiar archivo' : 'Elegir foto'}</span>
            </button>

            {(previewPhoto || currentPhoto) && (
              <button
                type="button"
                onClick={handleRemove}
                className="h-11 px-3.5 rounded-xl border border-red-500/30 text-red-600 hover:bg-red-500/10 font-bold text-xs transition-all flex items-center justify-center gap-1 active:scale-98"
                title="Quitar foto"
              >
                <MdDeleteOutline className="size-4" />
                <span>Quitar</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-uct-bg border-t border-uct-border flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-uct-border bg-uct-card text-uct-base-text font-semibold text-xs hover:bg-uct-primary/5 transition-all active:scale-98"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 h-11 rounded-xl bg-uct-primary text-white font-bold text-xs hover:opacity-90 transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-98"
          >
            <MdCheck className="size-4" />
            <span>Guardar foto</span>
          </button>
        </div>
      </div>
      </DialogContent>
    </Dialog>
  );
}
