"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  MdCheck,
  MdCheckCircle,
  MdDevices,
  MdErrorOutline,
  MdExpandMore,
  MdSend,
} from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  collectDeviceTelemetry,
  formatTelemetryRows,
  type DeviceTelemetry,
} from './device-telemetry';

type ParticipantRole = 'estudiante' | 'docente' | 'evaluador';
type WouldUseOption = 'si' | 'tal_vez' | 'no';
type TestedModule =
  | 'inicio'
  | 'horarios'
  | 'notas'
  | 'malla'
  | 'campus'
  | 'atencion'
  | 'perfil'
  | 'configuracion_pwa';

const ROLE_OPTIONS: ReadonlyArray<{ value: ParticipantRole; label: string }> = [
  { value: 'estudiante', label: 'Estudiante UCT' },
  { value: 'docente', label: 'Docente' },
  { value: 'evaluador', label: 'Invitado / Evaluador' },
];

const MODULE_OPTIONS: ReadonlyArray<{ value: TestedModule; label: string }> = [
  { value: 'inicio', label: 'Inicio' },
  { value: 'horarios', label: 'Horarios' },
  { value: 'notas', label: 'Notas' },
  { value: 'malla', label: 'Malla' },
  { value: 'campus', label: 'Campus' },
  { value: 'atencion', label: 'Atención docente' },
  { value: 'perfil', label: 'Perfil' },
  { value: 'configuracion_pwa', label: 'Configuración / PWA' },
];

const RATING_DIMENSIONS = [
  { key: 'overallRating', label: 'Experiencia general' },
  { key: 'usabilityRating', label: 'Facilidad de uso y navegación' },
  { key: 'visualClarityRating', label: 'Claridad visual y lectura' },
  { key: 'performanceRating', label: 'Rapidez y fluidez' },
  { key: 'usefulnessRating', label: 'Utilidad para la vida UCT' },
] as const;

type RatingKey = (typeof RATING_DIMENSIONS)[number]['key'];
type RatingsState = Record<RatingKey, number | null>;

const INITIAL_RATINGS: RatingsState = {
  overallRating: null,
  usabilityRating: null,
  visualClarityRating: null,
  performanceRating: null,
  usefulnessRating: null,
};

const WOULD_USE_OPTIONS: ReadonlyArray<{ value: WouldUseOption; label: string }> = [
  { value: 'si', label: 'Sí, la usaría' },
  { value: 'tal_vez', label: 'Tal vez' },
  { value: 'no', label: 'No la usaría' },
];

const RATING_SCALE = [1, 2, 3, 4, 5] as const;

function nextRadioIndex(key: string, index: number, length: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % length;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + length) % length;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  return null;
}

const focusRingClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary';

export function ValidacionView() {
  const startedAtRef = useRef<number>(0);
  const errorBoxRef = useRef<HTMLDivElement>(null);
  const roleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const wouldUseRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ratingRefs = useRef<Record<RatingKey, (HTMLButtonElement | null)[]>>({
    overallRating: [],
    usabilityRating: [],
    visualClarityRating: [],
    performanceRating: [],
    usefulnessRating: [],
  });

  const [participantRole, setParticipantRole] =
    useState<ParticipantRole>('estudiante');
  const [deviceLabel, setDeviceLabel] = useState('');
  const [testedModules, setTestedModules] = useState<TestedModule[]>([]);
  const [ratings, setRatings] = useState<RatingsState>(INITIAL_RATINGS);
  const [wouldUse, setWouldUse] = useState<WouldUseOption | null>(null);
  const [workedWell, setWorkedWell] = useState('');
  const [issuesFound, setIssuesFound] = useState('');
  const [suggestions, setSuggestions] = useState('');

  const [telemetry, setTelemetry] = useState<DeviceTelemetry>({});
  const [submittedCount, setSubmittedCount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedAtIso, setSubmittedAtIso] = useState<string | null>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
    let active = true;

    void collectDeviceTelemetry(startedAtRef.current).then((info) => {
      if (active) setTelemetry(info);
    });

    void fetch('/api/validacion', {
      cache: 'no-store',
      credentials: 'same-origin',
    })
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as { submittedCount?: number };
        if (active && typeof data.submittedCount === 'number') {
          setSubmittedCount(data.submittedCount);
        }
      })
      .catch(() => {
        // Silenciado si la tabla aún no está provisionada o sin red.
      });

    return () => {
      active = false;
    };
  }, []);

  const telemetryRows = useMemo(
    () => formatTelemetryRows(telemetry),
    [telemetry]
  );

  function toggleModule(mod: TestedModule) {
    setTestedModules((prev) =>
      prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod]
    );
    if (errorMessage) setErrorMessage(null);
  }

  function focusError(message: string) {
    setErrorMessage(message);
    window.requestAnimationFrame(() => errorBoxRef.current?.focus());
  }

  function resetForm() {
    startedAtRef.current = Date.now();
    setTestedModules([]);
    setRatings(INITIAL_RATINGS);
    setWouldUse(null);
    setWorkedWell('');
    setIssuesFound('');
    setSuggestions('');
    setErrorMessage(null);
    setSubmittedAtIso(null);
    void collectDeviceTelemetry(startedAtRef.current).then(setTelemetry);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (testedModules.length === 0) {
      focusError('Selecciona al menos un módulo que hayas probado.');
      return;
    }

    const missingDimension = RATING_DIMENSIONS.find(
      ({ key }) => ratings[key] === null
    );
    if (missingDimension) {
      focusError(
        `Asigna un puntaje de 1 a 5 en "${missingDimension.label}".`
      );
      return;
    }

    if (!wouldUse) {
      focusError('Indica si usarías Conecta UCT en el día a día.');
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const freshTelemetry = await collectDeviceTelemetry(
        startedAtRef.current || Date.now()
      );
      setTelemetry(freshTelemetry);

      const res = await fetch('/api/validacion', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantRole,
          deviceLabel: deviceLabel.trim() || null,
          testedModules,
          overallRating: ratings.overallRating,
          usabilityRating: ratings.usabilityRating,
          visualClarityRating: ratings.visualClarityRating,
          performanceRating: ratings.performanceRating,
          usefulnessRating: ratings.usefulnessRating,
          wouldUse,
          workedWell: workedWell.trim() || null,
          issuesFound: issuesFound.trim() || null,
          suggestions: suggestions.trim() || null,
          deviceInfo: freshTelemetry,
        }),
      });

      if (res.status === 401) {
        focusError('Tu sesión expiró. Vuelve a iniciar sesión e inténtalo nuevamente.');
        return;
      }

      if (!res.ok) {
        focusError(
          'No pudimos guardar tu respuesta en este momento. Tus datos siguen en pantalla para reintentar.'
        );
        return;
      }

      const data = (await res.json()) as {
        submission?: { createdAt?: string };
      };
      setSubmittedCount((prev) => (prev ?? 0) + 1);
      setSubmittedAtIso(data.submission?.createdAt ?? new Date().toISOString());
    } catch {
      focusError(
        'Error de conexión al enviar la validación. Revisa tu red e inténtalo nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleRadioGroupKeyDown<T>(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
    options: ReadonlyArray<{ value: T }>,
    onSelect: (value: T) => void,
    refs: (HTMLButtonElement | null)[]
  ) {
    const nextIdx = nextRadioIndex(event.key, index, options.length);
    if (nextIdx === null) return;
    event.preventDefault();
    onSelect(options[nextIdx].value);
    refs[nextIdx]?.focus();
  }

  if (submittedAtIso) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <section
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-uct-border bg-uct-card p-6 text-center space-y-4 sm:p-8"
        >
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
            <MdCheckCircle className="size-8" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-uct-base-text">
              Validación registrada
            </h1>
            <p className="mx-auto max-w-md text-sm text-uct-text-secondary leading-relaxed">
              Gracias por probar Conecta UCT. Tu evaluación y los datos técnicos del equipo quedaron guardados.
            </p>
            {submittedCount !== null && submittedCount > 0 && (
              <p className="text-xs font-medium text-uct-text-secondary tabular-nums">
                Respuestas enviadas desde esta cuenta: {submittedCount}
              </p>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              className="min-h-11 rounded-xl"
            >
              Enviar otra respuesta
            </Button>
            <Link
              href="/"
              className={cn(
                'inline-flex min-h-11 items-center justify-center rounded-xl bg-uct-primary px-5 text-sm font-semibold text-white transition-colors motion-reduce:transition-none hover:bg-uct-primary-hover',
                focusRingClass
              )}
            >
              Volver al inicio
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-heading text-2xl font-bold tracking-[-0.02em] text-uct-base-text">
            Validación de Conecta UCT
          </h1>
          {submittedCount !== null && submittedCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-uct-primary/10 px-3 py-1 text-xs font-semibold text-uct-primary-text tabular-nums">
              {submittedCount} {submittedCount === 1 ? 'envío previo' : 'envíos previos'}
            </span>
          )}
        </div>
        <p className="text-sm text-uct-text-secondary leading-relaxed">
          Evalúa tu experiencia usando la app. Toma menos de 2 minutos y adjunta datos técnicos del equipo para detectar fallos por dispositivo.
        </p>
      </header>

      {errorMessage && (
        <div
          ref={errorBoxRef}
          role="alert"
          tabIndex={-1}
          className={cn(
            'flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/12 p-4 text-sm font-medium text-uct-danger-text outline-none',
            focusRingClass
          )}
        >
          <MdErrorOutline className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Contexto de prueba */}
        <section className="rounded-2xl border border-uct-border bg-uct-card divide-y divide-uct-border">
          <div className="p-4 sm:p-5 space-y-3">
            <fieldset className="space-y-2.5">
              <legend className="font-heading text-base font-semibold text-uct-base-text">
                Perfil de quien evalúa
              </legend>
              <div
                role="radiogroup"
                aria-label="Perfil de quien evalúa"
                className="flex flex-wrap gap-2"
              >
                {ROLE_OPTIONS.map((option, index) => {
                  const isSelected = participantRole === option.value;
                  const activeIndex = Math.max(
                    0,
                    ROLE_OPTIONS.findIndex((o) => o.value === participantRole)
                  );
                  return (
                    <button
                      key={option.value}
                      ref={(el) => {
                        roleRefs.current[index] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={index === activeIndex ? 0 : -1}
                      onClick={() => setParticipantRole(option.value)}
                      onKeyDown={(e) =>
                        handleRadioGroupKeyDown(
                          e,
                          index,
                          ROLE_OPTIONS,
                          setParticipantRole,
                          roleRefs.current
                        )
                      }
                      className={cn(
                        'min-h-11 rounded-full px-4 text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
                        focusRingClass,
                        isSelected
                          ? 'bg-uct-primary text-white'
                          : 'border border-uct-control-border bg-uct-bg text-uct-base-text hover:bg-uct-primary/8'
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <label
              htmlFor="device-label-input"
              className="block text-sm font-semibold text-uct-base-text"
            >
              Equipo utilizado (opcional)
            </label>
            <input
              id="device-label-input"
              type="text"
              maxLength={80}
              value={deviceLabel}
              onChange={(e) => setDeviceLabel(e.target.value)}
              placeholder="Ej. iPhone 13, Galaxy A54, MacBook Air"
              className={cn(
                'h-11 w-full rounded-xl border border-uct-control-border bg-uct-bg px-3.5 text-sm text-uct-base-text placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
                focusRingClass
              )}
            />
            <p className="text-xs text-uct-text-secondary">
              Útil en iPhone o iPad, donde Safari oculta el modelo exacto.
            </p>
          </div>
        </section>

        {/* Módulos probados */}
        <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-3">
          <div className="space-y-0.5">
            <h2 className="font-heading text-base font-semibold text-uct-base-text">
              Módulos que probaste <span aria-hidden="true" className="text-uct-danger-text">*</span>
            </h2>
            <p className="text-xs text-uct-text-secondary">
              Marca todas las secciones que alcanzaste a revisar.
            </p>
          </div>
          <div
            role="group"
            aria-label="Módulos probados"
            className="flex flex-wrap gap-2"
          >
            {MODULE_OPTIONS.map((mod) => {
              const selected = testedModules.includes(mod.value);
              return (
                <button
                  key={mod.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleModule(mod.value)}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
                    focusRingClass,
                    selected
                      ? 'border-uct-primary bg-uct-primary text-white'
                      : 'border-uct-control-border bg-uct-bg text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                  )}
                >
                  {selected && <MdCheck className="size-4 shrink-0" aria-hidden="true" />}
                  <span>{mod.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Valoración 1 a 5 */}
        <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-base font-semibold text-uct-base-text">
              Evalúa tu experiencia <span aria-hidden="true" className="text-uct-danger-text">*</span>
            </h2>
            <span className="text-xs text-uct-text-secondary">
              1 Muy bajo · 5 Excelente
            </span>
          </div>

          <div className="divide-y divide-uct-border">
            {RATING_DIMENSIONS.map((dim) => {
              const currentValue = ratings[dim.key];
              const activeIndex = currentValue ? currentValue - 1 : 0;

              return (
                <fieldset
                  key={dim.key}
                  className="py-3.5 first:pt-1 last:pb-1 space-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0"
                >
                  <legend className="text-sm font-medium text-uct-base-text sm:max-w-xs">
                    {dim.label}
                  </legend>
                  <div
                    role="radiogroup"
                    aria-label={dim.label}
                    className="grid grid-cols-5 gap-2 sm:w-64 sm:shrink-0"
                  >
                    {RATING_SCALE.map((score, index) => {
                      const isSelected = currentValue === score;
                      return (
                        <button
                          key={score}
                          ref={(el) => {
                            ratingRefs.current[dim.key][index] = el;
                          }}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={`${score} de 5`}
                          tabIndex={index === activeIndex ? 0 : -1}
                          onClick={() => {
                            setRatings((prev) => ({ ...prev, [dim.key]: score }));
                            if (errorMessage) setErrorMessage(null);
                          }}
                          onKeyDown={(e) => {
                            const nextIdx = nextRadioIndex(
                              e.key,
                              index,
                              RATING_SCALE.length
                            );
                            if (nextIdx === null) return;
                            e.preventDefault();
                            const nextScore = RATING_SCALE[nextIdx];
                            setRatings((prev) => ({
                              ...prev,
                              [dim.key]: nextScore,
                            }));
                            if (errorMessage) setErrorMessage(null);
                            ratingRefs.current[dim.key][nextIdx]?.focus();
                          }}
                          className={cn(
                            'min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors motion-reduce:transition-none cursor-pointer',
                            focusRingClass,
                            isSelected
                              ? 'border-uct-primary bg-uct-primary text-white'
                              : 'border-uct-control-border bg-uct-bg text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                          )}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>

        {/* Intención de uso y comentarios */}
        <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
          <fieldset className="space-y-2.5">
            <legend className="font-heading text-base font-semibold text-uct-base-text">
              ¿Usarías Conecta UCT en tu semestre? <span aria-hidden="true" className="text-uct-danger-text">*</span>
            </legend>
            <div
              role="radiogroup"
              aria-label="¿Usarías Conecta UCT en tu semestre?"
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {WOULD_USE_OPTIONS.map((option, index) => {
                const isSelected = wouldUse === option.value;
                const activeIndex = wouldUse
                  ? Math.max(
                      0,
                      WOULD_USE_OPTIONS.findIndex((o) => o.value === wouldUse)
                    )
                  : 0;
                return (
                  <button
                    key={option.value}
                    ref={(el) => {
                      wouldUseRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={index === activeIndex ? 0 : -1}
                    onClick={() => {
                      setWouldUse(option.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onKeyDown={(e) =>
                      handleRadioGroupKeyDown(
                        e,
                        index,
                        WOULD_USE_OPTIONS,
                        (val) => {
                          setWouldUse(val);
                          if (errorMessage) setErrorMessage(null);
                        },
                        wouldUseRefs.current
                      )
                    }
                    className={cn(
                      'min-h-11 rounded-xl border px-3 text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
                      focusRingClass,
                      isSelected
                        ? 'border-uct-primary bg-uct-primary text-white'
                        : 'border-uct-control-border bg-uct-bg text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-3.5 border-t border-uct-border pt-4">
            <TextareaField
              id="worked-well-input"
              label="¿Qué funcionó mejor o más te gustó?"
              value={workedWell}
              onChange={setWorkedWell}
              placeholder="Ej. Encontré mis salas rápido, la malla se entiende bien…"
            />
            <TextareaField
              id="issues-found-input"
              label="¿Encontraste algún error o algo confuso?"
              value={issuesFound}
              onChange={setIssuesFound}
              placeholder="Ej. Un botón quedó cortado, faltó información en…"
            />
            <TextareaField
              id="suggestions-input"
              label="¿Qué mejorarías o agregarías?"
              value={suggestions}
              onChange={setSuggestions}
              placeholder="Ideas o cambios que harían más útil la app."
            />
          </div>
        </section>

        {/* Transparencia técnica */}
        <details className="group rounded-2xl border border-uct-border bg-uct-card">
          <summary
            className={cn(
              'flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-uct-base-text hover:bg-uct-primary/5',
              focusRingClass
            )}
          >
            <span className="flex items-center gap-2">
              <MdDevices
                className="size-5 shrink-0 text-uct-primary-text"
                aria-hidden="true"
              />
              <span>Ver datos técnicos del dispositivo que se adjuntarán</span>
            </span>
            <MdExpandMore
              className="size-5 shrink-0 text-uct-text-secondary transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>

          <div className="border-t border-uct-border px-4 py-3.5">
            {telemetryRows.length > 0 ? (
              <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                {telemetryRows.map((row) => (
                  <div key={row.label} className="space-y-0.5">
                    <dt className="font-semibold text-uct-text-secondary">
                      {row.label}
                    </dt>
                    <dd className="text-uct-base-text tabular-nums wrap-break-word">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-uct-text-secondary">
                Leyendo información técnica del navegador…
              </p>
            )}
          </div>
        </details>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="min-h-12 w-full rounded-xl bg-uct-primary px-6 text-sm font-semibold text-white hover:bg-uct-primary-hover sm:w-auto cursor-pointer"
          >
            <MdSend className="size-4 shrink-0" aria-hidden="true" />
            <span>{submitting ? 'Enviando validación…' : 'Enviar validación'}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}

function TextareaField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-uct-base-text">
          {label}
        </label>
        <span className="text-xs text-uct-text-secondary tabular-nums">
          {value.length}/1000
        </span>
      </div>
      <textarea
        id={id}
        rows={2}
        maxLength={1000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'w-full resize-y rounded-xl border border-uct-control-border bg-uct-bg px-3.5 py-2.5 text-sm text-uct-base-text placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
          focusRingClass
        )}
      />
    </div>
  );
}
