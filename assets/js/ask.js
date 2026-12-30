/**
 * ask.js: the questions inside a step that used to be empty boxes on the sheet. Everything is picked from a list with a
 * plain line beside it, or typed where only the player can know. Answers go straight to the sheet; nothing is kept here.
 */
import { sensible } from './sense.js';
import { wordsFor, TYPE_AHEAD, example } from './words.js';
import { listsOn, rowsOn, setRow, giftSources, giftNames, giftPage, clanOf } from './lists.js';
import { startingLimit } from './starting.js';
import { computeCreation } from './creation.js';
import { humanType } from './human.js';
import { typeOf, hasVitae, donorClan, heritageOf, KITH_BIRTHRIGHTS, birthrightLine, bloodCap } from './addons.js';
import { pathParts, abilitiesOf, findAbility, MAGIC_ABILITIES, ritualList, ritualLine, joinRituals, instrumentList, ritualDots, liveWarnings } from './course.js';
import { PRACTICE_ABILITIES, practices, practiceOf, withPractice, withUsual, suits, pathFacts, EFFECTS, effectsIn, effectCost, BLOOD_PATHS, ASSAMITE_PATHS, magicOf, isAssamite, readPaths, writePaths, agree, MAGE_ABILITIES, abilityKey } from './paths.js';
import { ownName, callIt, setName, groupNames, usesGroupNames, setGroupNames } from './names.js';
import { readConcept } from './concept.js';
import { QUICK_ROLES, keysOf } from './quickstart.js';
import { ideaFor, focusFor, affinityChoices, fixAffinity, planRituals, magicAbility } from './people.js';
import { suitAttributes, suitAbilities, suitBackgrounds, suitPowers, suitGifts, suitSpheres, suitRealms, suitSocieties, suitPractices, suitMerits, mindOf } from './suggest.js';
import { ARCHETYPES, ESSENCES, COURTS, LEGACIES, GOOD_LEGACIES, DARK_LEGACIES, PARADIGMS, PRACTICES, INSTRUMENTS, FELLOWSHIPS, fellowshipOf, ON_YOUR_OWN, CAST_ATTRIBUTES, ritualsFor, ANTITHESES, ANIMALS, FEELINGS, PASSION_IDEAS, FETTER_IDEAS, weakPicks, weaknessText, ideasFor } from './starters.js';

let api = null;
export const initAsk = (options) => { api = options; };
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const act = (n, key) => { n.dataset.act = key; return n; };
const button = (textContent, onclick, cls = '', key = '') => { const b = el('button', { type: 'button', className: `btn ${cls}`.trim(), textContent, onclick }); return key ? act(b, key) : b; };
const text = (st, key) => String(st.inputs[`${st.splat}_${key}`] || '').trim();
const plain = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

/** Changes the sheet in one go, so that Undo takes it back in one go. */
function write(change) {
  const before = api.capture(), st = { ...before, inputs: { ...before.inputs }, dots: { ...before.dots } };
  change(st);
  api.replace(st, before);
}
const setText = (key, value) => write(st => { st.inputs[`${st.splat}_${key}`] = value; });

/* ---------- pieces ---------- */

const ODD = 'That is not an answer yet. A few real words are enough, or pick one from the list.';
const typing = new Set(); // lines whose player chose to write their own

/** A typed line. It says so when what is there is not an answer. */
function typed({ key, label, placeholder = '', least = 3, idea, optional = false, sub, wide = false, live = null }) {
  const st = api.capture(), field = byId(`${st.splat}_${key}`);
  if (!field) return null;
  const odd = el('small', { className: 'ask-odd', textContent: ODD });
  const n = act(el('input', { type: 'text', value: field.value, placeholder, maxLength: 80, autocomplete: 'off' }), `mirror-${key}`);
  const check = () => { odd.hidden = !n.value.trim() || sensible(n.value, least); };
  n.addEventListener('input', () => { field.value = n.value; field.dispatchEvent(new Event('input', { bubbles: true })); odd.hidden = odd.hidden || sensible(n.value, least); live?.(n.value); });
  n.addEventListener('blur', check);
  check();
  const line = el('label', { className: 'ask-line' }, el('span', { textContent: optional ? `${label} (optional)` : label }), n);
  return el('div', { className: `ask-field${wide ? ' ask-wide' : ''}` }, line, idea ? button('Suggest', () => { if (/char_(concept|life)$/.test(key)) { thoughts = thoughts === api.slot() ? '' : api.slot(); document.activeElement?.blur(); api.redraw(); return; } setText(key, ideaFor(api.capture(), key, api.role())); }, 'btn-sm ask-idea', `idea-${key}`) : null, odd, sub || null);
}

/** One choice from a list, with its line underneath, and a way to write something else. */
function choose({ key, label, value, options, groups, pick, own = true, hint = '' }) {
  const all = groups ? groups.flatMap(g => g.options) : options, known = all.find(([v]) => plain(v) === plain(value));
  const write_ = own && (typing.has(key) || (value && !known));
  const opt = ([v, , shown]) => el('option', { value: v, textContent: shown || v });
  const n = act(el('select', {}, el('option', { value: '', textContent: 'Choose one' }), ...(groups ? groups.filter(g => g.options.length).map(g => el('optgroup', { label: g.label }, ...g.options.map(opt))) : options.map(opt)), own ? el('option', { value: '*own', textContent: 'Write my own' }) : null), key);
  n.value = write_ ? '*own' : (known ? known[0] : '');
  n.addEventListener('change', () => {
    if (n.value === '*own') { typing.add(key); api.redraw(); document.querySelector(`[data-act="own-${key}"]`)?.focus(); return; }
    typing.delete(key);
    pick(n.value);
  });
  const mine = write_ ? act(el('input', { type: 'text', value: known ? '' : value || '', maxLength: 80, autocomplete: 'off', placeholder: 'Write it here' }), `own-${key}`) : null;
  if (mine) { mine.setAttribute('aria-label', `${label}, your own`); mine.addEventListener('change', () => { if (!sensible(mine.value)) { odd.hidden = false; return; } typing.delete(key); pick(mine.value.trim()); }); }
  const odd = el('small', { className: 'ask-odd', textContent: ODD, hidden: !mine || !value || sensible(value) });
  const line = known ? known[1] : hint;
  return el('div', { className: 'ask-field' }, el('label', { className: 'ask-line' }, el('span', { textContent: label }), n), mine, line ? el('small', { className: 'ask-word', textContent: line }) : null, odd);
}

/** A question with a number, so a long step reads as a few short ones. */
const question = (title, note, ...kids) => el('section', { className: 'ask-block' }, el('h3', { textContent: title }), note ? el('p', { className: 'helper-note', textContent: note }) : null, ...kids);
const chips = (list, on, run, key) => el('div', { className: 'role-chips' }, ...list.map(([v, shown]) => { const b = button(shown || v, () => run(v), 'btn-sm', `${key}-${plain(v) || v}`); b.setAttribute('aria-pressed', String(on(v))); return b; }));

/* ---------- "Suits you": a few ideas, each with its reason ---------- */

const SUITS_KEY = 'wod_sheet_suits_v1'; // '0': the player would rather not see them
export const suitsOn = () => { try { return localStorage.getItem(SUITS_KEY) !== '0'; } catch (e) { return true; } };
const showSuits = (on) => { try { localStorage.setItem(SUITS_KEY, on ? '1' : '0'); } catch (e) { /* this visit only */ } api.redraw(); document.querySelector('[data-act="suits"]')?.focus({ preventScroll: true }); };
/** items: [{ name, why }]. `run(item)` takes one. Nothing at all when there is no good reason for any. */
function suitBox(items, run, { note = 'Only ideas. You choose.', tag = '+1 dot' } = {}) {
  if (!items.length) return null;
  if (!suitsOn()) return act(el('button', { type: 'button', className: 'link-btn suit-show', textContent: 'Show ideas that suit me', onclick: () => showSuits(true) }), 'suits');
  return el('section', { className: 'suit-box' }, el('div', { className: 'suit-head' }, el('b', { textContent: 'Suits you' }), el('span', { textContent: note }), act(el('button', { type: 'button', className: 'link-btn', textContent: 'Hide', title: 'Hide these ideas in every step', onclick: () => showSuits(false) }), 'suits')),
    el('div', { className: 'choice-grid' }, ...items.map(x => act(el('button', { type: 'button', className: 'choice-card', onclick: () => run(x) }, el('strong', { textContent: callIt(api.capture(), x.name) }), el('span', { textContent: x.why.replace(/^./, c => c.toUpperCase()) }), el('small', { textContent: [x.page, x.tag || tag].filter(Boolean).join(' \u00b7 ') })), `suit-${plain(x.name)}`))));
}
/** Puts one dot of an idea on the sheet, the same way the lists do. */
function takeSuit(x) {
  write(st => {
    if (x.id) { st.dots[x.id] = (Number(st.dots[x.id]) || 0) + 1; return; }
    const now = rowsOn(st, x.part).find(r => r.name === x.name || pathParts(r.name).path === x.name), sorcerer = listsOn(st)[x.part]?.[0] === 'Numina' && humanType(st)?.key === 'Sorcerer';
    const best = sorcerer && !now ? magicAbility(st, x.name) : null; // worked with your best magic Ability until you say otherwise
    setRow(st, x.part, now?.name || (best ? `${x.name} (${best.name})` : x.name), (now?.dots || 0) + 1);
    if (sorcerer) { planRituals(st, { add: false }); if (!affinityChoices(st).some(p => p === st.inputs.mortal_affinity) && rowsOn(st, x.part).length < 2) fixAffinity(st); }
  });
}
/** The ideas of this visit to a step. They hold still while dots change, so nothing moves under the finger. */
let ideas = { key: '', list: [] };
function ideasOf(st, step, groups = []) {
  const key = `${api.slot()}|${step}|${api.role()}|${ideas.visit || 0}`;
  if (ideas.key === key) return ideas.list;
  const o = { role: api.role(), traits: api.traits() };
  ideas = { ...ideas, key, list: (step === 'attributes' ? suitAttributes(st, o) : (step === 'abilities' ? suitAbilities(st, o) : (groups.includes('Spheres') ? suitSpheres(st, o) : []))).filter(x => x.id), open: null };
  if (ideas.open === null) ideas.open = ideas.list[0]?.id || '';
  return ideas.list;
}
export const newVisit = () => { ideas.visit = (ideas.visit || 0) + 1; openQ = null; };
/** Puts "suits you" beside the traits, and the reason under the one that is open. */
export function markSuits(st, step, groups = []) {
  const root = byId(`splat-${st.splat}`), list = suitsOn() && (step === 'attributes' || step === 'abilities' || groups.includes('Spheres')) ? ideasOf(st, step, groups) : [];
  const said = `${st.splat}|${list.map(x => x.id).join()}|${list.length ? ideas.open : ''}`;
  if (markSuits.said === said && document.querySelectorAll('.sheet-wrapper .suit-mark').length === list.length) return;
  markSuits.said = said;
  document.querySelectorAll('.sheet-wrapper :is(.suit-mark, .suit-why)').forEach(n => n.remove());
  for (const x of list) {
    const row = root.querySelector(`.dots-container[data-id="${x.id}"]`)?.closest('.trait-row, .trait-flex-row'), label = row?.querySelector('.trait-label, .trait-name-input');
    if (!label) continue;
    const on = ideas.open === x.id, b = act(el('button', { type: 'button', className: 'suit-mark no-print', textContent: 'suits you', onclick: (e) => { e.stopPropagation(); ideas.open = on ? '' : x.id; markSuits(api.capture(), step, groups); document.querySelector(`[data-act="why-${x.id}"]`)?.focus({ preventScroll: true }); } }), `why-${x.id}`);
    b.setAttribute('aria-expanded', String(on));
    label.after(b);
    if (on) row.after(el('p', { className: 'suit-why no-print', textContent: `${x.why.replace(/^./, c => c.toUpperCase())}.`.replace(/\.\.$/, '.') }));
  }
}
/** The ideas for one step: its key, the trait groups it holds. */
export function askSuits(st, step, groups = []) {
  const o = { role: api.role(), traits: api.traits() }, has = (g) => groups.includes(g), part = Object.keys(listsOn(st)).find(p => groups.includes(listsOn(st)[p][0]));
  if (step === 'attributes' || step === 'abilities' || has('Spheres')) { // marked on the traits themselves
    if (!suitsOn()) return suitBox([{}], null);
    return ideasOf(st, step, groups).length ? el('p', { className: 'suit-legend' }, el('span', { className: 'suit-mark', textContent: 'suits you' }), ' marks a few ideas. Tap one to see why. ', act(el('button', { type: 'button', className: 'link-btn', textContent: 'Hide', title: 'Hide these ideas in every step', onclick: () => showSuits(false) }), 'suits')) : null;
  }
  if (has('Backgrounds')) return suitBox(suitBackgrounds(st, o), takeSuit);
  const powers = part ? suitPowers(st, part, o) : [];
  return suitBox([...powers, ...(powers.length ? [] : suitRealms(st, o))], takeSuit, ['Powers', 'Bestowments'].some(has) ? { tag: 'Take it' } : {});
}
/** Merits and Flaws, once the player has asked for them. */
export function askMerits(st) {
  const items = suitMerits(st, { role: api.role() }).map(x => ({ ...x, tag: x.flaw ? `Flaw, gives ${x.cost} back` : `Merit, costs ${x.cost}` }));
  return suitBox(items, x => write(n => {
    const kind = x.flaw ? 'flaw' : 'merit', at = Object.keys(n.inputs).map(k => k.match(new RegExp(`^${n.splat}_${kind}_(\\d+)_name$`))).filter(Boolean).map(m => Number(m[1])).sort((a, b) => a - b);
    const free = at.find(i => !String(n.inputs[`${n.splat}_${kind}_${i}_name`]).trim() && !String(n.inputs[`${n.splat}_${kind}_${i}_cost`] || '').trim()) ?? (at.length ? at[at.length - 1] + 1 : 0);
    n.inputs[`${n.splat}_${kind}_${free}_name`] = x.name; n.inputs[`${n.splat}_${kind}_${free}_cost`] = String(x.cost);
    n[`${kind}Count`] = Math.max(Number(n[`${kind}Count`]) || 0, free + 1);
  }), { note: 'A few easy ones. The books have many more.' });
}

/* ---------- who ---------- */

const lines = (o) => Object.entries(o);
let thoughts = ''; // the character whose player asked for example concepts
/** How the concept was read, said out loud: a wrong reading is seen, and an unknown one is never quietly ignored. */
function readingOf(st, value) {
  if (!sensible(value)) return '';
  const job = readConcept(value, text(st, 'char_occupation'));
  if (job) return `Read as \u201c${job.word}\u201d: ${job.attrs[0]} and ${job.abis[0]} come first.`;
  return api.role() ? 'The site doesn\u2019t know this one, so it goes by what you picked below.' : 'The site doesn\u2019t know this one yet. Pick what they are good at below, and it goes by that.';
}
/** "What are they good at?": up to three, the first one first. Never needed. */
function goodAt(st, hasConcept) {
  const now = keysOf(api.role()), full = now.length >= 3;
  return el('div', { className: 'ask-field ask-wide good-at' }, el('b', { textContent: 'What are they good at?' }), el('small', { textContent: `Pick up to three, or skip it. The first counts most${hasConcept ? ', after your concept' : ''}. It guides the ideas and limits nothing.` }),
    el('div', { className: 'role-chips' }, ...QUICK_ROLES.map(r => {
      const at = now.indexOf(r.key), b = button(r.good, () => api.good(at < 0 ? [...now, r.key] : now.filter(k => k !== r.key)), 'btn-sm', `role-${r.key}`);
      b.title = r.blurb; b.disabled = at < 0 && full; b.setAttribute('aria-pressed', String(at >= 0));
      if (at >= 0 && now.length > 1) b.prepend(el('span', { className: 'good-rank', textContent: String(at + 1) }));
      return b;
    })));
}
/** Name, concept and the rest of the first page. */
export function askPerson(st) {
  const sp = st.splat, role = api.role(), out = [];
  const idea = { vampire: 'char_concept', mortal: 'char_concept', werewolf: 'char_concept', mage: 'char_concept', wraith: 'char_life' }[sp];
  if (idea) {
    const word = el('small', { className: 'ask-reading', textContent: readingOf(st, text(st, idea)) });
    word.setAttribute('role', 'status');
    const ideas_ = thoughts === api.slot() ? chips(ideasFor(role || mindOf(st)).map(v => [v]), v => v === text(st, idea), v => setText(idea, v), 'thought') : null;
    const live = (value) => { word.textContent = readingOf(st, value); ideas_?.querySelectorAll('.btn').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === value.trim()))); };
    out.push(typed({ key: idea, label: sp === 'wraith' ? 'Who you were' : 'Concept, in one to three words', placeholder: `Like \u201c${example(sp)}\u201d`, idea: true, wide: true, live, sub: el('div', { className: 'ask-with' }, word, ideas_) }));
  }
  out.push(goodAt(st, Boolean(idea)));
  out.push(typed({ key: 'char_name', label: 'Name', least: 2, idea: true }));
  if (sp === 'wraith') out.push(typed({ key: 'char_death', label: 'How you died', idea: true }));
  const names = TYPE_AHEAD[sp] || {};
  const nature = (names.char_nature || (sp === 'wraith' ? Object.keys(ARCHETYPES) : null))?.map(n => [n, ARCHETYPES[n]]);
  if (nature) {
    out.push(choose({ key: 'char_nature', label: 'Nature: who you really are', value: text(st, 'char_nature'), options: nature, pick: v => setText('char_nature', v), hint: 'Living up to it can give Willpower back.' }));
    out.push(choose({ key: 'char_demeanor', label: 'Demeanor: how you act', value: text(st, 'char_demeanor'), options: nature, pick: v => setText('char_demeanor', v), hint: 'The face you show. It may be the same as your Nature.' }));
  }
  if (sp === 'mage') out.push(choose({ key: 'char_essence', label: 'Essence: what drives your magic', value: text(st, 'char_essence'), options: lines(ESSENCES), pick: v => setText('char_essence', v) }));
  if (sp === 'changeling') {
    const [a = '', b = ''] = text(st, 'char_legacies').split(/\s*\/\s*/), put = (x, y) => setText('char_legacies', [x, y].filter(Boolean).join(' / '));
    out.push(choose({ key: 'char_court', label: 'Court', value: text(st, 'char_court'), options: lines(COURTS), pick: v => setText('char_court', v) }));
    out.push(choose({ key: 'legacy-a', label: 'Seelie Legacy: your better side', value: a, options: GOOD_LEGACIES.map(n => [n, LEGACIES[n]]), pick: v => put(v, b) }));
    out.push(choose({ key: 'legacy-b', label: 'Unseelie Legacy: your darker side', value: b, options: DARK_LEGACIES.map(n => [n, LEGACIES[n]]), pick: v => put(a, v) }));
  }
  return el('div', { className: 'ask-grid' }, ...out.filter(Boolean));
}
/** The other lines of the first page. Nobody needs them to play. */
export function askMore(st, asked) {
  const root = byId(`splat-${st.splat}`), first = root.querySelector('.wod-header')?.nextElementSibling;
  const rows = [...first.querySelectorAll('.text-row')].map(r => [r.querySelector('input')?.id.slice(st.splat.length + 1), r.querySelector('.text-label')?.textContent.replace(/:$/, '')]).filter(([k]) => k && !asked.includes(k));
  if (!rows.length) return null;
  const box = act(el('details', { className: 'choice-fold', open: more }, el('summary', {}, el('b', { textContent: 'More about them' }), el('span', { textContent: 'optional' })), el('div', { className: 'ask-grid' }, ...rows.map(([key, label]) => typed({ key, label })))), 'more');
  box.addEventListener('toggle', () => { more = box.open; });
  return box;
}
let more = false;

/* ---------- rows with dots: powers and Backgrounds ---------- */

const NO_WHO = /^(Resources|Generation|Status|Arcane|Avatar|Destiny|Dream|Fame|Influence|Pure Breed|Past Lives|Remembrance|Eidolon|Memoriam|Title|Rites|Certification|Rank)\b/i;
export function askRows(st, part, { fixed = '' } = {}) {
  const kind = listsOn(st)[part]?.[0] || fixed;
  const rows = rowsOn(st, part).filter(r => r.dots || r.name);
  if (!rows.length) return null;
  const sorcerer = kind === 'Numina' && humanType(st)?.key === 'Sorcerer';
  const change = (r, dots) => write(next => {
    next.dots[r.id] = dots;
    if (!dots) next.inputs[r.id.replace(/_dots$/, '_name')] = '';
    if (sorcerer) { planRituals(next, { add: false }); if (affinityChoices(next).length < 2 || !dots) fixAffinity(next); }
  });
  return el('ul', { className: 'pick-list ask-rows' }, ...rows.map(r => {
    const { path, ability: detail } = pathParts(r.name), name = sorcerer || kind === 'Backgrounds' ? path : r.name, note = r.dots >= 5 ? { note: '' } : startingLimit(st, r.id, r.dots + 1, r.name);
    const step = (by, sign, label, off, why = '') => { const b = act(el('button', { type: 'button', className: 'mini-step', textContent: sign, disabled: off, title: why, onclick: () => change(r, r.dots + by) }), `row-${r.id}${sign}`); b.setAttribute('aria-label', `${label} ${name}`); return b; };
    const who = kind === 'Backgrounds' && !NO_WHO.test(path) && r.dots ? act(el('input', { type: 'text', value: detail, maxLength: 50, placeholder: 'Who or what? (optional)', autocomplete: 'off' }), `detail-${r.id}`) : null;
    if (who) { who.setAttribute('aria-label', `${path}: who or what`); who.addEventListener('change', () => { const v = who.value.replace(/[()]/g, '').trim(); if (v && !sensible(v, 2)) { who.value = detail; api.toast('Write who or what it is, or leave it empty.'); return; } write(next => { next.inputs[r.id.replace(/_dots$/, '_name')] = v ? `${path} (${v})` : path; }); }); }
    const abilities = sorcerer ? pathAbility(st, r, path, detail) : null;
    const stop = note.note && !/all placed/.test(note.note) && r.dots < 5 ? el('small', { textContent: note.note }) : null;
    const allow = stop && note.key && abilitiesReady(r, sorcerer) ? act(el('button', { type: 'button', className: 'link-btn allow-btn', textContent: ALLOW, onclick: () => write(next => agree(next, note.key)) }), `allow-${r.id}`) : null;
    const word = wordsFor(kind, path);
    return el('li', { className: 'is-on' }, el('span', {}, el('b', { textContent: callIt(st, name) }), word ? el('span', { className: 'pick-line', textContent: word }) : null, abilities, sorcerer ? naming(st, path) : null, who, stop, allow),
      step(-1, '\u2212', 'One dot less in', false), el('strong', { textContent: r.dots }), step(1, '+', 'One dot more in', r.dots >= 5 || note.to <= r.dots, note.note));
  }));
}
const naming_ = new Set(); // Paths whose player is giving them a name
/** "What do you call it?": a label of the player's own. The book's name stays beside it (M20 Sorcerer p.11). */
function naming(st, path) {
  const now = ownName(st, path), idea = { Hellfire: 'Pyrotechnics', Alchemy: 'Advanced Chemistry', Enchantment: 'Engineering' }[path];
  if (!naming_.has(path)) return act(el('button', { type: 'button', className: 'link-btn', textContent: now ? 'Change the name' : 'Call it something else', onclick: () => { naming_.add(path); api.redraw(); document.querySelector(`[data-act="name-${plain(path)}"]`)?.focus(); } }), `rename-${plain(path)}`);
  const n = act(el('input', { type: 'text', value: now, maxLength: 40, placeholder: idea ? `Such as ${idea}` : 'Your own name for it', autocomplete: 'off' }), `name-${plain(path)}`);
  n.setAttribute('aria-label', `What you call ${path}`);
  n.addEventListener('change', () => { if (n.value.trim() && !sensible(n.value, 2)) { n.value = now; api.toast('A real word or two, or leave it empty.'); return; } naming_.delete(path); write(next => setName(next, path, n.value)); });
  return el('span', { className: 'ask-with' }, n);
}
/** The words the character's group uses, all at once: only for a group whose book gives them. */
export function askNames(st) {
  const names = groupNames(st);
  if (!names) return null;
  const on = usesGroupNames(st), pairs = Object.entries(names).filter(([b]) => !/^(Arcane|Dream|Familiar|Cosmology|Sanctum)$/.test(b)), shown = [...new Set([...pairs.slice(0, 3), pairs[pairs.length - 1]])].map(([b, o]) => `${o} (${b})`).join(', '), union = Object.keys(names).length > 3;
  const extra = { Data: 'Data is an optional rule: magic through the Digital Web is 1 easier (M20 p.467).', 'Primal Utility': 'Primal Utility is an optional rule: a business can be your Node (M20 p.526).', 'Dimensional Science': 'Dimensional Science works like Spirit, with machines (M20 p.525).' }[names.Correspondence || names.Prime || names.Spirit];
  return question(union ? 'Whose words do you use?' : 'What do you call it?', `The book\u2019s names, or your own people\u2019s: ${shown}. Only the words change, and the book\u2019s name stays beside them.`,
    chips([['book', 'The book\u2019s names'], ['own', union ? 'The Technocracy\u2019s names' : 'Data']], v => (v === 'own') === on, v => write(next => setGroupNames(next, v === 'own')), 'names'), extra ? el('p', { className: 'helper-note', textContent: `${extra}${/optional/.test(extra) ? ' Ask your Storyteller.' : ''}` }) : null);
}
const LABEL = { mage: { mage_arete_dots: 'Arete' } };
/** Puts the character's own names on the sheet, in front of the book's. The names underneath are never touched. */
export function drawNames() {
  const st = api.capture(), root = byId(`splat-${st.splat}`);
  if (!root || !(`${st.splat}_names` in st.inputs)) return;
  const set = (n, own) => { if (!n) return; if (own) { if (n.dataset.own !== own) n.dataset.own = own; } else if (n.dataset.own) delete n.dataset.own; };
  root.querySelectorAll('.trait-row').forEach(r => { const l = r.querySelector('.trait-label'), id = r.querySelector('.dots-container')?.dataset.id || ''; if (l && /_(abi_\d|adv_0)_/.test(id)) set(l, ownName(st, l.textContent)); });
  root.querySelectorAll('.trait-flex-row').forEach(r => { const i = r.querySelector('.trait-name-input'); if (i && /_adv_[01]_\d+_name$/.test(i.id)) set(r, ownName(st, i.value)); });
  for (const [id, name] of Object.entries(LABEL[st.splat] || {})) set(root.querySelector(`[data-id="${id}"]`)?.closest('.pool-box')?.querySelector('.pool-title-text'), ownName(st, name));
  root.querySelectorAll('.own-names-row').forEach(r => r.classList.toggle('type-hidden', !text(st, 'names') && !groupNames(st)));
}

const ALLOW = 'My Storyteller allows it';
const abilitiesReady = (r, sorcerer) => !sorcerer || Boolean(pathParts(r.name).ability);
const otherWay = new Set(); // Paths whose player wants to work them another way than the rest
/** Which Ability a Path is worked with, and how, when that differs from the rest. */
function pathAbility(st, r, path, ability) {
  const all = abilitiesOf(st), known = findAbility(st, ability), usual = practices(text(st, 'practice')), how = practiceOf(text(st, 'practice'), path);
  const fits = (a) => (how && PRACTICE_ABILITIES[how] ? suits(how, a.name) : MAGIC_ABILITIES.includes(a.name));
  const pick = act(el('select', {}, el('option', { value: '', textContent: 'Choose its Ability' }), ...[[how && PRACTICE_ABILITIES[how] ? `Listed with ${how}` : 'Often used for magic', all.filter(fits)], [how && PRACTICE_ABILITIES[how] ? 'Others: ask your Storyteller' : 'Others', all.filter(a => !fits(a))]].filter(([, l]) => l.length).map(([label, l]) => el('optgroup', { label }, ...l.map(a => el('option', { value: a.name, textContent: `${a.name} ${a.dots}` }))))), `path-${r.id}`);
  pick.value = known?.name || '';
  pick.setAttribute('aria-label', `Ability for ${path}`);
  pick.addEventListener('change', () => write(next => { next.inputs[r.id.replace(/_dots$/, '_name')] = pick.value ? `${path} (${pick.value})` : path; }));
  const own = usual.own[plain(path)] || '', open = own || otherWay.has(r.id);
  const way = open ? act(el('select', {}, el('option', { value: '', textContent: `The usual way: ${usual.all || 'not chosen yet'}` }), ...Object.keys(PRACTICE_ABILITIES).map(p => el('option', { value: p, textContent: p }))), `way-${r.id}`) : null;
  if (way) { way.value = Object.keys(PRACTICE_ABILITIES).find(p => plain(p) === plain(own)) || ''; way.setAttribute('aria-label', `How you work ${path}`); way.addEventListener('change', () => { if (!way.value) otherWay.delete(r.id); setText('practice', withPractice(text(api.capture(), 'practice'), path, way.value)); }); }
  return el('span', { className: 'ask-with' }, el('label', {}, el('span', { textContent: 'Worked with ' }), pick), way || (usual.all ? act(el('button', { type: 'button', className: 'link-btn', textContent: 'Work this one another way', onclick: () => { otherWay.add(r.id); api.redraw(); document.querySelector(`[data-act="way-${r.id}"]`)?.focus(); } }), `other-${r.id}`) : null));
}

/* ---------- a sorcerer's questions ---------- */

const pickTeacher = (v) => write(next => { next.inputs.mortal_char_affiliation = v; const f = fellowshipOf(v); if (f && !f[2].includes(text(next, 'cast_attr'))) next.inputs.mortal_cast_attr = ''; if (f) fixAffinity(next); });
/** Who taught a sorcerer. Asked before the dots are placed, because it says what they cast with. */
export function askTeacher(st) {
  const taught = choose({
    key: 'char_affiliation', label: 'Teacher or society', value: text(st, 'char_affiliation'), hint: 'It decides what you can cast with and which Path comes easiest.',
    groups: [{ label: 'On your own', options: [[ON_YOUR_OWN, 'Nobody. You learned it alone, so you are free to choose.', 'Nobody: I learned alone'], ['Technocratic Union', 'You serve the Union as an extraordinary citizen: the same magic, called science. Free to choose (M20 Sorcerer p.99).', 'The Technocracy: I call it science']] }, { label: 'Societies', options: FELLOWSHIPS.map(f => [f[0], `${f[4]} They cast with ${f[2].join(' or ')} (M20 Sorcerer p.${f[1]}).`]) }],
    pick: v => pickTeacher(v)
  });
  return question('Who taught you?', 'It says which Attribute you cast with and which Paths you learn first, so it comes before your dots.', suitBox(suitSocieties(st, { role: api.role() }), x => pickTeacher(x.name), { note: 'Only ideas. Any other is fine.', tag: 'M20 Sorcerer' }), taught);
}

/** What comes with a family, a clan's blood or a fairy parent. */
export function askKin(st) {
  const type = typeOf(st), out = [], h = heritageOf(st), now = text(st, 'kin_box');
  if (type === 'Kinain' && h) out.push(question('Which Birthright did you inherit?', `A kinain has one of the two of a ${h} (C20 p.460). The more magical one needs your Storyteller.`, chips(KITH_BIRTHRIGHTS[h].map(n => [n]), n => now.includes(`Birthright: ${n}`), n => setText('kin_box', birthrightLine(h, n)), 'birthright')));
  if (hasVitae(st)) out.push(question(type === 'Revenant' ? 'Your family weakness' : 'What the blood does to you', type === 'Revenant' ? 'Every family has one. It is filled in for you.' : (donorClan(st) ? 'It comes slowly, after months of the same clan\u2019s blood.' : 'You drink from anyone, so nothing in particular. Write what your Storyteller says.'), area('kin_box', type === 'Revenant' ? 'Weakness' : 'Effect')));
  if (hasVitae(st)) {
    const n = act(el('input', { type: 'number', min: 0, max: 3000, inputMode: 'numeric', value: text(st, 'years'), placeholder: '0' }), 'years');
    n.addEventListener('change', () => setText('years', n.value ? String(Math.min(3000, Math.max(0, Math.trunc(Number(n.value)) || 0))) : ''));
    out.push(question(type === 'Revenant' ? 'How old are you?' : 'How long have you been a ghoul?', `Your body holds ${bloodCap(type, text(st, 'years'))} Blood. It holds 1 more for every ${type === 'Revenant' ? 100 : 200} years (V20 p.501). A very old one is more than a starting character: ask your Storyteller.`, el('label', { className: 'ask-line' }, el('span', { textContent: 'Years' }), n)));
  }
  if (['Kinain', 'Enchanted'].includes(type)) {
    const [a_ = '', b_ = ''] = text(st, 'char_legacies').split(/\s*\/\s*/), put = (x, y) => setText('char_legacies', [x, y].filter(Boolean).join(' / ')), all = [...GOOD_LEGACIES, ...DARK_LEGACIES].map(n => [n, LEGACIES[n]]);
    out.push(question('Your two Legacies (optional)', 'Your two sides. For you they can be any two (C20 p.460, 462).', el('div', { className: 'ask-grid' }, choose({ key: 'legacy-a', label: 'The one you show', value: a_, options: all, pick: v => put(v, b_) }), choose({ key: 'legacy-b', label: 'The one under it', value: b_, options: all, pick: v => put(a_ || 'Wayfarer', v) }))));
  }
  return out;
}

/** A sorcerer's questions, one open at a time. An answer to a single choice moves on to the next one still open. */
let openQ = null;
const fold = (n, title, answer, done, note, ...kids) => ({ n, title, answer, done, note, kids });
function foldList(list) {
  const at = openQ ?? list.find(q => !q.done)?.n ?? 0;
  return list.map(q => {
    const d = el('details', { className: 'choice-fold ask-fold', open: q.n === at }, act(el('summary', {}, el('b', { textContent: `${q.n}. ${q.title}` }), el('span', { textContent: q.answer || 'Choose' })), `ask-${q.n}`), q.note ? el('p', { className: 'helper-note', textContent: q.note }) : null, ...q.kids);
    d.firstChild.addEventListener('click', (e) => { e.preventDefault(); openQ = d.open ? 0 : q.n; api.redraw(); document.querySelector(`[data-act="ask-${q.n}"]`)?.focus({ preventScroll: true }); });
    return d;
  });
}
const onward = (run) => (v) => { openQ = null; run(v); };

export function askPaths(st, listButton) {
  const who = fellowshipOf(text(st, 'char_affiliation')), out = [];
  const words = askNames(st);
  if (words) out.push(words);
  const attrs = (who ? who[2] : CAST_ATTRIBUTES).map(a => [a, `${a} ${st.dots[`mortal_attr_${a.slice(0, 3).toLowerCase()}`] || 0}`]).sort((a, b) => Number(b[1].slice(-1)) - Number(a[1].slice(-1)));
  const qs = [], cast = text(st, 'cast_attr');
  qs.push(fold(1, 'What do you cast with?', cast, Boolean(cast), 'You roll this for all your magic, so take a high one.', chips(attrs, v => v === cast, onward(v => setText('cast_attr', v)), 'cast')));
  const usual = practices(text(st, 'practice')).all, work = onward((v) => setText('practice', withUsual(text(api.capture(), 'practice'), v.replace(/[;:]/g, ' ').trim())));
  const ways = Object.keys(PRACTICE_ABILITIES).map(p => [p, `${PRACTICES[p] || ''} (${PRACTICE_ABILITIES[p][0]})`.trim()]);
  qs.push(fold(2, 'How do you work it?', usual, Boolean(usual), 'Your practice: what your magic looks like. It suggests which Abilities fit. One answer is enough for all your Paths.', usual ? null : suitBox(suitPractices(st, { role: api.role() }).map(x => ({ ...x, page: PRACTICE_ABILITIES[x.name][0] })), x => work(x.name), { note: 'Only ideas. Any other is fine.', tag: '' }), choose({
    key: 'practice', label: 'Practice', value: usual, options: ways, pick: work
  })));
  const rows = rowsOn(st, 'adv_0').filter(r => r.dots), left_ = computeCreation(st).traits.find(t => t.label === 'Numina')?.left || 0;
  qs.push(fold(3, 'Which magic do you know?', rows.length ? `${rows.map(r => `${callIt(st, pathParts(r.name).path)} ${r.dots}`).join(', ')}${left_ ? `, ${left_} to place` : ''}` : '', rows.length > 0 && !left_ && rows.every(r => pathParts(r.name).ability), 'Every Path is worked with one of your Abilities and can\u2019t go above it.', suitBox(suitPowers(st, 'adv_0', { role: api.role() }), takeSuit), askRows(st, 'adv_0'), listButton));
  if (rows.length) {
    const easy = affinityChoices(st), mine = text(st, 'affinity');
    if (easy.length) qs.push(fold(4, 'Which one comes easiest to you?', mine && callIt(st, mine), Boolean(mine), 'Your Affinity Path. It also helps you resist the magic of others.', chips(easy.map(p => [p, callIt(st, p)]), v => plain(v) === plain(mine), onward(v => setText('affinity', v)), 'easy')));
    const have = ritualList(st).length, due = ritualDots(st);
    qs.push(fold(5, 'Which rituals do you know?', `${have} of ${due}`, have >= due, 'One for each dot. A ritual is slower than a spell and can do more.', ...askRituals(st, rows)));
    if (rows.some(r => plain(pathParts(r.name).path) === 'hellfire')) {
      const got = effectsIn(text(st, 'effects')).map(([n]) => n), left = computeCreation(st).freebies.left;
      qs.push(fold(6, 'More than fire?', got.join(', ') || 'optional', true, 'Special Effects of Hellfire. Each is bought once, for Freebies now or the same XP later. What they do: M20 Sorcerer p.34.',
        el('div', { className: 'role-chips' }, ...EFFECTS.map(e => { const on = got.includes(e[0]), b = button(`${e[0]}: ${effectCost(e)}`, () => setText('effects', EFFECTS.map(([n]) => n).filter(n => (n === e[0] ? !on : got.includes(n))).join(', ')), 'btn-sm', `effect-${plain(e[0])}`); b.setAttribute('aria-pressed', String(on)); b.disabled = !on && left < effectCost(e); return b; })),
        el('p', { className: 'helper-note', textContent: `${Math.max(0, left)} Freebies left.` })));
    }
  }
  out.push(...foldList(qs));
  return out;
}
let extraSlot = false;
function askRituals(st, rows) {
  const all = ritualList(st), used = new Set(), out = [];
  const save = (old, line) => write(next => {
    const list = ritualList(next).map(r => r.line), i = old ? list.indexOf(old) : -1;
    if (i >= 0) { if (line) list[i] = line; else list.splice(i, 1); } else if (line) list.push(line);
    next.inputs.mortal_rituals = joinRituals(list.filter(l => sensible(l.replace(/\(.*$/, ''))));
  });
  for (const r of rows) {
    const { path } = pathParts(r.name), mine = all.filter(x => plain(x.path) === plain(path)).slice(0, r.dots);
    mine.forEach(x => used.add(x));
    const facts = pathFacts(path);
    if (!facts.rituals) { out.push(el('p', { className: 'helper-note' }, el('b', { textContent: `${path}. ` }), 'No rituals of its own (M20 Sorcerer p.50), so nothing to choose.')); if (mine.length) mine.forEach(x => used.delete(x)); continue; }
    const slots = Array.from({ length: r.dots }, (_, i) => mine[i] || null);
    out.push(el('div', { className: 'ask-rituals' }, el('b', { textContent: callIt(st, path) }), facts.note ? el('p', { className: 'helper-note', textContent: `${facts.note} (M20 Sorcerer p.${facts.page})` }) : null, ...slots.map((x, i) => {
      const free = (level) => ritualsFor(path, level).filter(([n]) => (x && x.name === n && x.level === level) || !all.some(o => o.line === ritualLine(n, path, level)));
      return choose({
        key: `ritual-${r.id}-${i}`, label: `Ritual ${i + 1}`, value: x ? ritualLine(x.name, path, x.level) : '', hint: '',
        groups: [1, 2, 3, 4, 5].slice(0, r.dots).map(level => ({ label: `Level ${level}`, options: free(level).map(([n, l, word]) => [ritualLine(n, path, l), word, n]) })),
        pick: v => save(x?.line, !v || /\(.+ \d\)$/.test(v) ? v : ritualLine(v.replace(/[()]/g, ''), path, Math.min(i + 1, r.dots)))
      });
    })));
  }
  const rest = all.filter(x => !used.has(x));
  if (rest.length) out.push(el('ul', { className: 'pick-list ask-rows' }, ...rest.map(x => el('li', { className: 'is-on' }, el('span', {}, el('b', { textContent: x.line })), button('Remove', () => save(x.line, ''), 'btn-sm')))));
  const c = computeCreation(st), dots = rows.reduce((s, r) => s + r.dots, 0), spare = dots > all.length && all.length >= ritualDots(st); // a Path without rituals leaves picks open
  if ((all.length >= dots && c.freebies.left >= 3) || spare) {
    if (!extraSlot) out.push(act(el('button', { type: 'button', className: 'link-btn', textContent: spare ? 'Take one from another Path, if your Storyteller agrees' : 'Learn one more ritual for 3 Freebies', onclick: () => { extraSlot = true; api.redraw(); } }), 'extra-ritual'));
    else out.push(choose({ key: 'ritual-extra', label: spare ? 'One more ritual' : 'One more ritual (3 Freebies)', value: '', own: false, groups: rows.filter(r => pathFacts(pathParts(r.name).path).rituals).map(r => { const { path } = pathParts(r.name); return { label: path, options: [1, 2, 3, 4, 5].slice(0, r.dots).flatMap(l => ritualsFor(path, l).filter(([n]) => !all.some(o => o.line === ritualLine(n, path, l))).map(([n, lv, word]) => [ritualLine(n, path, lv), word, `${n} (level ${lv})`])) }; }), pick: v => { extraSlot = false; if (v) save('', v); } }));
  }
  return out;
}

/* ---------- a vampire's paths of blood magic ---------- */

/** Which path comes first, and later ones. `bare`: without the heading, for the whole sheet. */
export function askBlood(st) {
  const list = readPaths(text(st, 'paths')), rows = rowsOn(st, 'adv_0').filter(r => r.dots), out = [];
  const put = (change) => write(next => { const l = readPaths(text(next, 'paths')); change(l); next.inputs.vampire_paths = writePaths([...l.filter(p => p.of === 'Thaumaturgy'), ...l.filter(p => p.of === 'Necromancy')]); });
  for (const d of Object.keys(BLOOD_PATHS)) {
    const own = rows.find(r => magicOf(r.name) === d), desert = Boolean(own) && isAssamite(own.name), kind = own ? pathParts(own.name).path : d;
    if (!own || pathParts(own.name).ability) continue; // "Thaumaturgy (Path of Blood)" says it already
    const mine = list.filter(p => p.of === d), [first, ...rest] = mine, dots = Math.min(5, own.dots), need = d === 'Thaumaturgy' ? 2 : 3;
    const line = (n) => (BLOOD_PATHS[d].find(([x]) => plain(x) === plain(n))?.[1] ? `V20 p.${BLOOD_PATHS[d].find(([x]) => plain(x) === plain(n))[1]}` : '');
    out.push(choose({ key: `blood-${d}`, label: `First path of ${kind}`, value: first?.name || '', hint: 'It rises together with the Discipline.', own: false, options: BLOOD_PATHS[d].filter(([n]) => !rest.some(p => p.name === n) && (desert ? ASSAMITE_PATHS.includes(n) : n !== ASSAMITE_PATHS[0])).map(([n, page]) => [n, `V20 p.${page}. It rises together with ${kind}.`]),
      pick: v => put(l => { const i = l.findIndex(p => p.of === d); if (i >= 0) l[i] = { ...l[i], name: v }; else if (v) l.push({ name: v, dots, of: d }); if (!v && i >= 0) l.splice(i, 1); }) }));
    if (!first) continue;
    const step = (p, by, sign) => { const b = act(el('button', { type: 'button', className: 'mini-step', textContent: sign, disabled: by > 0 && p.dots >= 5, onclick: () => put(l => { const x = l.find(q => q.name === p.name); x.dots += by; }) }), `path-${plain(p.name)}${sign}`); b.setAttribute('aria-label', `${by < 0 ? 'Lower' : 'Raise'} ${p.name}`); return b; };
    if (rest.length) out.push(el('ul', { className: 'pick-list ask-rows' }, ...rest.map(p => el('li', { className: 'is-on' }, el('span', {}, el('b', { textContent: p.name }), el('small', { textContent: line(p.name) })), step(p, -1, '\u2212'), el('strong', { textContent: p.dots }), step(p, 1, '+')))));
    if (dots >= need) out.push(choose({ key: `more-${d}`, label: `Another path of ${kind}`, value: '', own: false, hint: `Bought with XP: 7 for the first dot, then the rating you have times 4 (V20 p.124).${desert ? ' Paths of other sorcerers cost half as much again (p.440).' : ''}`, options: BLOOD_PATHS[d].filter(([n]) => !mine.some(p => p.name === n)).map(([n, page]) => [n, `V20 p.${page}`]), pick: v => { if (v) put(l => { l.push({ name: v, dots: 1, of: d }); }); } }));
  }
  return out;
}

/* ---------- rules somebody's table may play another way ---------- */

/** What breaks a rule or needs a word with the Storyteller, each with its page and a way to accept it. */
export function warningBox(list) {
  const open = list.filter(w => !w.agreed), done = list.filter(w => w.agreed);
  const line = (w) => el('li', { className: w.agreed ? 'is-agreed' : (w.stops ? 'is-rule' : 'is-ask') },
    el('span', {}, w.text, ' ', el('small', { textContent: `${w.page}.${w.agreed ? ' Agreed with your Storyteller.' : ''}` })),
    act(el('button', { type: 'button', className: 'btn btn-sm', textContent: w.agreed ? 'Take back' : (w.stops ? ALLOW : 'Agreed with Storyteller'), onclick: () => write(st => agree(st, w.key, !w.agreed)) }), `agree-${w.key}`));
  return el('ul', { className: 'warn-list' }, ...[...open, ...done].map(line));
}
/** For the step that is open. */
export function askWarnings(st, c, step) {
  const list = liveWarnings(st, c).filter(w => w.step === step);
  if (!list.length) return null;
  const rule = list.some(w => w.stops && !w.agreed);
  return el('section', { className: 'warn-box' }, el('b', { textContent: rule ? 'This breaks a rule of the book' : (list.some(w => !w.agreed) ? 'Worth asking' : 'Agreed') }), warningBox(list));
}
let warnOpen = false;
/** The same above the whole sheet, folded to one line. Never in the way: nothing there stops anybody. */
export function drawSheetWarnings(hide) {
  const box = byId('sheetWarnings');
  if (!box) return;
  const st = hide ? null : api.capture(), c = st && computeCreation(st), used = c && (c.attributes.started || c.abilities.started), list = used ? liveWarnings(st, c) : [];
  box.hidden = !list.length;
  const now = JSON.stringify(list);
  if (box.dataset.now === now) return;
  const kept = box.contains(document.activeElement) ? document.activeElement.dataset.act : '';
  box.dataset.now = now;
  if (!list.length) { box.replaceChildren(); return; }
  const open = list.filter(w => !w.agreed).length;
  box.classList.toggle('is-quiet', !open);
  box.replaceChildren(el('summary', {}, el('b', { textContent: open ? `${open} ${open === 1 ? 'thing' : 'things'} to check with your Storyteller` : 'Agreed with your Storyteller' })), warningBox(list));
  box.open = warnOpen;
  box.ontoggle = () => { warnOpen = box.open; };
  if (kept) document.querySelector(`[data-act="${CSS.escape(kept)}"]`)?.focus({ preventScroll: true });
}
/** The chooser under Disciplines on the whole sheet. */
export function drawBloodPaths() {
  const box = byId('bloodPaths'), st = api.capture();
  if (!box || st.splat !== 'vampire') return;
  const kids = askBlood(st);
  box.classList.toggle('type-hidden', !kids.length && !text(st, 'paths'));
  const kept = box.contains(document.activeElement) ? document.activeElement.dataset.act : '';
  byId('bloodPathsBody').replaceChildren(...kids);
  if (kept) document.querySelector(`[data-act="${CSS.escape(kept)}"]`)?.focus({ preventScroll: true });
}

/* ---------- Abilities from the Mage book ---------- */

/** Sorcerers and psychics use M20's Abilities; the ones this sheet lacks can be added with a tap (M20 Sorcerer p.103). */
export function askMageAbilities(st) {
  if (!['Sorcerer', 'Psychic'].includes(humanType(st)?.key)) return null;
  const have = Object.keys(st.inputs).filter(k => /^mortal_custom_abi_\d_\d+_name$/.test(k)).map(k => abilityKey(st.inputs[k]));
  const open = MAGE_ABILITIES.filter(([n]) => !have.includes(abilityKey(n)));
  if (!open.length) return null;
  const box = act(el('details', { className: 'choice-fold', open: mageOpen }, el('summary', {}, el('b', { textContent: 'More Abilities from the Mage book' }), el('span', { textContent: 'optional' })), el('p', { className: 'helper-note', textContent: 'Your kind uses that book\u2019s list. Tap one to add it to the sheet, then give it dots.' }),
    el('div', { className: 'role-chips' }, ...open.map(([n, col]) => button(n, () => { api.addAbility(n, col); api.redraw(); }, 'btn-sm', `mage-${plain(n)}`)))), 'mage-abilities');
  box.addEventListener('toggle', () => { mageOpen = box.open; });
  return box;
}
let mageOpen = false;

/* ---------- Gifts ---------- */

let giftOpen = null;
export function askGifts(st) {
  const have = rowsOn(st, 'adv_1').filter(r => r.dots), used = new Set();
  const sources = giftSources(st).map(g => { const names = giftNames(g), mine = have.find(r => !used.has(r.id) && names.includes(r.name)); if (mine) used.add(mine.id); return { ...g, names, mine }; });
  const next = sources.find(s => !s.mine)?.kind;
  const folds = sources.map(s => {
    const good = s.mine || !suitsOn() ? {} : suitGifts(st, s.names.filter(n => !have.some(r => r.name === n))), order = [...s.names].sort((a, b) => Number(b in good) - Number(a in good));
    const box = el('details', { className: 'choice-fold', open: giftOpen ? giftOpen === s.kind : s.kind === next }, act(el('summary', {}, el('b', { textContent: `From your ${s.kind.toLowerCase()}${s.who ? `: ${s.who}` : ''}` }), el('span', { textContent: s.mine?.name || (s.names.length ? 'Choose one' : `choose your ${s.kind.toLowerCase()} first`) })), `gifts-${s.kind}`),
      el('div', { className: 'choice-grid' }, ...order.map(n => {
        const taken = have.some(r => r.name === n && r !== s.mine);
        const b = act(el('button', { type: 'button', className: 'choice-card', disabled: taken, onclick: () => { giftOpen = null; write(st2 => { if (s.mine) st2.inputs[s.mine.id.replace(/_dots$/, '_name')] = n; else setRow(st2, 'adv_1', n, 1); }); document.querySelector('#stepPanel .choice-fold[open] > summary, #stepNext')?.focus({ preventScroll: true }); } }, el('strong', { textContent: n }), el('span', { textContent: wordsFor('Gifts', n) }), good[n] ? el('span', { className: 'suit-line', textContent: ` Suits you: ${good[n]} ` }) : null, el('small', { textContent: taken ? 'you have this one' : giftPage(n) })), `gift-${s.kind}-${plain(n)}`);
        b.setAttribute('aria-pressed', String(s.mine?.name === n));
        return b;
      })));
    box.firstChild.addEventListener('click', () => { giftOpen = box.open ? '-' : s.kind; });
    return box;
  });
  const rest = have.filter(r => !used.has(r.id));
  if (rest.length) folds.push(el('p', { className: 'chip-title', textContent: 'Other Gifts' }), el('ul', { className: 'pick-list ask-rows' }, ...rest.map(r => el('li', { className: 'is-on' }, el('span', {}, el('b', { textContent: r.name }), wordsFor('Gifts', r.name) ? el('span', { className: 'pick-line', textContent: wordsFor('Gifts', r.name) }) : null), button('Remove', () => write(n => { n.dots[r.id] = 0; n.inputs[r.id.replace(/_dots$/, '_name')] = ''; }), 'btn-sm', `drop-${r.id}`)))));
  return folds;
}

/* ---------- Mage Focus ---------- */

export function askFocus(st) {
  const f = focusFor(st), mark = (o, best) => lines(o).map(([n, w]) => [n, w, n === best ? `${n} (common in your group)` : n]).sort((a, b) => Number(b[0] === best) - Number(a[0] === best));
  const have = instrumentList(st), on = (t) => have.some(h => plain(h) === plain(t)), save = (l) => setText('focus_instruments', l.join(', '));
  const rest = INSTRUMENTS.filter(t => !f.tools.includes(t)), own = have.filter(h => !INSTRUMENTS.some(t => plain(t) === plain(h)));
  const toggle = (t) => save(on(t) ? have.filter(h => plain(h) !== plain(t)) : [...have, t]);
  const mine = act(el('input', { type: 'text', maxLength: 40, placeholder: 'Your own tool', autocomplete: 'off' }), 'own-tool');
  mine.setAttribute('aria-label', 'Your own tool');
  const add = () => { const v = mine.value.replace(/[,;]/g, ' ').trim(); if (!sensible(v, 2)) { api.toast('Name a real thing, like \u201cguitar\u201d or \u201cred chalk\u201d.'); return; } if (!on(v)) save([...have, v]); };
  mine.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  const more_ = act(el('details', { className: 'choice-fold', open: moreTools }, el('summary', {}, el('b', { textContent: 'More tools' }), el('span', { textContent: `${rest.length}` })), chips(rest.map(t => [t]), on, toggle, 'tool')), 'more-tools');
  more_.addEventListener('toggle', () => { moreTools = more_.open; });
  return [
    question('1. What do you believe?', '', choose({ key: 'focus_paradigm', label: 'Paradigm', value: text(st, 'focus_paradigm'), options: mark(PARADIGMS, f.paradigm), pick: v => setText('focus_paradigm', v), hint: 'Why your magic works at all.' })),
    question('2. How do you do it?', '', text(st, 'focus_practice') ? null : suitBox([{ name: f.practice, why: 'common in your group' }, ...suitPractices(st, { role: api.role() }).filter(x => x.name !== f.practice && x.name in PRACTICES).slice(0, 2)], x => setText('focus_practice', x.name), { note: 'Only ideas. Any other is fine.', tag: '' }), choose({ key: 'focus_practice', label: 'Practice', value: text(st, 'focus_practice'), options: mark(PRACTICES, f.practice), pick: v => setText('focus_practice', v), hint: 'What it looks like when you work.' })),
    question(`3. Which tools do you use? ${have.length} of 7`, 'At least seven. You need them in your hands to do magic, so mix easy ones with impressive ones.', chips([...f.tools, ...own, ...have.filter(h => !own.includes(h) && !f.tools.some(t => plain(t) === plain(h)))].map(t => [t]), on, toggle, 'tool'), el('div', { className: 'step-fill' }, mine, button('Add', add, '', 'add-tool')), more_)
  ];
}
let moreTools = false;

/* ---------- Changeling, Vampire ---------- */

function area(key, label) {
  const st = api.capture(), field = byId(`${st.splat}_${key}`);
  const n = act(el('textarea', { rows: 3, value: field.value }), `mirror-${key}`);
  n.addEventListener('input', () => { field.value = n.value; field.dispatchEvent(new Event('input', { bubbles: true })); });
  return el('label', { className: 'ask-line' }, el('span', { textContent: label }), n);
}
export function askBirthright(st) {
  const now = text(st, 'antithesis');
  return [
    question('What your kith gives and takes', 'Filled in from your kith. Read the page in the book before you play.', /pooka/i.test(text(st, 'char_kith')) ? chips(ANIMALS.map(a => [a, a.replace(/^./, x => x.toUpperCase())]), a => text(st, 'birthright_box').includes(`(${a})`), a => setText('birthright_box', text(st, 'birthright_box').replace(/Shapechanging \([^)]*\)/, `Shapechanging (${a})`)), 'animal') : null, area('birthright_box', 'Birthrights and Frailty')),
    question('What dulls your magic most?', 'Your antithesis: something ordinary that makes your fairy side shrink.', chips(ANTITHESES.map(a => [a]), v => v === now, v => setText('antithesis', v), 'anti'), typed({ key: 'antithesis', label: 'Or write your own' }))
  ];
}
export function askWeakness(st) {
  const clan = clanOf(st), picks = weakPicks(clan);
  return question('Your clan weakness', picks.length ? 'Yours needs a choice. Pick one, or write your own.' : 'Every clan has one. It is filled in for you.', picks.length ? chips(picks.map(p => [p]), v => text(st, 'weakness_box').includes(v.toLowerCase()), v => setText('weakness_box', weaknessText(clan, v)), 'weak') : null, area('weakness_box', 'Weakness'));
}

/* ---------- a ghost's Passions and Fetters ---------- */

export function askTies(st) {
  const rows = rowsOn(st, 'adv_2'), fetter = (r) => /^\s*fetter/i.test(r.name), c = computeCreation(st), left = (l) => c.traits.find(t => t.label === l)?.left || 0;
  const part = (word, title, note, ideas, feeling) => {
    const mine = rows.filter(r => fetter(r) === (word === 'Fetter'));
    const line = act(el('input', { type: 'text', maxLength: 60, autocomplete: 'off', placeholder: word === 'Fetter' ? 'My old guitar' : 'Keep my sister safe' }), `tie-${word}`);
    line.setAttribute('aria-label', `New ${word}`);
    const feel = feeling ? act(el('select', {}, ...FEELINGS.map(f => el('option', { value: f, textContent: f }))), `feel-${word}`) : null;
    feel?.setAttribute('aria-label', 'Feeling');
    const put = (what) => { const name = `${word}: ${what}`; if (!rows.some(r => r.name.toLowerCase() === name.toLowerCase())) write(n => setRow(n, 'adv_2', name, 1)); };
    const add = () => { if (!sensible(line.value)) { api.toast(word === 'Fetter' ? 'Name a person, a place or a thing.' : 'Say what you still want.'); return; } put(`${line.value.replace(/[()]/g, '').trim()}${feel ? ` (${feel.value})` : ''}`); };
    line.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    const list = mine.map(r => { const note_ = startingLimit(st, r.id, r.dots + 1, r.name); const b = (by, sign, off) => { const n = act(el('button', { type: 'button', className: 'mini-step', textContent: sign, disabled: off, onclick: () => write(n => { n.dots[r.id] = r.dots + by; if (r.dots + by === 0) n.inputs[r.id.replace(/_dots$/, '_name')] = ''; }) }), `row-${r.id}${sign}`); n.setAttribute('aria-label', `${by < 0 ? 'One dot less in' : 'One dot more in'} ${r.name}`); return n; }; return el('li', { className: 'is-on' }, el('span', {}, el('b', { textContent: r.name.replace(/^\w+:\s*/, '') })), b(-1, '\u2212', false), el('strong', { textContent: r.dots }), b(1, '+', r.dots >= 5 || note_.to <= r.dots)); });
    const open = ideas.filter(i => !rows.some(r => r.name.includes(i)));
    return question(`${title} ${left(`${word}s`) ? `${left(`${word}s`)} dots to place` : 'All placed'}`, note, mine.length ? el('ul', { className: 'pick-list ask-rows' }, ...list) : null, left(`${word}s`) ? el('div', { className: 'step-fill' }, line, feel, button('Add', add, '', `add-${word}`)) : null, left(`${word}s`) && open.length ? chips(open.map(i => [i]), () => false, put, `idea-${word}`) : null);
  };
  return [part('Passion', 'Passions.', 'What you still want, and the feeling behind it.', PASSION_IDEAS, true), part('Fetter', 'Fetters.', 'A person, place or thing that keeps you here.', FETTER_IDEAS, false)];
}
