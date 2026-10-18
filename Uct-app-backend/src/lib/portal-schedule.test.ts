import { expect, test } from 'bun:test';
import { scheduleContext, scheduleRange, weeklySchedule } from './portal-schedule';

const program = { registration: '2099000001', code: '100', plan: '3' };
const context = { registration: program.registration, academicYear: 2099, semester: 2, career: program.code, plan: program.plan, mention: '0', module: '178' };
const page = Object.entries({ registro: program.registration, rut: '12345678', anho: '2099', semestre: '2', carr_code: '100', plan_code: '3', men_code: '0' })
  .map(([name, value]) => `<input name="${name}" value="${value}">`).join('')
  + `<script>iframe.contentWindow.postMessage({registro_alu:"${program.registration}",anho:"2099",semestre:"2",carr_alu:"100",plan_alu:"3",men_alu:"0",modulo:"178"}, '*');</script>`;
const event = {
  resourceId: '3', start: '2099-03-01T09:00', end: '2099-03-01T10:20',
  extendedProps: { asig_codigo: 'INFO0001', asig_nombre: 'Curso de prueba', dia: 'MI', seccion: '1', grupo: '0', per_inicio: '1) 09:00  ', per_fin: '2) 10:20 ', sala: '<b>Sala de prueba</b>', edificio: '', campus: 'Campus de prueba' },
};

test('schedule parameters come from a single portal payload and match the verified identity and program', () => {
  expect(scheduleContext(page, program, '12345678')).toEqual(context);
  for (const invalid of [
    page.replace('rut" value="12345678', 'rut" value="87654321'),
    page.replace('registro_alu:"2099000001"', 'registro_alu:"2099000002"'),
    page.replace('carr_alu:"100"', 'carr_alu:"101"'),
    page.replace('modulo:"178"', 'modulo:getModule()'),
    page + '<input name="semestre" value="1">',
    page + page,
  ]) expect(() => scheduleContext(invalid, program, '12345678')).toThrow();
});

test('weekly blocks use weekday resources rather than the display anchor date, retaining clean location data', () => {
  const result = weeklySchedule(JSON.stringify([event]), context, '2099-03-01');
  expect(result).toMatchObject({ academicYear: 2099, semester: 2, provisional: false, classes: [{ dayOfWeek: 3, startTime: '09:00', endTime: '10:20', periodStart: '09:00', periodEnd: '10:20', room: 'Sala de prueba' }] });
  expect(JSON.stringify(result)).not.toContain('2099-03-01');
  expect(weeklySchedule('[]', { ...context, module: '177' }, '2099-03-01')).toMatchObject({ provisional: true, classes: [] });
  for (const invalid of ['<html>Login</html>', '{}', JSON.stringify([{ ...event, resourceId: '1' }]), JSON.stringify([{ ...event, end: '2099-03-01T08:00' }]), JSON.stringify([{ ...event, start: '2099-03-02T09:00' }]), JSON.stringify([{ ...event, extendedProps: null }])]) {
    expect(() => weeklySchedule(invalid, context, '2099-03-01')).toThrow();
  }
});

test('period labels retain only valid hours, with or without a numeric prefix', () => {
  for (const periodStart of ['11) 13:50', ' 11)   13:50 ', '<b>11) 13:50</b>', '13:50']) {
    const changed = { ...event, extendedProps: { ...event.extendedProps, per_inicio: periodStart, per_fin: '12) 15:10' } };
    const block = weeklySchedule(JSON.stringify([changed]), context, '2099-03-01').classes[0];
    expect(block.periodStart).toBe('13:50');
    expect(block.periodEnd).toBe('15:10');
    // Preserve each source field's time; period labels need not equal event boundaries.
    expect(block.startTime).toBe('09:00');
    expect(block.endTime).toBe('10:20');
  }
  for (const invalid of ['11) 25:00', '11) 13:60', '11)', 'texto 13:50']) {
    expect(() => weeklySchedule(JSON.stringify([{ ...event, extendedProps: { ...event.extendedProps, per_inicio: invalid } }]), context, '2099-03-01')).toThrow();
  }
});

test('calendar ranges use the Santiago day, including local midnight and DST boundaries', () => {
  expect(scheduleRange(new Date('2026-10-17T01:30:00Z'))).toEqual({ start: '2026-10-16T00:00:00', end: '2026-10-17T00:00:00' });
  expect(scheduleRange(new Date('2026-09-06T12:00:00Z'))).toEqual({ start: '2026-09-06T00:00:00', end: '2026-09-07T00:00:00' });
});
