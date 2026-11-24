export const DICEBEAR_VERSION = "9.x";
export const DICEBEAR_STYLE = "dylan";
const DICEBEAR_BASE_URL = "https://api.dicebear.com";

/**
 * Genera una semilla opaca y determinística a partir del identificador de cuenta
 * para consultar DiceBear sin exponer RUT, correo ni nombre completo.
 */
export function hashAvatarSeed(value: string): string {
  let hash = 0x811c9dc5;
  const normalized = value.trim().toLowerCase();

  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  return `uct-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

/**
 * Construye la URL del avatar estático DiceBear v9 (`dylan`) para una cuenta.
 */
export function buildStaticAvatarUrl(userId: string): string {
  const seed = encodeURIComponent(hashAvatarSeed(userId));
  return `${DICEBEAR_BASE_URL}/${DICEBEAR_VERSION}/${DICEBEAR_STYLE}/svg?seed=${seed}&size=128`;
}

/**
 * Valida que una URL remota de fotografía sea HTTPS válida y segura para renderizar.
 */
export function isValidRemoteAvatarUrl(value?: string | null): value is string {
  if (!value || value.length > 2048 || value !== value.trim()) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * Resuelve la URL de avatar del perfil: prioriza la foto remota si existe y es válida,
 * y usa el avatar estático de DiceBear como sustituto determinístico.
 */
export function resolveProfileAvatarUrl(userId: string, remotePhotoUrl?: string | null): string {
  return isValidRemoteAvatarUrl(remotePhotoUrl) ? remotePhotoUrl : buildStaticAvatarUrl(userId);
}

/**
 * Calcula las iniciales del estudiante como respaldo visual cuando no carga la imagen.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UCT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
