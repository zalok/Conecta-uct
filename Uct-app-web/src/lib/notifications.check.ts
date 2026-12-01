import assert from "node:assert/strict";
import type { PortalSession } from "@/features/auth/client";
import type { SolicitudAtencion } from "@/types/atencion";
import {
  findDueInAppReminders,
  parseReminderDetails,
  urlBase64ToUint8Array,
} from "./notifications";

// 1. Decodificación URL-safe Base64 -> Uint8Array para PushManager
const bytes = urlBase64ToUint8Array("AQAB-_8");
assert.equal(bytes instanceof Uint8Array, true);
assert.deepEqual([...bytes], [1, 0, 1, 251, 255]);

// 2. Detección de recordatorios in-app en hora de Santiago
const sampleSession: PortalSession = {
  user: {
    id: "usr-1",
    email: "estudiante@alu.uct.cl",
    fullName: "Camila Demo",
  },
  syncedAt: "2026-12-01T10:00:00.000Z",
  academics: {
    schemaVersion: 1,
    academicYear: 2026,
    programs: [
      {
        registration: "2026-01",
        code: "154",
        name: "Ingeniería Civil Informática",
        plan: "3",
        admissionYear: 2024,
        status: "Regular",
        courses: [],
        schedule: {
          academicYear: 2026,
          semester: 1,
          mention: "2",
          module: "0",
          provisional: false,
          timeZone: "America/Santiago",
          classes: [
            {
              courseCode: "INF101",
              courseName: "Programación I",
              section: "1",
              group: "0",
              dayOfWeek: 2, // Martes
              periodStart: "1",
              periodEnd: "2",
              startTime: "08:30",
              endTime: "10:00",
              room: "CT-201",
              building: "Edificio CT",
              campus: "San Juan Pablo II",
            },
          ],
        },
      },
    ],
  },
};

const sampleAppointments: SolicitudAtencion[] = [
  {
    id: "appt-1",
    docenteId: "doc-1",
    docenteNombre: "Dra. Docente Ejemplo 6",
    docenteCargo: "Profesor",
    unidadAcademica: "Departamento de Informática",
    bloqueId: "slot-1",
    fechaTexto: "Martes 1 de diciembre",
    horarioTexto: "08:25 - 08:55",
    horaInicio: "08:25",
    startsAtIso: "2026-12-01T11:25:00.000Z", // 08:25 CLT
    modalidad: "Presencial",
    ubicacion: "Oficina 302",
    motivo: "Revisión de avance",
    creadaEn: "2026-11-30T12:00:00.000Z",
    estado: "Confirmada",
  },
  {
    id: "appt-2",
    docenteId: "doc-2",
    docenteNombre: "Prof. Docente Ejemplo 7",
    docenteCargo: "Profesor",
    unidadAcademica: "Departamento de Informática",
    bloqueId: "slot-2",
    fechaTexto: "Martes 1 de diciembre",
    horarioTexto: "08:25 - 08:55",
    horaInicio: "08:25",
    startsAtIso: "2026-12-01T11:25:00.000Z",
    modalidad: "Virtual",
    motivo: "Cancelada",
    creadaEn: "2026-11-30T12:00:00.000Z",
    estado: "Cancelada",
  },
];

// Martes 2026-12-01 08:15 CLT (11:15Z)
const now = new Date("2026-12-01T11:15:00.000Z");
const reminders = findDueInAppReminders({
  session: sampleSession,
  appointments: sampleAppointments,
  preferences: {
    enabled: true,
    leadMinutes: 15,
    notifyClasses: true,
    notifyAppointments: true,
  },
  now,
});

assert.equal(reminders.length, 2);
assert.equal(reminders[0]?.eventType, "class");
assert.equal(reminders[0]?.title, "Clase en 15 min");
assert.ok(reminders[0]?.body.includes("Programación I"));
assert.ok(reminders[0]?.body.includes("CT-201"));
assert.ok(reminders[0]?.body.includes("08:30–10:00"));
assert.equal(reminders[1]?.eventType, "appointment");
assert.equal(reminders[1]?.title, "Reunión en 10 min");

const disabled = findDueInAppReminders({
  session: sampleSession,
  appointments: sampleAppointments,
  preferences: {
    enabled: false,
    leadMinutes: 15,
    notifyClasses: true,
    notifyAppointments: true,
  },
  now,
});
assert.equal(disabled.length, 0);

const legacyDetails = parseReminderDetails({
  title: "Clase en 10 min",
  body: "Programación I · CT-201 · Campus San Juan Pablo II · 08:30–10:00",
  eventType: "class",
});
assert.equal(legacyDetails.subject, "Programación I");
assert.equal(legacyDetails.location, "CT-201 · Campus San Juan Pablo II");
assert.equal(legacyDetails.eventTime, "08:30–10:00");
assert.equal(legacyDetails.leadLabel, "En 10 min");

console.log("notifications.check.ts: todas las verificaciones pasaron (4/4).");
