import assert from 'node:assert/strict';
import { test } from 'bun:test';
import type { AppointmentRow, DocenteMetaRow } from './appointments';
import {
  buildTestNotificationPayload,
  findDueNotificationEvents,
  isAuthorizedCronRequest,
  parseNotificationPreferencesInput,
  parsePushSubscriptionInput,
  parseUnsubscribeInput,
} from './notifications';
import type { AcademicSnapshot } from './academic-snapshot';

const sampleSnapshot: AcademicSnapshot = {
  schemaVersion: 1,
  academicYear: 2026,
  programs: [
    {
      registration: '2026-01',
      code: '154',
      name: 'Ingeniería Civil Informática',
      plan: '3',
      admissionYear: 2024,
      status: 'Regular',
      courses: [],
      schedule: {
        academicYear: 2026,
        semester: 1,
        mention: '2',
        module: '0',
        provisional: false,
        timeZone: 'America/Santiago',
        classes: [
          {
            courseCode: 'INF101',
            courseName: 'Programación I',
            section: '1',
            group: '0',
            dayOfWeek: 2, // Martes
            periodStart: '1',
            periodEnd: '2',
            startTime: '08:30',
            endTime: '10:00',
            room: 'CT-201',
            building: 'Edificio CT',
            campus: 'San Juan Pablo II',
          },
          {
            courseCode: 'INF202',
            courseName: 'Base de Datos',
            section: '1',
            group: '0',
            dayOfWeek: 2,
            periodStart: '5',
            periodEnd: '6',
            startTime: '14:00',
            endTime: '15:30',
            room: 'LAB-3',
            building: 'Edificio CJP08',
            campus: 'San Juan Pablo II',
          },
        ],
      },
    },
  ],
};

test('parseNotificationPreferencesInput valida opciones permitidas', () => {
  const parsed = parseNotificationPreferencesInput({
    enabled: true,
    leadMinutes: 30,
    notifyClasses: true,
    notifyAppointments: false,
  });
  assert.deepEqual(parsed, {
    enabled: true,
    leadMinutes: 30,
    notifyClasses: true,
    notifyAppointments: false,
  });

  assert.throws(() =>
    parseNotificationPreferencesInput({
      enabled: true,
      leadMinutes: 45,
      notifyClasses: true,
      notifyAppointments: true,
    }),
  );
});

test('parsePushSubscriptionInput y parseUnsubscribeInput exigen HTTPS y llaves base64url', () => {
  const sub = parsePushSubscriptionInput({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
    keys: {
      p256dh: 'BOr7_9-testKey_123456',
      auth: 'aBcD_1234-ef',
    },
  });
  assert.equal(sub.endpoint, 'https://fcm.googleapis.com/fcm/send/abc123');
  assert.equal(
    parseUnsubscribeInput({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc123' }),
    'https://fcm.googleapis.com/fcm/send/abc123',
  );

  assert.throws(() =>
    parsePushSubscriptionInput({
      endpoint: 'http://insecure.example/push',
      keys: { p256dh: 'abc', auth: 'def' },
    }),
  );
  assert.throws(() =>
    parsePushSubscriptionInput({
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
      keys: { p256dh: 'bad spaces!', auth: 'def' },
    }),
  );
});

test('findDueNotificationEvents detecta clases y citas dentro de la ventana horaria en Santiago', () => {
  // Martes 2026-12-01 08:15 America/Santiago (-03:00) = 11:15Z
  const now = new Date('2026-12-01T11:15:00.000Z');
  const appointments: AppointmentRow[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      student_number: 'acc-1',
      docente_id: 'doc-1',
      slot_key: '2026-12-01T08:25',
      starts_at: '2026-12-01T11:25:00.000Z', // 08:25 CLT (en 10 min)
      ends_at: '2026-12-01T11:55:00.000Z',
      modality: 'Presencial',
      location: 'Oficina 302, CJP05',
      building_id: 'CJP05',
      reason: 'Consulta de proyecto',
      status: 'confirmed',
      google_event_id: null,
      google_synced: false,
      google_calendar_sync_url: null,
      last_synced_at: null,
      created_at: '2026-11-30T12:00:00.000Z',
      confirmed_at: '2026-11-30T12:05:00.000Z',
      completed_at: null,
      cancelled_at: null,
      updated_at: '2026-11-30T12:05:00.000Z',
    },
  ];
  const docentesById = new Map<string, Pick<DocenteMetaRow, 'id' | 'nombre' | 'ubicacion'>>([
    ['doc-1', { id: 'doc-1', nombre: 'Dra. Docente Ejemplo 6', ubicacion: 'Oficina 302' }],
  ]);

  const events = findDueNotificationEvents({
    snapshot: sampleSnapshot,
    appointments,
    docentesById,
    preferences: {
      enabled: true,
      leadMinutes: 15,
      notifyClasses: true,
      notifyAppointments: true,
    },
    now,
  });

  assert.equal(events.length, 2);
  assert.equal(events[0]?.payload.eventType, 'class');
  assert.equal(events[0]?.payload.title, 'Clase en 15 min');
  assert.ok(events[0]?.payload.body.includes('Programación I'));
  assert.ok(events[0]?.payload.body.includes('CT-201'));
  assert.ok(events[0]?.payload.body.includes('08:30–10:00'));

  assert.equal(events[1]?.payload.eventType, 'appointment');
  assert.equal(events[1]?.payload.title, 'Reunión en 10 min');
  assert.ok(events[1]?.payload.body.includes('Dra. Docente Ejemplo 6'));
  assert.ok(events[1]?.payload.body.includes('Oficina 302, CJP05'));
});

test('buildTestNotificationPayload y isAuthorizedCronRequest operan correctamente', () => {
  const payload = buildTestNotificationPayload(
    sampleSnapshot,
    new Date('2026-12-01T11:00:00.000Z'),
  );
  assert.equal(payload.eventType, 'test');
  assert.ok(payload.body.includes('Programación I'));
  assert.ok(payload.body.includes('08:30–10:00'));

  const okReq = new Request('http://localhost:3001/api/notifications/dispatch', {
    method: 'POST',
    headers: { Authorization: 'Bearer super-secret-cron-token' },
  });
  const badReq = new Request('http://localhost:3001/api/notifications/dispatch', {
    method: 'POST',
    headers: { Authorization: 'Bearer wrong' },
  });
  assert.equal(isAuthorizedCronRequest(okReq, 'super-secret-cron-token'), true);
  assert.equal(isAuthorizedCronRequest(badReq, 'super-secret-cron-token'), false);
});
