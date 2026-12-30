/**
 * steps.js: guided creation. The real sheet, one part at a time, with a bar that says what is left.
 * It has no copy of the character: hiding the other parts is all it does, so leaving it loses nothing.
 */
import { ORDERED, RANKS, choose } from './order.js';
import { computeCreation, nextStep } from './creation.js';
import { freebieOffers } from './buy.js';
import { freebieNote, groupOf } from './starting.js';
import { IDENTITY, identityOf } from './identity.js';
import { addonOf } from './addons.js';
import { canFill } from './fill.js';
import { settled, asPlaced } from './place.js';
import { course, courseGaps, kithDots, noLooks, startingRenown, whoRule, advice, lookAhead, warnings } from './course.js';
import { specialtyIdeas, goodSpecialty } from './starters.js';
import { initAsk, askSuits, markSuits, newVisit, askMerits, suitsOn, askPerson, askMore, askRows, askPaths, askGifts, askFocus, askBirthright, askWeakness, askTies, askBlood, askWarnings, askTeacher, askKin, askMageAbilities, drawSheetWarnings, drawBloodPaths, askNames, drawNames } from './ask.js';
import { modern } from './skills.js';
import { listsOn } from './lists.js';
import { askFor } from './words.js';
import { bloodOf } from './identity.js';
import { weakSpot, kindOf } from './suggest.js';
import { callIt } from './names.js';
import { humanType } from './human.js';

const WHOLE_KEY = 'wod_sheet_whole_v2'; // [characters whose player wants the whole sheet while creating]; never a rule for the next one
let wholeOnes = [];
try { const l = JSON.parse(localStorage.getItem(WHOLE_KEY) || '[]'); if (Array.isArray(l)) wholeOnes = l; } catch (e) { /* this visit only */ }
const get = () => wholeOnes.includes(api.slot());
const set = (on) => {
  wholeOnes = [...wholeOnes.filter(x => x !== api.slot()), ...(on ? [api.slot()] : [])].slice(-50);
  try { localStorage.setItem(WHOLE_KEY, JSON.stringify(wholeOnes)); localStorage.removeItem('wod_sheet_whole_v1'); } catch (e) { /* this visit only */ }
};
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const button = (textContent, onclick, cls = '', act = '') => { const b = el('button', { type: 'button', className: `btn ${cls}`.trim(), textContent, onclick }); if (act) b.dataset.act = act; return b; };

/* ---------- what is done and what is left (no DOM) ---------- */

const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
const WHO_TAB = { mortal: 'Kind', vampire: 'Clan', werewolf: 'Birth', mage: 'Group', changeling: 'Kith' };
/** [{ key, label, done, need, optional }] in the order of the books. `affordable`: whether any Freebie Points can still buy something. */
export function guidedSteps(c, { affordable = true, name = '', xp = null, state = null } = {}) {
  if (!c) return [];
  const more = (n, what) => `${n} more ${n === 1 ? what : `${what}s`}`;
  const paid = freebieNote(c);
  const say = (...parts) => parts.filter(Boolean).join(' ');
  const block = (b, first, always = '') => {
    const [hi, mid, lo] = b.priorities, names = b.groups.map(g => g.name);
    if (!b.decided) { // no "9 more" before somebody has said nine of what
      const top = b.ranks.indexOf(0), some = b.ranks.some(r => r !== null);
      return say(some ? (top >= 0 ? `${names[top]}: ${hi}. Which group comes next, with ${mid}?` : 'Which group gets the most?') : `${andList(names)} get ${hi}, ${mid} and ${lo} dots, in the order you like. Which one gets the most?`, b.started ? `Placed so far: ${b.groups.map(g => `${g.name} ${g.spent}`).join(', ')}.` : '');
    }
    if (!b.left) return say('All placed.', paid);
    const order = [...b.groups].sort((x, y) => y.slot - x.slot);
    return say(`${order.map(g => `${g.name} ${g.spent} of ${g.slot}`).join(', ')}.`, always || first);
  };
  const beyond = Boolean(c.xp?.beyond);
  const st = state || { splat: c.splat, inputs: {}, dots: {} };
  const gaps = state ? courseGaps(st, c) : {};
  const middle = course(st).map(s => {
    const open = c.traits.filter(t => s.groups.includes(t.label) && t.left > 0), blood = c.splat === 'vampire' && s.key === 'disciplines', wrong = [...(gaps[s.key] || []), ...(blood ? [...(c.noBlood ? ['Roll one die for your Blood.'] : []), ...(gaps.blood || [])] : [])]; // the one die and the weakness are asked with the Disciplines
    const need = say(s.key === 'willpower' ? `Willpower ${st.dots.mortal_wp_dots || 0}.` : (open.length ? `${open.map(t => (t.label === 'Gifts' ? `Choose ${more(t.left, 'Gift')}` : `${t.label === 'Numina' ? s.label : t.label}: ${['Powers', 'Bestowments'].includes(t.label) ? `${t.left} more to choose` : more(t.left, 'dot')}`)).join(', ')}.` : (wrong.length ? '' : 'All placed.')), ...wrong, paid);
    return { key: s.key, label: s.label, groups: s.groups, rule: s.rule, stepper: s.stepper, done: !open.length && !wrong.length, need, bloodOnly: blood && c.noBlood && !open.length && wrong.length === 1 };
  });
  const f = c.freebies;
  return [
    { key: 'concept', label: 'Concept', done: state ? !gaps.concept : Boolean(name), need: gaps.concept?.join(' ') || 'Done.' },
    ...(IDENTITY[c.splat] ? [{ key: 'who', label: WHO_TAB[c.splat], done: !c.identity.length, need: c.identity.length ? `Choose your ${andList(c.identity).replace(/^Type/, 'type')}.` : 'Done. You can change it at any time.' }] : []),
    { key: 'attributes', label: 'Attributes', done: c.attributes.started && !c.attributes.left, need: block(c.attributes, 'The first dot in each is free.') },
    { key: 'abilities', label: 'Abilities', done: c.abilities.started && !c.abilities.left && !gaps.abilities, need: gaps.abilities?.join(' ') || block(c.abilities, 'Max 3 each. Go higher in Freebies.', 'Max 3 each. Go higher in Freebies.') },
...middle,
    { key: 'freebies', label: 'Freebies', done: !gaps.freebies && (beyond || f.used >= f.budget || !affordable), need: say(...(gaps.freebies || []), beyond ? 'All spent, and some XP too.' : (f.left > 0 ? `${f.left} ${f.left === 1 ? 'point' : 'points'} left to spend on anything you like.` : (f.left < 0 ? `${-f.left} more than you have.` : 'All spent.'))) },
    // only for a character whose Storyteller gave XP to start with. Keeping some for later is fine.
    ...(xp?.earned ? [{ key: 'xp', label: 'XP', done: xp.left <= 0 || !xp.any, optional: true, need: `${xp.earned} XP, ${Math.max(0, xp.left)} left.${xp.left > 0 ? ' You can keep some for later.' : ''}` }] : [])
  ];
}

/* ---------- the page ---------- */

let api = null;
let cur = 'concept';
let shownFor = '';
const ROLE_KEY = 'wod_sheet_role_v1'; // { character: 'haggling+acting' }: what they are good at; the concept comes before it, the dots after
let roles = {};
try { roles = JSON.parse(localStorage.getItem(ROLE_KEY) || '{}') || {}; } catch (e) { /* this visit only */ }
const role = () => modern(roles[api.slot()]);
/** Up to five things somebody is good at, the most important first. */
export function setRole(key) {
  key = modern(key);
  roles = Object.fromEntries([...Object.entries(roles).filter(([k]) => k !== api.slot()).slice(-49), [api.slot(), key]]);
  try { localStorage.setItem(ROLE_KEY, JSON.stringify(roles)); } catch (e) { /* this visit only */ }
}
let last = null; // { slot, step, before, after, notes }: the fill that "Try another" replaces
let askingXp = false;
let shownStep = '';
const OF = { 'human-type': 'none', 'merits-flaws-row': 'freebies' };

const COLUMNS = {
  mortal: { Numina: 'adv_0_', Backgrounds: 'adv_1_', Virtues: 'adv_2_' }, vampire: { Disciplines: 'adv_0_', Backgrounds: 'adv_1_', Virtues: 'adv_2_', Blood: 'blood_sq1' },
  werewolf: { Backgrounds: 'adv_0_', Gifts: 'adv_1_', Renown: 'glory_dots' }, mage: { Spheres: 'adv_0_', Backgrounds: 'adv_1_' },
  changeling: { Backgrounds: 'adv_0_', Arts: 'adv_1_', Realms: 'adv_2_', Birthright: null }, wraith: { Backgrounds: 'adv_0_', Arcanoi: 'adv_1_', Passions: 'adv_2_' }
};

/** Groups the panel asks about itself, so the bare sheet lines behind them stay out of the way. */
const ASKED = ['Backgrounds', 'Disciplines', 'Numina', 'Powers', 'Bestowments', 'Realms_', 'Gifts', 'Arts', 'Arcanoi', 'Passions', 'Focus', 'Birthright', 'Blood'];

/** Notes which step every block of the sheet belongs to. Between Abilities and Freebies that goes by column. */
function tag(root) {
  const sp = root.id.replace('splat-', '');
  let part = 'concept';
  for (const k of root.children) {
    const own = OF[Object.keys(OF).find(c => k.classList.contains(c))];
    if (k.matches('.section-title')) part = { Attributes: 'attributes', Abilities: 'abilities' }[k.firstChild.textContent.trim()] || 'none';
    else if (k.matches('.wod-header') && k !== root.children[0]) part = 'none';
    k.dataset.step = own || (k.matches('.wod-header') ? 'none' : part);
    if (k.matches('.werewolf-shift-bar')) { k.dataset.step = 'none'; continue; }
    if (own || part !== 'none' || !k.matches('.row')) continue;
    for (const col of k.children) {
      const group = col.querySelector(`#${sp}_history`) ? 'Story' : Object.keys(COLUMNS[sp]).find(g => COLUMNS[sp][g] ? col.querySelector(`[data-id^="${sp}_${COLUMNS[sp][g]}"]`) : col.querySelector('#changeling_birthright_box'));
      if (!group) continue;
      col.dataset.group = group;
      k.dataset.step = 'groups';
      col.querySelectorAll('.pool-box').forEach(b => { if (/^\s*(Experience|Nightmare)/.test(b.querySelector('.pool-title')?.textContent || '')) b.classList.add('not-in-steps'); });
    }
  }
  root.querySelector('.human-type')?.classList.add('not-in-steps');
  const focus = root.querySelector('.mage-focus');
  if (focus) { focus.dataset.step = 'groups'; focus.children[0].dataset.group = 'Focus'; }
}

/* ---------- which group gets the most ---------- */

let gate = ''; // this step was opened without choosing
let told = null; // { key, at }: a dot was pressed too early, in this column
const here = () => `${api.slot()}|${cur}`;
const columnsOf = (step) => [...(document.querySelectorAll(`#splat-${api.splat()} > .row[data-step="${step}"] > .col`) || [])];
/** A dot pressed before the choice places nothing: the page says what comes first, and only then shows the way round. */
export function fenced(box) {
  if (!inSteps() || !ORDERED.includes(cur) || gate === here()) return false;
  const at = columnsOf(cur).findIndex(c => c.contains(box));
  if (at < 0) return false;
  const b = computeCreation(api.capture())[cur];
  if (b.decided || b.started) return false;
  told = { key: here(), at };
  drawSteps();
  const col = columnsOf(cur)[at], pick = col.querySelector('.rank-pick');
  pick.scrollIntoView({ block: 'center' });
  pick.querySelector('button').focus({ preventScroll: true });
  return true;
}
let ranksDrawn = '';
function drawRanks(data) {
  const on = data && ORDERED.includes(cur) ? data.c[cur] : null, closed = Boolean(on) && !on.decided && !on.started && gate !== here();
  document.body.classList.toggle('steps-fenced', closed);
  const said = on && told?.key === here() && closed ? told.at : -1;
  // drawn again only when it says something else: taking a button away from under the focus starts another drawing
  const now = on ? JSON.stringify([here(), on.groups.map(g => [g.spent, g.slot, g.over]), on.ranks, on.decided, on.left, closed, said]) : '';
  if (now === ranksDrawn && document.querySelectorAll('.rank-pick').length === (on ? columnsOf(cur).length : 0)) return;
  ranksDrawn = now;
  const focus = document.activeElement?.closest('.rank-pick') ? document.activeElement.dataset.rank : '';
  document.querySelectorAll('.rank-pick').forEach(n => n.remove());
  if (!on) return;
  columnsOf(cur).forEach((col, at) => {
    const g = on.groups[at], rank = on.ranks[at];
    if (!g) return;
    const pick = el('div', { className: `rank-pick no-print${closed ? ' is-first' : ''}${said >= 0 ? ' is-asked' : ''}` },
      el('div', { className: 'rank-row', role: 'group', ariaLabel: `Dots for ${g.name}` }, ...on.priorities.map((n, r) => {
        const b = el('button', { type: 'button', onclick: () => { told = null; api.order(cur, choose(on.ranks, at, r)); } }, el('b', { textContent: String(n) }), el('small', { textContent: RANKS[r] }));
        b.dataset.rank = `${at}${r}`; b.setAttribute('aria-pressed', String(rank === r)); b.setAttribute('aria-label', `${g.name}: ${RANKS[r].toLowerCase()}, ${n} dots`);
        return b;
      })),
      el('p', { className: `rank-now${on.decided && g.over && on.left ? ' is-over' : ''}`, textContent: on.decided ? (g.over ? (on.left ? `${g.over} too many` : `All ${g.slot} placed, ${g.over} from Freebies`) : (g.left ? `${g.spent} of ${g.slot} placed` : `All ${g.slot} placed`)) : (rank !== null ? `${g.spent} of ${on.priorities[rank]} placed` : (on.started ? `${g.spent} placed. Not chosen yet.` : '')) }),
      said === at ? el('p', { className: 'rank-told', role: 'alert' }, 'First choose which group gets the most. ', button('Place dots without choosing', () => { gate = here(); told = null; drawSteps(); }, 'link-btn', 'gate')) : null);
    (col.querySelector(':scope > .section-header-flex, :scope > .sub-col-title') || col.firstElementChild).after(pick);
  });
  if (focus) document.querySelector(`.rank-pick [data-rank="${focus}"]`)?.focus({ preventScroll: true });
}

export const inSteps = () => document.body.classList.contains('mode-steps');
const list = () => {
  const st = api.capture(), c = computeCreation(st);
  const ready = c && c.freebies.left > 0 && !c.xp?.beyond && !nextStepBefore(c);
  return { st, c, steps: guidedSteps(c, { affordable: ready ? freebieOffers(st, api.traits()).offers.length > 0 : true, name: st.inputs[`${st.splat}_char_name`]?.trim(), xp: api.xp(), state: st }) };
};
const nextStepBefore = (c) => { const n = nextStep(c); return Boolean(n) && n.target !== 'freebies'; };

const STORY = ['What do they want?', 'Who would miss them?', 'What are they afraid of?'];
/** The three answers as they stand in the history, or null when the player wrote it another way. */
function storyOf(text) {
  if (!text.trim()) return ['', '', ''];
  const parts = STORY.map((q, i) => { const from = text.indexOf(q); const next = STORY[i + 1] ? text.indexOf(STORY[i + 1]) : text.length; return from < 0 || next < from ? null : text.slice(from + q.length, next).trim(); });
  return parts.includes(null) || !text.startsWith(STORY[0]) || parts.some(p => p.includes('\n')) ? null : parts;
}
/** The person, in a few lines, then what is still open. */
function review({ st, steps, c }) {
  const get = (k) => (st.inputs[`${st.splat}_${k}`] || '').trim(), name = get('char_name');
  const all = api.traits(), of = (label) => c.traits.some(t => t.label === label) ? all.filter(t => t.val > 0 && groupOf(st, t.id, t.name)?.label === label) : [];
  const rated = all.filter(t => /_(attr|(custom_)?abi)_/.test(t.id)), say = (l) => l.map(t => `${callIt(st, t.name)} ${t.val}`).join(', ');
  const best = rated.filter(t => t.val >= 3).sort((a, b) => b.val - a.val).slice(0, 5), weak = rated.filter(t => /_attr_/.test(t.id) && t.val <= 1);
  const powers = ['Disciplines', 'Numina', 'Powers', 'Bestowments', 'True Faith', 'Gifts', 'Spheres', 'Arts', 'Realms', 'Arcanoi'].flatMap(of), has = of('Backgrounds');
  const born = st.splat === 'werewolf' ? [get('char_breed'), get('char_auspice'), get('char_tribe')] : identityOf(st).map(f => get(f.key)).filter(v => v !== 'Ordinary');
  const lines = [['Best at', say(best)], ['Weak spots', weak.map(t => t.name).join(', ')], ['Powers', say(powers)], ['Has', say(has)], ['Starts with', c.pools.filter(p => p.value > 0).map(p => `${p.label} ${p.value}`).join(', ')]].filter(([, v]) => v);
  const open = steps.filter(s => !s.done && !s.optional), tips = advice(st, c), special = noSpecialty();
  const story = byId(`${st.splat}_history`), answers = storyOf(story?.value || '');
  if (open.length) return [el('p', { className: 'meet-line' }, el('strong', { textContent: name || 'Someone without a name yet' }), ' is not finished yet.'),
    el('p', { textContent: 'Finish these yourself, or let the site do it. It keeps every real choice you made, and you can change the rest.' }), button('Finish it for me', () => finishIt(), 'btn-accent', 'finish'),
    el('ul', { className: 'step-review' }, ...open.map(s => el('li', { className: 'is-open' }, el('span', {}, el('b', { textContent: s.label }), el('small', { textContent: s.need })), button('Go there', () => goTo(s.key), 'btn-sm', `go-${s.key}`))))];
  const line = (label, value, key, placeholder, save) => { const n = el('input', { type: 'text', value, placeholder, maxLength: 160, autocomplete: 'off' }); n.dataset.act = `mirror-${key}`; n.addEventListener('input', () => save(n.value)); return el('div', { className: 'ask-field' }, el('label', { className: 'ask-line' }, el('span', { textContent: label }), n)); };
  const tell = (field, value) => { field.value = value; field.dispatchEvent(new Event('input', { bubbles: true })); };
  return [
    el('p', { className: 'meet-line' }, el('strong', { textContent: name || 'Someone without a name yet' }), [get('char_concept') || get('char_life'), ...born].filter(Boolean).map(x => `, ${x}`).join('') + '.'),
    lines.length ? el('dl', { className: 'meet' }, ...lines.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])) : null,
    adviceBox(tips, { st, c }),
    special.length ? el('section', { className: 'ask-block' }, el('h3', { textContent: 'What are they known for?' }), el('p', { className: 'helper-note', textContent: 'At 4 dots a trait gets a specialty: one narrow part of it where 10s count twice. One or two words, so that anyone at the table can say yes or no when you ask \u201cdoes it count here?\u201d' }), el('div', { className: 'ask-grid' }, ...special.map(specialtyField))) : null,
    answers ? el('section', { className: 'ask-block' }, el('h3', { textContent: 'What makes people remember them?' }), el('p', { className: 'helper-note', textContent: 'Optional, and worth more than any dot. One line each. It is kept under History.' }), el('div', { className: 'ask-grid' }, ...STORY.map((q, i) => line(q, answers[i], `story-${i}`, '', v => { answers[i] = v.replace(/\n/g, ' '); tell(story, answers.some(a => a.trim()) ? STORY.map((x, n) => `${x} ${answers[n]}`).join('\n') : ''); })))) : null,
    el('div', { className: 'card-foot' }, button('See the full sheet', () => { if (openSteps().length) { drawSteps(); playGate(() => {}); } else api.done(); }, 'btn-accent', 'done'), button('Download a copy', () => api.download()))
  ].filter(Boolean);
}
/** One specialty: two examples to tap, or a line of one's own. */
function specialtyField(t) {
  const field = byId(t.specInputId), n = el('input', { type: 'text', value: field.value, placeholder: 'One or two words', maxLength: 30, autocomplete: 'off' });
  n.dataset.act = `mirror-spec-${t.id}`;
  const odd = el('small', { className: 'ask-odd', textContent: 'Shorter and plainer works better: one or two words, and not the trait\u2019s own name.', hidden: true });
  const picks = specialtyIdeas(t.name).map(v => { const b = button(v, () => { n.value = v; put(); }, 'btn-sm', `spec-${t.id}-${v}`); return b; });
  const mark = () => picks.forEach(b => b.setAttribute('aria-pressed', String(b.textContent === n.value.trim())));
  const put = () => { field.value = n.value; field.dispatchEvent(new Event('input', { bubbles: true })); odd.hidden = true; mark(); };
  n.addEventListener('input', put);
  n.addEventListener('blur', () => { odd.hidden = !n.value.trim() || goodSpecialty(t.name, n.value); });
  mark();
  return el('div', { className: 'ask-field' }, el('label', { className: 'ask-line' }, el('span', { textContent: t.name }), n), picks.length ? el('div', { className: 'role-chips' }, ...picks) : null, odd);
}
/** What a Storyteller would point out. Never a rule, and it says so. One press puts right what moving dots can. */
let mended = null; // { slot, text }: what the last fix moved
function adviceBox(tips, { st, c } = {}) {
  const done = mended?.slot === api.slot() ? el('p', { className: 'helper-note', role: 'status', textContent: mended.text }) : null;
  if (!tips.length) return done;
  const can = st && !c.attributes.left && !c.abilities.left && api.mend(role(), true).moved.length;
  return el('div', { className: 'step-advice' }, el('b', { textContent: 'Advice, not rules' }), el('ul', {}, ...tips.map(textContent => el('li', { textContent }))), can ? button('Fix these for me', () => fixIt(), 'btn-sm', 'mend') : null, done);
}
function fixIt() {
  const { moved } = api.mend(role()), names = new Map(api.traits().map(t => [t.id, t.name]));
  const say = moved.filter(m => /_abi_/.test(m.id)).map(m => `${names.get(m.id) || 'a trait'} ${m.from} to ${m.to}`);
  mended = { slot: api.slot(), text: `Moved without spending anything${say.length ? `: ${say.join(', ')}` : ''}. Press Undo at the top to take it back.` };
  drawSteps();
  return moved.length;
}

/* ---------- not finished yet ---------- */

const openSteps = () => list().steps.filter(s => !s.done && !s.optional);
/** Gives every step what it still needs, then shows who came out of it. */
function finishIt() {
  api.finish(role());
  if (openSteps().some(s => s.bloodOnly)) { goTo('disciplines'); api.toast('Nearly there. Roll one die for your Blood.'); return; }
  if (inSteps()) goTo('review'); else { api.changed(); api.toast('Finished. Press Undo to take it back.'); }
}
function windowOf(title, note, items, ...buttons) {
  const d = byId('stepGate') || document.body.appendChild(el('dialog', { id: 'stepGate', className: 'modal-overlay no-print easy-dialog' }));
  const shut = (run) => () => { d.close(); run?.(); };
  d.setAttribute('aria-label', title);
  d.onclick = (e) => { if (e.target === d) d.close(); };
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, el('h3', { textContent: title }), note ? el('p', { textContent: note }) : null, items.length ? el('ul', { className: 'gate-list' }, ...items.map(([b, t]) => el('li', {}, b ? el('b', { textContent: `${b}: ` }) : null, t))) : null, el('div', { className: 'card-foot' }, ...buttons.map(([t, run, cls]) => button(t, shut(run), cls)))));
  if (!d.open) d.showModal();
  d.querySelector('.btn-accent, .btn')?.focus();
}
const shownTips = new Set();
/** Before play: a half-made character is finished first. Inside the steps there is no way around it; on the whole sheet there is. */
export function playGate(go) {
  if (!api?.guiding()) return false;
  const { st, c } = list(), open = openSteps();
  if (open.length) {
    windowOf('Not finished yet', open.length > 2 ? `Still open: ${andList(open.map(s => s.label))}. You can finish them yourself, or let the site do it and change what you like.` : '', open.length > 2 ? [] : open.map(s => [s.label, s.need.replace(`${s.label}: `, '')]),
      open.length === 1 && open[0].bloodOnly ? ['Roll for Blood', () => { if (inSteps()) goTo('disciplines', false); api.blood(); }, 'btn-accent'] : ['Finish it for me', () => finishIt(), 'btn-accent'],
      ['Let me do it', () => { if (inSteps()) goTo(open[0].key); else whole(false); }, ''],
      ...(inSteps() ? [] : [['Play anyway', go, '']]));
    return true;
  }
  const tips = advice(st, c);
  if (!tips.length || shownTips.has(api.slot()) || !api.mend(role(), true).moved.length) return false;
  shownTips.add(api.slot());
  windowOf('One thing before you play', 'The rules allow all of this. A Storyteller would still point it out:', tips.map(t => ['', t]), ['Fix it for me', () => { fixIt(); go(); }, 'btn-accent'], ['Play as they are', go, '']);
  return true;
}
/** Nothing can be placed here because of a choice somewhere else: say so, and offer the way out. */
const stuck = (step) => windowOf(`${step.label}: something else comes first`, `${step.need} The site can put the whole character right. It keeps every real choice you made.`, [], ['Finish it for me', () => finishIt(), 'btn-accent'], ['Back to it', null, '']);
/** Next on a step with something open: do it, let it be done, or skip it knowingly. */
function nextFrom(step, on) {
  if (step.done || step.optional || step.key === 'review') { on(); return; }
  const canDo = step.bloodOnly || canFill(step.key, step.groups) || step.stepper;
  windowOf(`${step.label}: not done yet`, step.need, [],
    ...(canDo ? [step.bloodOnly ? ['Roll for Blood', () => api.blood(), 'btn-accent'] : ['Do this step for me', () => { const f = api.fill(step.key, role(), step.groups); if (f.before === f.after) { stuck(step); return; } last = { ...f, slot: api.slot(), step: cur }; drawSteps(); byId('stepNext').focus({ preventScroll: true }); }, 'btn-accent']] : []),
    ['Back to it', null, canDo ? '' : 'btn-accent'], ['Skip for now', on, '']);
}

/** Merits and Flaws are optional, so their lines wait behind a link. */
let merits = '';
const meritsOpen = ({ st }) => merits === api.slot() || Object.keys(st.inputs).some(k => /_(merit|flaw)_\d+_(name|cost)$/.test(k) && st.inputs[k].trim());

/** "Fill the rest for me", and "Try another" once it has. Places only what this step still has to give. */
function fillRow(data) {
  const step = data.steps.find(s => s.key === cur);
  if (!canFill(cur, step?.groups)) return [];
  const again = last?.slot === api.slot() && last.step === cur ? last : null;
  const run = (redo) => () => {
    const f = redo ? api.refill(again, cur, role(), step.groups) : api.fill(cur, role(), step.groups);
    if (!redo && f.before === f.after) { last = null; if (f.notes[0]) api.toast(f.notes[0]); else stuck(step); return; }
    last = { ...f, slot: api.slot(), step: cur };
    drawSteps();
  };
  const go = step.done || step.bloodOnly ? null : button('Do the rest for me', run(false));
  const redo = again ? button('Try another', run(true)) : null;
  if (!go && !redo) return [];
  if (go) go.dataset.act = 'fill';
  if (redo) redo.dataset.act = 'refill';
  return [
    el('div', { className: 'step-fill' }, ...[go, redo, go && !redo ? el('small', { textContent: 'Keeps what you already placed.' }) : null].filter(Boolean)),
    again ? el('p', { className: 'helper-note', role: 'status', textContent: ['Change any dot you like, or press Undo at the top.', ...again.notes].join(' ') }) : null
  ].filter(Boolean);
}

const rule = (textContent) => (textContent ? el('p', { className: 'step-rule', textContent }) : null);

/** What a choice already put here, so nobody chooses it twice or wonders where it came from. */
function placedNote(st, step) {
  const s = settled(st);
  return s && step?.groups?.includes(s.label) && asPlaced(st, s) ? el('p', { className: 'placed-note' }, el('b', { textContent: 'Placed for you: ' }), s.note) : null;
}

/** Willpower or Arete, raised right where the powers that depend on it are chosen. */
function stepper({ id, name, min, max }, data) {
  const now = Number(data.st.dots[id]) || 0, cost = data.c.pools.find(p => p.label === name)?.cost || data.c.traits.find(t => t.label === name)?.cost || 1;
  const put = (v, act) => () => {
    const sq = id.replace(/_dots$/, '_sq');
    api.setDots({ [id]: v, ...(data.st.dots[sq] === undefined ? {} : { [sq]: v }) });
    drawSteps();
    byId('stepPanel').querySelector(`[data-act="${act}"]:not(:disabled)`)?.focus({ preventScroll: true });
  };
  const b = (textContent, v, act, disabled, label) => { const n = el('button', { type: 'button', className: 'mini-step', textContent, disabled, onclick: put(v, act) }); n.dataset.act = act; n.setAttribute('aria-label', label); return n; };
  return el('div', { className: 'step-fill step-count' }, el('b', { textContent: callIt(data.st, name) }),
    b('\u2212', now - 1, 'less', now <= min, `Lower ${name}`), el('strong', { textContent: now }),
    b('+', now + 1, 'more', now >= max || data.c.freebies.left < cost, `Raise ${name} for ${cost} Freebie ${cost === 1 ? 'Point' : 'Points'}`),
    el('span', { textContent: now >= max ? 'the most for now' : `next dot costs ${cost} ${cost === 1 ? 'Freebie' : 'Freebies'}, ${Math.max(0, data.c.freebies.left)} left` }));
}

/** What a choice already did to the Attributes, so nobody counts it as theirs. */
function attributeRule({ st }) {
  if (noLooks(st)) return `${st.inputs.vampire_char_clan} have no Appearance, so that one stays at 0 (V20 p.84).`;
  const kith = st.inputs.changeling_char_kith || '', [a] = Object.entries(kithDots(st));
  if (a) return `Your kith gives you ${a[1] === 1 ? '1 extra dot' : '2 extra dots'} of ${{ dex: 'Dexterity', sta: 'Stamina', app: 'Appearance' }[a[0]]}. ${a[1] === 1 ? 'It is' : 'They are'} already on your sheet and free (C20 p.${{ dex: 97, sta: 103, app: 107 }[a[0]]}).`;
  if (/troll/i.test(kith)) return 'A troll gets 1 more Strength and a Bruised level with a first oath. Ask your Storyteller if you start with one (C20 p.113).';
  return '';
}
const FREEBIE_RULE = {
  vampire: 'Disciplines outside your clan are allowed here.', werewolf: 'A Gift costs 7 and has to be level 1.',
  mage: 'Arete costs 4 a dot and stops at 3. No Sphere goes above it.', changeling: 'Only a kith\u2019s own bonus takes a trait past 5.'
};
const freebieRule = ({ st, c }) => {
  const type = st.inputs.mortal_char_type, starts = c.pools.filter(p => p.value).map(p => `${p.label} ${p.value}`).join(', ');
  return [st.splat !== 'mortal' ? FREEBIE_RULE[st.splat] : { Psychic: 'A power stops at half your Willpower, so raise Willpower first.', Sorcerer: 'A Path stops at the Ability it is based on. A ritual beyond one per Path dot costs 3.', 'True Faith': 'Your first dot of True Faith costs 7, and adds 1 Willpower.', Ghoul: 'A Discipline costs 10 here, so most ghouls buy Willpower and Abilities.', Revenant: 'A Discipline costs 10 here, so most revenants buy Virtues and Willpower.', Kinfolk: 'Gifts can\u2019t be bought here. The Gnosis Merit costs 5 to 7 (W20 p.383).', Kinain: 'An Art costs 5 and a Realm 2. Another Art comes later, with Faerie Blood and XP.', Consor: 'Willpower costs 2 a dot for the people around mages.', Acolyte: 'Willpower costs 2 a dot for the people around mages.' }[type], starts ? `You have ${starts}.` : ''].filter(Boolean).join(' ');
};
const specs = new Set(); // asked on this visit: the line stays while it is being typed
/** Every book: an Attribute or Ability at 4 or more has a specialty. */
const noSpecialty = () => api.traits().filter(t => /_(attr|abi)_/.test(t.id) && t.val >= 4 && t.specInputId && (!t.spec || specs.has(t.id))).map(t => { specs.add(t.id); return t; });

/** The few purchases that help this character most, one press each. The full list is a press away. */
function worthBuying(data) {
  if (data.c.freebies.left <= 0) return [];
  const { offers } = freebieOffers(data.st, api.traits()), type = kindOf(data.st, role())?.role, norm = (n) => String(n).toLowerCase().replace(/[^a-z]/g, '');
  const dex = data.st.dots[`${data.st.splat}_attr_dex`] || 0, out = [], add = (o, why) => { if (o && o.cost <= data.c.freebies.left && !out.some(x => x[0].id === o.id)) out.push([o, why]); };
  const at = (test) => offers.filter(test).sort((a, b) => b.from - a.from)[0];
  if (humanType(data.st)?.key === 'True Faith') add(at(o => o.group === 'True Faith' && !o.from), 'what this person is about');
  add(at(o => o.group === 'Arete' && o.from < 2), 'two dice for magic, not one');
  add(at(o => o.group === 'Willpower' && o.from < 6), 'saves bad rolls');
  add(at(o => ['Disciplines', 'Numina', 'Arts', 'Arcanoi', 'Spheres'].includes(o.group) && o.from), 'your best power, stronger');
  add(at(o => o.group === 'Abilities' && o.from >= 2 && type?.picks.includes(norm(o.name))), 'what you are good at');
  add(at(o => o.group === 'Abilities' && norm(o.name) === 'athletics' && dex + o.from < 4), 'dodging');
  const weak = suitsOn() && weakSpot(data.st, api.traits()), gap = weak && offers.find(o => o.id === weak.id), shown = out.slice(0, 4);
  if (gap && !shown.some(([o]) => o.id === gap.id)) shown.push([gap, weak.why]);
  if (!shown.length) return [];
  return [el('p', { className: 'chip-title', textContent: 'Worth a look' }), el('div', { className: 'choice-grid buy-grid' }, ...shown.map(([o, why]) => {
    const b = el('button', { type: 'button', className: 'choice-card', onclick: () => { api.buy(o); drawSteps(); } }, el('strong', { textContent: `${o.name.replace(/\s*\?$/, '')} ${o.from} to ${o.to}` }), el('span', { textContent: why }), el('small', { textContent: `${o.cost} ${o.cost === 1 ? 'point' : 'points'}` }));
    b.dataset.act = `buy-${o.id}`;
    return b;
  }))];
}

/** A quiet line in the Freebies step; the XP step appears once there is some. */
function xpRow(data) {
  const ages = data.st.splat === 'vampire' ? el('p', { className: 'helper-note', textContent: 'By age, V20 p.79 suggests 0 to 35 for a neonate, 75 to 220 for an ancilla and 250 to 600 for an elder.' }) : null;
  if (data.steps.some(s => s.key === 'xp')) return data.steps.find(s => s.key === 'freebies').done ? [] : [el('p', { className: 'helper-note', textContent: 'Tip: use Freebies on your highest traits. XP costs more the higher you go.' })];
  if (!askingXp) {
    const ask = el('button', { type: 'button', className: 'link-btn', textContent: 'Did your Storyteller give you extra XP? Add it.', onclick: () => { askingXp = true; drawSteps(); byId('stepPanel').querySelector('.step-xp input').focus(); } });
    return [ask];
  }
  const n = el('input', { type: 'number', min: 1, max: 999, inputMode: 'numeric' });
  const form = el('form', { className: 'step-fill step-xp' }, el('label', {}, el('span', { textContent: 'Extra XP' }), n), el('button', { type: 'submit', className: 'btn', textContent: 'Add' }), button('Cancel', () => { askingXp = false; drawSteps(); }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!api.addXp(Math.trunc(Number(n.value)))) { api.toast('Enter an amount from 1 to 999'); return; }
    askingXp = false;
    api.toast(`${Math.trunc(Number(n.value))} XP added. You spend it after your Freebies.`);
    drawSteps();
  });
  return [form, ages].filter(Boolean);
}

function panel(data) {
  if (cur === 'xp') {
    const ready = data.steps.find(s => s.key === 'freebies').done;
    return [el('p', { textContent: ready ? 'Raise anything you can afford. Each purchase is written in your XP log.' : 'Spend your Freebie Points first: the two have different prices.' }), ready ? button('Spend XP', () => api.openXp(), 'btn-accent') : button('Go to Freebies', () => goTo('freebies'), 'btn-accent')];
  }
  if (cur === 'concept') {
    const asked = ['char_concept', 'char_name', 'char_nature', 'char_demeanor', 'char_essence', 'char_court', 'char_legacies', 'char_life', 'char_death', ...identityOf(data.st).map(f => f.key)];
    return [
      askPerson(data.st), askMore(data.st, asked),
      data.steps[0].done ? null : button('Do the rest for me', () => { api.fill('concept', role()); drawSteps(); byId('stepNext').focus({ preventScroll: true }); }, '', 'fill')
    ].filter(Boolean);
  }
  if (cur === 'who') return [rule(whoRule(data.st)), ...api.cards(role()), humanType(data.st)?.key === 'Sorcerer' ? askTeacher(data.st) : null, data.st.splat === 'mage' ? askNames(data.st) : null, data.steps.find(s => s.key === 'who').done ? null : button('Choose for me', () => { api.fill('who', role()); drawSteps(); byId('stepNext').focus({ preventScroll: true }); }, '', 'fill')].filter(Boolean);
  const bloodAsk = () => el('section', { className: 'ask-block' }, el('h3', { textContent: 'How much Blood do you start with?' }), el('p', { textContent: data.c.noBlood ? 'This is the one die you roll while making a vampire. Roll it here, or use your own.' : `You start with ${bloodOf(data.st)} Blood.` }), button(data.c.noBlood ? 'Roll for Blood' : 'Roll again', () => api.blood(), data.c.noBlood && !data.c.traits.some(t => t.label === 'Disciplines' && t.left) ? 'btn-accent' : '', 'blood'));
  if (cur === 'freebies') {
    const before = data.steps.slice(0, data.steps.findIndex(s => s.key === 'freebies')).filter(s => !s.done && !s.optional), done = data.steps.find(s => s.key === 'freebies').done;
    if (before.length) return [ // prices depend on what the starting dots already cover
      el('p', { textContent: 'Freebies come last, because what they cost depends on the steps before. Still open:' }),
      el('ul', { className: 'step-review' }, ...before.map(s => el('li', { className: 'is-open' }, el('span', {}, el('b', { textContent: s.label }), el('small', { textContent: s.need })), button('Go there', () => goTo(s.key), 'btn-sm', `go-${s.key}`)))),
      before.every(s => s.bloodOnly) ? button('Roll for Blood', () => api.blood(), 'btn-accent', 'blood-before') : button('Finish those for me', () => { api.finish(role(), { freebies: false }); drawSteps(); }, 'btn-accent', 'finish-before')];
    if (!data.c.freebies.budget && data.c.freebies.left <= 0) return [el('p', { textContent: 'The book gives this kind of character no Freebies, so there is nothing to spend. Your Storyteller may allow Flaws, which give a few.' }), adviceBox(advice(data.st, data.c), data), ...xpRow(data), meritsOpen(data) ? askMerits(data.st) : el('button', { type: 'button', className: 'link-btn', textContent: 'Add a Merit or a Flaw (optional)', onclick: () => { merits = api.slot(); drawSteps(); } })].filter(Boolean);
    return [el('p', { textContent: 'Fifteen or so points to make them special. Buy anything you like, and go past 3 dots if you want.'.replace('Fifteen or so points', `${data.c.freebies.budget} points`) }), rule(freebieRule(data)), ...worthBuying(data), button(done ? 'See the list' : 'Show everything', () => api.freebies(), done ? '' : 'btn-accent', 'spend'), adviceBox(advice(data.st, data.c), data), ...fillRow(data), ...xpRow(data),
      meritsOpen(data) ? el('p', { className: 'helper-note', textContent: 'Merits cost points and Flaws give some back, 7 at most. Ask your Storyteller first. Each needs its name and its cost from the book.' }) : null, meritsOpen(data) ? askMerits(data.st) : el('button', { type: 'button', className: 'link-btn', textContent: 'Add a Merit or a Flaw (optional)', onclick: () => { merits = api.slot(); drawSteps(); } })].filter(Boolean);
  }
  if (cur === 'review') return review(data);
  if (cur === 'attributes') return [rule('1 is weak, 2 average, 3 good, 4 outstanding, 5 as good as people get. Tap a name to see what it does.'), rule(attributeRule(data)), rule(lookAhead(data.st, cur)), askSuits(data.st, cur), ...fillRow(data)].filter(Boolean);
  if (cur === 'abilities') return [rule('1 is a beginner, 2 does it regularly, 3 is an expert. Most stay at 0. Tap a name to see what it does.'), rule(lookAhead(data.st, cur)), askSuits(data.st, cur), askMageAbilities(data.st), data.steps.find(s => s.key === 'abilities').done ? adviceBox(advice(data.st, data.c, { soon: true }), data) : null, ...fillRow(data)].filter(Boolean);
  const step = data.steps.find(s => s.key === cur);
  const lists = Object.entries(listsOn(data.st)).filter(([, [kind]]) => step?.groups?.includes(kind));
  const choose = lists.map(([part, [kind]]) => { const full = data.c.traits.some(t => t.label === kind) && !data.c.traits.some(t => step.groups.includes(t.label) && t.left > 0), b = button(`${full ? 'Change' : 'Choose'} ${['Numina', 'Arts'].includes(kind) ? step.label : kind}`, () => api.list(part, role()), step.done || full ? '' : 'btn-accent'); b.dataset.act = `list-${part}`; return b; });
  const has = (g) => Boolean(step?.groups?.includes(g)), sorcerer = humanType(data.st)?.key === 'Sorcerer' && has('Numina');
  const listed = choose.length ? el('div', { className: 'step-choose' }, ...choose) : null;
  const own = [
    ...(sorcerer ? askPaths(data.st, listed) : lists.map(([part]) => askRows(data.st, part))), ...(has('Disciplines') ? askBlood(data.st) : []),
    ...(cur === 'powers' && addonOf(data.st) ? askKin(data.st) : []),
    ...(has('Gifts') ? askGifts(data.st) : []), ...(has('Focus') ? askFocus(data.st) : []), ...(has('Birthright') ? askBirthright(data.st) : []), ...(has('Passions') ? askTies(data.st) : [])
  ];
  const thin = /^You have \d+ powers/, tips = has('Numina') || has('Arcanoi') ? advice(data.st, data.c).filter(t => thin.test(t)) : [];
  if (data.st.splat === 'vampire' && has('Disciplines')) own.push(bloodAsk(), askWeakness(data.st));
  return [rule(step?.rule), placedNote(data.st, step), askWarnings(data.st, data.c, cur), step?.stepper ? stepper(step.stepper, data) : null, sorcerer ? null : askSuits(data.st, cur, step?.groups), sorcerer ? null : listed, ...own, adviceBox(tips, data), ...fillRow(data)].filter(Boolean);
}

let seen = null; // what the last drawing was made from
export function drawSteps() {
  if (!api) return;
  const on = api.guiding() && !api.playing() && !api.fresh() && !get();
  drawSheetWarnings(on || api.playing() || api.fresh());
  if (!on) drawBloodPaths();
  drawNames();
  const was = inSteps();
  document.body.classList.toggle('mode-steps', on);
  byId('stepBar').hidden = byId('stepNav').hidden = !on;
  byId('stepPanel').hidden = true;
  if (!on) { drawRanks(null); document.body.classList.remove('steps-bare'); shownFor = ''; if (was) api.relayout(); api.drawn(); return; }
  const data = seen = list();
  if (shownFor !== api.slot()) { shownFor = api.slot(); const begun = data.c.attributes.started || !data.c.identity.length && api.hasList(); cur = (left().slot === api.slot() && left().step) || data.steps.find(s => !s.done && !(s.optional && begun))?.key || 'review'; }
  const all = [...data.steps, { key: 'review', label: 'Review', groups: ['Story'], done: false, need: 'A last look before you play.' }];
  if (!all.some(s => s.key === cur)) cur = all[0].key;
  const at = all.findIndex(s => s.key === cur), now = all[at], next = all[at + 1];
  const root = byId(`splat-${data.st.splat}`);
  for (const k of root.children) {
    if (k.dataset.step !== 'groups') { k.classList.toggle('step-off', k.dataset.step !== cur || cur === 'concept' || (cur === 'freebies' && !meritsOpen(data))); continue; }
    let any = false;
    for (const col of k.children) { const here = Boolean(now.groups?.includes(col.dataset.group)) && !ASKED.includes(col.dataset.group) && !(col.dataset.group === 'Renown' && Object.keys(startingRenown(data.st)).length) && !(col.dataset.group === 'Story' && storyOf(byId(`${data.st.splat}_history`)?.value || '')); col.classList.toggle('step-off', !here); any ||= here; }
    k.classList.toggle('step-off', !any);
  }
  // on the page, not on this game's sheet: a mark left on another game's sheet once hid the dots of the one in view
  document.body.classList.toggle('steps-bare', ![...root.children].some(k => !k.classList.contains('step-off') && !k.classList.contains('not-in-steps')));

  const kept = document.activeElement?.closest('#stepBar, #stepNav, #stepPanel') ? document.activeElement.dataset.step || document.activeElement.dataset.act : '';
  byId('stepList').replaceChildren(...all.map(s => {
    const b = el('button', { type: 'button', onclick: () => goTo(s.key) }, el('span', { textContent: s.label }));
    b.dataset.step = s.key;
    if (s.done) { b.classList.add('is-done'); b.setAttribute('aria-label', `${s.label}, done`); }
    if (s.key === cur) b.setAttribute('aria-current', 'step');
    return b;
  }));
  const where = byId('stepWhere');
  where.replaceChildren(el('span', { textContent: `Step ${at + 1} of ${all.length}` }), el('b', { textContent: now.label }));
  const help = { attributes: 'Attributes', abilities: 'Abilities', freebies: 'Freebie Points', xp: 'Experience' }[cur];
  // a broken rule stands in full just below, so the bar only points at it
  const rules = warnings(data.st, data.c).filter(w => w.step === cur && w.stops && !w.agreed).map(w => `${w.text} (${w.page})`), rest = rules.reduce((t, r) => t.replace(r, ''), now.need).replace(/\s+/g, ' ').trim();
  const need = rules.length ? `${rest ? `${rest} ` : ''}${rules.length === 1 ? 'One rule' : `${rules.length} rules`} to look at below.` : now.need;
  if (byId('stepNeed').dataset.now !== `${cur}${need}`) {
    byId('stepNeed').dataset.now = `${cur}${need}`;
    byId('stepNeed').replaceChildren(need, ...(help && api.help(help) ? [' ', api.help(help)] : []));
  }
  const go = () => nextFrom(now, () => goTo(next.key));
  const nextBtn = byId('stepNext'), back = byId('stepBack');
  for (const b of [nextBtn]) { b.hidden = !next; b.textContent = next ? `Next: ${next.label}` : ''; b.onclick = go; b.classList.toggle('btn-accent', now.done); }
  back.hidden = at === 0;
  back.onclick = () => goTo(all[at - 1].key);
  const kids = [el('h2', { className: 'step-ask', textContent: askFor(cur, data.st.splat, humanType(data.st)?.key || '') }), ...panel(data)];
  byId('stepPanel').hidden = !kids.length;
  const typing = document.activeElement?.dataset?.act?.startsWith('mirror-') && shownStep === cur; // never redraw a field under the player's cursor
  shownStep = cur;
  if (!typing && !(cur === 'freebies' && askingXp && byId('stepPanel').querySelector('.step-xp') && byId('stepPanel').contains(document.activeElement))) byId('stepPanel').replaceChildren(...kids);
  markSuits(data.st, cur, now.groups);
  drawRanks(data);
  if (kept) document.querySelector(`#stepBar [data-step="${kept}"], [data-act="${kept}"]:not([hidden])`)?.focus({ preventScroll: true });
  byId('stepList').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  api.drawn();
}

/** Where this visitor was, so a reload comes back to the same question. */
const LEFT_KEY = 'wod_sheet_step_v1';
const left = () => { try { return JSON.parse(sessionStorage.getItem(LEFT_KEY) || '{}') || {}; } catch (e) { return {}; } };
const keep = () => { try { sessionStorage.setItem(LEFT_KEY, JSON.stringify({ slot: api.slot(), step: cur })); } catch (e) { /* the first open step will do */ } };

/** How far creation is, for the seal in the bar: { done, total, next }, without the steps nobody has to take. */
export function progress() {
  const data = inSteps() && seen ? seen : list();
  if (!data.c) return null;
  const must = data.steps.filter(s => !s.optional), next = must.find(s => !s.done);
  return { done: must.filter(s => s.done).length, total: must.length, next: next && { key: next.key, label: next.label }, finished: !next };
}

export function goTo(key, focus = true) {
  if (key !== cur) newVisit();
  cur = key;
  openList(false);
  keep();
  askingXp = false;
  drawSteps();
  scrollTo({ top: 0 });
  api.relayout();
  if (focus) (byId('stepWhere').offsetParent ? byId('stepWhere') : byId('stepList').querySelector('[aria-current]'))?.focus({ preventScroll: true });
}
/** After the "who are you" window: on to the first thing still open. */
export function afterWho() {
  if (inSteps() && ['concept', 'who'].includes(cur)) goTo(list().steps.find(s => !['concept', 'who'].includes(s.key) && !s.done)?.key || 'review');
}
/** Search and jump links can point at a part another step holds. */
export function revealInSteps(target) {
  if (!inSteps() || !target) return;
  const group = target.closest('[data-group]')?.dataset.group;
  const part = group ? course(api.capture()).find(s => s.groups.includes(group))?.key || 'none' : target.closest('[data-step]')?.dataset.step;
  if (!part) return;
  if (part === 'none') whole(true); else if (part !== cur) goTo(part, false);
}
/** The list of steps, folded to one line on phones. */
function openList(on) { document.body.classList.toggle('steps-open', on); byId('stepWhere').setAttribute('aria-expanded', String(on)); }
/** A character begun with "One step at a time" or Quick Start always gets the steps. */
export const begin = () => set(false);
export function whole(on) { set(on); shownFor = ''; drawSteps(); api.changed(); }

export function initSteps(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(tag);
  initAsk({ ...options, role, good: (keys) => { setRole(keys); const at = document.activeElement; if (at?.matches('input, textarea')) at.blur(); drawSteps(); }, redraw: () => drawSteps() });
  document.querySelectorAll('[data-act="whole"]').forEach(b => b.addEventListener('click', () => { whole(true); scrollTo({ top: 0 }); }));
  byId('stepWhere').addEventListener('click', () => openList(!document.body.classList.contains('steps-open')));
  byId('nextStepOne').addEventListener('click', () => whole(false));
  drawSteps();
}
