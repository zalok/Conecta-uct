export const HOLD_MS = 600;
const MOVE_TOLERANCE = 12;

/** Reconoce mantener sin confundirlo con arrastrar la malla o un toque corto. */
export function createPressGesture(
  onHold: () => void,
  schedule: (callback: () => void, duration: number) => number,
  unschedule: (timer: number) => void,
) {
  let timer: number | null = null;
  let startX = 0;
  let startY = 0;
  let active = false;
  let suppressClick = false;
  const clearTimer = () => {
    if (timer !== null) unschedule(timer);
    timer = null;
  };
  return {
    start(x: number, y: number) {
      clearTimer();
      startX = x; startY = y; active = true; suppressClick = false;
      timer = schedule(() => {
        timer = null; active = false; suppressClick = true; onHold();
      }, HOLD_MS);
    },
    move(x: number, y: number) {
      if (active && Math.hypot(x - startX, y - startY) > MOVE_TOLERANCE) {
        clearTimer(); active = false; suppressClick = true;
        return true;
      }
      return false;
    },
    release() { clearTimer(); active = false; },
    cancel() {
      // Un pointerleave posterior a pointerup no debe anular el toque ya terminado.
      if (!active) return;
      clearTimer(); active = false; suppressClick = true;
    },
    allowClick() {
      const allow = !suppressClick;
      suppressClick = false;
      return allow;
    },
  };
}
