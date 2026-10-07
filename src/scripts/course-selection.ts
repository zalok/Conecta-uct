import { createPressGesture, HOLD_MS } from '../lib/press-gesture.ts';

/** Toque o teclado selecciona; mantener consulta sin alterar el plan. */
export function bindCourseSelection(root: HTMLElement, select: (code: string) => void, detail?: (code: string, trigger: HTMLElement) => void) {
  let pointer: number | null = null;
  let heldCard: HTMLElement | null = null;
  let heldButton: HTMLButtonElement | null = null;
  const clearHold = () => { heldCard?.removeAttribute('data-holding'); heldCard = null; heldButton = null; };
  const gesture = createPressGesture(() => {
    const card = heldCard;
    const button = heldButton;
    clearHold();
    if (!detail || !card?.isConnected || !button?.isConnected) return;
    const trigger = button.disabled ? card : button;
    if (trigger && card.dataset.holdCourse) detail(card.dataset.holdCourse, trigger);
  }, (callback, duration) => window.setTimeout(callback, duration), (timer) => window.clearTimeout(timer));
  const cancel = () => { gesture.cancel(); pointer = null; clearHold(); };
  root.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) { cancel(); return; }
    if (event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest('[data-detail]')) return;
    const card = detail ? target.closest<HTMLElement>('[data-hold-course]') : null;
    const button = card?.querySelector<HTMLButtonElement>('[data-course]') ?? target.closest<HTMLButtonElement>('[data-course]');
    if (!button?.dataset.course || !button.isConnected || (button.disabled && !card)) return;
    // Evita que el foco automático desplace la malla y se confunda con un arrastre.
    (button.disabled ? card : button)?.focus({ preventScroll: true });
    clearHold();
    heldCard = card;
    heldButton = button;
    if (card) { card.style.setProperty('--hold-duration', `${HOLD_MS}ms`); card.setAttribute('data-holding', 'true'); }
    pointer = event.pointerId;
    gesture.start(event.clientX, event.clientY);
  });
  window.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    if (gesture.move(event.clientX, event.clientY)) clearHold();
    if (event.buttons === 0) cancel();
  });
  window.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointer) return;
    gesture.release(); pointer = null; clearHold();
  });
  window.addEventListener('pointercancel', (event) => { if (event.pointerId === pointer) cancel(); });
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  root.addEventListener('scroll', () => { if (pointer !== null) cancel(); }, { capture: true, passive: true });
  root.addEventListener('contextmenu', (event) => {
    if (detail && (event.target as Element).closest('[data-hold-course]')) event.preventDefault();
  });
  root.addEventListener('keydown', (event) => {
    if (!detail || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
    const card = (event.target as Element).closest<HTMLElement>('[data-hold-course]');
    if (event.target !== card || !card?.dataset.holdCourse) return;
    event.preventDefault();
    cancel();
    detail(card.dataset.holdCourse, card);
  });
  root.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target.closest('[data-detail]')) return;
    const button = target.closest<HTMLButtonElement>('[data-course]') ?? target.closest<HTMLElement>('[data-hold-course]')?.querySelector<HTMLButtonElement>('[data-course]');
    if (!button?.dataset.course || button.disabled || !button.isConnected) return;
    if (event.detail === 0 || gesture.allowClick()) select(button.dataset.course);
  });
}
