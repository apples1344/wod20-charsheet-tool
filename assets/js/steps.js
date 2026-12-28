/**
 * steps.js: guided creation. The real sheet, one part at a time, with a bar that says what is left.
 * It has no copy of the character: hiding the other parts is all it does, so leaving it loses nothing.
 */
import { computeCreation, nextStep } from './creation.js';
import { freebieOffers } from './buy.js';
import { freebieNote, groupOf } from './starting.js';
import { IDENTITY } from './identity.js';
import { canFill } from './fill.js';
import { course, courseGaps, kithDots, noLooks, stillBlank, whoRule, advice, abilitiesOf, lookAhead } from './course.js';
import { QUICK_ROLES } from './quickstart.js';
import { LISTS } from './lists.js';
import { askFor, example, TYPE_AHEAD } from './words.js';
import { humanType } from './human.js';

const WHOLE_KEY = 'wod_sheet_whole_v1'; // '1': the player prefers the whole sheet while creating
const get = () => { try { return localStorage.getItem(WHOLE_KEY) === '1'; } catch (e) { return false; } };
const set = (on) => { try { localStorage.setItem(WHOLE_KEY, on ? '1' : '0'); } catch (e) { /* this visit only */ } };
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const button = (textContent, onclick, cls = '') => el('button', { type: 'button', className: `btn ${cls}`.trim(), textContent, onclick });

/* ---------- what is done and what is left (no DOM) ---------- */

const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
const WHO_TAB = { mortal: 'Kind', vampire: 'Clan', werewolf: 'Birth', mage: 'Group', changeling: 'Kith' };
/** Changeling and Wraith sheets have no Concept line: any first word about the person counts. */
const hasConcept = (st) => (`${st.splat}_char_concept` in st.inputs ? ['char_concept'] : ['char_name', 'char_court', 'char_legacies', 'char_life', 'char_nature']).some(k => (st.inputs[`${st.splat}_${k}`] || '').trim());
function whoNeed(st, name) {
  const blank = [...(name ? [] : ['Name']), ...(st ? stillBlank(st).filter(b => b !== 'clan weakness') : [])];
  return blank.length ? `Still blank: ${andList(blank)}. ${blank.length > 1 ? 'They' : 'It'} can wait.` : 'Done.';
}

/** [{ key, label, done, need, optional }] in the order of the books. `affordable`: whether any Freebie Points can still buy something. */
export function guidedSteps(c, { affordable = true, name = '', xp = null, state = null } = {}) {
  if (!c) return [];
  const more = (n, what) => `${n} more ${n === 1 ? what : `${what}s`}`;
  const paid = freebieNote(c);
  const say = (...parts) => parts.filter(Boolean).join(' ');
  const block = (b, first, always = '') => (!b.started ? `Put ${b.priorities[0]} dots in your best group, ${b.priorities[1]} in the second and ${b.priorities[2]} in the third. ${first}`
    : say(b.left ? `${b.groups.map(g => `${g.name}: ${g.over ? `${g.over} from Freebies` : (g.left ? `${g.left} more` : 'done')}`).join(', ')}.` : 'All placed.', b.left ? always : '', paid));
  const beyond = Boolean(c.xp?.beyond);
  const st = state || { splat: c.splat, inputs: {}, dots: {} };
  const gaps = state ? courseGaps(st, c) : {};
  const middle = course(st).map(s => {
    const open = c.traits.filter(t => s.groups.includes(t.label) && t.left > 0), wrong = gaps[s.key] || [];
    const need = say(s.key === 'willpower' ? `Willpower ${st.dots.mortal_wp_dots || 0}.` : (open.length ? `${open.map(t => `${t.label === 'Numina' ? s.label : t.label}: ${more(t.left, 'dot')}`).join(', ')}.` : (wrong.length ? '' : 'All placed.')), ...wrong, paid);
    return { key: s.key, label: s.label, groups: s.groups, rule: s.rule, stepper: s.stepper, done: !open.length && !wrong.length, need };
  });
  const f = c.freebies;
  return [
    { key: 'concept', label: 'Concept', optional: true, done: Boolean(state ? hasConcept(st) : name), need: state ? whoNeed(st, name) : 'Done.' },
    ...(IDENTITY[c.splat] ? [{ key: 'who', label: WHO_TAB[c.splat], done: !c.identity.length, need: c.identity.length ? `Choose your ${andList(c.identity).replace(/^Type/, 'type')}.` : 'Done. You can change it at any time.' }] : []),
    { key: 'attributes', label: 'Attributes', done: c.attributes.started && !c.attributes.left, need: block(c.attributes, 'The first dot in each is free.') },
    { key: 'abilities', label: 'Abilities', done: c.abilities.started && !c.abilities.left, need: block(c.abilities, 'Max 3 each. Go higher in Freebies.', 'Max 3 each. Go higher in Freebies.') },
...middle,
    ...(c.splat === 'vampire' ? [{ key: 'blood', label: 'Blood', groups: ['Blood'], done: !c.noBlood, need: say(c.noBlood ? 'One ten-sided die says how much Blood you start with.' : 'Rolled.', state && stillBlank(st).includes('clan weakness') ? 'Write your clan\u2019s weakness below too: its page is in V20 p.48 to 73.' : '') }] : []),
    { key: 'freebies', label: 'Freebies', done: !gaps.freebies && (beyond || f.used >= f.budget || !affordable), need: say(...(gaps.freebies || []), beyond ? 'All spent, and some XP too.' : (f.left > 0 ? `${f.left} ${f.left === 1 ? 'point' : 'points'} left to spend on anything you like.` : (f.left < 0 ? `${-f.left} more than you have.` : 'All spent.'))) },
    // only for a character whose Storyteller gave XP to start with. Keeping some for later is fine.
    ...(xp?.earned ? [{ key: 'xp', label: 'XP', done: xp.left <= 0 || !xp.any, optional: true, need: `${xp.earned} XP, ${Math.max(0, xp.left)} left.${xp.left > 0 ? ' You can keep some for later.' : ''}` }] : [])
  ];
}

/* ---------- the page ---------- */

let api = null;
let cur = 'concept';
let shownFor = '';
const ROLE_KEY = 'wod_sheet_role_v1'; // { character: type }: what "Fill the rest" works from; none goes by the dots already there
let roles = {};
try { roles = JSON.parse(localStorage.getItem(ROLE_KEY) || '{}') || {}; } catch (e) { /* this visit only */ }
const role = () => roles[api.slot()] || '';
function setRole(key) {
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
  for (const f of IDENTITY[sp] || []) byId(`${sp}_${f.key}`)?.closest('.text-row')?.classList.add('not-in-steps'); // these are the next step
  for (const k of ['char_concept', 'char_name']) byId(`${sp}_${k}`)?.closest('.text-row')?.classList.add('not-in-steps'); // asked in the panel
  root.querySelector('.human-type')?.classList.add('not-in-steps');
  const focus = root.querySelector('.mage-focus');
  if (focus) { focus.dataset.step = 'groups'; focus.children[0].dataset.group = 'Focus'; }
}

export const inSteps = () => document.body.classList.contains('mode-steps');
const list = () => {
  const st = api.capture(), c = computeCreation(st);
  const ready = c && c.freebies.left > 0 && !c.xp?.beyond && !nextStepBefore(c);
  return { st, c, steps: guidedSteps(c, { affordable: ready ? freebieOffers(st, api.traits()).offers.length > 0 : true, name: st.inputs[`${st.splat}_char_name`]?.trim(), xp: api.xp(), state: st }) };
};
const nextStepBefore = (c) => { const n = nextStep(c); return Boolean(n) && n.target !== 'freebies'; };

const STORY = 'What do you want?\n\nWho would miss you?\n\nWhat are you afraid of?\n';
/** The person, in a few lines, then what is still open. */
function review({ st, steps, c }) {
  const get = (k) => (st.inputs[`${st.splat}_${k}`] || '').trim(), name = get('char_name');
  const all = api.traits(), of = (label) => c.traits.some(t => t.label === label) ? all.filter(t => t.val > 0 && groupOf(st, t.id, t.name)?.label === label) : [];
  const rated = all.filter(t => /_(attr|(custom_)?abi)_/.test(t.id)), say = (l) => l.map(t => `${t.name} ${t.val}`).join(', ');
  const best = rated.filter(t => t.val >= 3).sort((a, b) => b.val - a.val).slice(0, 5), weak = rated.filter(t => /_attr_/.test(t.id) && t.val <= 1);
  const powers = ['Disciplines', 'Numina', 'True Faith', 'Gifts', 'Spheres', 'Arts', 'Realms', 'Arcanoi'].flatMap(of), has = of('Backgrounds');
  const born = st.splat === 'werewolf' ? [get('char_breed'), get('char_auspice'), get('char_tribe')] : (IDENTITY[st.splat] || []).map(f => get(f.key)).filter(v => v !== 'Ordinary');
  const lines = [['Best at', say(best)], ['Weak spots', weak.map(t => t.name).join(', ')], ['Powers', say(powers)], ['Has', say(has)], ['Starts with', c.pools.filter(p => p.value > 0).map(p => `${p.label} ${p.value}`).join(', ')]].filter(([, v]) => v);
  const open = steps.filter(s => !s.done && !s.optional), tips = advice(st, c), special = noSpecialty(), blank = stillBlank(st);
  const story = byId(`${st.splat}_history`);
  return [
    el('p', { className: 'meet-line' }, el('strong', { textContent: name || 'Someone without a name yet' }), [get('char_concept'), ...born].filter(Boolean).map(x => `, ${x}`).join('') + '.'),
    lines.length ? el('dl', { className: 'meet' }, ...lines.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])) : null,
    open.length ? el('div', { className: 'step-open' }, el('h3', { textContent: `Not finished: ${open.length}` }), el('ul', { className: 'step-review' }, ...open.map(s => el('li', { className: 'is-open' }, el('span', {}, el('b', { textContent: s.label }), el('small', { textContent: s.need })), button('Fix', () => goTo(s.key), 'btn-sm')))), el('p', { className: 'helper-note', textContent: 'You can play anyway and come back.' })) : el('p', { className: 'meet-done', textContent: 'Everything is in place.' }),
    adviceBox(tips),
    special.length ? el('p', { className: 'helper-note', textContent: `At 4 dots or more a trait has a specialty: a narrow part of it where 10s count twice. Write one beside ${andList(special)}.` }) : null,
    blank.length ? el('p', { className: 'helper-note', textContent: `Still blank: ${andList(blank)}.` }) : null,
    el('p', { className: 'step-rule', textContent: 'Now the part that makes people remember them. Answer three questions below, one line each is plenty: what do they want, who would miss them, what are they afraid of?' }),
    story && !story.value.trim() ? button('Write the three questions down', () => { story.value = STORY; story.dispatchEvent(new Event('input', { bubbles: true })); drawSteps(); story.focus(); }) : null,
    el('div', { className: 'card-foot' }, button('Play at the table', () => api.play(), open.length ? '' : 'btn-accent'), button('Download a copy', () => api.download()))
  ].filter(Boolean);
}
/** What a Storyteller would point out. Never a rule, and it says so. */
const adviceBox = (tips) => (tips.length ? el('div', { className: 'step-advice' }, el('b', { textContent: 'Advice, not rules' }), el('ul', {}, ...tips.map(textContent => el('li', { textContent })))) : null);

/** "Fill the rest for me", and "Try another" once it has. Places only what this step still has to give. */
function fillRow(data) {
  const step = data.steps.find(s => s.key === cur);
  if (!canFill(cur, step?.groups)) return [];
  if (data.st.splat === 'wraith' && cur === 'backgrounds' && !Object.keys(data.st.inputs).some(k => /^wraith_adv_0_\d+_name$/.test(k) && data.st.inputs[k].trim())) return []; // no list to choose from: that book was not opened
  const again = last?.slot === api.slot() && last.step === cur ? last : null;
  const type = el('select', { onchange: () => { setRole(type.value); } }, el('option', { value: '', textContent: 'To suit my dots' }), ...QUICK_ROLES.map(r => el('option', { value: r.key, textContent: r.label })));
  type.value = role();
  type.dataset.act = 'type';
  const run = (redo) => () => {
    const f = redo ? api.refill(again, cur, role(), step.groups) : api.fill(cur, role(), step.groups);
    if (!redo && f.before === f.after) { last = null; api.toast(f.notes[0] || 'Nothing left to place here.'); return; }
    last = { ...f, slot: api.slot(), step: cur };
    drawSteps();
  };
  const go = step.done ? null : button('Fill the rest for me', run(false));
  const redo = again ? button('Try another', run(true)) : null;
  if (!go && !redo) return [];
  if (go) go.dataset.act = 'fill';
  if (redo) redo.dataset.act = 'refill';
  return [
    el('div', { className: 'step-fill' }, el('label', {}, el('span', { textContent: 'Type' }), type), go, redo),
    again ? el('p', { className: 'helper-note', role: 'status', textContent: ['Change any dot you like, or press Undo at the top.', ...again.notes].join(' ') }) : null
  ].filter(Boolean);
}

const rule = (textContent) => (textContent ? el('p', { className: 'step-rule', textContent }) : null);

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
  return el('div', { className: 'step-fill step-count' }, el('b', { textContent: name }),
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
  return [st.splat !== 'mortal' ? FREEBIE_RULE[st.splat] : { Psychic: 'A power stops at half your Willpower, so raise Willpower first.', Sorcerer: 'A Path stops at the Ability it is based on. A ritual beyond one per Path dot costs 3.', 'True Faith': 'Your first dot of True Faith costs 7, and adds 1 Willpower.' }[type], starts ? `You have ${starts}.` : ''].filter(Boolean).join(' ');
};
/** Every book: an Attribute or Ability at 4 or more has a specialty. */
const noSpecialty = () => api.traits().filter(t => /_(attr|abi)_/.test(t.id) && t.val >= 4 && t.specInputId && !t.spec).map(t => t.name);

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

/** A line of the sheet, shown large where the question is asked. It writes straight to the sheet. */
function mirror(sp, key, label, placeholder) {
  const field = byId(`${sp}_${key}`);
  if (!field) return null;
  const n = el('input', { type: 'text', value: field.value, placeholder, maxLength: 80, autocomplete: 'off' });
  n.dataset.act = `mirror-${key}`;
  n.addEventListener('input', () => { field.value = n.value; field.dispatchEvent(new Event('input', { bubbles: true })); });
  return el('label', {}, el('span', { textContent: label }), n);
}

function panel(data) {
  if (cur === 'xp') {
    const ready = data.steps.find(s => s.key === 'freebies').done;
    return [el('p', { textContent: ready ? 'Raise anything you can afford. Each purchase is written in your XP log.' : 'Spend your Freebie Points first: the two have different prices.' }), ready ? button('Spend XP', () => api.openXp(), 'btn-accent') : button('Go to Freebies', () => goTo('freebies'), 'btn-accent')];
  }
  if (cur === 'concept') {
    const chosen = QUICK_ROLES.find(r => r.key === role());
    return [
      el('p', { textContent: 'A few words are enough. Everything after this gets easier once you know the person.' }),
      el('div', { className: 'concept-fields' }, mirror(data.st.splat, 'char_concept', 'Concept', `Like \u201c${example(data.st.splat)}\u201d`), mirror(data.st.splat, 'char_name', 'Name', 'You can decide later')),
      el('p', { className: 'chip-title', id: 'roleTitle', textContent: 'Closest to which type? It only guides what the site suggests.' }),
      el('div', { className: 'role-chips' }, ...QUICK_ROLES.map(r => { const b = button(r.label, () => { setRole(role() === r.key ? '' : r.key); drawSteps(); }, 'btn-sm'); b.dataset.act = `role-${r.key}`; b.title = r.blurb; b.setAttribute('aria-pressed', String(r.key === role())); return b; })),
      el('p', { className: 'helper-note', textContent: chosen ? chosen.blurb : 'Skip this if none fits.' })
    ];
  }
  if (cur === 'who') return [rule(whoRule(data.st)), ...api.cards()].filter(Boolean);
  if (cur === 'blood') return [el('p', { textContent: data.c.noBlood ? 'This is the one die you roll while making a vampire. Roll it here, or use your own.' : 'You have your starting Blood.' }), button(data.c.noBlood ? 'Roll for Blood' : 'Roll again', () => api.blood(), data.c.noBlood ? 'btn-accent' : '')];
  if (cur === 'freebies') return [el('p', { textContent: 'Buy anything you like, and go past 3 dots if you want. The list shows each price.' }), rule(freebieRule(data)), button(data.steps.find(s => s.key === 'freebies').done ? 'See the list' : 'Spend points', () => api.freebies(), data.steps.find(s => s.key === 'freebies').done ? '' : 'btn-accent'), adviceBox(advice(data.st, data.c)), ...fillRow(data), ...xpRow(data), el('p', { className: 'helper-note', textContent: 'Merits cost points and Flaws give some back, 7 at most. Ask your Storyteller first, then write them below.' })].filter(Boolean);
  if (cur === 'review') return review(data);
  if (cur === 'attributes') return [rule('1 is weak, 2 is average, 3 is good, 4 is outstanding and 5 is as good as people get. Tap a name to see what it does.'), rule(attributeRule(data)), rule(lookAhead(data.st, cur)), ...fillRow(data)].filter(Boolean);
  if (cur === 'abilities') return [rule('0 is never learned, 1 a beginner, 2 does it regularly, 3 an expert others ask for help. Most stay at 0. Tap a name to see what it does.'), rule(lookAhead(data.st, cur)), ...fillRow(data)].filter(Boolean);
  const step = data.steps.find(s => s.key === cur);
  const lists = Object.entries(LISTS[data.st.splat] || {}).filter(([, [kind]]) => step?.groups?.includes(kind));
  const choose = lists.map(([part, [kind]]) => { const b = button(`Choose ${kind === 'Numina' ? step.label : kind}`, () => api.list(part), step.done ? '' : 'btn-accent'); b.dataset.act = `list-${part}`; return b; });
  if (step?.groups?.includes('Gifts')) choose.push(button('Write down three Gifts', () => api.gifts(), step.done ? '' : 'btn-accent'));
  const paths = humanType(data.st)?.key === 'Sorcerer' && step?.groups?.includes('Numina') ? api.paths(abilitiesOf(data.st)) : [];
  return [rule(step?.rule), step?.stepper ? stepper(step.stepper, data) : null, choose.length ? el('div', { className: 'step-choose' }, ...choose) : null, paths.length ? el('div', { className: 'path-abilities' }, el('b', { textContent: 'Based on' }), ...paths) : null, ...fillRow(data)].filter(Boolean);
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
  if (shownFor !== api.slot()) { shownFor = api.slot(); const begun = data.c.attributes.started || !data.c.identity.length && api.hasList(); cur = (left().slot === api.slot() && left().step) || data.steps.find(s => !s.done && !(s.optional && begun))?.key || 'review'; }
  const all = [...data.steps, { key: 'review', label: 'Review', groups: ['Story'], done: false, need: 'A last look before you play.' }];
  if (!all.some(s => s.key === cur)) cur = all[0].key;
  const at = all.findIndex(s => s.key === cur), now = all[at], next = all[at + 1];
  const root = byId(`splat-${data.st.splat}`);
  for (const k of root.children) {
    if (k.dataset.step !== 'groups') { k.classList.toggle('step-off', k.dataset.step !== cur); continue; }
    let any = false;
    for (const col of k.children) { const here = Boolean(now.groups?.includes(col.dataset.group)); col.classList.toggle('step-off', !here); any ||= here; }
    k.classList.toggle('step-off', !any);
  }
  root.classList.toggle('step-bare', ['who', 'willpower', 'xp'].includes(cur));

  const kept = document.activeElement?.closest('#stepBar, #stepNav, #stepPanel') ? document.activeElement.dataset.step || document.activeElement.dataset.act : '';
  byId('stepList').replaceChildren(...all.map(s => {
    const b = el('button', { type: 'button', onclick: () => goTo(s.key) }, el('span', { textContent: s.label }));
    b.dataset.step = s.key;
    if (s.done) { b.classList.add('is-done'); b.setAttribute('aria-label', `${s.label}, done`); }
    if (s.key === cur) b.setAttribute('aria-current', 'step');
    return b;
  }));
  const help = { attributes: 'Attributes', abilities: 'Abilities', freebies: 'Freebie Points', xp: 'Experience' }[cur];
  if (byId('stepNeed').dataset.now !== `${cur}${now.need}`) {
    byId('stepNeed').dataset.now = `${cur}${now.need}`;
    byId('stepNeed').replaceChildren(now.need, ...(help && api.help(help) ? [' ', api.help(help)] : []));
  }
  const go = () => goTo(next.key);
  const nextBtn = byId('stepNext'), nextBottom = byId('stepNextBottom'), back = byId('stepBack');
  for (const b of [nextBtn, nextBottom]) { b.hidden = !next; b.textContent = next ? `Next: ${next.label}` : ''; b.onclick = go; b.classList.toggle('btn-accent', now.done); }
  back.hidden = at === 0;
  back.onclick = () => goTo(all[at - 1].key);
  const kids = [el('h2', { className: 'step-ask', textContent: askFor(cur, data.st.splat, humanType(data.st)?.key === 'Psychic') }), ...panel(data)];
  byId('stepPanel').hidden = !kids.length;
  const typing = document.activeElement?.dataset?.act?.startsWith('mirror-') && shownStep === cur; // never redraw a field under the player's cursor
  shownStep = cur;
  if (!typing && !(cur === 'freebies' && askingXp && byId('stepPanel').querySelector('.step-xp') && byId('stepPanel').contains(document.activeElement))) byId('stepPanel').replaceChildren(...kids);
  if (kept) document.querySelector(`#stepBar [data-step="${kept}"], [data-act="${kept}"]:not([hidden])`)?.focus({ preventScroll: true });
  byId('stepList').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

/** Where this visitor was, so a reload comes back to the same question. */
const LEFT_KEY = 'wod_sheet_step_v1';
const left = () => { try { return JSON.parse(sessionStorage.getItem(LEFT_KEY) || '{}') || {}; } catch (e) { return {}; } };
const keep = () => { try { sessionStorage.setItem(LEFT_KEY, JSON.stringify({ slot: api.slot(), step: cur })); } catch (e) { /* the first open step will do */ } };

export function goTo(key, focus = true) {
  cur = key;
  keep();
  askingXp = false;
  drawSteps();
  scrollTo({ top: 0 });
  api.relayout();
  if (focus) byId('stepList').querySelector('[aria-current]')?.focus({ preventScroll: true });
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
export function whole(on) { set(on); shownFor = ''; drawSteps(); api.changed(); }

/** Names to pick from while typing a Nature, a Court or an Essence. Anything else can still be written. */
function typeAhead() {
  for (const [sp, fields] of Object.entries(TYPE_AHEAD)) for (const [key, names] of Object.entries(fields)) {
    const field = byId(`${sp}_${key}`), id = `names_${sp}_${key}`;
    if (!field || field.hasAttribute('list')) continue;
    document.body.append(el('datalist', { id }, ...names.map(value => el('option', { value }))));
    field.setAttribute('list', id);
  }
}

export function initSteps(options) {
  api = options;
  document.querySelectorAll('.splat-container').forEach(tag);
  typeAhead();
  document.querySelectorAll('[data-act="whole"]').forEach(b => b.addEventListener('click', () => { whole(true); scrollTo({ top: 0 }); }));
  byId('nextStepOne').addEventListener('click', () => whole(false));
  drawSteps();
}
