/**
 * easy.js: the short windows that help someone finish a character: who they are, where the
 * Freebie Points go, and one warning before play. The rules are in identity.js and buy.js.
 */
import { IDENTITY, identityOf, missingIdentity, startingDots, follow, payGeneration, bloodOf, emptyPools } from './identity.js';
import { startingPools } from './tools.js';
import { freebieOffers } from './buy.js';
import { rollD10 } from './dice.js';
import { computeCreation } from './creation.js';
import { startingLimit } from './starting.js';
import { inSteps, playGate } from './steps.js';
import { followText, magicAbility, planRituals, fixAffinity, affinityChoices, missingRituals } from './people.js';
import { ruleLimit, backgroundNote, blockedNote, tribeRules, affinityOf, kithDots, pathParts, TABLE, tableOn, ritualList } from './course.js';
import { wordsFor } from './words.js';
import { sensible } from './sense.js';
import { suitPowers, suitBackgrounds } from './suggest.js';
import { suitsOn } from './ask.js';
import { callIt, alsoCalled } from './names.js';
import { LIKELY } from './people.js';
import { QUICK_ROLES } from './quickstart.js';
import { humanType, HUMAN_TYPES } from './human.js';
import { addonOf, FAMILIES, GHOUL_CLANS, KITH_REALM, KIN_TRIBES, ADDONS } from './addons.js';
import { LISTS, listsOn, CLAN_DISCIPLINES, choices, giftSources, giftNames, giftPage, rowsOn, rowFor, setRow } from './lists.js';

let api = null;
const byId = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const button = (textContent, onclick, accent) => el('button', { type: 'button', className: `btn${accent ? ' btn-accent' : ''}`, textContent, onclick });
const dialogs = {};

function windowFor(name, label) {
  const d = (dialogs[name] ||= (() => {
    const n = el('dialog', { className: `modal-overlay no-print easy-dialog easy-${name}` });
    n.addEventListener('click', (e) => { if (e.target === n) n.close(); });
    document.body.append(n);
    return n;
  })());
  d.setAttribute('aria-label', label);
  return d;
}

/* ---------- who are you ---------- */

const put = new Set(); // characters whose player said "Later" on this visit
export const saidLater = (slot) => put.has(slot);

const WHO = { mortal: 'Who is your human?', vampire: 'Who is your vampire?', werewolf: 'Who is your werewolf?', mage: 'Who is your mage?', changeling: 'Who is your changeling?' };
const OTHER = '*other';

export function openIdentity(afterwards = null) {
  const sp = api.splat(), fields = IDENTITY[sp] && identityOf(api.capture());
  if (!fields) return false;
  const first = api.capture();
  const read = (key) => String(first.inputs[`${sp}_${key}`] || '').trim();
  const d = windowFor('identity', WHO[sp]);
  const name = el('input', { type: 'text', value: read('char_name'), maxLength: 80, placeholder: 'You can decide later', autocomplete: 'off' });
  const picks = {};
  const extra = el('div', { className: 'easy-extra' });
  const ok = button('Done', () => save(), true);

  const value = (key) => { const p = picks[key]; return (p.select.value === OTHER ? p.typed.value : p.select.value).trim(); };
  const withPicks = () => {
    const st = structuredClone(first);
    fields.forEach(f => { st.inputs[`${sp}_${f.key}`] = value(f.key); });
    return st;
  };
  let pools = null;
  const drawExtra = () => {
    const kids = [];
    pools = null;
    const options = startingPools(withPicks())?.options || [];
    if (sp === 'changeling' && options.length > 1) {
      pools = el('select', {}, ...options.map((o, i) => el('option', { value: i, textContent: o.label.replace(/ · Banality.*/, '').replace(' · ', ', ') })));
      kids.push(el('label', {}, 'Starting pools', pools));
    } else if (options.length && sp !== 'vampire') kids.push(el('p', { textContent: `Starts with ${options[0].label.replace(/ · then mark.*/, '').replace(/ · /g, ', ')}.` }));
    extra.replaceChildren(...kids);
  };
  const rows = fields.map(f => {
    const now = read(f.key), known = f.options.some(o => o[0] === now);
    const select = el('select', {}, el('option', { value: '', textContent: 'Choose…' }), ...f.options.map(([v, t]) => el('option', { value: v, textContent: t })), ...(f.closed ? [] : [el('option', { value: OTHER, textContent: 'Other…' })]));
    const typed = el('input', { type: 'text', maxLength: 80, value: known ? '' : now, placeholder: `Type the ${f.label.toLowerCase()}`, autocomplete: 'off' });
    typed.setAttribute('aria-label', `${f.label}, typed`);
    select.value = now ? (known ? now : OTHER) : '';
    if (!select.value && f.key === 'char_gen') select.value = f.options[0][0];
    typed.hidden = select.value !== OTHER;
    picks[f.key] = { select, typed };
    select.addEventListener('change', () => { typed.hidden = select.value !== OTHER; if (!typed.hidden) typed.focus(); drawExtra(); });
    typed.addEventListener('input', drawExtra);
    return el('div', {}, el('label', {}, f.label, select), typed);
  });

  const save = () => {
    const st = withPicks();
    st.inputs[`${sp}_char_name`] = name.value.trim();
    const said = [];
    payGeneration(st);
    Object.assign(st.dots, follow(first, st));
    Object.assign(st.inputs, followText(first, st));
    if (pools) { // the player chose between two sets: use that one unless dots were bought on top
      const [a, b] = startingPools(st).options.map(o => o.dots), want = [a, b][Number(pools.value)];
      if ([a, b].some(o => Object.keys(o).every(k => st.dots[k] === o[k]))) Object.assign(st.dots, want);
    }
    const start = startingDots(st);
    const label = { rage: 'Rage', gnosis: 'Gnosis', wp: 'Willpower', glamour: 'Glamour', banality: 'Banality' };
    Object.keys(start).forEach(id => { const k = id.slice(sp.length + 1).replace(/_dots$/, ''); if (label[k] && st.dots[id] !== (Number(first.dots[id]) || 0)) said.push(`${label[k]} ${st.dots[id]}`); });
    d.close();
    api.applyState(st);
    if (identityOf(st).length > fields.length && missingIdentity(st).length) { api.changed(); openIdentity(afterwards); return; } // this kind of human has one more question
    if (missingIdentity(st).length) put.add(api.slot()); else put.delete(api.slot());
    if (said.length) api.toast(`You start with ${said.join(', ')}.`);
    api.changed();
    (afterwards || api.afterWho)();
  };

  drawExtra();
  const form = el('form', { className: 'modal-content card-box easy-box' },
    el('h3', { textContent: WHO[sp] }),
    el('p', { className: 'helper-note', textContent: 'The rest of the sheet follows from this. You can change it at any time.' }),
    ...rows, extra, el('label', {}, 'Name', name),
    el('div', { className: 'card-foot' }, ok, button('Later', () => { put.add(api.slot()); d.close(); api.changed(); (afterwards || api.afterWho)(); })));
  form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
  d.replaceChildren(form);
  if (!d.open) d.showModal();
  (rows.length ? rows[0].querySelector('select') : name).focus();
  return true;
}

/* ---------- the same choices as cards, inside a step ---------- */

let foldsBy = {}; // { field: open } as the player left them, until the next choice

/** Writes one choice on the sheet, with everything that follows from it. */
function setIdentity(key, value) {
  const sp = api.splat(), first = api.capture(), st = structuredClone(first);
  st.inputs[`${sp}_${key}`] = value;
  if (sp === 'vampire') {
    if (key === 'char_clan' && !st.inputs.vampire_char_gen.trim()) st.inputs.vampire_char_gen = '13th Generation';
    if (key === 'char_gen') {
      const row = rowsOn(st, 'adv_1').find(r => /^generation/i.test(r.name));
      if (row && (parseInt(value, 10) || 13) >= 13) setRow(st, 'adv_1', row.name, 0);
      payGeneration(st);
    }
  }
  Object.assign(st.dots, follow(first, st));
  Object.assign(st.inputs, followText(first, st));
  foldsBy = {};
  api.applyState(st);
  api.changed();
  // the card folded away: go on to the next choice, or to Next when all are made
  const next = document.querySelector('#stepPanel .choice-fold[open]:not(.choice-table) > summary');
  (next || byId('stepNext'))?.focus({ preventScroll: true });
  if (next) next.scrollIntoView({ block: 'start' }); else scrollTo({ top: 0 });
}

/** "From Vampire" above the first human of each game, and nothing in any other list. */
const gameHead = (f, n) => { if (f.key !== 'char_type') return null; const from = (i) => humanFrom(f.options[i]?.[0]); return n && from(n) !== from(n - 1) ? el('b', { className: 'choice-from', textContent: `From ${from(n)}` }) : null; };
const humanFrom = (key) => ADDONS[key]?.from || '';

/** What a choice puts on the sheet, in a few words. */
function facts(sp, key, value) {
  const st = { splat: sp, inputs: { [`${sp}_${key}`]: value }, dots: {} };
  const pools = () => (startingPools(st)?.options || []).map(o => o.label.replace(/ · Banality.*/, '').replace(/ · /g, ', ')).join(', or ');
  if (key === 'char_clan') return CLAN_DISCIPLINES[value]?.join(', ') || 'Any Disciplines';
  if (['char_breed', 'char_auspice', 'char_seeming'].includes(key)) return pools();
  if (key === 'char_tribe') { const t = tribeRules(st); return [pools(), t?.needs ? `needs ${t.needs[0]} ${t.needs[1]}` : '', t?.never.length ? `no ${t.never.join(' or ')}` : ''].filter(Boolean).join(', '); }
  if (key === 'char_affiliation') { const a = affinityOf(st); return Array.isArray(a) ? `Affinity: ${a.map(x => x.replace(/^./, c => c.toUpperCase())).join(', ')}` : 'Affinity: any Sphere'; }
  if (key === 'char_kith') return Object.entries(kithDots(st)).map(([a, n]) => `+${n} ${{ dex: 'Dexterity', sta: 'Stamina', app: 'Appearance' }[a]}`).join('');
  if (key === 'char_type') return { Sorcerer: '5 dots of Paths, Willpower 5', Psychic: '5 dots of powers, Willpower 5', 'True Faith': 'The first dot of Faith costs 7 Freebies', Ghoul: 'Potence 1, one more Discipline, Blood', Revenant: 'Potence 1, a family Discipline, Blood', Kinfolk: 'Willpower 3, no powers yet', Fomor: '3 powers, Willpower 3, no Freebies', Kinain: '1 Art, 2 Realms, 2 Glamour', Enchanted: 'A Bestowment and 6 Glamour', Consor: '21 Freebies, Willpower 3', Acolyte: '15 Freebies, Willpower 3' }[value] || '';
  if (key === 'char_kin') return kinFacts(value);
  return '';
}

function kinFacts(v) {
  const type = humanType(api.capture())?.key;
  if (type === 'Revenant') return FAMILIES[v]?.[0].join(', ') || '';
  if (type === 'Ghoul') return GHOUL_CLANS[v] ? CLAN_DISCIPLINES[v].join(', ') : 'Any Discipline, usually a physical one';
  if (type === 'Kinain') return KITH_REALM[v] ? `Realm: ${KITH_REALM[v][0]}` : '';
  const t = KIN_TRIBES[v];
  return t ? [t.needs ? `needs ${t.needs[0]}` : '', t.never ? `no ${t.never.join(' or ')}` : '', t.most ? `${t.most[0]} ${t.most[1]} at most` : ''].filter(Boolean).join(', ') : '';
}

/** One fold per choice. The first one still open is unfolded; a choice made folds away and shows what it was. */
export function identityCards(role = '') {
  const likely = suitsOn() ? (LIKELY[role] || '').split(',') : [], kind = QUICK_ROLES.find(r => r.key === role)?.label;
  const sp = api.splat(), st = api.capture(), fields = identityOf(st).filter(f => !f.asked);
  const read = (key) => String(st.inputs[`${sp}_${key}`] || '').trim();
  const next = fields.find(f => !read(f.key))?.key;
  const card = (label, line, fact, on, run, act, suits = '') => {
    const b = el('button', { type: 'button', className: 'choice-card', onclick: run }, el('strong', { textContent: label }), line ? el('span', { textContent: line }) : null, suits ? el('span', { className: 'suit-line', textContent: suits }) : null, fact ? el('small', { textContent: fact }) : null);
    b.setAttribute('aria-pressed', String(on));
    b.dataset.act = act;
    return b;
  };
  const out = fields.map(f => {
    const now = read(f.key), known = f.options.some(o => o[0] === now);
    const own = el('input', { type: 'text', maxLength: 80, value: known ? '' : now, placeholder: 'Or write your own', autocomplete: 'off' });
    own.setAttribute('aria-label', `${f.label}, your own`);
    own.dataset.act = `own-${f.key}`;
    own.addEventListener('change', () => { if (own.value.trim() !== (known ? '' : now)) setIdentity(f.key, own.value.trim()); });
    const box = el('details', { className: 'choice-fold', open: f.key === next }, el('summary', {}, el('b', { textContent: f.label }), el('span', { textContent: now || 'Choose one' })),
      el('div', { className: 'choice-grid' }, ...f.options.flatMap(([v, shown], n) => [gameHead(f, n), card(f.key === 'char_gen' ? shown.split(',')[0] : v, f.key === 'char_gen' ? shown.split(', ')[1] : wordsFor(f.key, v), facts(sp, f.key, v), v === now, () => setIdentity(f.key, v), `${f.key}-${v}`, !now && kind && likely.includes(v) ? `Suits ${/^[AEIOU]/.test(kind) ? 'an' : 'a'} ${kind}` : '')].filter(Boolean))),
      f.closed ? null : own);
    box.dataset.field = f.key;
    box.firstChild.dataset.act = `fold-${f.key}`;
    if (foldsBy[f.key] !== undefined) box.open = foldsBy[f.key];
    box.firstChild.addEventListener('click', () => { foldsBy[f.key] = !box.open; }); // what the player opened stays open when the page redraws
    return box;
  });
  const options = startingPools(st)?.options || [];
  if (sp === 'changeling' && options.length > 1) { // a wilder picks which pool gets the extra dot
    const on = options.findIndex(o => Object.keys(o.dots).filter(k => k.endsWith('_dots')).every(k => st.dots[k] === o.dots[k]));
    out.push(el('div', { className: 'choice-extra' }, el('b', { textContent: 'Your extra dot' }), el('div', { className: 'choice-grid' }, ...options.map((o, i) => card(o.label.replace(/ · Banality.*/, '').replace(' · ', ', '), '', '', i === on, () => { api.setDots(o.dots); api.changed(); }, `pool-${i}`)))));
  }
  const t = TABLE[sp], type = humanType(st)?.key;
  if (t && !['Sorcerer', 'Psychic'].includes(type) && !addonOf(st)) {
    const check = el('input', { type: 'checkbox', checked: tableOn(st), onchange: () => { setIdentity('table', check.checked ? t.key : ''); document.querySelector('[data-act="table"]')?.focus({ preventScroll: true }); } });
    check.dataset.act = 'table';
    out.push(el('details', { className: 'choice-fold choice-table', open: tableOn(st) }, el('summary', {}, el('b', { textContent: 'Storyteller option' }), el('span', { textContent: tableOn(st) ? 'On' : 'Off' })), el('label', {}, check, el('span', {}, t.label, el('small', { textContent: t.note })))));
  }
  return out;
}

/* ---------- the one die a vampire rolls while being made (V20, step four) ---------- */

/** The player rolls it here, or types what they rolled at the table. Nothing is set until they say so. */
export function openBlood(afterwards = null) {
  const d = windowFor('blood', 'Roll for your Blood Pool');
  const done = (n) => {
    const max = api.bloodMax(api.capture().inputs.vampire_char_gen);
    api.setDots({ vampire_blood_sq1: Math.min(n, max, 10) });
    d.close();
    api.changed();
    if (afterwards) afterwards();
  };
  const typed = el('input', { type: 'number', min: 1, max: 10, inputMode: 'numeric' });
  const use = button('Use it', () => { const n = Math.trunc(Number(typed.value)); if (n >= 1 && n <= 10) done(n); else api.toast('Enter a number from 1 to 10'); });
  const face = el('div', { className: 'blood-die', textContent: '?' });
  face.setAttribute('role', 'status');
  const act = el('div', { className: 'card-foot' });
  const roll = button('Roll the die', () => {
    const n = rollD10();
    face.textContent = n;
    face.classList.add('is-rolled');
    const set = button(`Start with ${n} Blood`, () => done(n), true);
    act.replaceChildren(set, button('Cancel', () => d.close()));
    set.focus();
  }, true);
  act.append(roll, button('Later', () => { d.close(); if (afterwards) afterwards(); }));
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
    el('h3', { textContent: 'Roll for your Blood Pool' }),
    el('p', { textContent: 'One ten-sided die says how much Blood you start with.' }),
    face, act,
    el('label', {}, 'Rolled your own die?', el('span', { className: 'blood-own' }, typed, use))));
  if (!d.open) d.showModal();
  roll.focus();
}

/* ---------- where the Freebie Points go ---------- */

/** A bought Path dot brings a ritual (M20 Sorcerer p.104). One is written down so nothing is missing; the player can swap it in Paths. */
function learnRituals() {
  const st = api.capture();
  if (humanType(st)?.key !== 'Sorcerer') return;
  const had = new Set(ritualList(st).map(r => r.line));
  if (!had.size || !missingRituals(st)) return;
  planRituals(st);
  api.applyState(st);
  const now = ritualList(st).filter(r => !had.has(r.line));
  if (now.length) api.toast(`You also learn a ritual: ${now[0].name}. You can swap it in Paths.`);
}

export function openFreebies() {
  const d = windowFor('freebies', 'Spend Freebie Points');
  const bought = [];
  let open = null;
  const change = (dots) => {
    const st = api.capture();
    const old = Object.fromEntries(Object.keys(dots).map(id => [id, Number(st.dots[id]) || 0]));
    api.setDots(dots);
    learnRituals();
    return old;
  };
  const draw = (focus) => {
    const st = api.capture();
    const { left, offers } = freebieOffers(st, api.traits().map(t => ({ ...t, name: t.name.replace(/\s*\?$/, '') })));
    const groups = [...new Set(offers.map(o => o.group))];
    if (open === null) open = new Set(groups.slice(0, 1));
    const list = groups.map(g => {
      const items = offers.filter(o => o.group === g), costs = [...new Set(items.map(o => o.cost))].sort((a, b) => a - b);
      const box = el('details', { open: open.has(g) }, el('summary', {}, el('span', { textContent: g }), el('b', { textContent: `${costs.join(' or ')} a dot` })),
        el('ul', { className: 'easy-buy' }, ...items.map(o => {
          const b = button(`+1 for ${o.cost}`, () => {
            const after = { ...st, dots: { ...st.dots, [o.id]: o.to } };
            bought.push(change({ ...follow(st, after), [o.id]: o.to }));
            draw(o.id);
          });
          b.classList.add('btn-sm');
          b.dataset.buy = o.id;
          b.setAttribute('aria-label', `Raise ${o.name} to ${o.to} for ${o.cost} Freebie Points`);
          return el('li', {}, el('span', { textContent: `${o.name} ${o.from}` }), b);
        })));
      box.addEventListener('toggle', () => { if (box.open) open.add(g); else open.delete(g); });
      return box;
    });
    const done = !offers.length;
    const news = Object.entries(listsOn(st)).filter(([part]) => choices(st, part).length).map(([part, [, one]]) => button(`New ${one}`, () => { d.close(); openList(part, true); }));
    if (st.splat === 'werewolf' && left >= 7) news.push(button('New Gift for 7', () => { d.close(); openNewGift(); }));
    d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
      el('div', { className: 'easy-head' }, el('h3', { textContent: 'Freebie Points' }), el('strong', { textContent: `${Math.max(0, left)} left` })),
      el('p', { className: 'helper-note', textContent: done ? (left > 0 ? 'Nothing on the sheet costs that little. Your character is ready.' : 'All spent. Your character is ready.') : 'Spend them on anything you like. Each kind of trait has its own price.' }),
      ...(done ? [] : [el('div', { className: 'easy-list' }, ...list)]),
      ...(done || !news.length ? [] : [el('div', { className: 'easy-new' }, ...news)]),
      ...(done ? [] : [el('p', { className: 'helper-note' }, news.length ? '' : 'For a new power or Background, write its name on the sheet first. ', 'Merits and Flaws count too: ', el('button', { type: 'button', className: 'link-btn', textContent: 'open them', onclick: () => { d.close(); api.showMerits(); } }), '.')]),
      el('div', { className: 'card-foot' },
        done ? button('Play', () => { d.close(); api.play(); }, true) : null,
        button(done ? 'Keep editing' : 'Close', () => d.close(), false),
        bought.length ? button('Undo last', () => { change(bought.pop()); draw(); }) : null)));
    const again = focus && d.querySelector(`[data-buy="${focus}"]`);
    (again || d.querySelector('summary, .btn-accent, .btn'))?.focus({ preventScroll: true });
  };
  draw();
  if (!d.open) d.showModal();
  d.addEventListener('close', () => api.changed(), { once: true });
}

/* ---------- powers and Backgrounds from a list ---------- */

/** `buying`: opened from the Freebie Points window, so new dots are paid for. Otherwise only starting dots while making a character. */
export function openList(part, buying = false, role = '') {
  const sp = api.splat();
  const [kind, one] = listsOn(api.capture())[part] || LISTS[sp][part];
  // the ideas as they were when the window opened, so that no line moves under the finger
  const suits = buying || !inSteps() || !suitsOn() ? [] : (kind === 'Backgrounds' ? suitBackgrounds(api.capture(), { role }) : suitPowers(api.capture(), part, { role })).map(x => ({ ...x, name: kind === 'Backgrounds' || kind === 'Numina' ? pathParts(x.name).path : x.name }));
  const d = windowFor('pick', kind);
  let query = '';
  const sorcerer = () => kind === 'Numina' && humanType(api.capture())?.key === 'Sorcerer';
  const change = (name, dots) => {
    const st = api.capture(), best = sorcerer() && dots && !rowFor(st, part, name) && !pathParts(name).ability ? magicAbility(st, name) : null; // worked with your best magic Ability until you say otherwise
    setRow(st, part, best ? `${name} (${best.name})` : name, dots);
    if (sorcerer()) { planRituals(st, { add: false }); if (!affinityChoices(st).some(p => p === st.inputs.mortal_affinity) && rowsOn(st, part).length < 2) fixAffinity(st); }
    api.applyState(st);
    if (buying) learnRituals();
    draw(best ? `${name} (${best.name})` : name);
  };
  const draw = (focus = '', sign = '') => {
    const st = api.capture(), group = computeCreation(st)?.traits.find(t => t.label === kind);
    const on = rowsOn(st, part);
    const now = computeCreation(st), limits = !buying && inSteps();
    // why one more dot in this row is not possible, or ''
    const why = (name) => {
      if (kind === 'Backgrounds' && blockedNote(backgroundNote(st, name)) && (buying || limits)) return 'rule';
      if (!buying && !limits) return '';
      const id = rowFor(st, part, name)?.id, try_ = { ...st, inputs: { ...st.inputs }, dots: { ...st.dots } };
      setRow(try_, part, name, (rowFor(st, part, name)?.dots || 0) + 1);
      if (buying) { const at = id || rowFor(try_, part, name).id, was = rowFor(st, part, name)?.dots || 0; if (ruleLimit({ ...try_, dots: { ...try_.dots, [at]: was } }, at, was + 1, name, true)) return 'rule'; const cost = computeCreation(try_).freebies.used - now.freebies.used; return cost > now.freebies.left ? 'cost' : ''; }
      const at = id || rowFor(try_, part, name).id;
      return startingLimit({ ...try_, dots: { ...try_.dots, [at]: rowFor(st, part, name)?.dots || 0 } }, at, try_.dots[at], name).note;
    };
    const row = ({ name, page, dots, suits: good }) => {
      const step = (by, text, label) => { const b = el('button', { type: 'button', className: 'mini-step', textContent: text, disabled: dots + by < 0 || dots + by > 5 || (by > 0 && Boolean(why(name))), onclick: () => { sign = text; change(name, dots + by); } }); b.setAttribute('aria-label', `${label} ${name}`); b.dataset.row = `${name}${text}`; return b; };
      return el('li', { className: dots ? 'is-on' : '' }, el('span', {}, el('b', { textContent: callIt(st, name) }), wordsFor(kind, name) ? el('span', { className: 'pick-line', textContent: wordsFor(kind, name) }) : null, good ? el('span', { className: 'suit-line', textContent: good.replace(/^./, c => c.toUpperCase()) }) : null, page ? el('small', { textContent: [page, kind === 'Backgrounds' && api.guiding() ? backgroundNote(st, name) : ''].filter(Boolean).join(' \u00b7 ') }) : null), step(-1, '\u2212', 'One dot less in'), el('strong', { textContent: dots }), step(1, '+', 'One dot more in'));
    };
    const wants = (n) => `${n} ${alsoCalled(st, n)}`.toLowerCase().includes(query.toLowerCase());
    const own = kind === 'Disciplines' && limits && choices(st, part).length > 1; // starting dots: the clan's three only
    const offered = choices(st, part).slice(0, own ? 1 : undefined), pageOf = (n) => offered.flatMap(g => g.items).find(i => i.name === n), first = suits.filter(x => pageOf(x.name)).map(x => ({ ...pageOf(x.name), suits: x.why }));
    const groups = [{ heading: 'Suits you', items: first }, ...offered.map(g => ({ ...g, items: g.items.filter(i => !first.some(x => x.name === i.name)) }))].map(g => ({ ...g, items: g.items.filter(i => wants(i.name)) })).filter(g => g.items.length);
    const listed = new Set(choices(st, part).flatMap(g => g.items.map(i => rowFor(st, part, i.name)?.id)));
    const typed = on.filter(r => !listed.has(r.id) && wants(r.name));
    const search = el('input', { type: 'text', value: query, placeholder: `Find or type a ${one}`, autocomplete: 'off' });
    search.setAttribute('aria-label', `Find or type a ${one}`);
    search.addEventListener('input', () => { query = search.value; draw('*search'); });
    const exact = groups.some(g => g.items.some(i => i.name.toLowerCase() === query.trim().toLowerCase()));
    const bodies = [...(typed.length ? [{ heading: 'Your own', items: typed }] : []), ...groups].flatMap(g => [el('h4', { textContent: g.heading }), el('ul', { className: 'pick-list' }, ...g.items.map(i => row({ page: '', ...i, name: rowFor(st, part, i.name)?.name || i.name, dots: rowFor(st, part, i.name)?.dots || 0 })))]);
    const box = el('div', { className: 'modal-content card-box easy-box' },
      el('div', { className: 'easy-head' }, el('h3', { textContent: kind === 'Numina' ? { Sorcerer: 'Paths', Psychic: 'Powers' }[humanType(st)?.key] || kind : kind }), buying ? el('strong', { textContent: `${Math.max(0, now.freebies.left)} Freebies left` }) : (group && api.guiding() ? el('strong', { textContent: group.left ? `${group.left} starting ${group.left === 1 ? 'dot' : 'dots'} left` : (group.over ? `${group.over} from Freebies` : 'All placed') }) : null)),
      own ? el('p', { className: 'helper-note', textContent: 'Your starting dots go here. The other Disciplines are in the Freebies step.' }) : null,
      limits && group && !group.left ? el('p', { className: 'helper-note', textContent: 'Lower one to move a dot, or add more in the Freebies step.' }) : null,
      search,
      el('div', { className: 'pick-scroll' }, ...bodies, ...(query.trim() && !exact && sensible(query) && !why(query.trim()) ? [button(`Add \u201c${query.trim()}\u201d`, () => { const n = query.trim(); query = ''; change(n, 1); })] : [])),
      el('div', { className: 'card-foot' }, button('Done', () => { d.close(); if (buying) openFreebies(); }, true)));
    const at = d.querySelector('.pick-scroll')?.scrollTop || 0;
    d.replaceChildren(box);
    box.querySelector('.pick-scroll').scrollTop = at;
    if (focus === '*search') { const f = box.querySelector('input'); f.focus(); f.setSelectionRange(query.length, query.length); }
    else if (focus) (box.querySelector(`[data-row="${CSS.escape(focus + sign)}"]:not(:disabled)`) || box.querySelector('.btn-accent')).focus({ preventScroll: true });
  };
  draw();
  if (!d.open) d.showModal();
}

/** One more level 1 Gift, bought with Freebies (W20 p.116): from the lists of breed, auspice and tribe. */
function openNewGift() {
  const d = windowFor('gift', 'New Gift'), st = api.capture(), have = rowsOn(st, 'adv_1').map(r => r.name);
  const buy = (name) => { const now = api.capture(); setRow(now, 'adv_1', name, 1); d.close(); api.applyState(now); openFreebies(); };
  const seen = new Set(have), lists = giftSources(st).map(g => [g, giftNames(g).filter(n => !seen.has(n) && seen.add(n))]).filter(([, l]) => l.length);
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' }, el('h3', { textContent: 'New Gift' }),
    el('p', { className: 'helper-note', textContent: 'It costs 7 Freebies and has to be level 1.' }),
    el('div', { className: 'pick-scroll' }, ...lists.flatMap(([g, names]) => [el('h4', { textContent: g.who }), el('ul', { className: 'pick-list' }, ...names.map(n => { const b = button('Buy', () => buy(n)); b.classList.add('btn-sm'); b.setAttribute('aria-label', `Buy ${n}`); return el('li', {}, el('span', {}, el('b', { textContent: n }), el('span', { className: 'pick-line', textContent: wordsFor('Gifts', n) }), el('small', { textContent: giftPage(n) })), b); }))])),
    el('div', { className: 'card-foot' }, button('Cancel', () => { d.close(); openFreebies(); }))));
  if (!d.open) d.showModal();
}

/** The three first Gifts, on the whole sheet. In the steps the same choice is made on cards. */
export function openGifts() {
  const d = windowFor('gifts', 'Your first Gifts');
  const st0 = api.capture(), have = rowsOn(st0, 'adv_1').map(r => r.name), used = new Set();
  const fields = giftSources(st0).map((g) => {
    const names = giftNames(g), mine = have.find(n => !used.has(n) && names.includes(n)) || '';
    if (mine) used.add(mine);
    const pick = el('select', {}, el('option', { value: '', textContent: names.length ? 'Choose one' : `Choose your ${g.kind.toLowerCase()} first` }), ...names.map(n => el('option', { value: n, textContent: `${n}: ${wordsFor('Gifts', n).replace(/\.$/, '').toLowerCase()}` })));
    pick.value = mine;
    return { pick, mine, row: el('label', {}, el('span', {}, `${g.kind}${g.who ? `: ${g.who}` : ''}`, el('small', { textContent: g.page ? ` ${g.page}` : '' })), pick) };
  });
  const form = el('form', { className: 'modal-content card-box easy-box' }, el('h3', { textContent: 'Your first Gifts' }),
    el('p', { className: 'helper-note', textContent: 'One level 1 Gift from each. The book says how they work.' }), ...fields.map(f => f.row),
    el('div', { className: 'card-foot' }, el('button', { type: 'submit', className: 'btn btn-accent', textContent: 'Done' }), button('Cancel', () => d.close())));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const st = api.capture();
    fields.forEach((f) => { if (f.pick.value === f.mine) return; if (f.mine) setRow(st, 'adv_1', f.mine, 0); if (f.pick.value && !rowFor(st, 'adv_1', f.pick.value)) setRow(st, 'adv_1', f.pick.value, 1); });
    d.close();
    api.applyState(st);
  });
  d.replaceChildren(form);
  if (!d.open) d.showModal();
}

/** "Choose from a list" under each block a list can fill. */
function addListLinks() {
  for (const [sp, parts] of Object.entries(LISTS)) for (const part of Object.keys(parts)) place(`${sp}_${part}_tbody`, 'Choose from a list', () => openList(part));
  place('werewolf_adv_1_tbody', 'Choose your first Gifts', openGifts);
}
function place(id, text, run) {
  const body = byId(id);
  if (!body) return;
  (body.closest('table') || body).after(el('button', { type: 'button', className: 'link-btn list-link no-print', textContent: text, onclick: run }));
}

/* ---------- one warning before play ---------- */

const warned = new Set();

/** Calls `go` at once, or asks first when a pool the game runs on is still empty. */
export function beforePlay(go) {
  keepPoolsInStep(); // a Virtue changed a moment ago may still be on its way to Humanity or Willpower
  if (playGate(go)) return; // an empty sheet too
  const st = api.capture();
  const empty = api.hasData() ? emptyPools(st, api.guiding()) : [];
  if (!empty.length || warned.has(api.slot())) { go(); return; }
  warned.add(api.slot());
  const d = windowFor('gaps', 'Before you play');
  const who = missingIdentity(st);
  const thenBlood = () => { if (empty.includes('Blood') && !bloodOf(api.capture())) openBlood(go); else go(); };
  const fix = who.length ? ['Fix it now', () => openIdentity(thenBlood)] : (empty.includes('Blood') ? ['Roll for Blood', thenBlood] : null);
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
  d.replaceChildren(el('div', { className: 'modal-content card-box easy-box' },
    el('h3', { textContent: 'Before you play' }),
    el('p', { textContent: `${list(empty)} ${empty.length > 1 ? 'are' : 'is'} still 0.${empty.length === 1 && empty[0] === 'Blood' ? ` ${who.length ? `Your ${list(who)} ${who.length > 1 ? 'are' : 'is'} not chosen yet either.` : 'You start with the roll of one die.'}` : ''}${who.length && empty.some(e => e !== 'Blood') ? ` ${empty.length > 1 ? 'They come' : 'It comes'} from your ${list(who.map(w => w.toLowerCase()))}.` : ''}` }),
    el('div', { className: 'card-foot' },
      button(fix ? fix[0] : 'Back to the sheet', () => { d.close(); fix?.[1](); }, true),
      button('Play anyway', () => { d.close(); go(); }))));
  d.showModal();
}

/* ---------- where the character is kept ---------- */

const KEPT_KEY = 'wod_sheet_kept_tip_v1';
let keptSeen = false;
try { keptSeen = localStorage.getItem(KEPT_KEY) === '1'; } catch (e) { /* show it on this visit */ }
const seen = () => { keptSeen = true; try { localStorage.setItem(KEPT_KEY, '1'); } catch (e) { /* this visit only */ } drawKeptTip(); };

/** Said once, after the first roll: saving is in this browser only. */
export function drawKeptTip() {
  const tip = byId('keptTip');
  if (tip && api) tip.hidden = keptSeen || !api.rolled() || api.fresh() || !api.hasData();
}

/* ---------- pools follow choices while a character is being made ---------- */

let last = null;
export function keepPoolsInStep() {
  if (!api) return;
  const st = api.capture(), slot = api.slot();
  const prev = last && last.slot === slot ? last.st : null;
  last = { slot, st };
  if (!prev || !api.guiding() || computeCreation(st)?.xp?.beyond) return; // XP raises one trait and nothing that starts from it
  const dots = follow(prev, st);
  if (!Object.keys(dots).length) return;
  api.setDots(dots);
  last = { slot, st: api.capture() };
}

export function initEasy(options) {
  api = options;
  byId('keptTipClose').addEventListener('click', seen);
  byId('keptTipSave').addEventListener('click', () => { api.download(); seen(); });
  addListLinks();
  keepPoolsInStep(); // from here on, changes are compared with this
  drawKeptTip();
}
