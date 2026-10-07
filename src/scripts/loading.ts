export const LOADING_FILL_MS = 900;

let activeLoads = 0;
let previousOverflow = '';
let previousInert = false;
let filling: Promise<void> = Promise.resolve();
let loadingCycle = 0;

function resetLogo(overlay: HTMLElement) {
  overlay.removeAttribute('data-loading-ready');
  overlay.querySelector<HTMLImageElement>('[data-loading-logo]')?.removeAttribute('src');
}

async function fillOverlay(overlay: HTMLElement | null, cycle: number) {
  const fill = overlay?.querySelector<HTMLElement>('.loading-fill');
  fill?.getAnimations().forEach((animation) => animation.cancel());
  const animation = fill?.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
    duration: LOADING_FILL_MS, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards',
  });
  if (animation) {
    await animation.finished;
  } else {
    await new Promise<void>((resolve) => window.setTimeout(resolve, LOADING_FILL_MS));
  }
  if (!overlay || cycle !== loadingCycle) return;
  const logo = overlay.querySelector<HTMLImageElement>('[data-loading-logo]');
  if (logo?.dataset.src) {
    const source = new URL(logo.dataset.src, document.baseURI);
    source.searchParams.set('loading-cycle', `${Date.now()}-${cycle}`);
    logo.src = source.href;
  }
  overlay.setAttribute('data-loading-ready', '');
}

function updateLoading(visible: boolean) {
  const overlay = document.getElementById('loading-overlay');
  const content = document.getElementById('page-content');
  if (overlay) {
    if (visible) overlay.getAnimations().forEach((animation) => animation.cancel());
    else resetLogo(overlay);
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
    const overlay = document.getElementById('loading-overlay');
    if (overlay?.hidden !== false) {
      previousOverflow = document.body.style.overflow;
      previousInert = document.getElementById('page-content')?.inert ?? false;
    }
    loadingCycle += 1;
    if (overlay) resetLogo(overlay);
    updateLoading(true);
    const loadingLabel = document.getElementById('loading-label');
    if (loadingLabel) loadingLabel.textContent = label;
    filling = fillOverlay(overlay, loadingCycle);
  }
  activeLoads += 1;
  try {
    await filling;
    return await operation();
  } finally {
    activeLoads -= 1;
    if (activeLoads === 0) {
      const closingCycle = loadingCycle;
      const overlay = document.getElementById('loading-overlay');
      const exit = overlay?.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 220, easing: 'ease-out', fill: 'forwards',
      });
      await exit?.finished.catch(() => undefined);
      if (activeLoads === 0 && closingCycle === loadingCycle) updateLoading(false);
      exit?.cancel();
    }
  }
}
