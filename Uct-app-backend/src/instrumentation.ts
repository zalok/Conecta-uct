const SCHEDULER_KEY = '__uctNotificationsSchedulerStarted';

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NOTIFICATIONS_LOCAL_SCHEDULER === 'false') return;

  const globalState = globalThis as Record<string, unknown>;
  if (globalState[SCHEDULER_KEY]) return;
  globalState[SCHEDULER_KEY] = true;

  const [{ backendConfig }, { dispatchDueNotifications, vapidConfig }] = await Promise.all([
    import('@/lib/academic-store'),
    import('@/lib/notifications'),
  ]);

  let running = false;
  const tick = async () => {
    if (running) return;
    const config = backendConfig();
    const vapid = vapidConfig();
    if (!config || !vapid) return;

    running = true;
    try {
      await dispatchDueNotifications(config);
    } catch {
      // Silenciado en el tick local para no interrumpir el servidor ni filtrar detalles.
    } finally {
      running = false;
    }
  };

  setInterval(() => {
    void tick();
  }, 60_000);
}
