/**
 * steps.js: guided creation. The real sheet, one part at a time, with a bar that says what is left.
 * It has no copy of the character: hiding the other parts is all it does, so leaving it loses nothing.
 */
import { computeCreation, nextStep } from './creation.js';
import { freebieOffers } from './buy.js';

const WHOLE_KEY = 'wod_sheet_whole_v1'; // '1': the player prefers the whole sheet while creating
const get = () => { try { return localStorage.getItem(WHOLE_KEY) === '1'; } catch (e) { return false; } };
const set = (on) => { try { localStorage.setItem(WHOLE_KEY, on ? '1' : '0'); } catch (e) { /* this visit only */ } };
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const button = (textContent, onclick, cls = '') => el('button', { type: 'button', className: `btn ${cls}`.trim(), textContent, onclick });

/* ---------- what is done and what is left (no DOM) ---------- */

/** [{ key, label, done, need, optional }] in the order of the books. `affordable`: whether any Freebie Points can still buy something. */
export function guidedSteps(c, { affordable = true, name = '' } = {}) {
  if (!c) return [];
  const more = (n, what) => `${n} more ${n === 1 ? what : `${what}s`}`;
  const block = (b, tip) => (!b.started ? `Put ${b.priorities[0]} dots in your best group, ${b.priorities[1]} in the second and ${b.priorities[2]} in the third. ${tip}`
    : (b.left ? b.groups.map(g => `${g.name}: ${g.over ? `${g.over} too many` : (g.left ? `${g.left} more` : 'done')}`).join(', ') : 'All placed.'));
  const beyond = Boolean(c.xp?.beyond);
  const open = c.traits.filter(t => t.left > 0);
  const powers = c.traits.some(t => !['Backgrounds', 'Virtues', 'True Faith'].includes(t.label) && t.limit > 0);
  const f = c.freebies;
  return [
    { key: 'who', label: 'Who', done: !c.identity.length, need: c.identity.length ? `Choose your ${c.identity.join(', ').replace(/^Type/, 'type')}.` : (name ? 'Add anything else you know. All of it can wait.' : 'Done. A name can wait.') },
    { key: 'attributes', label: 'Attributes', done: c.attributes.started && !c.attributes.left, need: block(c.attributes, 'The first dot in each is free.') },
    { key: 'abilities', label: 'Abilities', done: c.abilities.started && !c.abilities.left, need: block(c.abilities, 'None above 3 for now.') },
    { key: 'powers', label: powers ? 'Powers' : 'Backgrounds', done: !open.length, need: open.length ? open.map(t => `${t.label}: ${more(t.left, 'dot')}`).join(', ') + '.' : 'All placed.' },
    ...(c.splat === 'vampire' ? [{ key: 'blood', label: 'Blood', done: !c.noBlood, need: c.noBlood ? 'One ten-sided die says how much Blood you start with.' : 'Rolled.' }] : []),
    { key: 'freebies', label: 'Freebies', done: beyond || f.used >= f.budget || !affordable, need: beyond ? 'All spent, and some XP too.' : (f.left > 0 ? `${f.left} ${f.left === 1 ? 'point' : 'points'} left to spend on anything you like.` : (f.left < 0 ? `${-f.left} more than you have.` : 'All spent.')) }
  ];
}

/* ---------- the page ---------- */

let api = null;
let cur = 'who';
let shownFor = '';
const OF = { 'human-type': 'who', 'merits-flaws-row': 'freebies', 'mage-focus': 'who' };

/** Notes which step every block of the sheet belongs to. */
function tag(root) {
  let part = 'who';
  let pools = false;
  for (const k of root.children) {
    const own = Object.keys(OF).find(c => k.classList.contains(c));
    if (k.matches('.section-title')) part = { Attributes: 'attributes', Abilities: 'abilities', Advantages: 'powers' }[k.firstChild.textContent.trim()] || 'none';
    else if (k.matches('.wod-header') && k !== root.children[0]) part = 'none';
    if (part === 'powers' && k.querySelector('.pool-box')) pools = true;
    k.dataset.step = own || (k.matches('.wod-header') ? 'none' : (pools && part === 'powers' ? 'none' : part));
  }
}

export const inSteps = () => document.body.classList.contains('mode-steps');
const list = () => {
  const st = api.capture(), c = computeCreation(st);
  const ready = c && c.freebies.left > 0 && !c.xp?.beyond && !nextStepBefore(c);
  return { st, c, steps: guidedSteps(c, { affordable: ready ? freebieOffers(st, api.traits()).offers.length > 0 : true, name: st.inputs[`${st.splat}_char_name`]?.trim() }) };
};
const nextStepBefore = (c) => { const n = nextStep(c); return Boolean(n) && n.target !== 'freebies'; };

function review({ st, steps, c }) {
  const name = st.inputs[`${st.splat}_char_name`]?.trim();
  const rows = steps.map(s => el('li', { className: s.done ? 'is-done' : 'is-open' }, el('span', {}, el('b', { textContent: s.label }), s.done ? null : el('small', { textContent: s.need })), s.done ? null : button('Fix', () => goTo(s.key), 'btn-sm')));
  const pools = c.pools.filter(p => p.value > 0).map(p => `${p.label} ${p.value}`).join(', ');
  const left = steps.filter(s => !s.done).length;
  return [
    el('h2', { textContent: name || 'Unnamed character' }),
    el('p', { textContent: left ? `${left} ${left === 1 ? 'thing is' : 'things are'} not finished. You can play anyway and come back.` : 'Everything is in place.' }),
    el('ul', { className: 'step-review' }, ...rows),
    pools ? el('p', { className: 'helper-note', textContent: `Starts with ${pools}.` }) : null,
    el('div', { className: 'card-foot' }, button('Play at the table', () => api.play(), left ? '' : 'btn-accent'), button('Download a copy', () => api.download()))
  ].filter(Boolean);
}

function panel(data) {
  if (cur === 'who') return api.hasList() ? [el('p', { textContent: data.steps[0].done ? 'Change your choices here, or type below.' : 'These choices decide where your character starts.' }), button(data.steps[0].done ? 'Choose again' : 'Choose', () => api.identity(), data.steps[0].done ? '' : 'btn-accent')] : [];
  if (cur === 'blood') return [el('p', { textContent: data.c.noBlood ? 'This is the one die you roll while making a vampire. Roll it here, or use your own.' : 'You have your starting Blood.' }), button(data.c.noBlood ? 'Roll for Blood' : 'Roll again', () => api.blood(), data.c.noBlood ? 'btn-accent' : '')];
  if (cur === 'freebies') return [el('p', { textContent: 'Every dot you can still buy, with its price. Merits cost points and Flaws give some back: write them below.' }), button(data.steps.find(s => s.key === 'freebies').done ? 'See the list' : 'Spend points', () => api.freebies(), data.steps.find(s => s.key === 'freebies').done ? '' : 'btn-accent')];
  if (cur === 'review') return review(data);
  return [];
}

export function drawSteps() {
  if (!api) return;
  const on = api.guiding() && !api.playing() && !api.fresh() && !get();
  const was = inSteps();
  document.body.classList.toggle('mode-steps', on);
  byId('stepBar').hidden = byId('stepNav').hidden = !on;
  byId('stepPanel').hidden = true;
  if (!on) { shownFor = ''; if (was) api.relayout(); return; }
  const data = list();
  if (shownFor !== api.slot()) { shownFor = api.slot(); cur = !api.hasList() && !data.st.inputs[`${data.st.splat}_char_name`]?.trim() ? 'who' : data.steps.find(s => !s.done)?.key || 'review'; }
  const all = [...data.steps, { key: 'review', label: 'Review', done: false, need: 'A last look before you play.' }];
  if (!all.some(s => s.key === cur)) cur = 'who';
  const at = all.findIndex(s => s.key === cur), now = all[at], next = all[at + 1];
  const root = byId(`splat-${data.st.splat}`);
  for (const k of root.children) k.classList.toggle('step-off', k.dataset.step !== cur);
  root.classList.toggle('step-bare', cur === 'blood' || cur === 'review');

  const kept = document.activeElement?.closest('#stepBar, #stepNav') ? document.activeElement.dataset.step || document.activeElement.dataset.act : '';
  byId('stepList').replaceChildren(...all.map(s => {
    const b = el('button', { type: 'button', onclick: () => goTo(s.key) }, el('span', { textContent: s.label }));
    b.dataset.step = s.key;
    if (s.done) { b.classList.add('is-done'); b.setAttribute('aria-label', `${s.label}, done`); }
    if (s.key === cur) b.setAttribute('aria-current', 'step');
    return b;
  }));
  byId('stepNeed').textContent = now.need;
  const go = () => goTo(next.key);
  const nextBtn = byId('stepNext'), nextBottom = byId('stepNextBottom'), back = byId('stepBack');
  for (const b of [nextBtn, nextBottom]) { b.hidden = !next; b.textContent = next ? `Next: ${next.label}` : ''; b.onclick = go; b.classList.toggle('btn-accent', now.done); }
  back.hidden = at === 0;
  back.onclick = () => goTo(all[at - 1].key);
  const kids = panel(data);
  byId('stepPanel').hidden = !kids.length;
  byId('stepPanel').replaceChildren(...kids);
  if (kept) document.querySelector(`#stepBar [data-step="${kept}"], [data-act="${kept}"]:not([hidden])`)?.focus({ preventScroll: true });
  byId('stepList').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export function goTo(key, focus = true) {
  cur = key;
  drawSteps();
  scrollTo({ top: 0 });
  api.relayout();
  if (focus) byId('stepList').querySelector('[aria-current]')?.focus({ preventScroll: true });
}
/** After the "who are you" window: on to the first thing still open. */
export function afterWho() {
  if (inSteps() && cur === 'who') goTo(list().steps.find(s => s.key !== 'who' && !s.done)?.key || 'review');
}
/** Search and jump links can point at a part another step holds. */
export function revealInSteps(target) {
  if (!inSteps() || !target) return;
  const part = target.closest('[data-step]')?.dataset.step;
  if (!part) return;
  if (part === 'none') whole(true); else if (part !== cur) goTo(part, false);
}
export function whole(on) { set(on); shownFor = ''; drawSteps(); api.changed(); }

export function initSteps(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(tag);
  document.querySelectorAll('[data-act="whole"]').forEach(b => b.addEventListener('click', () => { whole(true); scrollTo({ top: 0 }); }));
  byId('nextStepOne').addEventListener('click', () => whole(false));
  drawSteps();
}
