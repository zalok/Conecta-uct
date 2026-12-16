import { describe, expect, test } from 'bun:test';
import {
  computeSusMetrics,
  computeTaskMetrics,
  computeUeqShortMetrics,
  normalizeAndValidateChileanRut,
  parseValidationFeedbackInput,
  sanitizeDeviceInfo,
} from './validation-feedback';

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    consentAccepted: true,
    participantFirstName: ' Camila ',
    participantLastName: ' Soto ',
    participantRut: '111111111',
    participantCareer: ' Ingeniería Civil en Informática ',
    participantRole: 'estudiante',
    mobilePortalFrequency: 'semanal',
    deviceLabel: ' iPhone 13 ',
    tasks: {
      horarios: { status: 'completada', seq: 7 },
      campus: { status: 'con_dificultad', seq: 5 },
      malla: { status: 'completada', seq: 6 },
      notas: { status: 'no_completada', seq: 2 },
      atencion: { status: 'no_probada', seq: 4 },
    },
    susItems: [5, 1, 5, 1, 5, 1, 5, 1, 5, 1],
    ueqItems: [6, 5, 6, 5, 5, 6, 5, 4],
    tamBiItems: [5, 4],
    workedWell: '  Muy clara la vista de horarios  ',
    issuesFound: '   ',
    suggestions: '',
    deviceInfo: {
      os: 'iOS',
      browser: 'Safari',
      viewportWidth: 390,
      viewportHeight: 844,
      devicePixelRatio: 3,
      displayMode: 'standalone',
      online: true,
      textScalePercent: 112.5,
      formDurationSeconds: 145,
      languages: ['es-CL', 'es'],
      unknownSecretKey: 'should-be-stripped',
      hardwareConcurrency: 9999,
    },
    ...overrides,
  };
}

describe('validation-feedback psychometric scoring and parser', () => {
  test('computeSusMetrics matches Brooke (1996), Lewis & Sauro (2009), and Bangor et al. (2009)', () => {
    expect(computeSusMetrics([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toEqual({
      score: 100,
      usability: 100,
      learnability: 100,
      grade: 'Excelente',
    });

    expect(computeSusMetrics([3, 3, 3, 3, 3, 3, 3, 3, 3, 3])).toEqual({
      score: 50,
      usability: 50,
      learnability: 50,
      grade: 'Deficiente',
    });

    // Mixto: impares 4, pares 2 => cada item aporta 3 => 30 * 2.5 = 75 (Bueno)
    expect(computeSusMetrics([4, 2, 4, 2, 4, 2, 4, 2, 4, 2])).toEqual({
      score: 75,
      usability: 75,
      learnability: 75,
      grade: 'Bueno',
    });

    // Benchmark borde 68..72.5 => Sobre promedio
    // [4,2,4,2,4,2,3,3,4,2] => aportes [3,3,3,3,3,3,2,2,3,3] = 28 * 2.5 = 70
    expect(computeSusMetrics([4, 2, 4, 2, 4, 2, 3, 3, 4, 2])).toEqual({
      score: 70,
      usability: 68.75,
      learnability: 75,
      grade: 'Sobre promedio',
    });
  });

  test('computeUeqShortMetrics maps 1..7 raw values into [-3, +3] pragmatic, hedonic, and overall', () => {
    expect(computeUeqShortMetrics([7, 7, 7, 7, 1, 1, 1, 1])).toEqual({
      pragmatic: 3,
      hedonic: -3,
      overall: 0,
    });

    expect(computeUeqShortMetrics([6, 5, 6, 5, 5, 6, 5, 4])).toEqual({
      pragmatic: 1.5,
      hedonic: 1,
      overall: 1.25,
    });
  });

  test('computeTaskMetrics computes ISO 9241-11 completion rate and SEQ mean across attempted tasks', () => {
    const metrics = computeTaskMetrics({
      horarios: { status: 'completada', seq: 7 },
      campus: { status: 'con_dificultad', seq: 5 },
      malla: { status: 'completada', seq: 6 },
      notas: { status: 'no_completada', seq: 2 },
      atencion: { status: 'no_probada', seq: null },
    });

    expect(metrics).toEqual({
      tasksAttemptedCount: 4,
      tasksCompletedCount: 3,
      taskCompletionRate: 75,
      seqMean: 5,
    });
  });

  test('normalizeAndValidateChileanRut validates modulo 11 and formats canonical RUT', () => {
    expect(normalizeAndValidateChileanRut('111111111')).toBe('11.111.111-1');
    expect(normalizeAndValidateChileanRut('12.345.678-5')).toBe('12.345.678-5');
    expect(normalizeAndValidateChileanRut(' 11111112k ')).toBe('11.111.112-K');
    expect(normalizeAndValidateChileanRut('100000008')).toBe('10.000.000-8');

    expect(() => normalizeAndValidateChileanRut('11.111.111-2')).toThrow(TypeError);
    expect(() => normalizeAndValidateChileanRut('12345-1')).toThrow(TypeError);
    expect(() => normalizeAndValidateChileanRut('0000000-0')).toThrow(TypeError);
    expect(() => normalizeAndValidateChileanRut('')).toThrow(TypeError);
  });

  test('parseValidationFeedbackInput validates full v2 payload, strips seq on no_probada, and computes scores', () => {
    const parsed = parseValidationFeedbackInput(validPayload());

    expect(parsed.formVersion).toBe('v2-iso-seq-sus-ueqs-tam');
    expect(parsed.participantFirstName).toBe('Camila');
    expect(parsed.participantLastName).toBe('Soto');
    expect(parsed.participantRut).toBe('11.111.111-1');
    expect(parsed.participantCareer).toBe('Ingeniería Civil en Informática');
    expect(parsed.deviceLabel).toBe('iPhone 13');
    expect(parsed.tasks.atencion).toEqual({ status: 'no_probada', seq: null });
    expect(parsed.workedWell).toBe('Muy clara la vista de horarios');
    expect(parsed.issuesFound).toBeNull();
    expect(parsed.suggestions).toBeNull();
    expect(parsed.formDurationSeconds).toBe(145);
    expect(parsed.scores).toEqual({
      sus: { score: 100, usability: 100, learnability: 100, grade: 'Excelente' },
      ueq: { pragmatic: 1.5, hedonic: 1, overall: 1.25 },
      tasks: {
        tasksAttemptedCount: 4,
        tasksCompletedCount: 3,
        taskCompletionRate: 75,
        seqMean: 5,
      },
      tamBiMean: 4.5,
    });
    expect(Object.keys(parsed.deviceInfo)).not.toContain('unknownSecretKey');
    expect(Object.keys(parsed.deviceInfo)).not.toContain('hardwareConcurrency');
  });

  test('parseValidationFeedbackInput rejects missing consent, invalid tasks, wrong tuple lengths, and out-of-range ratings', () => {
    expect(() =>
      parseValidationFeedbackInput(validPayload({ consentAccepted: false }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ participantFirstName: 'A' }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ participantLastName: ' ' }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ participantRut: '11.111.111-9' }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(
        validPayload({ mobilePortalFrequency: 'siempre' })
      )
    ).toThrow(TypeError);

    // Ninguna tarea probada
    expect(() =>
      parseValidationFeedbackInput(
        validPayload({
          tasks: {
            horarios: { status: 'no_probada', seq: null },
            campus: { status: 'no_probada', seq: null },
            malla: { status: 'no_probada', seq: null },
            notas: { status: 'no_probada', seq: null },
            atencion: { status: 'no_probada', seq: null },
          },
        })
      )
    ).toThrow(TypeError);

    // Tarea probada sin SEQ o fuera de rango 1..7
    expect(() =>
      parseValidationFeedbackInput(
        validPayload({
          tasks: {
            horarios: { status: 'completada', seq: 8 },
            campus: { status: 'no_probada', seq: null },
            malla: { status: 'no_probada', seq: null },
            notas: { status: 'no_probada', seq: null },
            atencion: { status: 'no_probada', seq: null },
          },
        })
      )
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(
        validPayload({ susItems: [5, 1, 5, 1, 5, 1, 5, 1, 5] })
      )
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(
        validPayload({ ueqItems: [8, 5, 6, 5, 5, 6, 5, 4] })
      )
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ tamBiItems: [0, 5] }))
    ).toThrow(TypeError);

    expect(sanitizeDeviceInfo(undefined)).toEqual({});
  });
});
