import assert from "node:assert/strict";
import { formatSantiagoDateTime } from "@/lib/date-format";
import {
  buildStaticAvatarUrl,
  getInitials,
  isValidRemoteAvatarUrl,
  resolveProfileAvatarUrl,
} from "./avatar";

// 1. Determinismo y formato DiceBear v9 (`dylan`)
const urlA = buildStaticAvatarUrl("9000000001");
const urlARepeat = buildStaticAvatarUrl(" 9000000001 ");
assert.equal(urlA, urlARepeat);
assert.match(
  urlA,
  /^https:\/\/api\.dicebear\.com\/9\.x\/dylan\/svg\?seed=uct-[0-9a-f]{8}&size=128$/,
);

// 2. Cuentas de prueba producen avatares distintos
const sampleAccounts = ["9000000001", "9000000002", "9000000003", "9000000004"];
const generatedUrls = new Set(sampleAccounts.map((id) => buildStaticAvatarUrl(id)));
assert.equal(generatedUrls.size, sampleAccounts.length);

// 3. Sin exposición de datos personales o identificador crudo en la URL
const personalSeedUrl = buildStaticAvatarUrl("demoestudiante@alu.uct.cl");
assert.equal(personalSeedUrl.includes("demoestudiante"), false);
assert.equal(personalSeedUrl.includes("alu.uct.cl"), false);
assert.equal(urlA.includes("9000000001"), false);

// 4. Cálculo de iniciales reales
assert.equal(getInitials(""), "UCT");
assert.equal(getInitials("   "), "UCT");
assert.equal(getInitials("Estudiante"), "ES");
assert.equal(getInitials("Estudiante Demo"), "ED");
assert.equal(getInitials("María Paz Morales"), "MM");

// 5. Resolución de URL remota vs respaldo estático DiceBear
assert.equal(resolveProfileAvatarUrl("9000000001", null), urlA);
assert.equal(resolveProfileAvatarUrl("9000000001", undefined), urlA);
assert.equal(resolveProfileAvatarUrl("9000000001", ""), urlA);
assert.equal(resolveProfileAvatarUrl("9000000001", "javascript:alert(1)"), urlA);
assert.equal(resolveProfileAvatarUrl("9000000001", "http://example.com/a.png"), urlA);
assert.equal(
  resolveProfileAvatarUrl("9000000001", "https://user:pass@cdn.uct.cl/foto.jpg"),
  urlA,
);

const validRemote = "https://cdn.uct.cl/estudiantes/avatar.webp";
assert.equal(isValidRemoteAvatarUrl(validRemote), true);
assert.equal(resolveProfileAvatarUrl("9000000001", validRemote), validRemote);

// 6. Formateo determinístico de fecha en Santiago (sin a.m./a. m. propenso a drift ICU)
assert.equal(formatSantiagoDateTime("2026-10-29T13:21:25Z"), "29-10-2026, 10:21 hrs");
assert.equal(formatSantiagoDateTime("2026-10-29T03:05:00Z"), "29-10-2026, 00:05 hrs");
assert.equal(formatSantiagoDateTime("not-a-date"), "Fecha no disponible");

console.log("avatar.check.ts: todas las verificaciones pasaron (6/6).");
