import { createPressGesture, HOLD_MS } from '../lib/press-gesture';

/** Un solo controlador delegado, válido también para tarjetas re-renderizadas. */
export function bindCourseGestures(root: HTMLElement, onApprove: (code: string) => void, onFail: (code: string) => void) {
  let course: string | null = null;
  let pressed: HTMLButtonElement | null = null;
  let pointer: number | null = null;
  const clearFeedback = () => { pressed?.classList.remove('is-holding'); pressed = null; };
  const gesture = createPressGesture(() => {
    const enabled = pressed && !pressed.disabled && pressed.isConnected;
    clearFeedback();
    if (enabled && course) onFail(course);
  }, (callback, duration) => window.setTimeout(callback, duration), (timer) => window.clearTimeout(timer));
  const cancel = () => { gesture.cancel(); clearFeedback(); pointer = null; };

  root.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) { cancel(); return; }
    if (event.button !== 0) return;
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-course]');
    if (!button?.dataset.course || button.disabled) return;
    pressed = button; course = button.dataset.course; pointer = event.pointerId;
    button.style.setProperty('--hold-duration', `${HOLD_MS}ms`);
    button.classList.add('is-holding');
    gesture.start(event.clientX, event.clientY);
  });
  window.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    if (gesture.move(event.clientX, event.clientY)) clearFeedback();
    // Un arrastre inicia el scroll nativo y cancela el gesto de mantener.
    if (pressed && event.buttons === 0) cancel();
  });
  window.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointer) return;
    gesture.release(); clearFeedback(); pointer = null;
  });
  window.addEventListener('pointercancel', (event) => { if (event.pointerId === pointer) cancel(); });
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  root.addEventListener('scroll', cancel, { capture: true, passive: true });
  root.addEventListener('contextmenu', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-course]');
    if (button && !button.disabled) event.preventDefault();
  });
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-course]');
    if (!button?.dataset.course || button.disabled) return;
    if (event.detail === 0 || gesture.allowClick()) onApprove(button.dataset.course);
  });
}
