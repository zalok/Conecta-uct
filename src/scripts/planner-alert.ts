/** Aviso compacto que también puede abrirse sobre el detalle de un ramo. */
export function initPlannerAlert() {
  const dialog = document.getElementById('credit-alert') as HTMLDialogElement;
  const title = document.getElementById('credit-alert-title')!;
  const message = document.getElementById('credit-alert-message')!;
  const dismiss = document.getElementById('dismiss-credit-alert')!;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let trigger: HTMLElement | null = null;
  let savedOverflow = '';
  let animation: Animation | null = null;
  let closing = false;
  let cycle = 0;

  async function close() {
    if (!dialog.open || closing) return;
    closing = true;
    const currentCycle = ++cycle;
    const style = getComputedStyle(dialog);
    const from = { opacity: style.opacity, transform: style.transform };
    animation?.cancel();
    dialog.setAttribute('data-closing', 'true');
    animation = dialog.animate([from, { opacity: 0, transform: 'translateY(12px) scale(0.98)' }], { duration: reducedMotion.matches ? 0 : 180, easing: 'ease-in', fill: 'both' });
    await animation.finished.catch(() => {});
    if (currentCycle !== cycle) return;
    dialog.close();
    animation.cancel();
    dialog.removeAttribute('data-closing');
    document.body.style.overflow = savedOverflow;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    closing = false;
  }
  dismiss.addEventListener('click', () => void close());
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); void close(); });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) void close();
  });
  return (text: string, heading: string) => {
    cycle++;
    closing = false;
    animation?.cancel();
    title.textContent = heading;
    message.textContent = text;
    dialog.removeAttribute('data-closing');
    if (!dialog.open) {
      trigger = document.activeElement as HTMLElement;
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      dialog.showModal();
    }
    dismiss.focus({ preventScroll: true });
    animation = dialog.animate([{ opacity: 0, transform: 'translateY(16px) scale(0.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: reducedMotion.matches ? 0 : 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
  };
}
