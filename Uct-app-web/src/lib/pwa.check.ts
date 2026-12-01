import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import manifest from "@/app/manifest";
import {
  PWA_CACHE_NAME,
  isBypassedPwaPath,
  isIosUserAgent,
  isStaticCacheablePath,
  resolveInstallMode,
} from "./pwa";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const publicDir = path.join(webRoot, "public");

// 1. Validación de Web App Manifest e iconos físicos PNG
const appManifest = manifest();
assert.equal(appManifest.name, "Conecta UCT");
assert.equal(appManifest.short_name, "Conecta UCT");
assert.equal(appManifest.display, "standalone");
assert.equal(appManifest.start_url, "/");
assert.equal(appManifest.theme_color, "#003855");
assert.equal(appManifest.background_color, "#003855");
assert.ok(Array.isArray(appManifest.icons) && appManifest.icons.length >= 4);

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
for (const icon of appManifest.icons) {
  assert.ok(icon.src.startsWith("/"), `Ruta relativa inválida: ${icon.src}`);
  const filePath = path.join(publicDir, icon.src.slice(1));
  assert.equal(fs.existsSync(filePath), true, `Falta icono PWA: ${filePath}`);
  const header = fs.readFileSync(filePath).subarray(0, 8);
  assert.equal(header.equals(pngSignature), true, `Icono no es PNG válido: ${filePath}`);
}

const purposes = new Set(appManifest.icons.map((icon) => icon.purpose));
assert.equal(purposes.has("any"), true);
assert.equal(purposes.has("maskable"), true);

// 2. Validación de public/sw.js
const swPath = path.join(publicDir, "sw.js");
assert.equal(fs.existsSync(swPath), true, "Falta public/sw.js");
const swSource = fs.readFileSync(swPath, "utf8");
assert.equal(swSource.includes(PWA_CACHE_NAME), true);
assert.equal(swSource.includes("/offline"), true);
assert.equal(swSource.includes("SKIP_WAITING"), true);
assert.equal(swSource.includes("/api/"), true);

// 3. Reglas de bypass vs estáticos cacheables
assert.equal(isBypassedPwaPath("/api/auth/session"), true);
assert.equal(isBypassedPwaPath("/api/atencion/appointments"), true);
assert.equal(isBypassedPwaPath("/sw.js"), true);
assert.equal(isBypassedPwaPath("/manifest.webmanifest"), true);
assert.equal(isBypassedPwaPath("/horarios"), false);

assert.equal(isStaticCacheablePath("/pwa/icon-192.png"), true);
assert.equal(isStaticCacheablePath("/images/isotipo-uct.png"), true);
assert.equal(isStaticCacheablePath("/_next/static/chunks/app.js"), true);
assert.equal(isStaticCacheablePath("/api/campus"), false);
assert.equal(isStaticCacheablePath("/perfil"), false);

// 4. Detección iOS / iPadOS y resolución de modo de instalación
assert.equal(
  isIosUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15"),
  true,
);
assert.equal(
  isIosUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 5),
  true,
);
assert.equal(
  isIosUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 0),
  false,
);
assert.equal(
  isIosUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36", 5),
  false,
);

assert.equal(resolveInstallMode({ isStandalone: true, canPrompt: true, isIos: true }), "installed");
assert.equal(resolveInstallMode({ isStandalone: false, canPrompt: true, isIos: false }), "prompt");
assert.equal(resolveInstallMode({ isStandalone: false, canPrompt: false, isIos: true }), "ios");
assert.equal(resolveInstallMode({ isStandalone: false, canPrompt: false, isIos: false }), "manual");

// 5. Captura pre-hidratación de beforeinstallprompt en layout.tsx
const layoutSource = fs.readFileSync(path.join(webRoot, "src", "app", "layout.tsx"), "utf8");
assert.equal(layoutSource.includes("beforeinstallprompt"), true);
assert.equal(layoutSource.includes("__uctDeferredPrompt"), true);

console.log("pwa.check.ts: todas las verificaciones pasaron (5/5).");
