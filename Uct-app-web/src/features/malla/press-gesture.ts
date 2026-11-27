export const HOLD_MS = 600;
type Schedule = (callback: () => void, duration: number) => () => void;
const scheduleHold: Schedule = (callback, duration) => {
  const timer = setTimeout(callback, duration);
  return () => clearTimeout(timer);
};

/** El toque explora; mantener abre detalles sin ejecutar después el toque corto. */
export function createTapGesture(onHold?: () => void, onHolding: (holding: boolean) => void = () => {}, schedule: Schedule = scheduleHold) {
  let origin: { x: number; y: number } | null = null;
  let cancelled = true;
  let completed = false;
  let stopTimer: (() => void) | null = null;
  const stop = () => {
    if (stopTimer === null) return;
    stopTimer();
    stopTimer = null;
    onHolding(false);
  };
  const cancel = () => { stop(); cancelled = true; completed = false; origin = null; };
  return {
    start(x: number, y: number, holdEnabled = true) {
      cancel();
      origin = { x, y }; cancelled = false;
      if (onHold && holdEnabled) {
        onHolding(true);
        stopTimer = schedule(() => {
          if (!origin || cancelled) return;
          cancelled = true;
          stop();
          onHold();
        }, HOLD_MS);
      }
    },
    move(x: number, y: number) { if (origin && Math.hypot(x - origin.x, y - origin.y) > 8) cancel(); },
    release() { stop(); completed = origin !== null && !cancelled; origin = null; },
    cancel,
    lostCapture() { if (origin) cancel(); },
    allowClick() { const allowed = completed; completed = false; return allowed; },
  };
}
