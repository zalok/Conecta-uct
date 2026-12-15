import { describe, expect, test } from 'bun:test';
import {
  parseValidationFeedbackInput,
  sanitizeDeviceInfo,
} from './validation-feedback';

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    participantRole: 'estudiante',
    deviceLabel: ' iPhone 13 ',
    testedModules: ['inicio', 'horarios', 'inicio', 'atencion'],
    overallRating: 5,
    usabilityRating: 4,
    visualClarityRating: 5,
    performanceRating: 4,
    usefulnessRating: 5,
    wouldUse: 'si',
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
      formDurationSeconds: 42,
      languages: ['es-CL', 'es', 'en'],
      unknownSecretKey: 'should-be-stripped',
      hardwareConcurrency: 9999,
    },
    ...overrides,
  };
}

describe('validation-feedback parser', () => {
  test('normalizes valid input, deduplicates modules, and sanitizes deviceInfo', () => {
    const parsed = parseValidationFeedbackInput(validPayload());

    expect(parsed.participantRole).toBe('estudiante');
    expect(parsed.deviceLabel).toBe('iPhone 13');
    expect(parsed.testedModules).toEqual(['inicio', 'horarios', 'atencion']);
    expect(parsed.workedWell).toBe('Muy clara la vista de horarios');
    expect(parsed.issuesFound).toBeNull();
    expect(parsed.suggestions).toBeNull();
    expect(parsed.deviceInfo).toEqual({
      os: 'iOS',
      browser: 'Safari',
      viewportWidth: 390,
      viewportHeight: 844,
      devicePixelRatio: 3,
      displayMode: 'standalone',
      online: true,
      textScalePercent: 112.5,
      formDurationSeconds: 42,
      languages: ['es-CL', 'es', 'en'],
    });
    expect(Object.keys(parsed.deviceInfo)).not.toContain('unknownSecretKey');
    expect(Object.keys(parsed.deviceInfo)).not.toContain('hardwareConcurrency');
  });

  test('rejects invalid enums, modules, ratings, lengths, and deviceInfo shapes', () => {
    expect(() =>
      parseValidationFeedbackInput(validPayload({ participantRole: 'admin' }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ testedModules: [] }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ testedModules: ['secreto'] }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ overallRating: 6 }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ usabilityRating: 3.5 }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ wouldUse: 'nunca' }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ deviceLabel: 'a'.repeat(81) }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ suggestions: 'x'.repeat(1001) }))
    ).toThrow(TypeError);

    expect(() =>
      parseValidationFeedbackInput(validPayload({ deviceInfo: ['bad'] }))
    ).toThrow(TypeError);

    expect(sanitizeDeviceInfo(undefined)).toEqual({});
  });
});
