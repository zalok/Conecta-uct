import { semesters } from '../data/curriculum';
import type { Course } from '../data/curriculum';
import { mentionLabels, prerequisites } from '../data/prerequisites';
import type { PlannerState } from '../lib/planner';
import { canSelect, creditTotal, eligibility, emptyState, unlockedBy } from '../lib/planner';
import { assumedRouteState, toggleAssumedPassed, canTake, defaultRouteOptions, loadRouteDraft, offeredIn, persistRouteDraft, previewUnlocks, projectRoute, rankCourses, routeCatalog, selectionFits, semesterCapacity, simulatedRouteState, toggleCourse } from '../lib/route-planner';
import { courseTypeLabels, courseTypes } from '../data/course-types';
import { demoStudent, loadStudentRecord } from '../data/student';
import type { Recommendation } from '../lib/route-planner';
import { withLoading } from './loading';
import { bindCourseSelection } from './course-selection';
import { initTutorial } from './planner-tutorial';
import { initPlannerAlert } from './planner-alert';

type Section = 'map' | 'planning';
type PlanningView = 'available' | 'selection' | 'route';
const catalog = semesters.flatMap(({ courses }) => courses);
const byCode = new Map(catalog.map((course) => [course.code, course]));
const html = (text: string) => text.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export async function initPlanner() {
  if (!document.getElementById('planner')) return;
  let state: PlannerState = { ...emptyState(), progress: { ...demoStudent.progress }, mention: demoStudent.mention };
  let options = defaultRouteOptions(demoStudent);
  let recommendations: Recommendation[] = [];
  let projectedState: PlannerState = state;
  let newlyLit = new Set<string>();
  let section: Section = 'map';
  let planningView: PlanningView = 'available';
  let mapScroll = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => reducedMotion.matches ? 'auto' as const : 'smooth' as const;
  let activeCourse: string | null = null;
  let savedOverflow = '';
  let closing = false;
  let detailAnimation: Animation | null = null;
  let returnFocus: HTMLElement | null = null;
  const dialog = el<HTMLDialogElement>('course-details');
  const period = el<HTMLInputElement>('planning-period');
  const routeYear = el<HTMLInputElement>('route-year');
  const routeTerm = el<HTMLSelectElement>('route-term');
  const tutorial = initTutorial();
  const showCreditAlert = initPlannerAlert();
  const planningState = () => assumedRouteState(state, prerequisites, options).state;
  const effectiveCatalog = () => routeCatalog(catalog, options);
  const creditsOf = (code: string) => effectiveCatalog().find((course) => course.code === code)!.credits;

  function notify(message: string, quiet = false) {
    const feedback = el('planner-feedback');
    feedback.classList.toggle('visually-hidden', quiet);
    feedback.textContent = message;
    if (dialog.open) el('detail-feedback').textContent = message;
  }
  function persist() {
    let stored = false;
    try { stored = persistRouteDraft(window.localStorage, state, options); } catch { /* Storage getter may throw. */ }
    if (!stored) notify('No se pudo guardar en este navegador. Los cambios se conservan solo durante esta sesión.');
    return stored;
  }
  function status(code: string) {
    const progress = state.progress[code] ?? 'pending';
    if (progress === 'approved') return { key: 'approved', icon: '✓', label: 'Aprobado' };
    if (progress === 'taking') return { key: 'taking', icon: '◷', label: 'Cursando' };
    if (options.assumedPassed?.includes(code)) return { key: 'selected', icon: '✓', label: 'Pasado en la simulación' };
    if (options.futureSelected?.includes(code)) return { key: 'planned', icon: '✓', label: 'Planificado en la ruta futura' };
    const rule = prerequisites[code];
    const availability = eligibility(code, planningState().progress, prerequisites, state.mention);
    const failedLabel = progress === 'failed' ? 'Reprobado · ' : '';
    if (rule && (rule.mention || rule.byMention) && !state.mention) return { key: 'unknown', icon: '?', label: `${failedLabel}Mención sin informar` };
    if (rule?.mention && rule.mention !== state.mention) return { key: 'blocked', icon: '🔒', label: `${failedLabel}Otra mención` };
    if (availability === 'unknown') return { key: 'unknown', icon: '?', label: `${failedLabel}Requisitos por confirmar` };
    if (availability === 'blocked') return canSelect(code, projectedState, prerequisites) ? { key: 'future', icon: '✧', label: 'Desbloqueado en la simulación' } : { key: 'blocked', icon: '🔒', label: `${failedLabel}Requisito pendiente` };
    if (state.selected.includes(code)) return { key: 'planned', icon: '✓', label: 'En mi planificación' };
    if (progress === 'failed') return offeredIn(code, semesters, options.startTerm) ? { key: 'failed', icon: '✕', label: 'Reprobado · Disponible' } : { key: 'future', icon: '◷', label: 'Reprobado · Próxima oferta' };
    if (!offeredIn(code, semesters, options.startTerm)) return { key: 'future', icon: '◷', label: 'Disponible en próxima oferta' };
    return { key: 'available', icon: '+', label: 'Disponible para tomar' };
  }
  function courseButton(course: Course) {
    const current = status(course.code);
    const type = courseTypes[course.code];
    const semester = semesters.find((block) => block.courses.some(({ code }) => code === course.code))!.semester;
    const semesterLabel = section === 'planning' ? `<span class="course-semester">Semestre ${semester} · ${semester % 2 ? 'Primero' : 'Segundo'} del año</span>` : '';
    const selected = section === 'map' ? Boolean(options.assumedPassed?.includes(course.code)) : state.selected.includes(course.code) || Boolean(options.futureSelected?.includes(course.code));
    const lit = !['blocked', 'unknown', 'taking'].includes(current.key);
    const recommendation = section === 'planning' && planningView === 'available' ? recommendations.find((item) => item.code === course.code) : undefined;
    const impact = recommendation ? `<span class="course-recommendation">${recommendation.immediate.length ? `Al aprobar, habilita ${recommendation.immediate.length} ramo(s)` : `Aporta a ${recommendation.downstream} ramo(s) posteriores`}${recommendation.overdue ? ' · Pendiente de un semestre anterior' : ''}</span>` : '';
    const disabled = current.key === 'blocked' || current.key === 'unknown' || current.key === 'taking' || current.key === 'approved' || (section !== 'map' && current.key === 'selected');
    return `<div class="course-choice" tabindex="0" role="group" aria-label="Detalle de ${html(course.name)}" aria-describedby="gesture-help" data-hold-course="${html(course.code)}" data-state="${current.key}" data-type="${type}" data-lit="${lit}" data-newly-lit="${newlyLit.has(course.code)}"><button type="button" class="planner-course" data-course="${html(course.code)}" data-state="${current.key}" aria-describedby="gesture-help" aria-pressed="${selected}"${disabled ? ' disabled' : ''}>
      <span class="course-type"><span class="course-light" aria-hidden="true"></span>${courseTypeLabels[type]}</span>
      <strong class="course-code">${html(course.code)}</strong>${semesterLabel}<span class="course-name">${html(course.name)}</span>
      <span class="course-credits">Créditos: ${creditsOf(course.code) ?? '—'}${course.credits === null && creditsOf(course.code) !== null ? ' · simulados' : ''}</span>
      <span class="course-status"><span aria-hidden="true">${current.icon}</span>${current.label}</span>${impact}</button><svg class="course-card-strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M 0 100 L 100 0" /></svg></div>`;
  }
  function totalLabel() {
    const { total, partial } = creditTotal(state.selected, effectiveCatalog());
    return `${total} créditos${partial ? ' conocidos · total parcial' : ''}`;
  }
  function updateCard(card: HTMLElement, course: Course) {
    const template = document.createElement('template');
    template.innerHTML = courseButton(course);
    const next = template.content.firstElementChild as HTMLElement;
    for (const name of ['data-state', 'data-lit', 'data-newly-lit']) {
      const value = next.getAttribute(name)!;
      if (card.getAttribute(name) !== value) card.setAttribute(name, value);
    }
    const button = card.querySelector<HTMLButtonElement>('[data-course]')!;
    const nextButton = next.querySelector<HTMLButtonElement>('[data-course]')!;
    button.disabled = nextButton.disabled;
    button.dataset.state = nextButton.dataset.state;
    button.setAttribute('aria-pressed', nextButton.getAttribute('aria-pressed')!);
    if (button.innerHTML !== nextButton.innerHTML) button.innerHTML = nextButton.innerHTML;
  }
  function renderList(incremental = false) {
    const previousMap = document.getElementById('planner-courses');
    if (previousMap && !previousMap.closest('[hidden]')) mapScroll = previousMap.scrollLeft;
    const focusedButton = document.activeElement as HTMLElement;
    const focusedCode = focusedButton?.dataset.course ?? focusedButton?.dataset.holdCourse;
    const focusAttribute = focusedButton?.dataset.holdCourse ? 'data-hold-course' : 'data-course';
    const list = el('planner-list');
    const chosen = catalog.filter(({ code }) => state.selected.includes(code) || options.futureSelected?.includes(code));
    const available = recommendations.map(({ code }) => byCode.get(code)!);
    const selectedView = section === 'planning' && planningView === 'selection';
    const verticalCourses = selectedView ? chosen : available;
    const empty = selectedView ? 'Aún no elegiste ramos. Revisa los disponibles para agregar asignaturas a tu planificación.' : 'No hay ramos habilitados para este semestre. Revisa los requisitos en la malla y la oferta del período en Qué considera esta planificación.';
    if (incremental && previousMap) {
      // Conserva columnas, botones, foco y scroll; no reinicia la animación de la lista.
      previousMap.querySelectorAll<HTMLElement>('[data-hold-course]').forEach((card) => updateCard(card, byCode.get(card.dataset.holdCourse!)!));
      const vertical = el('planner-vertical');
      const existing = new Map(Array.from(vertical.querySelectorAll<HTMLElement>('.vertical-course')).map((row) => [row.querySelector<HTMLElement>('[data-hold-course]')!.dataset.holdCourse!, row]));
      const wanted = new Set(verticalCourses.map(({ code }) => code));
      for (const [code, row] of existing) if (!wanted.has(code)) row.remove();
      vertical.querySelector('.empty-state')?.remove();
      verticalCourses.forEach((course, index) => {
        let row = existing.get(course.code);
        if (row) updateCard(row.querySelector<HTMLElement>('[data-hold-course]')!, course);
        else {
          row = document.createElement('div');
          row.className = 'vertical-course';
          row.innerHTML = `${courseButton(course)}${selectedView ? `<button type="button" class="remove-course" data-remove="${html(course.code)}" aria-label="Quitar ${html(course.name)} de mi planificación">Quitar</button>` : ''}`;
        }
        if (vertical.children[index] !== row) vertical.insertBefore(row, vertical.children[index] ?? null);
      });
      if (!verticalCourses.length) vertical.innerHTML = `<p class="empty-state">${empty}</p>`;
      if (focusedButton?.isConnected && !dialog.open) focusedButton.focus({ preventScroll: true });
      updateMapControls();
      return;
    }
    list.innerHTML = `<div id="planner-map" class="planner-list-view" ${section !== 'map' ? 'hidden' : ''}>
      <div class="planner-scroll-controls"><button type="button" data-scroll="previous" aria-label="Semestre anterior" aria-controls="planner-courses">←</button>
      <nav class="planner-semester-picker" aria-label="Ir a un semestre">${semesters.map(({ semester }) => `<button type="button" data-semester="${semester}" aria-label="Ir al semestre ${semester}" aria-controls="planner-courses" aria-pressed="false">${String(semester).padStart(2, '0')}</button>`).join('')}</nav>
      <button type="button" data-scroll="next" aria-label="Semestre siguiente" aria-controls="planner-courses">→</button></div>
      <div class="planner-semesters" id="planner-courses" tabindex="0" role="region" aria-label="Malla completa por semestres">
      ${semesters.map(({ semester, courses }) => `<section class="planner-semester" aria-label="Semestre ${semester}"><h3>${String(semester).padStart(2, '0')} · Semestre ${semester}</h3><ul>${courses.map((course) => `<li${course.row ? ` style="grid-row:${course.row}"` : ''}>${courseButton(course)}</li>`).join('')}</ul></section>`).join('')}</div></div>
      <div id="planner-vertical" class="planner-list-view" ${section === 'map' ? 'hidden' : ''}>
      ${verticalCourses.length ? verticalCourses.map((course) => `<div class="vertical-course">${courseButton(course)}${selectedView ? `<button type="button" class="remove-course" data-remove="${html(course.code)}" aria-label="Quitar ${html(course.name)} de mi planificación">Quitar</button>` : ''}</div>`).join('') : `<p class="empty-state">${empty}</p>`}</div>`;
    const map = el('planner-courses');
    map.style.scrollBehavior = 'auto';
    if (section === 'map') map.scrollLeft = mapScroll;
    map.style.scrollBehavior = '';
    map.addEventListener('scroll', () => {
      if (section === 'map') mapScroll = map.scrollLeft;
      updateMapControls();
    }, { passive: true });
    updateMapControls();
    if (focusedCode && !dialog.open) {
      const candidates = list.querySelectorAll<HTMLElement>(`[${focusAttribute}]`);
      Array.from(candidates).find((button) => button.getAttribute(focusAttribute) === focusedCode && !button.closest('[hidden]'))?.focus({ preventScroll: true });
    }
  }
  function mapStep() {
    const blocks = el('planner-courses').querySelectorAll<HTMLElement>('.planner-semester');
    return blocks.length > 1 ? blocks[1].offsetLeft - blocks[0].offsetLeft || 228 : 228;
  }
  function updateMapControls() {
    const map = el('planner-courses');
    if (!map) return;
    const index = Math.max(0, Math.min(semesters.length - 1, Math.round(map.scrollLeft / mapStep())));
    el('planner-list').querySelectorAll<HTMLButtonElement>('[data-semester]').forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    const previous = el('planner-list').querySelector<HTMLButtonElement>('[data-scroll="previous"]');
    const next = el('planner-list').querySelector<HTMLButtonElement>('[data-scroll="next"]');
    if (previous) previous.disabled = map.scrollLeft <= 1;
    if (next) next.disabled = map.scrollLeft >= map.scrollWidth - map.clientWidth - 1;
  }
  function render(incremental = false) {
    const unknownRequirements = catalog.filter(({ code }) => prerequisites[code] == null).length;
    const mentionNotice = state.mention ? `Mención: ${mentionLabels[state.mention]}.` : 'El expediente no informa una mención.';
    el('requirements-notice').textContent = `${mentionNotice} ${unknownRequirements ? `${unknownRequirements} ramos tienen requisitos por confirmar. Un requisito desconocido no se considera cumplido.` : 'La selección usa el avance del expediente y la oferta anual simulada.'}`;
    el('student-mention').textContent = `Mención del expediente: ${state.mention ? mentionLabels[state.mention] : 'Sin informar'}.`;
    recommendations = rankCourses(planningState(), prerequisites, semesters, options.startYear, options.startTerm);
    projectedState = section === 'map' ? planningState() : simulatedRouteState(state, prerequisites, options).state;
    state.period = `Año ${options.startYear} · ${options.startTerm === 1 ? 'Primer' : 'Segundo'} semestre`;
    period.value = state.period;
    routeYear.value = String(options.startYear);
    routeTerm.value = String(options.startTerm);
    el('planning-period-summary').textContent = `${state.period} · Máximo 30 créditos`;
    const capacity = semesterCapacity(state, prerequisites, semesters, options);
    el('planning-capacity').textContent = capacity.available === 0 ? 'No hay ramos disponibles para este semestre con los requisitos actuales.' : `${capacity.available} ramos disponibles para este semestre · ${capacity.knownTotal} créditos${capacity.unknown ? ' conocidos' : ''}. ${capacity.selected} seleccionados (${capacity.selectedTotal} créditos${capacity.partial ? ' conocidos' : ''}); puedes agregar hasta ${capacity.additional} de los ${capacity.pending} restantes con créditos conocidos${capacity.partial ? ', sujeto a revisar los créditos de tu selección' : ''}. ${capacity.allFit === true ? 'Puedes tomar todos los disponibles dentro de los 30 créditos.' : capacity.allFit === false ? 'No caben todos los disponibles en un solo semestre: tendrás que distribuirlos.' : 'Faltan créditos por revisar: aún no se puede confirmar si caben todos.'} ${capacity.unknown && capacity.allFit === false ? `${capacity.unknown} ramos además requieren revisión de créditos.` : ''}`;
    el<HTMLButtonElement>('suggest-courses').disabled = !recommendations.some(({ code }) => !state.selected.includes(code) && creditsOf(code) !== null && selectionFits([...state.selected, code], effectiveCatalog(), options.maxCredits));
    const progressValues = Object.values(state.progress);
    const approved = progressValues.filter((value) => value === 'approved').length;
    const taking = progressValues.filter((value) => value === 'taking').length;
    const failed = progressValues.filter((value) => value === 'failed').length;
    el('progress-summary').textContent = `${approved} de ${catalog.length} aprobados`;
    el('mention-summary').textContent = state.mention ? mentionLabels[state.mention] : 'Mención sin elegir';
    el('approved-count').textContent = String(approved);
    el('taking-count').textContent = String(taking);
    el('failed-count').textContent = String(failed);
    el('pending-count').textContent = String(catalog.length - approved - taking - failed);
    el('selection-count').textContent = `${state.selected.length} ramos`;
    if (options.futureSelected?.length) el('selection-count').textContent += ` + ${options.futureSelected.length} en ruta futura`;
    el('selection-credits').textContent = totalLabel();
    if (options.futureSelected?.length) el('selection-credits').textContent = `Primer período: ${totalLabel()}`;
    el('review-total').textContent = `Primer período: ${state.selected.length} ramos · ${totalLabel()}.${options.futureSelected?.length ? ` Además elegiste ${options.futureSelected.length} ramos futuros: consulta su distribución por semestre en Mi ruta.` : ''}`;
    const isMap = section === 'map';
    const isSelection = !isMap && planningView === 'selection';
    const isRoute = !isMap && planningView === 'route';
    el('map-summary').hidden = !isMap;
    el('planning-controls').hidden = isMap;
    el('stage-title').textContent = isMap ? 'Mi malla' : isRoute ? 'Mi ruta sugerida' : isSelection ? 'Mi selección' : 'Ramos disponibles';
    el('stage-title').hidden = isMap;
    el('stage-description').textContent = isRoute ? 'Una proyección por años, suponiendo que apruebas al finalizar cada semestre. Tu expediente no cambia.' : isSelection ? 'Revisa el primer período y tus ramos futuros. Mi ruta distribuye cada uno según sus requisitos y oferta.' : '';
    el('stage-description').hidden = isMap || (!isRoute && !isSelection);
    document.querySelectorAll<HTMLButtonElement>('[data-section]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.section === section)));
    document.querySelectorAll<HTMLButtonElement>('[data-planning-view]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.planningView === planningView)));
    el('review-actions').hidden = !isSelection;
    el('planner-list').hidden = isRoute;
    el('planner-route').hidden = !isRoute;
    el('suggest-courses').hidden = planningView !== 'available';
    const showBar = !isMap && !isSelection && state.selected.length + (options.futureSelected?.length ?? 0) > 0;
    el('selection-bar').hidden = !showBar;
    el('planner').classList.toggle('has-selection-bar', showBar);
    el<HTMLButtonElement>('save-plan').disabled = state.selected.length + (options.futureSelected?.length ?? 0) === 0;
    if (state.savedPlan) {
      const changed = JSON.stringify(state.savedPlan.selected) !== JSON.stringify(state.selected) || JSON.stringify(state.savedPlan.futureSelected ?? []) !== JSON.stringify(options.futureSelected ?? []) || JSON.stringify(state.savedPlan.assumedPassed ?? []) !== JSON.stringify(options.assumedPassed ?? []) || state.savedPlan.period !== state.period;
      el('saved-plan-status').textContent = `Última planificación guardada: ${new Date(state.savedPlan.savedAt).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}.${changed ? ' Hay cambios en el borrador: vuelve a guardar cuando termines.' : ' Tu borrador coincide con la selección guardada.'}`;
    } else el('saved-plan-status').textContent = 'Todavía no guardaste una planificación final. Tu borrador se conserva automáticamente si el navegador lo permite.';
    renderList(incremental);
    newlyLit.clear();
    if (isRoute) renderRoute();
  }
  function renderRoute() {
    const route = projectRoute(state, prerequisites, semesters, options);
    const years = [...new Set(route.periods.map(({ year }) => year))];
    const content = years.map((year, index) => `<details class="planner-disclosure" ${index === 0 ? 'open' : ''}><summary>Año ${year}</summary><div class="disclosure-content">${route.periods.filter((item) => item.year === year).map((item) => `<section class="route-period"><h3>${item.term === 1 ? 'Primer' : 'Segundo'} semestre · ${item.credits} créditos</h3>${item.codes.length ? `<ul>${item.codes.map((code) => `<li>${html(describeCode(code))}</li>`).join('')}</ul>` : '<p class="planner-note">Sin ramos proyectados: espera de oferta o selección pendiente.</p>'}</section>`).join('')}</div></details>`).join('');
    const manual = route.remaining.map((code) => {
      const course = byCode.get(code)!;
      const reason = creditsOf(code) === null ? 'Créditos por confirmar: revisión manual' : state.progress[code] === 'taking' ? 'Cursando: espera aprobación del expediente' : course.credits !== null && course.credits > options.maxCredits ? 'Supera la carga máxima del semestre' : 'Requisitos pendientes o sin confirmar';
      return `<li>${html(describeCode(code))} · ${reason} <button type="button" class="remove-course" data-detail="${html(code)}" aria-label="Revisar ${html(course.name)}" aria-haspopup="dialog">Revisar</button></li>`;
    }).join('');
    el('planner-route').innerHTML = `<p class="planner-note">${state.selected.length ? 'El primer período parte de tu selección; los siguientes son sugeridos.' : 'Selecciona ramos para el primer período. Los siguientes muestran una continuación posible.'} La oferta se repite cada año; seleccionar no desbloquea ramos reales.</p>${content}${route.complete ? '<p class="planner-note">La simulación completa los ramos de tu mención. Es una estimación condicionada a aprobar cada período.</p>' : `<details class="route-pending"><summary>${route.remaining.length} ramos pendientes de resolver · Proyección parcial</summary><ul>${manual}</ul></details><p class="planner-note">La fecha de término queda sin estimar hasta resolver estos ramos; no se asignan créditos ficticios.</p>`}`;
  }
  function changeSection(next: Section) {
    section = next;
    if (next === 'planning') planningView = 'available';
    render();
  }
  function changePlanningView(next: PlanningView) {
    planningView = next;
    render();
  }
  function describeCode(code: string) {
    return `${code} · ${byCode.get(code)?.name ?? 'Asignatura no confirmada'}`;
  }
  function requirementItem(code: string) {
    const approved = state.progress[code] === 'approved';
    return `<li>${approved ? '✓ Aprobado' : options.assumedPassed?.includes(code) ? '✓ Pasado en la simulación' : '○ Pendiente de aprobar'}: ${html(describeCode(code))}</li>`;
  }
  function renderDetail() {
    if (!activeCourse) return;
    const course = byCode.get(activeCourse)!;
    el('detail-code').textContent = course.code;
    el('detail-title').textContent = course.name;
    el('detail-credits').textContent = `Créditos: ${creditsOf(course.code) ?? 'por confirmar'}${course.credits === null && creditsOf(course.code) !== null ? ' · revisados para la simulación' : ''}`;
    el('manual-credits').hidden = course.credits !== null;
    el<HTMLInputElement>('manual-credit-value').value = options.creditOverrides?.[course.code]?.toString() ?? '';
    const labels = { pending: 'Pendiente', taking: 'Cursando', approved: 'Aprobado', failed: 'Reprobado' };
    el('course-progress').textContent = `Avance del expediente: ${labels[state.progress[course.code] ?? 'pending']} · Solo lectura`;
    const impact = recommendations.find((item) => item.code === course.code);
    el('detail-impact').textContent = impact ? `Si apruebas este ramo, ${impact.immediate.length ? `quedarían habilitados: ${impact.immediate.map(describeCode).join('; ')}.` : 'todavía pueden faltar otros requisitos para sus dependientes.'} Aporta a ${impact.downstream} ramos posteriores y a una cadena de ${impact.chain} pasos. ${impact.overdue ? 'Es un pendiente de un semestre anterior.' : ''}` : '';
    const rule = prerequisites[course.code];
    const requirements = el('detail-requirements');
    if (rule == null) requirements.textContent = 'Los requisitos de este ramo aún no están confirmados. No se puede determinar si está habilitado.';
    else {
      const membership = rule.mention ? `<p>Este ramo pertenece a la mención ${html(mentionLabels[rule.mention])}.${!state.mention ? ' El expediente no informa una mención.' : rule.mention !== state.mention ? ' Tu mención registrada es diferente.' : ''}</p>` : '';
      const mentionRequirements = rule.byMention ? state.mention ? `<p>Debes aprobar los ramos de tu mención (${html(mentionLabels[state.mention])}):</p><ul>${rule.byMention[state.mention].map(requirementItem).join('')}</ul>` : '<p>El expediente debe informar una mención para evaluar estos requisitos.</p>' : '';
      const commonRequirements = `${rule.allOf.length ? `<p>Debes aprobar todos estos ramos:</p><ul>${rule.allOf.map(requirementItem).join('')}</ul>` : ''}${rule.anyOf?.length ? `<p>Debes aprobar al menos uno de estos ramos:</p><ul>${rule.anyOf.map(requirementItem).join('')}</ul>` : ''}`;
      requirements.innerHTML = `${membership}${commonRequirements}${mentionRequirements}${!rule.allOf.length && !rule.anyOf?.length && !rule.byMention ? '<p>Este ramo no tiene prerrequisitos.</p>' : ''}`;
    }
    const dependents = unlockedBy(course.code, prerequisites).filter((code) => !prerequisites[code]?.mention || prerequisites[code]?.mention === state.mention);
    el('detail-unlocks').innerHTML = dependents.length ? `<ul>${dependents.map((code) => `<li>${html(describeCode(code))} · ${eligibility(code, projectedState.progress, prerequisites, state.mention) === 'available' ? 'Habilitado en la simulación' : 'Faltan otros requisitos'}</li>`).join('')}</ul>` : '<p>No hay relaciones de desbloqueo registradas para este ramo.</p>';
    const button = el<HTMLButtonElement>('detail-select');
    const selected = section === 'map' ? Boolean(options.assumedPassed?.includes(course.code)) : state.selected.includes(course.code) || Boolean(options.futureSelected?.includes(course.code));
    button.textContent = section === 'map' ? selected ? 'Volver a pendiente en la simulación' : 'Marcar como pasado en la simulación' : selected ? 'Quitar de este semestre' : 'Tomar este semestre';
    button.disabled = !selected && (section === 'map' ? !canSelect(course.code, planningState(), prerequisites) : !canTake(course.code, planningState(), prerequisites, semesters, options.startTerm));
    const progress = state.progress[course.code] ?? 'pending';
    const availability = eligibility(course.code, planningState().progress, prerequisites, state.mention);
    const needsMention = rule && (rule.mention || rule.byMention) && !state.mention;
    const otherMention = rule?.mention && state.mention && rule.mention !== state.mention;
    el('detail-explanation').textContent = progress === 'approved' ? 'Este ramo ya está aprobado y no se agrega a la selección futura.' : progress === 'taking' ? 'Este ramo está cursando. No cuenta como aprobado ni se agrega de nuevo a la planificación.' : needsMention ? 'El expediente no informa una mención: no se puede evaluar este ramo.' : otherMention ? 'No puedes agregarlo: este ramo pertenece a la otra mención.' : availability === 'blocked' ? 'No puedes agregarlo: faltan prerrequisitos por aprobar.' : availability === 'unknown' ? 'La selección estará disponible cuando confirmemos sus requisitos.' : !offeredIn(course.code, semesters, options.startTerm) ? 'Este ramo se ofrece en el otro semestre del año. Podrás planificarlo cuando corresponda.' : !selectionFits([...state.selected, course.code], effectiveCatalog(), options.maxCredits) ? 'Agregar este ramo excedería los 30 créditos del período.' : creditsOf(course.code) === null ? 'Cumples los requisitos, pero sus créditos requieren revisión manual. No se proyecta su aprobación automáticamente.' : 'Cumples los requisitos y la oferta simulada del semestre. Seleccionar no equivale a aprobar ni inscribir.';
    if (section === 'map') el('detail-explanation').textContent = 'Tachado significa pasado hipotéticamente: desbloquea sus dependientes y no suma créditos de planificación. Tu expediente no cambia.';
    else if (options.assumedPassed?.includes(course.code)) el('detail-explanation').textContent = 'Ya lo consideraste pasado en Mi malla. No se incluye entre los ramos que tomarás.';
  }
  function openDetail(code: string, trigger: HTMLElement) {
    if (!byCode.has(code) || dialog.open || closing) return;
    activeCourse = code;
    returnFocus = trigger;
    el('detail-feedback').textContent = '';
    renderDetail();
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.removeAttribute('data-closing');
    dialog.showModal();
    detailAnimation = dialog.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: reducedMotion.matches ? 0 : 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
  }
  async function closeDetail() {
    if (!dialog.open || closing) return;
    closing = true;
    const style = getComputedStyle(dialog);
    const from = { transform: style.transform, opacity: style.opacity };
    detailAnimation?.cancel();
    dialog.setAttribute('data-closing', 'true');
    detailAnimation = dialog.animate([from, { transform: 'translateY(100%)', opacity: 0 }], { duration: reducedMotion.matches ? 0 : 240, easing: 'ease-in', fill: 'both' });
    await detailAnimation.finished.catch(() => {});
    dialog.close();
    detailAnimation.cancel();
    dialog.removeAttribute('data-closing');
    document.body.style.overflow = savedOverflow;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    else {
      const replacement = Array.from(document.querySelectorAll<HTMLElement>('[data-hold-course]')).find((card) => card.dataset.holdCourse === activeCourse && !card.closest('[hidden]'));
      (replacement ?? document.querySelector<HTMLButtonElement>(`[data-section="${section}"]`)!).focus({ preventScroll: true });
    }
    closing = false;
  }
  document.querySelectorAll<HTMLButtonElement>('[data-section]').forEach((button) => button.addEventListener('click', () => changeSection(button.dataset.section as Section)));
  document.querySelectorAll<HTMLButtonElement>('[data-planning-view]').forEach((button) => button.addEventListener('click', () => changePlanningView(button.dataset.planningView as PlanningView)));
  el('see-selection').addEventListener('click', () => {
    changePlanningView('selection');
    el('stage-title').focus({ preventScroll: true });
    el('planner-stage').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  });
  function changePeriod() {
    const year = Number(routeYear.value);
    if (!Number.isInteger(year) || year < 1 || year > 30) { routeYear.value = String(options.startYear); notify('El año de carrera debe ser un entero entre 1 y 30.'); return; }
    options = { ...options, startYear: year, startTerm: routeTerm.value === '2' ? 2 : 1 };
    const removed = state.selected.filter((code) => !canTake(code, planningState(), prerequisites, semesters, options.startTerm));
    state.selected = state.selected.filter((code) => canTake(code, planningState(), prerequisites, semesters, options.startTerm));
    const future = simulatedRouteState(state, prerequisites, options);
    options.futureSelected = future.valid;
    removed.push(...future.removed);
    render(); persist();
    notify(removed.length ? `Se retiraron ${removed.join(', ')} del borrador por la oferta del semestre. La planificación guardada se conserva.` : 'Período actualizado. Recomendaciones recalculadas.');
  }
  routeYear.addEventListener('change', changePeriod);
  routeTerm.addEventListener('change', changePeriod);
  el('suggest-courses').addEventListener('click', () => {
    const previousCredits = creditTotal(state.selected, effectiveCatalog()).total;
    const added: string[] = [];
    for (const { code } of recommendations) {
      if (!state.selected.includes(code) && !options.futureSelected?.includes(code) && creditsOf(code) !== null && selectionFits([...state.selected, code], effectiveCatalog(), options.maxCredits)) { state.selected.push(code); added.push(code); }
    }
    notify(added.length ? `Sugeridos agregados: ${added.join(', ')}. Revisa Mi selección y Mi ruta antes de guardar.` : 'No caben más ramos con créditos conocidos en este semestre.');
    persist(); render(true);
    if (previousCredits < options.maxCredits && creditTotal(state.selected, effectiveCatalog()).total === options.maxCredits) showCreditAlert('Completaste los 30 créditos del semestre con los ramos sugeridos.', 'Semestre completo');
  });
  el('planner-list').addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.dataset.detail) openDetail(button.dataset.detail, button);
    if (button.dataset.remove) {
      const code = button.dataset.remove;
      state.selected = state.selected.filter((selected) => selected !== code);
      options.futureSelected = (options.futureSelected ?? []).filter((selected) => selected !== code);
      const removed = simulatedRouteState(state, prerequisites, options).removed;
      options.futureSelected = (options.futureSelected ?? []).filter((selected) => !removed.includes(selected));
      notify(`Se quitó ${code} de tu planificación.${removed.length ? ` Se retiraron también ${removed.join(', ')} de la ruta futura porque perdieron requisitos.` : ''}`);
      persist(); render(true); el('stage-title').focus({ preventScroll: true });
    }
    if (button.dataset.semester) el('planner-courses').scrollTo({ left: (Number(button.dataset.semester) - 1) * mapStep(), behavior: scrollBehavior() });
    if (button.dataset.scroll) el('planner-courses').scrollBy({ left: (button.dataset.scroll === 'previous' ? -1 : 1) * mapStep(), behavior: scrollBehavior() });
  });
  el('planner-route').addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-detail]');
    if (button?.dataset.detail) openDetail(button.dataset.detail, button);
  });
  function toggleSelection(code: string) {
    if (!byCode.has(code)) return;
    if (section === 'map') {
      const previous = new Set(catalog.filter(({ code }) => canSelect(code, planningState(), prerequisites)).map(({ code }) => code));
      const wasPassed = options.assumedPassed?.includes(code);
      const result = toggleAssumedPassed(code, state, prerequisites, options);
      if (!result.updated) return;
      const invalidSelection = state.selected.filter((code) => !canTake(code, planningState(), prerequisites, semesters, options.startTerm));
      state.selected = state.selected.filter((code) => !invalidSelection.includes(code));
      const future = simulatedRouteState(state, prerequisites, options);
      options.futureSelected = future.valid;
      newlyLit = new Set(catalog.filter(({ code }) => canSelect(code, planningState(), prerequisites) && !previous.has(code)).map(({ code }) => code));
      const removed = [...result.removed, ...invalidSelection, ...future.removed];
      notify(`${wasPassed ? 'Ramo vuelto a pendiente en la simulación.' : 'Ramo considerado pasado en la simulación.'}${removed.length ? ` Se retiraron dependientes sin requisitos: ${removed.join(', ')}.` : ''} Tu expediente no cambia.`, removed.length === 0);
      persist(); render(true); renderDetail();
      return;
    }
    const previousUnlocks = new Set(previewUnlocks(state, prerequisites, catalog, options));
    const previousCredits = creditTotal(state.selected, effectiveCatalog()).total;
    const baseline = planningState();
    const result = toggleCourse(code, baseline, prerequisites, semesters, options);
    state.selected = baseline.selected;
    if (result === 'unavailable') { notify('Este ramo no cumple los requisitos o no se ofrece en el semestre elegido. Mantén presionada la tarjeta para consultar el detalle.'); return; }
    if (result === 'capacity') {
      const message = `No se agregó ${code}: superaría los 30 créditos por semestre. Tu primer período tiene ${previousCredits} créditos conocidos. Quita otro ramo antes de agregar este.`;
      notify(message);
      if (section === 'planning') showCreditAlert(message, 'Límite de créditos');
      return;
    }
    const chain = simulatedRouteState(state, prerequisites, options);
    options.futureSelected = chain.valid;
    const unlocked = previewUnlocks(state, prerequisites, catalog, options);
    newlyLit = new Set(unlocked.filter((item) => !previousUnlocks.has(item)));
    notify(`${result === 'added' ? 'Ramo agregado para cursar.' : 'Ramo quitado de la planificación.'}${chain.removed.length ? ` Se retiraron ${chain.removed.join(', ')} de la ruta futura porque perdieron requisitos.` : ''}${creditsOf(code) === null ? ' Créditos por confirmar: requiere revisión manual.' : ''} Tu expediente no cambia.`, true);
    persist(); render(true); renderDetail();
    if (section === 'planning' && result === 'added' && previousCredits < options.maxCredits && creditTotal(state.selected, effectiveCatalog()).total === options.maxCredits) {
      showCreditAlert('Completaste los 30 créditos del primer período. Para agregar otro ramo a ese semestre debes quitar uno de tu selección.', 'Semestre completo');
    }
  }
  bindCourseSelection(el('planner-list'), toggleSelection, openDetail);
  el('detail-select').addEventListener('click', () => { if (activeCourse) toggleSelection(activeCourse); });
  el('apply-manual-credits').addEventListener('click', () => {
    if (!activeCourse || byCode.get(activeCourse)!.credits !== null) return;
    const input = el<HTMLInputElement>('manual-credit-value');
    const value = Number(input.value);
    if (input.value.trim() && (!Number.isInteger(value) || value < 1 || value > 30)) { notify('Ingresa créditos enteros entre 1 y 30, o deja el campo vacío para mantenerlos pendientes.'); return; }
    const overrides = { ...options.creditOverrides };
    if (input.value.trim()) overrides[activeCourse] = value;
    else delete overrides[activeCourse];
    const updated = { ...options, creditOverrides: overrides };
    if (!selectionFits(state.selected, routeCatalog(catalog, updated), options.maxCredits)) { notify('Estos créditos superarían el máximo de 30. Quita un ramo de la selección antes de aplicarlos.'); return; }
    options = updated;
    notify('Créditos de simulación actualizados. La ruta se recalcula; el catálogo no cambia.');
    persist(); render(true); renderDetail();
  });
  el('close-details').addEventListener('click', () => void closeDetail());
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); void closeDetail(); });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right) void closeDetail();
  });
  el('save-plan').addEventListener('click', () => {
    const removed = state.selected.filter((code) => !canTake(code, planningState(), prerequisites, semesters, options.startTerm));
    state.selected = state.selected.filter((code) => canTake(code, planningState(), prerequisites, semesters, options.startTerm));
    const future = simulatedRouteState(state, prerequisites, options);
    options.futureSelected = future.valid;
    removed.push(...future.removed);
    if (!selectionFits(state.selected, effectiveCatalog(), options.maxCredits)) { notify('La selección excede los 30 créditos. Revísala antes de guardar.'); return; }
    if (removed.length || state.selected.length + (options.futureSelected?.length ?? 0) === 0) {
      notify(removed.length ? `Se retiraron ${removed.join(', ')}. Revisa nuevamente antes de guardar.` : 'Agrega al menos un ramo habilitado antes de guardar.');
      persist(); render(); return;
    }
    const previousSaved = state.savedPlan;
    state.savedPlan = { period: state.period, selected: [...state.selected], futureSelected: [...(options.futureSelected ?? [])], assumedPassed: [...(options.assumedPassed ?? [])], savedAt: new Date().toISOString() };
    if (persist()) notify(`Planificación y ruta futura guardadas en este navegador.${creditTotal([...state.selected, ...(options.futureSelected ?? [])], effectiveCatalog()).partial ? ' Es un borrador parcial: revisa los créditos pendientes antes de tomar estos ramos.' : ''} Esto no inscribe ramos en la universidad.`);
    else state.savedPlan = previousSaved;
    render();
  });
  window.addEventListener('resize', updateMapControls);
  try {
    await withLoading(async () => {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 3500));
      const student = await loadStudentRecord();
      let restored;
      try { restored = loadRouteDraft(window.localStorage, student, catalog, prerequisites); }
      catch { restored = { state: { ...emptyState(), progress: student.progress, mention: student.mention }, options: defaultRouteOptions(student), warning: 'El navegador no permite almacenamiento local. Puedes planificar durante esta sesión.' }; }
      state = restored.state;
      options = restored.options;
      const removed = state.selected.filter((code) => !canTake(code, planningState(), prerequisites, semesters, options.startTerm));
      state.selected = state.selected.filter((code) => canTake(code, planningState(), prerequisites, semesters, options.startTerm));
      if (removed.length) notify(`Se retiraron del borrador ${removed.join(', ')} por la oferta del semestre.`);
      if (!selectionFits(state.selected, effectiveCatalog(), options.maxCredits)) {
        state.selected = []; notify('El borrador anterior excede 30 créditos. Vuelve a seleccionar; tu planificación guardada se conserva.');
      }
      const future = simulatedRouteState(state, prerequisites, options);
      options.futureSelected = future.valid;
      if (future.removed.length) notify(`Se retiraron ${future.removed.join(', ')} de la simulación porque perdieron requisitos.`);
      period.value = state.period;
      if (restored.warning) notify(restored.warning);
      render();
    }, 'Cargando cursos y mi avance…');
  } catch {
    render();
    notify('No se pudo restaurar tu avance. Puedes comenzar un nuevo borrador en esta sesión.');
  } finally {
    el('planner').hidden = false;
    requestAnimationFrame(updateMapControls);
    tutorial.showFirstVisit();
  }
}
