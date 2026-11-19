"use client";

import { createContext, useContext, useLayoutEffect, useState, type ComponentProps } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

const textSizeKey = "uct.text-size";
const underlineLinksKey = "uct.underline-links";
export const minTextSize = 100;
export const maxTextSize = 200;
export const textSizeStep = 12.5;

const AccessibilityContext = createContext<{
  textSize: number;
  setTextSize: (value: number) => boolean;
  underlineLinks: boolean;
  setUnderlineLinks: (value: boolean) => boolean;
} | null>(null);

export function useAccessibility() {
  const preference = useContext(AccessibilityContext);
  if (!preference) throw new Error("Se requiere el proveedor de preferencias.");
  return preference;
}

function isValidTextSize(value: number) {
  return value >= minTextSize && value <= maxTextSize && (value - minTextSize) % textSizeStep === 0;
}

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  const [textSize, setTextSizeState] = useState(() => {
    if (typeof window === "undefined") return minTextSize;
    try {
      const savedSize = localStorage.getItem(textSizeKey);
      if (savedSize === null) {
        return localStorage.getItem("uct.large-text") === "true" ? minTextSize + textSizeStep : minTextSize;
      }
      const value = Number(savedSize);
      return isValidTextSize(value) ? value : minTextSize;
    } catch {
      return minTextSize;
    }
  });
  const [underlineLinks, setUnderlineLinksState] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(underlineLinksKey) === "true";
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--uct-text-scale", String(textSize / 100));
    root.toggleAttribute("data-underline-links", underlineLinks);
  }, [textSize, underlineLinks]);

  function setTextSize(value: number) {
    if (!isValidTextSize(value)) return false;
    setTextSizeState(value);
    try {
      localStorage.setItem(textSizeKey, String(value));
      return true;
    } catch {
      return false;
    }
  }

  function setUnderlineLinks(value: boolean) {
    setUnderlineLinksState(value);
    try {
      localStorage.setItem(underlineLinksKey, String(value));
      return true;
    } catch {
      return false;
    }
  }

  return (
    <NextThemesProvider {...props}>
      <AccessibilityContext value={{ textSize, setTextSize, underlineLinks, setUnderlineLinks }}>
        {children}
      </AccessibilityContext>
    </NextThemesProvider>
  );
}
