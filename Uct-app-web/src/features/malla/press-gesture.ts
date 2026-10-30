export const HOLD_MS = 600;
const MOVE_TOLERANCE = 12;

/** Reconoce mantener sin confundirlo con arrastrar la malla o un toque corto. */
export function createPressGesture(
  onHold: () => void,
  schedule: (callback: () => void, duration: number) => number,
  unschedule: (timer: number) => void,
  onPressChange: (pressing: boolean) => void = () => {},
  waitForAnimation = false,
) {
  let timer: number | null = null;
  let startX = 0;
  let startY = 0;
  let active = false;
  let suppressClick = false;
  let elapsed = false;
  let animationFinished = false;
  const clearTimer = () => {
    if (timer !== null) unschedule(timer);
    timer = null;
  };
  const complete = () => {
    if (!active || !elapsed || (waitForAnimation && !animationFinished)) return;
    active = false; suppressClick = true; onPressChange(false); onHold();
  };
  return {
    start(x: number, y: number) {
      clearTimer();
      startX = x; startY = y; active = true; suppressClick = false;
      elapsed = false; animationFinished = false;
      onPressChange(true);
      timer = schedule(() => {
        timer = null; elapsed = true; complete();
      }, HOLD_MS);
    },
    animationEnd() { animationFinished = true; complete(); },
    move(x: number, y: number) {
      if (active && Math.hypot(x - startX, y - startY) > MOVE_TOLERANCE) {
        clearTimer(); active = false; suppressClick = true;
        onPressChange(false);
        return true;
      }
      return false;
    },
    release() { clearTimer(); active = false; onPressChange(false); },
    cancel() {
      // Un pointerleave posterior a pointerup no debe anular el toque ya terminado.
      if (!active) return;
      clearTimer(); active = false; suppressClick = true;
      onPressChange(false);
    },
    allowClick() {
      const allow = !suppressClick;
      suppressClick = false;
      return allow;
    },
  };
}
