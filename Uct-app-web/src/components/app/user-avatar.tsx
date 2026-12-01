"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type UserAvatarSize = "nav" | "md" | "hero";
export type UserAvatarSurface = "default" | "navy";

interface UserAvatarProps {
  photoUrl: string | null;
  initials: string;
  alt?: string;
  decorative?: boolean;
  size?: UserAvatarSize;
  surface?: UserAvatarSurface;
  active?: boolean;
  className?: string;
}

const sizeContainerClasses: Record<UserAvatarSize, string> = {
  nav: "relative inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-uct-primary-light select-none",
  md: "relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-uct-primary-light ring-1 ring-uct-border select-none",
  hero: "relative flex size-full items-center justify-center overflow-hidden rounded-full bg-uct-primary/10 select-none",
};

const sizeFallbackClasses: Record<UserAvatarSize, string> = {
  nav: "text-xs font-bold leading-none text-uct-navy dark:text-uct-base-text",
  md: "font-heading text-sm font-bold text-uct-navy dark:text-uct-base-text",
  hero: "font-heading text-2xl font-black tracking-tight text-uct-primary-text",
};

const imageSizesHint: Record<UserAvatarSize, string> = {
  nav: "24px",
  md: "44px",
  hero: "88px",
};

/**
 * Avatar circular del estudiante con respaldo automático a iniciales ante errores de red.
 */
export function UserAvatar({
  photoUrl,
  initials,
  alt,
  decorative = false,
  size = "md",
  surface = "default",
  active = false,
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(photoUrl) && failedSrc !== photoUrl;
  const isNavyNav = size === "nav" && surface === "navy";

  const navSurfaceClass =
    size === "nav"
      ? isNavyNav
        ? active
          ? "bg-white/15 ring-2 ring-uct-accent"
          : "bg-white/15 ring-1 ring-white/35"
        : active
          ? "ring-2 ring-uct-primary"
          : "ring-1 ring-uct-border"
      : undefined;

  const fallbackText = size === "nav" ? initials.slice(0, 1) : initials;

  return (
    <span
      aria-hidden={decorative ? true : undefined}
      className={cn(sizeContainerClasses[size], navSurfaceClass, className)}
    >
      {showImage && photoUrl ? (
        <Image
          src={photoUrl}
          alt={decorative ? "" : (alt ?? "Foto de perfil")}
          fill
          sizes={imageSizesHint[size]}
          unoptimized
          onError={() => setFailedSrc(photoUrl)}
          className="object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(sizeFallbackClasses[size], isNavyNav && "text-white")}
        >
          {fallbackText}
        </span>
      )}
    </span>
  );
}
