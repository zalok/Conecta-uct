import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import manifest from "@/app/manifest";
import { AuthRequestError, type PortalSession } from "@/features/auth/client";
import {
  OFFLINE_SNAPSHOT_KEY,
  OFFLINE_SNAPSHOT_MAX_AGE_MS,
  clearOfflineSnapshot,
  readOfflineSnapshot,
  saveOfflineSnapshot,
} from "./offline-snapshot";
import {
  PWA_CACHE_NAME,
  extractOfflineStaticAssets,
  isBypassedPwaPath,
  isIosUserAgent,
  isOfflineSessionError,
  isStaticCacheablePath,
  resolveInstallMode,
} from "./pwa";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const publicDir = path.join(webRoot, "public");

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.get(key) ?? null;
    },
    key(index) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key) {
      store.delete(key);
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
}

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

// 2. Validación de public/sw.js (uct-pwa-v3, /campus/, precarga de chunks de /offline y Push)
assert.equal(PWA_CACHE_NAME, "uct-pwa-v3");
const swPath = path.join(publicDir, "sw.js");
assert.equal(fs.existsSync(swPath), true, "Falta public/sw.js");
const swSource = fs.readFileSync(swPath, "utf8");
assert.equal(swSource.includes(PWA_CACHE_NAME), true);
assert.equal(swSource.includes("/offline"), true);
assert.equal(swSource.includes('"/campus/"'), true);
assert.equal(swSource.includes("/_next/static/"), true);
assert.equal(swSource.includes("SKIP_WAITING"), true);
assert.equal(swSource.includes("/api/"), true);
assert.equal(swSource.includes('addEventListener("push"'), true);
assert.equal(swSource.includes('addEventListener("notificationclick"'), true);

// 3. Reglas de bypass vs estáticos cacheables y /offline sin JS requerido
assert.equal(isBypassedPwaPath("/api/auth/session"), true);
assert.equal(isBypassedPwaPath("/api/atencion/appointments"), true);
assert.equal(isBypassedPwaPath("/api/validacion"), true);
assert.equal(isBypassedPwaPath("/sw.js"), true);
assert.equal(isBypassedPwaPath("/manifest.webmanifest"), true);
assert.equal(isBypassedPwaPath("/horarios"), false);

assert.equal(isStaticCacheablePath("/pwa/icon-192.png"), true);
assert.equal(isStaticCacheablePath("/images/isotipo-uct.png"), true);
assert.equal(isStaticCacheablePath("/campus/edificios/01/fachada.jpg"), true);
assert.equal(isStaticCacheablePath("/_next/static/chunks/app.js"), true);
assert.equal(isStaticCacheablePath("/api/campus"), false);
assert.equal(isStaticCacheablePath("/perfil"), false);

const offlinePageSource = fs.readFileSync(
  path.join(webRoot, "src", "app", "offline", "page.tsx"),
  "utf8",
);
assert.equal(offlinePageSource.includes('href="/"'), true);
assert.equal(offlinePageSource.includes("unoptimized"), true);
assert.equal(
  fs.existsSync(path.join(webRoot, "src", "components", "app", "offline-retry-button.tsx")),
  false,
);

const extractedAssets = extractOfflineStaticAssets(`
  <html>
    <head>
      <link rel="stylesheet" href="/_next/static/css/app.css" />
      <script src="/_next/static/chunks/main.js"></script>
      <script src="/_next/static/chunks/main.js"></script>
      <img src="/images/isotipo-uct.png" />
    </head>
  </html>
`);
assert.deepEqual(extractedAssets, [
  "/_next/static/css/app.css",
  "/_next/static/chunks/main.js",
]);

// 4. Detección de corte de red en sesión vs expiración
assert.equal(isOfflineSessionError(new TypeError("Failed to fetch"), true), true);
assert.equal(isOfflineSessionError(new AuthRequestError(401), false), false);
assert.equal(isOfflineSessionError(new AuthRequestError(403), true), false);
assert.equal(isOfflineSessionError(new AuthRequestError(500), true), false);
assert.equal(isOfflineSessionError(new AuthRequestError(502), false), true);

// 5. Detección iOS / iPadOS, resolución de instalación y captura pre-hidratación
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

const layoutSource = fs.readFileSync(path.join(webRoot, "src", "app", "layout.tsx"), "utf8");
assert.equal(layoutSource.includes("beforeinstallprompt"), true);
assert.equal(layoutSource.includes("__uctDeferredPrompt"), true);

// 6. Snapshot local de solo lectura (sin PII, expiración a 14 días y limpieza)
const memoryStorage = createMemoryStorage();
const sampleSession: PortalSession = {
  user: {
    id: "usr_privado_999",
    email: "prueba.privada@alu.uct.cl",
    rut: "12.345.678-9",
    fullName: "Camila Demo UCT",
  },
  syncedAt: "2026-12-01T10:00:00.000Z",
  academics: {
    schemaVersion: 1,
    academicYear: 2026,
    student: {
      rut: "12.345.678-9",
      fullName: "Camila Demo UCT",
    },
    programs: [
      {
        registration: "2026-01",
        code: "154/3",
        name: "Ingeniería Civil Informática",
        plan: "154/3",
        admissionYear: 2024,
        status: "Regular",
        courses: [],
        grades: [
          {
            code: "INF101",
            name: "Programación I",
            semester: 1,
            sections: [
              {
                section: "1",
                evaluations: [
                  {
                    date: "2026-05-10",
                    type: "Certamen",
                    grade: 6.1,
                    gradeText: "6.1",
                    percentage: 40,
                    description: "Certamen 1",
                  },
                ],
              },
            ],
          },
        ],
        schedule: {
          academicYear: 2026,
          semester: 1,
          mention: "0",
          module: "0",
          provisional: false,
          timeZone: "America/Santiago",
          classes: [
            {
              courseCode: "INF101",
              courseName: "Programación I",
              section: "1",
              group: "0",
              dayOfWeek: 1,
              periodStart: "1",
              periodEnd: "2",
              startTime: "08:30",
              endTime: "10:00",
              room: "CT-201",
              building: "CT",
              campus: "San Juan Pablo II",
            },
          ],
        },
      },
    ],
  },
};

const baseNow = Date.parse("2026-12-01T12:00:00.000Z");
saveOfflineSnapshot(sampleSession, memoryStorage, baseNow);

const rawStored = memoryStorage.getItem(OFFLINE_SNAPSHOT_KEY);
assert.ok(rawStored, "Debe persistirse el snapshot local");
assert.equal(rawStored.includes("12.345.678-9"), false);
assert.equal(rawStored.includes("prueba.privada@alu.uct.cl"), false);
assert.equal(rawStored.includes("usr_privado_999"), false);

const readBack = readOfflineSnapshot(memoryStorage, baseNow + 60_000);
assert.ok(readBack);
assert.equal(readBack.studentName, "Camila Demo UCT");
assert.equal(readBack.programs[0]?.schedule?.classes.length, 1);
assert.equal(readBack.programs[0]?.grades?.length, 1);

const expiredRead = readOfflineSnapshot(
  memoryStorage,
  baseNow + OFFLINE_SNAPSHOT_MAX_AGE_MS + 1000,
);
assert.equal(expiredRead, null);
assert.equal(memoryStorage.getItem(OFFLINE_SNAPSHOT_KEY), null);

saveOfflineSnapshot(sampleSession, memoryStorage, baseNow);
clearOfflineSnapshot(memoryStorage);
assert.equal(memoryStorage.getItem(OFFLINE_SNAPSHOT_KEY), null);

console.log("pwa.check.ts: todas las verificaciones pasaron (6/6).");
