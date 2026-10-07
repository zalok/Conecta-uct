import { bindCourseSelection } from './course-selection';

const TUTORIAL_KEY = 'uct.curriculum.tutorial.v1';

export function initTutorial() {
  const dialog = document.getElementById('planner-tutorial') as HTMLDialogElement;
  const trigger = document.getElementById('show-tutorial') as HTMLButtonElement;
  let savedOverflow = '';
  let closing = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previousFocus: HTMLElement | null = null;
  const sample = dialog.querySelector<HTMLButtonElement>('[data-course]')!;
  const steps = Array.from(dialog.querySelectorAll<HTMLElement>('[data-tutorial-step]'));
  const heading = document.getElementById('tutorial-title')!;
  const previous = document.getElementById('tutorial-previous') as HTMLButtonElement;
  const next = document.getElementById('tutorial-next') as HTMLButtonElement;
  const finish = document.getElementById('finish-tutorial') as HTMLButtonElement;
  let currentStep = 0;
  let changingStep = false;
  let transitionCycle = 0;
  let modalAnimation: Animation | null = null;

  function showStep(index: number, focus = true) {
    currentStep = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, position) => { step.hidden = position !== currentStep; });
    heading.textContent = steps[currentStep].dataset.title!;
    document.getElementById('tutorial-step-count')!.textContent = `Paso ${currentStep + 1} de ${steps.length}`;
    previous.hidden = currentStep === 0;
    next.hidden = currentStep === steps.length - 1;
    finish.hidden = !next.hidden;
    dialog.scrollTop = 0;
    document.getElementById('tutorial-step-content')!.scrollTop = 0;
    if (focus) heading.focus({ preventScroll: true });
  }
  async function changeStep(index: number) {
    if (changingStep || closing || !dialog.open) return;
    changingStep = true;
    const cycle = ++transitionCycle;
    const direction = index > currentStep ? 1 : -1;
    const outgoing = steps[currentStep];
    if (!reducedMotion.matches) {
      await outgoing.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${-direction * 12}px)` }], { duration: 140, easing: 'ease-in' }).finished.catch(() => {});
    }
    if (cycle !== transitionCycle || closing || !dialog.open) { changingStep = false; return; }
    showStep(index);
    if (!reducedMotion.matches) {
      await steps[currentStep].animate([{ opacity: 0, transform: `translateX(${direction * 12}px)` }, { opacity: 1, transform: 'translateX(0)' }], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.catch(() => {});
    }
    changingStep = false;
  }
  previous.addEventListener('click', () => void changeStep(currentStep - 1));
  next.addEventListener('click', () => void changeStep(currentStep + 1));

  const practice = (selected: boolean) => {
    sample.dataset.state = selected ? 'selected' : 'pending';
    sample.setAttribute('aria-pressed', String(selected));
    document.getElementById('tutorial-sample-status')!.textContent = selected ? '✓ Pasado en la simulación' : '+ Disponible';
    document.getElementById('tutorial-feedback')!.textContent = selected ? 'El ramo se considera pasado hipotéticamente y no suma créditos. En Mi malla se encienden los dependientes que completen sus requisitos. Toca de nuevo para volverlo a pendiente; el expediente no cambia.' : 'El ramo de ejemplo vuelve a pendiente. Puedes marcarlo como pasado otra vez.';
  };
  bindCourseSelection(document.getElementById('tutorial-practice')!, () => practice(sample.dataset.state !== 'selected'));
  document.getElementById('tutorial-fail')!.addEventListener('click', () => practice(false));

  function open() {
    if (dialog.open || closing) return;
    previousFocus = document.activeElement as HTMLElement;
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sample.dataset.state = 'pending';
    sample.setAttribute('aria-pressed', 'false');
    document.getElementById('tutorial-sample-status')!.textContent = '+ Disponible';
    document.getElementById('tutorial-feedback')!.textContent = '';
    showStep(0, false);
    dialog.removeAttribute('data-closing');
    dialog.showModal();
    heading.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    modalAnimation = dialog.animate([{ opacity: 0, transform: 'translateY(24px) scale(0.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: reducedMotion.matches ? 0 : 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
  }
  async function close() {
    if (!dialog.open || closing) return;
    closing = true;
    transitionCycle++;
    const currentStyle = getComputedStyle(dialog);
    const from = { opacity: currentStyle.opacity, transform: currentStyle.transform };
    modalAnimation?.cancel();
    dialog.setAttribute('data-closing', 'true');
    modalAnimation = dialog.animate([from, { opacity: 0, transform: 'translateY(18px) scale(0.98)' }], { duration: reducedMotion.matches ? 0 : 240, easing: 'ease-in', fill: 'both' });
    await modalAnimation.finished.catch(() => {});
    dialog.close();
    modalAnimation.cancel();
    dialog.removeAttribute('data-closing');
    document.body.style.overflow = savedOverflow;
    try { window.localStorage.setItem(TUTORIAL_KEY, 'seen'); } catch { /* Tutorial stays available without storage. */ }
    (previousFocus?.isConnected && previousFocus !== document.body ? previousFocus : trigger).focus({ preventScroll: true });
    closing = false;
  }
  trigger.addEventListener('click', open);
  document.getElementById('close-tutorial')!.addEventListener('click', () => void close());
  document.getElementById('finish-tutorial')!.addEventListener('click', () => void close());
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); void close(); });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) void close();
  });
  return {
    showFirstVisit() {
      let seen = false;
      try { seen = window.localStorage.getItem(TUTORIAL_KEY) === 'seen'; } catch { /* No persistent flag. */ }
      if (!seen) open();
    },
  };
}
