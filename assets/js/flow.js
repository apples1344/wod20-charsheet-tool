/**
 * flow.js: keeps the page simple. Folding sections on phones, the one-line "next step" while a
 * character is being made, and the Settings and Backup windows.
 */
import { versionsOf, keepVersion } from './history.js';
import { revealInTabs } from './tidy.js';

const FOLD_KEY = 'wod_sheet_folded_v1';
const GUIDED_KEY = 'wod_sheet_guided_v1';
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* this visit only */ } };
const byId = (id) => document.getElementById(id);
let api = null;

/* ---------- folding sections (phones) ---------- */

const folded = new Set(get(FOLD_KEY, []));

function bindFolds(root) {
  const kids = [...root.children];
  kids.forEach((head, i) => {
    const page = head.matches('.wod-header');
    if (page || !head.matches('.section-title') || i === 0) return; // the big sections are tabs
    const title = (head.querySelector('h2') || head).firstChild.textContent.trim();
    const parts = [];
    for (const k of kids.slice(i + 1)) {
      if (k.matches('.wod-header') || (!page && (k.matches('.section-title') || k.querySelector('.pool-box')))) break;
      parts.push(k);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fold-btn no-print';
    b.dataset.fold = title;
    head.classList.add('fold-head');
    head.append(b);
    parts.forEach(p => { p.dataset.foldOf = `${p.dataset.foldOf || ''}|${title}`; });
  });
}

function drawFolds() {
  document.querySelectorAll('.fold-btn').forEach(b => {
    const shut = folded.has(b.dataset.fold);
    b.setAttribute('aria-expanded', String(!shut));
    b.setAttribute('aria-label', `${shut ? 'Open' : 'Close'} ${b.dataset.fold}`);
  });
  document.querySelectorAll('[data-fold-of]').forEach(p => {
    p.classList.toggle('folded-away', p.dataset.foldOf.split('|').some(t => t && folded.has(t)));
  });
}

/** Opens whatever section `el` is folded into. */
export function unfold(el) {
  revealInTabs(el);
  const part = el?.closest?.('[data-fold-of]');
  const own = el?.closest?.('.fold-head')?.querySelector('.fold-btn')?.dataset.fold;
  const names = [...(part ? part.dataset.foldOf.split('|') : []), own].filter(n => n && folded.has(n));
  if (!names.length) return;
  names.forEach(n => folded.delete(n));
  set(FOLD_KEY, [...folded]);
  drawFolds();
  api.relayout();
}

/* ---------- the next step while making a character ---------- */

const guided = () => get(GUIDED_KEY, []);
export function startGuiding(id) { if (id) set(GUIDED_KEY, [...new Set([...guided(), id])].slice(-50)); }
export const stopGuiding = (id) => set(GUIDED_KEY, guided().filter(x => x !== id));

/** True while the next-step line is still walking this character through creation. */
export const guiding = () => Boolean(api) && guided().includes(api.slot());
export const creating = () => Boolean(api) && guided().includes(api.slot()) && Boolean(api.next());

let step = null;
export function drawNextStep() {
  const bar = byId('nextStep');
  if (!bar || !api) return;
  step = !api.playing() && !api.fresh() && guided().includes(api.slot())
    ? api.next() || { target: 'play', parts: [], lead: 'Your character is ready.', tail: 'You can still change anything with Edit.', text: 'Your character is ready.' } : null;
  const show = Boolean(step) && !api.stepping();
  bar.hidden = !show;
  document.body.classList.toggle('has-next-step', show);
  if (show) byId('nextStepGo').textContent = step.target === 'play' ? 'Play' : ({ identity: 'Choose', blood: 'Roll', freebies: 'Spend' }[step.target] || 'Show me');
  const text = byId('nextStepText');
  if (!show || text.dataset.said === step.text) return;
  text.dataset.said = step.text;
  const span = (cls, t) => Object.assign(document.createElement('span'), { className: cls, textContent: t });
  text.parentElement.classList.toggle('has-parts', step.parts.length > 0);
  if (!step.parts.length) { text.replaceChildren(step.lead || step.text, ' ', span('next-tail', step.tail || '')); return; }
  text.replaceChildren(span('next-lead', step.lead), ' ', ...step.parts.flatMap(p => { const chip = span(`next-part is-${p.state}`, p.name); chip.append(span('next-note', `: ${p.note}`)); return [chip, ' ']; }), span('next-tail', step.tail));
}

/* ---------- windows ---------- */

function drawVersions() {
  const host = byId('versionList');
  const list = versionsOf(api.slot());
  if (!list.length) { host.replaceChildren(Object.assign(document.createElement('p'), { className: 'helper-note', textContent: 'None yet.' })); return; }
  host.replaceChildren(...list.map(v => {
    const row = document.createElement('div');
    const when = document.createElement('span');
    when.textContent = new Date(v.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + (v.label ? ` (${v.label})` : '');
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'btn btn-sm';
    go.textContent = 'Go back to this';
    go.addEventListener('click', () => {
      if (!keepVersion(api.slot(), api.capture(), 'before going back')) { api.toast('Browser storage is full, so nothing was changed.'); return; }
      byId('filesDialog').close();
      api.restore(v.state);
      api.toast('Earlier version restored. The one you had is in the list too.');
    });
    row.append(when, go);
    return row;
  }));
}

export function initFlow(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(bindFolds);
  drawFolds();
  byId('sheetForm').addEventListener('click', (e) => {
    const b = e.target.closest('.fold-btn');
    if (!b) return;
    e.stopPropagation();
    if (folded.has(b.dataset.fold)) folded.delete(b.dataset.fold); else folded.add(b.dataset.fold);
    set(FOLD_KEY, [...folded]);
    drawFolds();
    api.relayout();
  });

  byId('nextStepGo').addEventListener('click', () => { if (step) api.showStep(step); });
  byId('nextStepClose').addEventListener('click', () => { stopGuiding(api.slot()); drawNextStep(); });

  const open = (btn, dlg, before) => byId(btn).addEventListener('click', () => { before?.(); byId(dlg).showModal(); });
  open('settingsBtn', 'settingsDialog');
  open('filesBtn', 'filesDialog', drawVersions);
  ['settingsDialog', 'filesDialog'].forEach(id => byId(id).addEventListener('click', (e) => {
    if (e.target === byId(id) || e.target.closest('[data-close-dialog], #resetSheetBtn, #hardResetBtn, #loadJsonBtn')) byId(id).close();
  }, true));
  byId('backupAllBtn').addEventListener('click', () => byId('exportRosterBtn').click());
  byId('keepVersionBtn').addEventListener('click', () => {
    api.toast(keepVersion(api.slot(), api.capture(), 'kept by you') ? 'Copy kept.' : 'Browser storage is full. Nothing was kept.');
    drawVersions();
  });
}
