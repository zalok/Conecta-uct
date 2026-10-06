export const LOADING_FILL_MS = 900;

let activeLoads = 0;
let previousOverflow = '';
let previousInert = false;
let filling: Promise<void> = Promise.resolve();

function updateLoading(visible: boolean) {
  const overlay = document.getElementById('loading-overlay');
  const content = document.getElementById('page-content');
  if (overlay) {
    if (visible) overlay.getAnimations().forEach((animation) => animation.cancel());
    overlay.hidden = !visible;
  }
  if (content) {
    content.inert = visible ? true : previousInert;
    content.setAttribute('aria-busy', String(visible));
  }
  document.body.style.overflow = visible ? 'hidden' : previousOverflow;
}

/** Mantiene el spinner visible hasta finalizar todas las cargas concurrentes. */
export async function withLoading<T>(operation: () => Promise<T>, label = 'Cargando…'): Promise<T> {
  if (activeLoads === 0) {
    if (document.getElementById('loading-overlay')?.hidden !== false) {
      previousOverflow = document.body.style.overflow;
      previousInert = document.getElementById('page-content')?.inert ?? false;
    }
    updateLoading(true);
    const loadingLabel = document.getElementById('loading-label');
    if (loadingLabel) loadingLabel.textContent = label;
    filling = new Promise<void>((resolve) => window.setTimeout(resolve, LOADING_FILL_MS));
  }
  activeLoads += 1;
  try {
    await filling;
    return await operation();
  } finally {
    activeLoads -= 1;
    if (activeLoads === 0) {
      const overlay = document.getElementById('loading-overlay');
      const exit = overlay?.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 220, easing: 'ease-out', fill: 'forwards',
      });
      await exit?.finished.catch(() => undefined);
      if (activeLoads === 0) updateLoading(false);
      exit?.cancel();
    }
  }
}
