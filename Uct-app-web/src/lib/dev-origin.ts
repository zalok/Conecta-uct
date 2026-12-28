export function developmentOrigin(env: Record<string, string | undefined> = process.env) {
  if (env.NODE_ENV !== 'development' || !env.DEV_FRONTEND_ORIGIN) return null;
  try {
    const url = new URL(env.DEV_FRONTEND_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash || url.hostname.includes('*')) return null;
    return url;
  } catch {
    return null;
  }
}
