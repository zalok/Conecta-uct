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
  MdArrowBack,
  MdArrowForward,
  MdCheck,
  MdCheckCircle,
  MdClose,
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
import { formatRutInput, isValidChileanRut } from './rut';
import { filterUctCareers } from './uct-careers';

type WizardStep = 1 | 2 | 3 | 4;
type ParticipantRole = 'estudiante' | 'docente' | 'evaluador';
type MobileFrequency = 'diario' | 'semanal' | 'ocasional' | 'nunca';
type TaskId = 'horarios' | 'campus' | 'malla' | 'notas' | 'atencion';
type TaskStatus = 'completada' | 'con_dificultad' | 'no_completada' | 'no_probada';

interface TaskState {
  status: TaskStatus;
  seq: number | null;
}

type TasksMap = Record<TaskId, TaskState>;

const STEP_TITLES: Record<WizardStep, string> = {
  1: 'Consentimiento y contexto',
  2: 'Tareas probadas',
  3: 'Cuestionario de usabilidad (SUS)',
  4: 'Experiencia (UEQ-S) y comentarios',
};

const ROLE_OPTIONS: ReadonlyArray<{ value: ParticipantRole; label: string }> = [
  { value: 'estudiante', label: 'Estudiante UCT' },
  { value: 'docente', label: 'Docente' },
  { value: 'evaluador', label: 'Invitado / Evaluador' },
];

const FREQUENCY_OPTIONS: ReadonlyArray<{ value: MobileFrequency; label: string }> = [
  { value: 'diario', label: 'Todos los días' },
  { value: 'semanal', label: 'Algunas veces por semana' },
  { value: 'ocasional', label: 'Ocasionalmente' },
  { value: 'nunca', label: 'Nunca desde el celular' },
];

const TASK_LIST: ReadonlyArray<{ id: TaskId; title: string; hint: string }> = [
  {
    id: 'horarios',
    title: 'Consultar tu horario semanal y ubicar la próxima clase',
    hint: 'Inicio y Horarios',
  },
  {
    id: 'campus',
    title: 'Buscar una sala o edificio en el mapa del Campus',
    hint: 'Campus',
  },
  {
    id: 'malla',
    title: 'Revisar tu avance curricular o prerrequisitos en Mi malla',
    hint: 'Mi malla',
  },
  {
    id: 'notas',
    title: 'Consultar tus notas parciales o asistencia',
    hint: 'Mis notas',
  },
  {
    id: 'atencion',
    title: 'Explorar docentes y revisar o solicitar una hora de atención',
    hint: 'Atención docente',
  },
];

const TASK_STATUS_OPTIONS: ReadonlyArray<{ value: TaskStatus; label: string }> = [
  { value: 'completada', label: 'Completada' },
  { value: 'con_dificultad', label: 'Con dificultad' },
  { value: 'no_completada', label: 'No completada' },
  { value: 'no_probada', label: 'No la probé' },
];

const SEQ_SCALE = [1, 2, 3, 4, 5, 6, 7] as const;

const SUS_ITEMS: readonly string[] = [
  'Creo que me gustaría utilizar esta aplicación con frecuencia.',
  'Encontré la aplicación innecesariamente compleja.',
  'Pensé que la aplicación era fácil de usar.',
  'Creo que necesitaría el apoyo de una persona técnica para poder utilizar esta aplicación.',
  'Encontré que las diversas funciones de esta aplicación estaban bien integradas.',
  'Pensé que había demasiada inconsistencia en esta aplicación.',
  'Imagino que la mayoría de las personas aprenderían a utilizar esta aplicación muy rápidamente.',
  'Encontré la aplicación muy incómoda de usar.',
  'Me sentí muy seguro al utilizar la aplicación.',
  'Necesité aprender muchas cosas antes de poder empezar a utilizar esta aplicación.',
];

const LIKERT_5 = [1, 2, 3, 4, 5] as const;

const UEQ_PAIRS: ReadonlyArray<{ left: string; right: string }> = [
  { left: 'Obstruidor', right: 'De apoyo' },
  { left: 'Complicado', right: 'Fácil' },
  { left: 'Ineficiente', right: 'Eficiente' },
  { left: 'Confuso', right: 'Claro' },
  { left: 'Aburrido', right: 'Emocionante' },
  { left: 'Poco interesante', right: 'Interesante' },
  { left: 'Convencional', right: 'Inventivo' },
  { left: 'Habitual', right: 'Vanguardista' },
];

const UEQ_SCALE = [
  { value: 1, display: '-3' },
  { value: 2, display: '-2' },
  { value: 3, display: '-1' },
  { value: 4, display: '0' },
  { value: 5, display: '+1' },
  { value: 6, display: '+2' },
  { value: 7, display: '+3' },
] as const;

const TAM_BI_ITEMS: readonly string[] = [
  'Si estuviera disponible oficialmente, usaría Conecta UCT regularmente durante el semestre.',
  'Recomendaría Conecta UCT a otros estudiantes de la universidad.',
];

const INITIAL_TASKS: TasksMap = {
  horarios: { status: 'no_probada', seq: null },
  campus: { status: 'no_probada', seq: null },
  malla: { status: 'no_probada', seq: null },
  notas: { status: 'no_probada', seq: null },
  atencion: { status: 'no_probada', seq: null },
};

const INITIAL_SUS: Array<number | null> = Array.from({ length: 10 }, () => null);
const INITIAL_UEQ: Array<number | null> = Array.from({ length: 8 }, () => null);
const INITIAL_TAM: Array<number | null> = [null, null];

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
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const roleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const freqRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const taskStatusRefs = useRef<Record<TaskId, (HTMLButtonElement | null)[]>>({
    horarios: [],
    campus: [],
    malla: [],
    notas: [],
    atencion: [],
  });
  const seqRefs = useRef<Record<TaskId, (HTMLButtonElement | null)[]>>({
    horarios: [],
    campus: [],
    malla: [],
    notas: [],
    atencion: [],
  });
  const susRefs = useRef<(HTMLButtonElement | null)[][]>(
    Array.from({ length: 10 }, () => [])
  );
  const ueqRefs = useRef<(HTMLButtonElement | null)[][]>(
    Array.from({ length: 8 }, () => [])
  );
  const tamRefs = useRef<(HTMLButtonElement | null)[][]>([[], []]);

  const [step, setStep] = useState<WizardStep>(1);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [participantFirstName, setParticipantFirstName] = useState('');
  const [participantLastName, setParticipantLastName] = useState('');
  const [participantRut, setParticipantRut] = useState('');
  const [participantCareer, setParticipantCareer] = useState('');
  const [careerOpen, setCareerOpen] = useState(false);
  const [careerHighlight, setCareerHighlight] = useState(-1);
  const [participantRole, setParticipantRole] =
    useState<ParticipantRole>('estudiante');
  const [mobileFrequency, setMobileFrequency] =
    useState<MobileFrequency | null>(null);
  const [deviceLabel, setDeviceLabel] = useState('');

  const [tasks, setTasks] = useState<TasksMap>(INITIAL_TASKS);
  const [susItems, setSusItems] = useState<Array<number | null>>(INITIAL_SUS);
  const [ueqItems, setUeqItems] = useState<Array<number | null>>(INITIAL_UEQ);
  const [tamBiItems, setTamBiItems] = useState<Array<number | null>>(INITIAL_TAM);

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

  const susAnsweredCount = useMemo(
    () => susItems.filter((val) => val !== null).length,
    [susItems]
  );

  const filteredCareers = useMemo(
    () => filterUctCareers(participantCareer),
    [participantCareer]
  );

  const rutCleanLength = participantRut.replace(/[^0-9kK]/g, '').length;
  const rutValid = isValidChileanRut(participantRut);

  function focusError(message: string) {
    setErrorMessage(message);
    window.requestAnimationFrame(() => errorBoxRef.current?.focus());
  }

  function goToStep(nextStep: WizardStep) {
    setErrorMessage(null);
    setStep(nextStep);
    window.requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
      stepHeadingRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    });
  }

  function validateStep(current: WizardStep): string | null {
    if (current === 1) {
      if (!consentAccepted) {
        return 'Debes aceptar el consentimiento informado para continuar.';
      }
      if (participantFirstName.trim().length < 2) {
        return 'Ingresa tu nombre (mínimo 2 caracteres).';
      }
      if (participantLastName.trim().length < 2) {
        return 'Ingresa tu apellido (mínimo 2 caracteres).';
      }
      if (!isValidChileanRut(participantRut)) {
        return 'Ingresa un RUT chileno válido con dígito verificador.';
      }
      if (!mobileFrequency) {
        return 'Indica con qué frecuencia usas portales UCT desde tu celular.';
      }
      return null;
    }

    if (current === 2) {
      const attempted = TASK_LIST.filter(
        ({ id }) => tasks[id].status !== 'no_probada'
      );
      if (attempted.length === 0) {
        return 'Marca el resultado de al menos una tarea que hayas probado.';
      }
      const missingSeq = attempted.find(({ id }) => tasks[id].seq === null);
      if (missingSeq) {
        return `Califica del 1 al 7 qué tan fácil fue "${missingSeq.title}".`;
      }
      return null;
    }

    if (current === 3) {
      const missingIdx = susItems.findIndex((val) => val === null);
      if (missingIdx >= 0) {
        return `Responde la afirmación ${missingIdx + 1} de 10 del cuestionario SUS.`;
      }
      return null;
    }

    const missingUeq = ueqItems.findIndex((val) => val === null);
    if (missingUeq >= 0) {
      const pair = UEQ_PAIRS[missingUeq];
      return `Marca un valor en la escala "${pair.left} — ${pair.right}".`;
    }

    const missingTam = tamBiItems.findIndex((val) => val === null);
    if (missingTam >= 0) {
      return `Responde las dos preguntas finales de intención de uso.`;
    }

    return null;
  }

  function handleNextStep() {
    const err = validateStep(step);
    if (err) {
      focusError(err);
      return;
    }
    if (step < 4) {
      goToStep((step + 1) as WizardStep);
    }
  }

  function resetForm() {
    startedAtRef.current = Date.now();
    setStep(1);
    setConsentAccepted(false);
    setParticipantFirstName('');
    setParticipantLastName('');
    setParticipantRut('');
    setParticipantCareer('');
    setCareerOpen(false);
    setCareerHighlight(-1);
    setMobileFrequency(null);
    setTasks(INITIAL_TASKS);
    setSusItems(INITIAL_SUS);
    setUeqItems(INITIAL_UEQ);
    setTamBiItems(INITIAL_TAM);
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

    const err = validateStep(4);
    if (err) {
      focusError(err);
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
          consentAccepted,
          participantFirstName: participantFirstName.trim(),
          participantLastName: participantLastName.trim(),
          participantRut: participantRut.trim(),
          participantCareer: participantCareer.trim() || null,
          participantRole,
          mobilePortalFrequency: mobileFrequency,
          deviceLabel: deviceLabel.trim() || null,
          tasks,
          susItems,
          ueqItems,
          tamBiItems,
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
          'No pudimos guardar tu evaluación en este momento. Tus respuestas siguen en pantalla para reintentar.'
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

  function handleGroupKeyDown<T>(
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
    if (errorMessage) setErrorMessage(null);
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
              Evaluación registrada
            </h1>
            <p className="mx-auto max-w-md text-sm text-uct-text-secondary leading-relaxed">
              Muchas gracias por participar en la validación de Conecta UCT. Tus respuestas y el contexto técnico del dispositivo quedaron guardados de forma confidencial.
            </p>
            {submittedCount !== null && submittedCount > 0 && (
              <p className="text-xs font-medium text-uct-text-secondary tabular-nums">
                Evaluaciones enviadas desde esta cuenta: {submittedCount}
              </p>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              className="min-h-11 rounded-xl cursor-pointer"
            >
              Enviar otra evaluación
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
      <header className="space-y-3">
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-uct-text-secondary tabular-nums">
            <span>Paso {step} de 4</span>
            <span>{Math.round((step / 4) * 100)}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso del formulario de validación"
            aria-valuemin={1}
            aria-valuemax={4}
            aria-valuenow={step}
            className="h-2 w-full overflow-hidden rounded-full bg-uct-border"
          >
            <div
              className="h-full rounded-full bg-uct-primary transition-[width] duration-200 motion-reduce:transition-none"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>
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
        {step === 1 && (
          <section className="rounded-2xl border border-uct-border bg-uct-card divide-y divide-uct-border">
            <div className="p-4 sm:p-5 space-y-3">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold tracking-tight text-uct-base-text outline-none"
              >
                {STEP_TITLES[1]}
              </h2>
              <p className="text-sm text-uct-text-secondary leading-relaxed">
                Esta evaluación forma parte de un proyecto de título en la Universidad Católica de Temuco. Dado que se utilizan cuentas de prueba compartidas, registramos tus datos básicos de identificación de forma confidencial únicamente para validar las sesiones de prueba; los resultados de la tesis se reportan de manera agregada.
              </p>

              <label
                htmlFor="consent-checkbox"
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-uct-bg p-3.5 text-sm text-uct-base-text"
              >
                <input
                  id="consent-checkbox"
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => {
                    setConsentAccepted(e.target.checked);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  className={cn(
                    'mt-0.5 size-5 shrink-0 accent-uct-primary rounded cursor-pointer',
                    focusRingClass
                  )}
                />
                <span className="leading-snug">
                  Participo voluntariamente y autorizo el uso académico confidencial de mis respuestas y datos técnicos del dispositivo.{' '}
                  <span aria-hidden="true" className="text-uct-danger-text">*</span>
                </span>
              </label>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="participant-first-name"
                    className="block text-sm font-semibold text-uct-base-text"
                  >
                    Nombre <span aria-hidden="true" className="text-uct-danger-text">*</span>
                  </label>
                  <input
                    id="participant-first-name"
                    type="text"
                    autoComplete="given-name"
                    maxLength={60}
                    required
                    value={participantFirstName}
                    onChange={(e) => {
                      setParticipantFirstName(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Ej. Camila"
                    className={cn(
                      'h-11 w-full rounded-xl border border-uct-control-border bg-uct-bg px-3.5 text-sm text-uct-base-text placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
                      focusRingClass
                    )}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="participant-last-name"
                    className="block text-sm font-semibold text-uct-base-text"
                  >
                    Apellido <span aria-hidden="true" className="text-uct-danger-text">*</span>
                  </label>
                  <input
                    id="participant-last-name"
                    type="text"
                    autoComplete="family-name"
                    maxLength={60}
                    required
                    value={participantLastName}
                    onChange={(e) => {
                      setParticipantLastName(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Ej. Soto"
                    className={cn(
                      'h-11 w-full rounded-xl border border-uct-control-border bg-uct-bg px-3.5 text-sm text-uct-base-text placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
                      focusRingClass
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="participant-rut"
                    className="block text-sm font-semibold text-uct-base-text"
                  >
                    RUT <span aria-hidden="true" className="text-uct-danger-text">*</span>
                  </label>
                  <input
                    id="participant-rut"
                    type="text"
                    inputMode="text"
                    autoCapitalize="characters"
                    maxLength={12}
                    required
                    value={participantRut}
                    onChange={(e) => {
                      setParticipantRut(formatRutInput(e.target.value));
                      if (errorMessage) setErrorMessage(null);
                    }}
                    aria-invalid={rutCleanLength >= 8 && !rutValid}
                    aria-describedby="participant-rut-hint"
                    placeholder="12.345.678-9"
                    className={cn(
                      'h-11 w-full rounded-xl border bg-uct-bg px-3.5 text-sm text-uct-base-text tabular-nums placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
                      rutCleanLength >= 8 && !rutValid
                        ? 'border-red-500'
                        : 'border-uct-control-border',
                      focusRingClass
                    )}
                  />
                  <p
                    id="participant-rut-hint"
                    className={cn(
                      'text-xs font-medium',
                      rutCleanLength >= 8
                        ? rutValid
                          ? 'text-uct-success-text'
                          : 'text-uct-danger-text'
                        : 'text-uct-text-secondary'
                    )}
                  >
                    {rutCleanLength >= 8
                      ? rutValid
                        ? 'RUT válido'
                        : 'Dígito verificador no válido'
                      : 'Se formatea automáticamente al escribir.'}
                  </p>
                </div>

                <div className="relative space-y-1.5">
                  <label
                    htmlFor="participant-career"
                    className="block text-sm font-semibold text-uct-base-text"
                  >
                    Carrera UCT (opcional)
                  </label>
                  <div className="relative">
                    <input
                      id="participant-career"
                      type="text"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-expanded={careerOpen}
                      aria-controls="career-listbox"
                      aria-activedescendant={
                        careerOpen && careerHighlight >= 0 && filteredCareers[careerHighlight]
                          ? `career-option-${careerHighlight}`
                          : undefined
                      }
                      maxLength={120}
                      value={participantCareer}
                      onFocus={() => {
                        setCareerOpen(true);
                        setCareerHighlight(-1);
                      }}
                      onBlur={() => {
                        setCareerOpen(false);
                        setCareerHighlight(-1);
                      }}
                      onChange={(e) => {
                        setParticipantCareer(e.target.value);
                        setCareerOpen(true);
                        setCareerHighlight(-1);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setCareerOpen(false);
                          setCareerHighlight(-1);
                          return;
                        }
                        if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          if (!careerOpen) setCareerOpen(true);
                          if (filteredCareers.length > 0) {
                            setCareerHighlight((prev) =>
                              prev < filteredCareers.length - 1 ? prev + 1 : 0
                            );
                          }
                          return;
                        }
                        if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          if (careerOpen && filteredCareers.length > 0) {
                            setCareerHighlight((prev) =>
                              prev > 0 ? prev - 1 : filteredCareers.length - 1
                            );
                          }
                          return;
                        }
                        if (e.key === 'Enter' && careerOpen && careerHighlight >= 0) {
                          const chosen = filteredCareers[careerHighlight];
                          if (chosen) {
                            e.preventDefault();
                            setParticipantCareer(chosen.name);
                            setCareerOpen(false);
                            setCareerHighlight(-1);
                          }
                        }
                      }}
                      placeholder="Escribe para buscar o escribir otra…"
                      className={cn(
                        'h-11 w-full rounded-xl border border-uct-control-border bg-uct-bg pl-3.5 pr-11 text-sm text-uct-base-text placeholder:text-uct-text-secondary transition-colors motion-reduce:transition-none',
                        focusRingClass
                      )}
                    />
                    {participantCareer && (
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setParticipantCareer('');
                          setCareerOpen(true);
                          setCareerHighlight(-1);
                        }}
                        aria-label="Limpiar carrera"
                        className={cn(
                          'absolute inset-y-0 right-0 inline-flex size-11 items-center justify-center rounded-xl text-uct-text-secondary hover:text-uct-base-text cursor-pointer',
                          focusRingClass
                        )}
                      >
                        <MdClose className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {careerOpen && filteredCareers.length > 0 && (
                    <ul
                      id="career-listbox"
                      role="listbox"
                      aria-label="Carreras UCT"
                      className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-uct-border bg-uct-card p-1 shadow-md"
                    >
                      {filteredCareers.map((item, idx) => {
                        const highlighted = idx === careerHighlight;
                        return (
                          <li
                            key={`${item.faculty}-${item.name}`}
                            id={`career-option-${idx}`}
                            role="option"
                            aria-selected={participantCareer === item.name}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setParticipantCareer(item.name);
                              setCareerOpen(false);
                              setCareerHighlight(-1);
                            }}
                            className={cn(
                              'flex min-h-11 cursor-pointer flex-col justify-center rounded-lg px-3 py-1.5 text-left transition-colors motion-reduce:transition-none',
                              highlighted || participantCareer === item.name
                                ? 'bg-uct-primary/12 text-uct-base-text'
                                : 'text-uct-base-text hover:bg-uct-primary/8'
                            )}
                          >
                            <span className="text-xs font-semibold leading-snug">
                              {item.name}
                            </span>
                            <span className="text-xs text-uct-text-secondary leading-tight">
                              {item.faculty}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-uct-base-text">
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
                          handleGroupKeyDown(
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

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-uct-base-text">
                  ¿Con qué frecuencia consultas portales UCT desde tu celular?{' '}
                  <span aria-hidden="true" className="text-uct-danger-text">*</span>
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Frecuencia de uso móvil de portales UCT"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {FREQUENCY_OPTIONS.map((option, index) => {
                    const isSelected = mobileFrequency === option.value;
                    const activeIndex = mobileFrequency
                      ? Math.max(
                          0,
                          FREQUENCY_OPTIONS.findIndex(
                            (o) => o.value === mobileFrequency
                          )
                        )
                      : 0;
                    return (
                      <button
                        key={option.value}
                        ref={(el) => {
                          freqRefs.current[index] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={index === activeIndex ? 0 : -1}
                        onClick={() => {
                          setMobileFrequency(option.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        onKeyDown={(e) =>
                          handleGroupKeyDown(
                            e,
                            index,
                            FREQUENCY_OPTIONS,
                            setMobileFrequency,
                            freqRefs.current
                          )
                        }
                        className={cn(
                          'min-h-11 rounded-xl border px-3.5 text-left text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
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

              <div className="space-y-1.5">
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
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold tracking-tight text-uct-base-text outline-none"
              >
                {STEP_TITLES[2]}
              </h2>
              <p className="text-sm text-uct-text-secondary">
                Indica el resultado de las tareas que probaste (al menos una) y qué tan fácil resultó cada una.
              </p>
            </div>

            <div className="divide-y divide-uct-border">
              {TASK_LIST.map((task) => {
                const state = tasks[task.id];
                const isAttempted = state.status !== 'no_probada';
                const activeStatusIndex = Math.max(
                  0,
                  TASK_STATUS_OPTIONS.findIndex((o) => o.value === state.status)
                );
                const activeSeqIndex = state.seq ? state.seq - 1 : 0;

                return (
                  <div
                    key={task.id}
                    className="py-4 first:pt-1 last:pb-1 space-y-3"
                  >
                    <fieldset className="space-y-2.5">
                      <legend className="text-sm font-semibold text-uct-base-text">
                        {task.title}{' '}
                        <span className="font-normal text-xs text-uct-text-secondary">
                          ({task.hint})
                        </span>
                      </legend>
                      <div
                        role="radiogroup"
                        aria-label={`Resultado de tarea: ${task.title}`}
                        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                      >
                        {TASK_STATUS_OPTIONS.map((opt, idx) => {
                          const isSelected = state.status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              ref={(el) => {
                                taskStatusRefs.current[task.id][idx] = el;
                              }}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              tabIndex={idx === activeStatusIndex ? 0 : -1}
                              onClick={() => {
                                setTasks((prev) => ({
                                  ...prev,
                                  [task.id]: {
                                    status: opt.value,
                                    seq:
                                      opt.value === 'no_probada'
                                        ? null
                                        : prev[task.id].seq,
                                  },
                                }));
                                if (errorMessage) setErrorMessage(null);
                              }}
                              onKeyDown={(e) =>
                                handleGroupKeyDown(
                                  e,
                                  idx,
                                  TASK_STATUS_OPTIONS,
                                  (val) => {
                                    setTasks((prev) => ({
                                      ...prev,
                                      [task.id]: {
                                        status: val,
                                        seq:
                                          val === 'no_probada'
                                            ? null
                                            : prev[task.id].seq,
                                      },
                                    }));
                                  },
                                  taskStatusRefs.current[task.id]
                                )
                              }
                              className={cn(
                                'min-h-11 rounded-xl border px-2.5 text-xs font-semibold transition-colors motion-reduce:transition-none cursor-pointer',
                                focusRingClass,
                                isSelected
                                  ? 'border-uct-primary bg-uct-primary text-white'
                                  : 'border-uct-control-border bg-uct-bg text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    {isAttempted && (
                      <fieldset className="space-y-2 rounded-xl bg-uct-bg p-3">
                        <legend className="text-xs font-semibold text-uct-base-text">
                          En general, ¿qué tan fácil o difícil fue completar esta tarea?
                        </legend>
                        <div className="flex items-center justify-between text-xs text-uct-text-secondary">
                          <span>1 Muy difícil</span>
                          <span>7 Muy fácil</span>
                        </div>
                        <div
                          role="radiogroup"
                          aria-label={`Dificultad de ${task.title} (1 muy difícil a 7 muy fácil)`}
                          className="grid grid-cols-7 gap-1 sm:gap-2"
                        >
                          {SEQ_SCALE.map((score, idx) => {
                            const isSelected = state.seq === score;
                            return (
                              <button
                                key={score}
                                ref={(el) => {
                                  seqRefs.current[task.id][idx] = el;
                                }}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                aria-label={`${score} de 7`}
                                tabIndex={idx === activeSeqIndex ? 0 : -1}
                                onClick={() => {
                                  setTasks((prev) => ({
                                    ...prev,
                                    [task.id]: { ...prev[task.id], seq: score },
                                  }));
                                  if (errorMessage) setErrorMessage(null);
                                }}
                                onKeyDown={(e) => {
                                  const nextIdx = nextRadioIndex(
                                    e.key,
                                    idx,
                                    SEQ_SCALE.length
                                  );
                                  if (nextIdx === null) return;
                                  e.preventDefault();
                                  const nextScore = SEQ_SCALE[nextIdx];
                                  setTasks((prev) => ({
                                    ...prev,
                                    [task.id]: {
                                      ...prev[task.id],
                                      seq: nextScore,
                                    },
                                  }));
                                  if (errorMessage) setErrorMessage(null);
                                  seqRefs.current[task.id][nextIdx]?.focus();
                                }}
                                className={cn(
                                  'min-h-11 min-w-0 rounded-xl border px-0 text-xs font-bold tabular-nums transition-colors motion-reduce:transition-none sm:text-sm cursor-pointer',
                                  focusRingClass,
                                  isSelected
                                    ? 'border-uct-primary bg-uct-primary text-white'
                                    : 'border-uct-control-border bg-uct-card text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                                )}
                              >
                                {score}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-heading text-lg font-bold tracking-tight text-uct-base-text outline-none"
                >
                  {STEP_TITLES[3]}
                </h2>
                <p className="text-xs text-uct-text-secondary">
                  1 Totalmente en desacuerdo · 5 Totalmente de acuerdo
                </p>
              </div>
              <span className="text-xs font-semibold text-uct-primary-text tabular-nums">
                {susAnsweredCount} de 10 respondidas
              </span>
            </div>

            <div className="divide-y divide-uct-border">
              {SUS_ITEMS.map((statement, itemIdx) => {
                const current = susItems[itemIdx];
                const activeIndex = current ? current - 1 : 0;
                return (
                  <fieldset
                    key={statement}
                    className="py-3.5 first:pt-1 last:pb-1 space-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0"
                  >
                    <legend className="text-sm font-medium text-uct-base-text sm:flex-1 leading-snug">
                      {itemIdx + 1}. {statement}
                    </legend>
                    <div
                      role="radiogroup"
                      aria-label={`Afirmación ${itemIdx + 1}: ${statement}`}
                      className="grid grid-cols-5 gap-1.5 sm:w-56 sm:shrink-0"
                    >
                      {LIKERT_5.map((score, idx) => {
                        const isSelected = current === score;
                        return (
                          <button
                            key={score}
                            ref={(el) => {
                              susRefs.current[itemIdx][idx] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${score} de 5`}
                            tabIndex={idx === activeIndex ? 0 : -1}
                            onClick={() => {
                              setSusItems((prev) =>
                                prev.map((v, i) => (i === itemIdx ? score : v))
                              );
                              if (errorMessage) setErrorMessage(null);
                            }}
                            onKeyDown={(e) => {
                              const nextIdx = nextRadioIndex(
                                e.key,
                                idx,
                                LIKERT_5.length
                              );
                              if (nextIdx === null) return;
                              e.preventDefault();
                              const nextScore = LIKERT_5[nextIdx];
                              setSusItems((prev) =>
                                prev.map((v, i) => (i === itemIdx ? nextScore : v))
                              );
                              if (errorMessage) setErrorMessage(null);
                              susRefs.current[itemIdx][nextIdx]?.focus();
                            }}
                            className={cn(
                              'min-h-11 min-w-0 rounded-xl border px-0 text-sm font-bold tabular-nums transition-colors motion-reduce:transition-none cursor-pointer',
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
        )}

        {step === 4 && (
          <div className="space-y-5">
            {/* UEQ-S (8 pares en español) */}
            <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
              <div className="space-y-1">
                <h2
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-heading text-lg font-bold tracking-tight text-uct-base-text outline-none"
                >
                  {STEP_TITLES[4]}
                </h2>
                <p className="text-sm text-uct-text-secondary">
                  Marca el punto más cercano a la palabra que mejor describe tu impresión de Conecta UCT.
                </p>
              </div>

              <div className="divide-y divide-uct-border">
                {UEQ_PAIRS.map((pair, pairIdx) => {
                  const current = ueqItems[pairIdx];
                  const activeIndex = current ? current - 1 : 3;

                  return (
                    <fieldset
                      key={`${pair.left}-${pair.right}`}
                      className="py-3.5 first:pt-1 last:pb-1 space-y-2"
                    >
                      <legend className="sr-only">
                        De {pair.left} a {pair.right}
                      </legend>
                      <div
                        aria-hidden="true"
                        className="flex items-center justify-between text-xs font-semibold text-uct-base-text"
                      >
                        <span>{pair.left}</span>
                        <span>{pair.right}</span>
                      </div>
                      <div
                        role="radiogroup"
                        aria-label={`De ${pair.left} a ${pair.right}`}
                        className="grid grid-cols-7 gap-1 sm:gap-2"
                      >
                        {UEQ_SCALE.map((item, idx) => {
                          const isSelected = current === item.value;
                          return (
                            <button
                              key={item.value}
                              ref={(el) => {
                                ueqRefs.current[pairIdx][idx] = el;
                              }}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`${item.display} entre ${pair.left} y ${pair.right}`}
                              tabIndex={idx === activeIndex ? 0 : -1}
                              onClick={() => {
                                setUeqItems((prev) =>
                                  prev.map((v, i) =>
                                    i === pairIdx ? item.value : v
                                  )
                                );
                                if (errorMessage) setErrorMessage(null);
                              }}
                              onKeyDown={(e) => {
                                const nextIdx = nextRadioIndex(
                                  e.key,
                                  idx,
                                  UEQ_SCALE.length
                                );
                                if (nextIdx === null) return;
                                e.preventDefault();
                                const nextVal = UEQ_SCALE[nextIdx].value;
                                setUeqItems((prev) =>
                                  prev.map((v, i) =>
                                    i === pairIdx ? nextVal : v
                                  )
                                );
                                if (errorMessage) setErrorMessage(null);
                                ueqRefs.current[pairIdx][nextIdx]?.focus();
                              }}
                              className={cn(
                                'min-h-11 min-w-0 rounded-xl border px-0 text-xs font-bold tabular-nums transition-colors motion-reduce:transition-none sm:text-sm cursor-pointer',
                                focusRingClass,
                                isSelected
                                  ? 'border-uct-primary bg-uct-primary text-white'
                                  : 'border-uct-control-border bg-uct-bg text-uct-base-text hover:border-uct-primary/50 hover:bg-uct-primary/8'
                              )}
                            >
                              {item.display}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            </section>

            {/* Intención de uso TAM-BI + Abiertos */}
            <section className="rounded-2xl border border-uct-border bg-uct-card p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-heading text-base font-semibold text-uct-base-text">
                  Intención de uso y comentarios
                </h3>
                <span className="text-xs text-uct-text-secondary">
                  1 Muy en desacuerdo · 5 Muy de acuerdo
                </span>
              </div>

              <div className="divide-y divide-uct-border">
                {TAM_BI_ITEMS.map((statement, itemIdx) => {
                  const current = tamBiItems[itemIdx];
                  const activeIndex = current ? current - 1 : 0;

                  return (
                    <fieldset
                      key={statement}
                      className="py-3.5 first:pt-1 space-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0"
                    >
                      <legend className="text-sm font-medium text-uct-base-text sm:flex-1 leading-snug">
                        {statement}
                      </legend>
                      <div
                        role="radiogroup"
                        aria-label={statement}
                        className="grid grid-cols-5 gap-1.5 sm:w-56 sm:shrink-0"
                      >
                        {LIKERT_5.map((score, idx) => {
                          const isSelected = current === score;
                          return (
                            <button
                              key={score}
                              ref={(el) => {
                                tamRefs.current[itemIdx][idx] = el;
                              }}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={`${score} de 5`}
                              tabIndex={idx === activeIndex ? 0 : -1}
                              onClick={() => {
                                setTamBiItems((prev) =>
                                  prev.map((v, i) => (i === itemIdx ? score : v))
                                );
                                if (errorMessage) setErrorMessage(null);
                              }}
                              onKeyDown={(e) => {
                                const nextIdx = nextRadioIndex(
                                  e.key,
                                  idx,
                                  LIKERT_5.length
                                );
                                if (nextIdx === null) return;
                                e.preventDefault();
                                const nextScore = LIKERT_5[nextIdx];
                                setTamBiItems((prev) =>
                                  prev.map((v, i) =>
                                    i === itemIdx ? nextScore : v
                                  )
                                );
                                if (errorMessage) setErrorMessage(null);
                                tamRefs.current[itemIdx][nextIdx]?.focus();
                              }}
                              className={cn(
                                'min-h-11 min-w-0 rounded-xl border px-0 text-sm font-bold tabular-nums transition-colors motion-reduce:transition-none cursor-pointer',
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

              <div className="space-y-3.5 border-t border-uct-border pt-4">
                <TextareaField
                  id="worked-well-input"
                  label="¿Qué funcionó mejor o valoraste más?"
                  value={workedWell}
                  onChange={setWorkedWell}
                  placeholder="Ej. Encontré mis salas rápido, la malla se entiende bien…"
                />
                <TextareaField
                  id="issues-found-input"
                  label="¿Encontraste errores, bloqueos o problemas visuales?"
                  value={issuesFound}
                  onChange={setIssuesFound}
                  placeholder="Ej. Un botón quedó cortado, faltó información en…"
                />
                <TextareaField
                  id="suggestions-input"
                  label="¿Qué mejorarías o agregarías antes del lanzamiento?"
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
          </div>
        )}

        {/* Navegación del wizard */}
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => goToStep((step - 1) as WizardStep)}
              className="min-h-12 w-full rounded-xl sm:w-auto cursor-pointer"
            >
              <MdArrowBack className="size-4 shrink-0" aria-hidden="true" />
              <span>Anterior</span>
            </Button>
          ) : (
            <span className="hidden sm:block" aria-hidden="true" />
          )}

          {step < 4 ? (
            <Button
              type="button"
              onClick={handleNextStep}
              className="min-h-12 w-full rounded-xl bg-uct-primary px-6 text-sm font-semibold text-white hover:bg-uct-primary-hover sm:w-auto cursor-pointer"
            >
              <span>Continuar</span>
              <MdArrowForward className="size-4 shrink-0" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="min-h-12 w-full rounded-xl bg-uct-primary px-6 text-sm font-semibold text-white hover:bg-uct-primary-hover sm:w-auto cursor-pointer"
            >
              {submitting ? (
                <MdCheck className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <MdSend className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{submitting ? 'Enviando evaluación…' : 'Enviar evaluación'}</span>
            </Button>
          )}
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
