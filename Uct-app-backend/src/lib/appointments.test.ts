import { describe, expect, test } from 'bun:test';
import {
  canTransitionStatus,
  forgetOwnedGoogleEvent,
  hasRecentOwnedGoogleEvent,
  isUuid,
  normalizeBuildingId,
  parseCreateAppointmentInput,
  parseGoogleBookCreateInput,
  parseGoogleEventId,
  parseReconcileAppointmentInput,
  rememberOwnedGoogleEvent,
  resolveClockTransition,
  toAppointmentDto,
  type AppointmentRow,
  type DocenteMetaRow,
} from './appointments';

describe('appointments domain rules', () => {
  test('normalizeBuildingId accepts only valid campus codes', () => {
    expect(normalizeBuildingId('CJP08')).toBe('CJP08');
    expect(normalizeBuildingId(' crc10 ')).toBe('CRC10');
    expect(normalizeBuildingId('bld-ct')).toBeNull();
    expect(normalizeBuildingId('')).toBeNull();
    expect(normalizeBuildingId(null)).toBeNull();
  });

  test('isUuid matches standard UUIDs and rejects arbitrary strings', () => {
    expect(isUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isUuid('req-demo-01')).toBe(false);
    expect(isUuid('')).toBe(false);
  });

  test('parseCreateAppointmentInput normalizes timestamps and rejects bad input', () => {
    const parsed = parseCreateAppointmentInput({
      docenteId: 'doc-test-01',
      slotKey: 'gcal-doc-test-01-1795546800',
      startsAt: '2026-11-27T16:00:00-03:00',
      endsAt: '2026-11-27T16:30:00-03:00',
      modality: 'Presencial',
      location: 'Oficina 301',
      buildingId: 'bld-ct',
      reason: 'Revisión de avance proyecto de título',
      googleCalendarSyncUrl: 'https://calendar.google.com/calendar/render?action=TEMPLATE',
    });

    expect(parsed.buildingId).toBeNull();
    expect(parsed.startsAt).toBe('2026-11-27T19:00:00.000Z');
    expect(parsed.endsAt).toBe('2026-11-27T19:30:00.000Z');
    expect(parsed.googleEventId).toBeNull();

    expect(() =>
      parseCreateAppointmentInput({
        docenteId: 'doc-01',
        slotKey: 'blk-01',
        startsAt: '2026-11-27T16:30:00Z',
        endsAt: '2026-11-27T16:00:00Z',
        modality: 'Presencial',
        location: 'Oficina 301',
        reason: 'Motivo suficientemente largo',
      })
    ).toThrow(TypeError);

    expect(() =>
      parseCreateAppointmentInput({
        docenteId: 'doc-01',
        slotKey: 'blk-01',
        startsAt: '2026-11-27T16:00:00Z',
        endsAt: '2026-11-27T16:30:00Z',
        modality: 'Presencial',
        location: 'Oficina 301',
        reason: 'Corto',
      })
    ).toThrow(TypeError);
  });

  test('parseReconcileAppointmentInput validates transitions and metadata', () => {
    const parsed = parseReconcileAppointmentInput({
      toStatus: 'confirmed',
      source: 'google_rsvp',
      note: 'Docente aceptó invitación',
      metadata: { rsvpStatus: 'YES' },
    });
    expect(parsed.googleSynced).toBe(true);
    expect(parsed.note).toBe('Docente aceptó invitación');

    expect(() =>
      parseReconcileAppointmentInput({
        toStatus: 'cancelled',
        source: 'google_rsvp',
      })
    ).toThrow(TypeError);
  });

  test('resolveClockTransition completes confirmed/rescheduled and expires pending past ends_at', () => {
    const endsAt = '2026-11-24T15:00:00.000Z';
    const afterEnd = Date.parse('2026-11-24T15:05:00.000Z');
    const beforeEnd = Date.parse('2026-11-24T14:55:00.000Z');

    expect(resolveClockTransition({ status: 'confirmed', ends_at: endsAt }, beforeEnd)).toBeNull();
    expect(resolveClockTransition({ status: 'confirmed', ends_at: endsAt }, afterEnd)).toEqual({
      toStatus: 'completed',
      completedAt: endsAt,
      note: 'Bloque horario concluido',
    });
    expect(resolveClockTransition({ status: 'rescheduled', ends_at: endsAt }, afterEnd)).toEqual({
      toStatus: 'completed',
      completedAt: endsAt,
      note: 'Bloque horario concluido',
    });
    expect(resolveClockTransition({ status: 'pending', ends_at: endsAt }, afterEnd)).toEqual({
      toStatus: 'expired',
      completedAt: null,
      note: 'Bloque vencido sin respuesta docente',
    });
    expect(resolveClockTransition({ status: 'declined', ends_at: endsAt }, afterEnd)).toBeNull();
    expect(resolveClockTransition({ status: 'cancelled', ends_at: endsAt }, afterEnd)).toBeNull();
  });

  test('canTransitionStatus protects terminal states', () => {
    expect(canTransitionStatus('pending', 'confirmed')).toBe(true);
    expect(canTransitionStatus('confirmed', 'declined')).toBe(true);
    expect(canTransitionStatus('declined', 'pending')).toBe(false);
    expect(canTransitionStatus('declined', 'confirmed')).toBe(false);
    expect(canTransitionStatus('declined', 'cancelled')).toBe(false);
    expect(canTransitionStatus('completed', 'declined')).toBe(false);
    expect(canTransitionStatus('expired', 'confirmed')).toBe(false);
    expect(canTransitionStatus('cancelled', 'pending')).toBe(false);
  });

  test('toAppointmentDto enriches docente metadata cleanly', () => {
    const row: AppointmentRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      student_number: '9000000004',
      docente_id: 'doc-01',
      slot_key: 'blk-01',
      starts_at: '2026-11-27T13:00:00.000Z',
      ends_at: '2026-11-27T13:30:00.000Z',
      modality: 'Presencial',
      location: 'Oficina 302',
      building_id: null,
      reason: 'Orientación de convalidaciones',
      status: 'completed',
      google_event_id: null,
      google_synced: false,
      google_calendar_sync_url: null,
      last_synced_at: null,
      created_at: '2026-11-24T12:00:00.000Z',
      confirmed_at: '2026-11-24T12:10:00.000Z',
      completed_at: '2026-11-27T13:30:00.000Z',
      cancelled_at: null,
      updated_at: '2026-11-27T13:31:00.000Z',
    };
    const docentes = new Map<string, DocenteMetaRow>([
      [
        'doc-01',
        {
          id: 'doc-01',
          nombre: 'Dr. Docente Ejemplo 1',
          cargo: 'Jefatura de Carrera',
          unidad_academica: 'Ingeniería Civil en Informática',
          email: 'docente1@example.invalid',
          ubicacion: 'Oficina 302',
          building_id: 'CJP08',
          google_calendar_url: null,
        },
      ],
    ]);

    const dto = toAppointmentDto(row, [], docentes);
    expect(dto.docenteNombre).toBe('Dr. Docente Ejemplo 1');
    expect(dto.docenteCargo).toBe('Jefatura de Carrera');
    expect(dto.buildingId).toBe('CJP08');
  });

  test('parseGoogleBookCreateInput validates bounds and ignores client student fields', () => {
    const parsed = parseGoogleBookCreateInput({
      unixTimestamp: 1797625800,
      durationMinutes: 45,
      docenteNombre: 'Mg. Estudiante Demo',
      docenteEmail: 'demo@uct.cl',
      ubicacion: 'Oficina 301',
      motivo: 'Revisión de avance',
      studentEmail: 'attacker@alu.uct.cl',
      studentName: 'Spoofed',
    });

    expect(parsed).toEqual({
      unixTimestamp: 1797625800,
      durationMinutes: 45,
      docenteNombre: 'Mg. Estudiante Demo',
      docenteEmail: 'demo@uct.cl',
      ubicacion: 'Oficina 301',
      motivo: 'Revisión de avance',
    });
    expect(Object.keys(parsed)).not.toContain('studentEmail');

    expect(() => parseGoogleBookCreateInput({ unixTimestamp: 100 })).toThrow(TypeError);
    expect(() =>
      parseGoogleBookCreateInput({ unixTimestamp: 1797625800, durationMinutes: 3 })
    ).toThrow(TypeError);
    expect(() => parseGoogleEventId('')).toThrow(TypeError);
    expect(() => parseGoogleEventId('x'.repeat(257))).toThrow(TypeError);
    expect(parseGoogleEventId(' evt-123@google.com ')).toBe('evt-123@google.com');
  });

  test('recent google event ownership isolates accounts and expires cleanly', () => {
    const t0 = 1_797_625_800_000;
    rememberOwnedGoogleEvent('acc-a', 'evt-owned-1', t0);

    expect(hasRecentOwnedGoogleEvent('acc-a', 'evt-owned-1', t0 + 1000)).toBe(true);
    expect(hasRecentOwnedGoogleEvent('acc-b', 'evt-owned-1', t0 + 1000)).toBe(false);
    expect(hasRecentOwnedGoogleEvent('acc-a', 'evt-owned-1', t0 + 120_001)).toBe(false);

    rememberOwnedGoogleEvent('acc-a', 'evt-owned-2', t0);
    forgetOwnedGoogleEvent('evt-owned-2');
    expect(hasRecentOwnedGoogleEvent('acc-a', 'evt-owned-2', t0 + 1000)).toBe(false);
  });
});
