"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from "react";
import { MotionConfig } from "motion/react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

const textSizeKey = "uct.text-size";
const underlineLinksKey = "uct.underline-links";
const reduceMotionKey = "uct.reduce-motion";
const emptySubscribe = () => () => {};
export const minTextSize = 100;
export const maxTextSize = 200;
export const textSizeStep = 12.5;

const AccessibilityContext = createContext<{
  textSize: number;
  setTextSize: (value: number) => boolean;
  underlineLinks: boolean;
  setUnderlineLinks: (value: boolean) => boolean;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => boolean;
} | null>(null);

export function useAccessibility() {
  const preference = useContext(AccessibilityContext);
  if (!preference) throw new Error("Se requiere el proveedor de preferencias.");
  return preference;
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getOsReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Indica si el usuario activó reducir animaciones en la app o en el sistema operativo.
 */
export function isReducedMotionActive(): boolean {
  return (
    typeof window !== "undefined" &&
    (document.documentElement.hasAttribute("data-reduce-motion") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

/**
 * Hook reactivo para respetar tanto la preferencia «Reducir animaciones» como el SO.
 */
export function usePrefersReducedMotion(): boolean {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const context = useContext(AccessibilityContext);
  const osReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getOsReducedMotion,
    () => false,
  );
  return mounted && (Boolean(context?.reduceMotion) || osReducedMotion);
}

function isValidTextSize(value: number) {
  return value >= minTextSize && value <= maxTextSize && (value - minTextSize) % textSizeStep === 0;
}

export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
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
  const [reduceMotion, setReduceMotionState] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(reduceMotionKey) === "true";
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--uct-text-scale", String(textSize / 100));
    root.toggleAttribute("data-underline-links", underlineLinks);
    root.toggleAttribute("data-reduce-motion", reduceMotion);
  }, [textSize, underlineLinks, reduceMotion]);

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

  function setReduceMotion(value: boolean) {
    setReduceMotionState(value);
    try {
      localStorage.setItem(reduceMotionKey, String(value));
      return true;
    } catch {
      return false;
    }
  }

  return (
    <NextThemesProvider {...props}>
      <AccessibilityContext
        value={{
          textSize,
          setTextSize,
          underlineLinks,
          setUnderlineLinks,
          reduceMotion,
          setReduceMotion,
        }}
      >
        <MotionConfig reducedMotion={mounted && reduceMotion ? "always" : "user"}>
          {children}
        </MotionConfig>
      </AccessibilityContext>
    </NextThemesProvider>
  );
}
