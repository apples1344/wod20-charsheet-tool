/** panel.js: the window behind the button in the room. Sets up a roll, rolls it, tells the others, and shows the log. */
import OBR from './obr.js';
import { findRolls } from '../assets/js/find-roll.js';
import { toneFor, TONE_MARKS } from '../assets/js/dice3d.js';
import { WOUNDS, tidy, throwFor, settle, odds, many } from './dice-rules.js';
import { readLine, traitGroups, count, sumText, readyRolls, specials, hurtRoll, meaning, toneOf, woundsOnSheet, formOnSheet, FORMS, GAMES, SPLATS, costsOf } from './character.js';
import { cleanRoll, HERE, load, save, settings, keeps } from './message.js';
import { sendRoll } from './send.js';
import { joinHub, isLive, liveNow, ask, drawLink, tellSees } from './live.js';
import { drawPeople, drawForm } from './people.js';
import { drawSettings } from './about.js';
import { drawFight } from './fight-setup.js';

export const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return n; };
export const button = (textContent, onclick, className = '') => el('button', { type: 'button', className: `btn ${className}`.trim(), textContent, onclick });

const here = (data) => (OBR.isAvailable ? OBR.broadcast.sendMessage(HERE, data, { destination: 'LOCAL' }).catch(() => {}) : null);
let role = 'PLAYER', player = '', logName = 'log_none', log = [], waiting = null, latest = null;

/* ---------- characters ---------- */

let people = { on: '', list: [] };
let sheet = null, who = null; // the character in use, read, and as it is kept
export const allPeople = () => people;
function keep() {
  const ok = save('people', people);
  if (!keeps) here({ t: 'keep', name: 'people', value: people });
  if (!ok) toast('This browser has no room left. Remove a character you don’t need.');
}
export function usePerson(id) {
  people.on = people.list.some(p => p.id === id) ? id : '';
  keep();
  readPerson();
  fresh();
  show('Roll');
}
function readPerson() {
  who = people.list.find(p => p.id === people.on) || null;
  sheet = who ? readLine(who.line).sheet || null : null;
  if (!sheet) who = null;
}
const play = () => who?.play || rest;
const rest = { wound: 0, form: 'homid', moon: '', nightmare: 0 };
/** Adds a character from its line. The same name in the same game is brought up to date instead. */
export function addPerson(line, { own = false, id = '' } = {}) {
  const { sheet: s, error } = readLine(line);
  if (error) return { error };
  const old = people.list.find(p => (id ? p.id === id : p.name === s.name && p.game === s.game));
  if (!old && people.list.length >= 40) return { error: 'That is 40 characters. Remove one first.' };
  const p = old || { id: crypto.randomUUID(), kept: [], play: { wound: 0, form: 'homid', moon: '' } };
  Object.assign(p, { line: s.line, name: s.name, game: s.game, own, sheet: p.sheet || '' });
  Object.assign(p.play, { nightmare: s.now.nightmare || 0, ...(!old || s.x.hurt ? { wound: woundsOnSheet(s) } : {}), ...(!old || s.x.form ? { form: formOnSheet(s) } : {}) });
  if (!old) people.list.push(p);
  people.on = p.id;
  keep();
  readPerson();
  fresh();
  return { person: p, again: Boolean(old) };
}
export function dropPerson(id) {
  people.list = people.list.filter(p => p.id !== id);
  if (people.on === id) people.on = '';
  keep();
  readPerson();
  fresh();
}
/** The sheet's window said how things stand. The roll that is set up stays as it is. */
export function fromSheet(live, first) {
  const { sheet: s, error } = readLine(live.line);
  if (error) return;
  let p = people.list.find(x => x.sheet === live.id) || people.list.find(x => !x.sheet && x.name === s.name && x.game === s.game);
  if (!p) {
    if (people.list.length >= 40) { toast('That is 40 characters. Remove one first.'); return; }
    p = { id: crypto.randomUUID(), kept: [], play: { wound: 0, form: 'homid', moon: '', nightmare: 0 } };
    people.list.push(p);
  }
  const was = special ? special.ask(play()) : [], id = special?.id;
  Object.assign(p, { line: s.line, name: s.name, game: s.game, own: false, sheet: live.id });
  Object.assign(p.play, { wound: woundsOnSheet(s), form: formOnSheet(s), nightmare: s.now.nightmare || 0 });
  if (first && people.on !== p.id) people.on = p.id;
  const swap = first && who?.id !== p.id;
  keep();
  readPerson();
  if (swap) { fresh(); return; }
  if (special && who === p) { // a question still at its old answer gets the new one
    special = specials(sheet).find(x => x.id === id) || null;
    if (!special) { fresh(); return; }
    special.ask(play()).forEach(f => { const o = was.find(x => x.name === f.name); if (o && values[f.name] === o.value && o.value !== f.value) { values[f.name] = f.value; $('fields').dataset.for = ''; } });
  }
  draw();
}
/** True while the character in use is the one in the sheet's window. */
const linked = () => Boolean(who?.sheet) && isLive(who.sheet);
/** Everything Botch keeps in this browser: characters, settings and the logs of all rooms. The website's own characters are not touched. */
export function forgetAll() {
  try { Object.keys(localStorage).filter(k => k.startsWith('botch_')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* nothing was kept */ }
  people = { on: '', list: [] };
  log = [];
  latest = null;
  here({ t: 'clear' });
  if (!keeps) here({ t: 'keep', name: 'people', value: people });
  readPerson();
  fresh();
  drawLog();
  drawLatest();
}
/** What is kept, made safe again: it may be old, or changed by hand. */
function cleanPeople(v) {
  const list = (Array.isArray(v?.list) ? v.list : []).filter(p => p && typeof p.line === 'string' && !readLine(p.line).error).slice(0, 40).map(p => {
    const s = readLine(p.line).sheet, w = Math.trunc(Number(p.play?.wound));
    return { id: String(p.id || crypto.randomUUID()), line: p.line, name: s.name, game: s.game, own: Boolean(p.own), sheet: typeof p.sheet === 'string' ? p.sheet.slice(0, 80) : '',
      play: { wound: w >= 0 && w <= 7 ? w : 0, form: FORMS.includes(p.play?.form) ? p.play.form : 'homid', moon: ['new', 'crescent', 'half', 'gibbous', 'full'].includes(p.play?.moon) ? p.play.moon : '', nightmare: Math.min(9, Math.max(0, Math.trunc(Number(p.play?.nightmare)) || 0)) },
      kept: (Array.isArray(p.kept) ? p.kept : []).filter(r => r && typeof r.name === 'string' && Array.isArray(r.traits)).slice(0, 30).map(r => ({ name: r.name.slice(0, 60), traits: r.traits.map(String).slice(0, 4), mod: Math.trunc(Number(r.mod)) || 0, d: Math.min(10, Math.max(2, Math.trunc(Number(r.d)) || 6)) })) };
  });
  return { on: String(v?.on || ''), list };
}

/* ---------- the roll that is set up ---------- */

const EMPTY = () => ({ title: '', traits: [], mod: 0, d: 6 });
let base = EMPTY(), special = null, values = {}, own = null;
/** What the player changed on top of it. */
const plainOwn = () => ({ mod: 0, d: 0, spec: false, wp: false, safe: null, calm: false, bare: false, auto: 0, need: 0, times: 1, vsN: 0, vsD: 6, nm: null, blood: true });

export function fresh() { special = null; base = EMPTY(); own = plainOwn(); if (!sheet) own.mod = 5; draw(); }
function setUp(roll) { special = null; base = roll; own = plainOwn(); $('more').open = false; draw(); show('Roll'); }
function setUpSpecial(id) {
  special = specials(sheet).find(x => x.id === id);
  values = Object.fromEntries(special.ask(play()).map(f => [f.name, f.value]));
  own = plainOwn();
  $('more').open = false;
  draw();
  show('Roll');
}
/** The roll with the player's changes in it. */
function current() {
  const b = special ? special.make(values, play()) : base;
  return { ...b, mod: (b.mod || 0) + own.mod, d: own.d || b.d || 6, safe: own.safe ?? Boolean(b.safe), hurts: own.calm ? false : (b.hurts ?? (b.safe ? false : undefined)), nm: b.nm ?? own.nm ?? undefined, blood: own.blood };
}
const counted = () => count(sheet, current(), play());

/* ---------- drawing it ---------- */

function options(select, groups, value) {
  select.replaceChildren(...groups.flatMap(([label, list]) => (label ? [el('optgroup', { label }, ...list.map(([v, t]) => el('option', { value: v, textContent: t })))] : list.map(([v, t]) => el('option', { value: v, textContent: t })))));
  select.value = value;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
}
const setNum = (id, v) => { if (document.activeElement !== $(id) || Number($(id).value) !== v) $(id).value = v; };

/** The look: the player's choice, or the one of the character's game. Without a character, or when plain, it follows the room. */
export function dress() {
  const mine = sheet ? SPLATS[sheet.game] : 'none', t = settings().theme, game = t === 'match' ? mine : (t === 'plain' ? 'none' : t);
  document.body.dataset.game = game === 'none' ? mine : game;
  document.body.dataset.look = game === 'none' ? 'plain' : 'game';
  document.documentElement.dataset.theme = game === 'none' ? room : 'dark';
}
let room = 'dark'; // Owlbear Rodeo's own light or dark
export const gameNow = () => (sheet ? SPLATS[sheet.game] : 'neutral');

export function draw() {
  const r = current(), c = counted(), init = Boolean(r.init), named = Boolean(base.title || special);
  dress();
  $('whoName').textContent = sheet ? sheet.name : 'Just dice';
  $('whoGame').textContent = sheet ? `${GAMES[sheet.game]}${linked() ? ' · live' : ''} · change` : (people.list.length ? 'Pick or add a character' : 'Add a character');
  $('named').hidden = !named;
  $('rollTitle').textContent = r.title || '';

  // the questions of a game's own roll
  const asks = special ? special.ask(play()) : [];
  $('fields').hidden = !asks.length;
  if ($('fields').dataset.for !== (special ? `${special.id}${who?.id}${play().form}` : '')) {
    $('fields').dataset.for = special ? `${special.id}${who?.id}${play().form}` : '';
    $('fields').replaceChildren(...asks.map(f => {
      const input = f.options ? el('select') : el('input', { type: 'number', inputMode: 'numeric', min: f.lo, max: f.hi, value: values[f.name] ?? f.value });
      if (f.options) { options(input, [['', f.options]], values[f.name] ?? f.value); values[f.name] = input.value; }
      input.addEventListener(f.options ? 'change' : 'input', () => {
        values[f.name] = f.options ? input.value : Math.min(f.hi, Math.max(f.lo, Math.trunc(Number(input.value)) || 0));
        own.d = 0;
        if (f.name === 'moon' && who) { who.play.moon = input.value; keep(); }
        draw();
      });
      return el('label', {}, f.label, input);
    }));
  }

  const pick = Boolean(sheet) && !special && !base.fixed;
  $('traits').hidden = !pick;
  if (pick) {
    const groups = traitGroups(sheet).map(([h, l]) => [h, l.map(t => [t.id, `${t.name} ${t.dots}`])]);
    for (const [id, at] of [['traitA', 0], ['traitB', 1]]) options($(id), [['', [['', at ? 'Nothing more' : 'Choose one']]], ...groups], base.traits[at] || '');
  }

  const notes = [r.advice, ...c.notes].filter(Boolean).join(' ');
  $('advice').hidden = !notes;
  $('advice').textContent = notes;
  const byHand = init && !special; // initiative without a character: type the number to add
  setNum('dice', byHand ? c.parts.reduce((a, p) => a + p[1], 0) : c.n);
  $('diceLabel').textContent = byHand ? 'Add to the die' : 'Dice';
  setNum('diff', r.d);
  $('steppers').hidden = init && !byHand;
  $('diffStep').classList.toggle('ask', Boolean(r.unsure && !own.d));
  $('diffStep').hidden = own.bare || init;
  $('sum').textContent = init ? `1 die${c.parts.length ? ` ${sumText(c.parts.slice(0, 1)).startsWith('−') ? '' : '+ '}${sumText(c.parts)}` : ''}` : (c.parts.length && !(c.parts.length === 1 && ['dice', 'wounds'].includes(c.parts[0][0])) ? `${sumText(c.parts)} = ${many(c.n, 'die', 'dice')}` : '');

  $('ticks').hidden = init || own.bare;
  $('spec').checked = own.spec;
  $('specText').textContent = c.spec || '10s count twice';
  $('wp').checked = own.wp;
  $('wp').disabled = Boolean(r.noWill);
  options($('wound'), [['', WOUNDS.map(([t, n], i) => [String(i), n === -99 ? t : (n ? `${t} (−${-n})` : t)])]], String(play().wound));
  $('woundBox').hidden = sheet?.game === 'r' || linked(); // the sheet knows
  drawLink(linked() ? liveNow() : null, role);
  $('formBox').hidden = sheet?.game !== 'w';
  $('body').hidden = $('woundBox').hidden && $('formBox').hidden;
  if (sheet?.game === 'w') options($('form'), [['', FORMS.map(f => [f, f[0].toUpperCase() + f.slice(1)])]], play().form);

  $('bloodBox').hidden = !c.bonus;
  if (c.bonus) { $('blood').checked = own.blood; $('bloodText').replaceChildren(`Count ${c.bonus.name}`, el('small', { textContent: `${many(c.bonus.dots, 'more die', 'more dice')}. Leave it out when you spent it on something else` })); }
  $('calm').checked = own.calm;
  $('safe').checked = r.safe;
  $('bare').checked = own.bare;
  $('nmBox').hidden = sheet?.game !== 'c' || special?.id === 'unleash';
  for (const [id, v] of [['auto', own.auto], ['need', own.need], ['times', own.times], ['vsN', own.vsN], ['vsD', own.vsD], ['nm', c.nm]]) setNum(id, v);
  $('more').hidden = init;
  const extra = [own.calm, own.safe !== null && own.safe !== Boolean(special ? special.make(values, play()).safe : base.safe), own.bare, own.auto, own.need, own.times > 1, own.vsN, !own.blood, own.nm !== null].filter(Boolean).length;
  $('moreOn').textContent = extra ? ` (${extra} on)` : '';
  const o = odds(c.n, r.d);
  $('odds').textContent = own.bare || own.spec || own.wp || own.auto || own.vsN || own.times > 1 || !c.n ? '' : `Chance of at least one success: ${o.win}%.${r.safe ? '' : ` Of a botch: ${o.botch}%.`}`;
  $('keepBtn').hidden = !sheet || special || !base.traits.length || base.safe;

  $('initBtn').textContent = role === 'GM' ? 'Fight' : 'Initiative'; // whoever runs the game starts one; the others roll
  drawSees();
  const none = c.n < 1 && !init && !own.wp && !own.auto;
  $('blocked').hidden = !(c.blocked && (c.n < 1 || /act/.test(c.blocked)));
  $('blocked').textContent = c.blocked;
  $('rollBtn').disabled = Boolean(waiting) || none || !$('blocked').hidden;
  $('rollBtn').textContent = waiting ? 'Rolling…' : (init ? 'Roll initiative' : (none ? (sheet && !named && !base.traits.length ? 'Choose a trait or add dice' : 'No dice to roll') : `Roll ${many(c.n, 'die', 'dice')}${own.times > 1 ? `, ${own.times} times` : ''}`));
}

function drawSees() {
  const now = settings().sees, list = role === 'GM' ? [['all', 'Everyone'], ['me', 'Only me']] : [['all', 'Everyone'], ['gm', 'Storyteller'], ['me', 'Only me']];
  const on = list.some(([v]) => v === now) ? now : 'me';
  if ($('sees').dataset.role === role) { $('sees').querySelectorAll('input').forEach(i => { i.checked = i.value === on; }); return; }
  $('sees').dataset.role = role;
  $('sees').replaceChildren(el('legend', { textContent: 'Who sees it?' }), el('div', {}, ...list.map(([value, text]) => el('label', {}, el('input', { type: 'radio', name: 'sees', value, checked: value === on, onchange: () => { save('settings', { ...settings(), sees: value }); tellSees(value); } }), el('span', { textContent: text })))));
}

/* ---------- rolling ---------- */

async function roll() {
  const r = current(), c = counted();
  if ($('rollBtn').disabled) return;
  const sees = document.querySelector('input[name="sees"]:checked')?.value || 'me';
  const n = c.parts.reduce((a, p) => a + p[1], 0);
  const say = tidy({ n: c.n, d: own.bare ? 0 : r.d, spec: own.spec, wp: own.wp && !r.noWill, safe: r.safe, auto: own.auto, need: own.need, times: r.init ? 1 : own.times, vs: own.vsN && !r.init ? [own.vsN, own.vsD] : null, nm: c.nm, init: r.init, plus: n });
  const chosen = settings().design;
  const entry = cleanRoll({ v: 1, id: crypto.randomUUID(), at: Date.now(), who: sheet?.name || '', player, r: say, ...throwFor(say), sum: r.init ? '' : (c.parts.length > 1 || base.traits.some(Boolean) || special ? sumText(c.parts) : ''), kind: own.bare ? '' : r.kind, sees,
    title: r.title || base.traits.filter(Boolean).map(id => counted().parts[base.traits.indexOf(id)]?.[0]).filter(Boolean).join(' + '), design: chosen !== 'match' ? chosen : (sheet ? SPLATS[sheet.game] : 'neutral') });
  if (entry && r.init && due()) Object.assign(entry, { fight: due(), sees: 'all' }); // a fight is on: it counts there, and everyone sees it
  if (!entry) { toast('That roll could not be made. Put it away and set it up again.'); return; }
  const next = r.damage && (say.d && !say.need && say.times === 1) ? { name: r.title, damage: r.damage } : null;
  if (r.moon && who) who.play.moon = r.moon;
  waiting = { id: entry.id, entry, next, nm: say.nm > 0, wp: say.wp };
  own.wp = false; // one point buys one success, once
  latest = null;
  draw();
  drawLatest();
  if (!OBR.isAvailable) { arrived(entry); return; }
  here({ t: 'mine', entry });
  setTimeout(() => { if (waiting?.id === entry.id) arrived(entry); }, 9000);
  const wrong = await sendRoll(entry);
  if (wrong) toast(wrong);
}
/** The fight that is on, and this player's character that still has to roll for it. */
let fight = { f: null, me: '', runs: false, rolling: [] };
const due = () => (role === 'GM' ? '' : fight.f?.list.find(p => p.owner === fight.me && !p.out && p.init === null && p.given === null && !fight.rolling.includes(p.id))?.id || '');
const askFight = (what, more = {}) => here({ t: 'fight-do', do: what, ...more });
/** A roll reached the log: ours after its dice landed, or somebody else's. */
function arrived(entry) {
  if (!log.some(e => e.id === entry.id)) log = [entry, ...log].slice(0, 60);
  if (waiting?.id === entry.id) {
    latest = waiting;
    waiting = null;
    const res = settle(entry.r, entry.dice, entry.vs), [a, to] = entry.kind.split('|');
    if (a === 'shift' && who && toneOf(entry.kind, res) === 'good') { if (linked()) ask({ what: 'form', to }); who.play.form = to; keep(); fresh(); }
    draw();
    drawLatest();
    $('latest').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  drawLog();
}

const MARK_NAMES = { success: 'success', ten: 'ten', one: 'one', miss: '' };
function diceRow(dice, d, nm = 0) {
  const list = dice.map((v, i) => [v, i < nm]).sort((a, b) => b[0] - a[0]);
  return el('div', { className: 'dice-row', role: 'img', ariaLabel: `Dice: ${list.map(([v]) => v).join(', ')}` }, ...list.map(([v, dream]) => {
    const tone = d ? toneFor(v, d) : 'none';
    return el('span', { className: `die is-${tone}${dream ? ' is-dream' : ''}`, textContent: v, title: [MARK_NAMES[tone], dream ? 'Nightmare die' : ''].filter(Boolean).join(', ') }, el('i', { textContent: (d && TONE_MARKS[tone]) || '' }));
  }));
}
function rollCard(e, big) {
  const res = settle(e.r, e.dice, e.vs), more = meaning(e.kind, res, e.r), r = e.r;
  const name = [e.who || e.player || 'You', e.who && e.player && e.who !== e.player ? `(${e.player})` : ''].filter(Boolean).join(' ');
  const how = r.init ? '' : [many(r.n, 'die', 'dice'), r.d ? `difficulty ${r.d}` : 'no difficulty', r.spec ? 'Specialty' : ''].filter(Boolean).join(', ');
  return [el('p', { className: 'who' }, el('span', { textContent: [big ? '' : name, e.title].filter(Boolean).join(' · ') || how }), e.sees === 'all' ? null : el('span', { className: 'badge', textContent: e.sees === 'gm' ? 'Storyteller only' : 'only you' })),
    el(big ? 'h2' : 'p', { className: `result is-${toneOf(e.kind, res)}`, textContent: res.title }),
    ...(big && more ? [el('p', { className: 'means', textContent: more })] : []),
    ...e.dice.flatMap((l, i) => [r.init ? null : diceRow(l, r.d, r.nm), big || e.dice.length > 1 || !r.d ? el('p', { className: 'small', textContent: res.lines[i] }) : null]).filter(Boolean),
    ...(r.vs ? [el('p', { className: 'small', textContent: res.lines[res.lines.length - 1] }), diceRow(e.vs, r.vs[1])] : []),
    el('p', { className: 'small', textContent: [e.sum, e.title || big ? how : ''].filter(Boolean).join(' · ') }),
    ...(!big && more ? [el('p', { className: 'means', textContent: more })] : [])];
}
function drawLatest() {
  const host = $('latest');
  if (!latest) { host.replaceChildren(); return; }
  const e = latest.entry, res = settle(e.r, e.dice, e.vs), acts = [];
  if (latest.next && res.net > 0) {
    const h = hurtRoll(sheet, latest.next.name, latest.next.damage, res.net), n = count(sheet, h, play()).n;
    acts.push(button(`Set up damage: ${many(n, 'die', 'dice')}`, () => { setUp({ ...h, fixed: true, advice: 'Dodged or blocked? Take one die off for each success they got.' }); $('rollForm').scrollIntoView({ block: 'start' }); }, 'accent'));
  }
  const costs = [...(latest.wp ? [['wp', -1, 'Take 1 Willpower off']] : []), ...costsOf(e.kind, res)];
  if (linked()) costs.filter(c => liveNow().pools.some(p => p.key === c[0])).forEach(([key, by, text], i) => {
    const b = button(text, () => { ask({ what: 'pool', key, by }); (latest.done ||= new Set()).add(key + i); drawLatest(); }, 'wide');
    if (!latest.done?.has(key + i)) acts.push(b);
  });
  else if (latest.wp) acts.push(el('p', { className: 'small', textContent: 'Take 1 Willpower off your sheet.' }));
  host.replaceChildren(el('article', { className: `card latest is-${toneOf(e.kind, res)}` }, ...rollCard(e, true), ...acts));
}
function drawLog() {
  $('logBox').hidden = !log.length;
  $('log').replaceChildren(...log.map(e => el('li', { className: 'entry' }, el('time', { textContent: new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }),
    e.order ? el('p', { textContent: e.order }) : e.hidden ? el('p', { className: 'who', textContent: `${e.player} rolled for the Storyteller` }) : el('div', {}, ...rollCard(e, false)))));
}
/** The log that was kept, checked again. */
const cleanLog = (l) => (Array.isArray(l) ? l : []).slice(0, 60).map(e => (e?.hidden === true ? { id: String(e.id), at: Number(e.at) || 0, hidden: true, player: String(e.player || '').slice(0, 40) } : typeof e?.order === 'string' ? { id: String(e.id), at: Number(e.at) || 0, order: e.order.slice(0, 1500) } : cleanRoll(e))).filter(Boolean);

/* ---------- ready rolls ---------- */

const opened = new Set(); // the groups this player opened, until the panel closes
function drawPick() {
  const q = $('find').value.trim(), list = $('pickList');
  if (!sheet) return;
  const all = readyRolls(sheet, play(), who.kept).map(x => {
    let r = x.roll;
    if (x.special) return { ...x, lines: [x.say] };
    const c = count(sheet, r, { ...play(), wound: 0 });
    return { ...x, lines: [`${c.parts.filter(p => p[0] !== 'bonus').map(p => p[0]).join(' + ')}, ${many(c.n, 'die', 'dice')}`, x.group === 'Your attacks' ? 'attack serang fight' : ''] };
  });
  const card = (x) => {
    const mine = who.kept.find(k => x.group === 'Your own rolls' && k.name === x.name);
    const go = el('button', { type: 'button', className: 'pick', disabled: Boolean(x.off), onclick: () => (x.special ? setUpSpecial(x.special) : setUp(x.roll)) }, el('strong', { textContent: x.name }), el('span', { textContent: x.off || x.lines[0] }));
    return mine ? el('div', { className: 'pick-row' }, go, el('button', { type: 'button', className: 'btn square', textContent: '✕', ariaLabel: `Remove ${x.name}`, onclick: () => { who.kept = who.kept.filter(k => k !== mine); keep(); drawPick(); } })) : go;
  };
  if (q) { const f = findRolls(q, all); list.replaceChildren(...(f.length ? f.map(card) : [el('p', { className: 'small', textContent: 'Nothing by that name. Try another word, or go back and choose two traits.' })])); return; }
  const groups = [...new Set(all.map(x => x.group))].sort((a, b) => order(a) - order(b));
  // folded, so that the list is short enough to read; what is this player's own is open
  list.replaceChildren(...groups.map(g => {
    const box = el('details', { className: 'group', open: opened.has(g) || (!opened.size && /^Your/.test(g)) }, el('summary', { textContent: g }), el('div', {}, ...all.filter(x => x.group === g).map(card)));
    box.querySelector('summary').addEventListener('click', () => setTimeout(() => { opened.clear(); list.querySelectorAll('details[open]').forEach(d => opened.add(d.firstChild.textContent)); }));
    return box;
  }));
}
const order = (g) => { const i = ['Your attacks', 'Your own rolls', `${GAMES[sheet.game]} rolls`, 'With the right powers', 'Fight', 'Notice', 'Talk', 'Moving', 'Making and knowing'].indexOf(g); return i < 0 ? 99 : i; };
const PLAIN_INIT = () => ({ title: 'Initiative', init: true, traits: [], mod: 0, fixed: true, d: 6, advice: 'Type your Dexterity + Wits, and Celerity if you have it.' });
/** Without a character there are three. */
function drawPlainPick() {
  const ready = [['Initiative', 'One die, plus Dexterity + Wits', () => setUp(PLAIN_INIT())],
    ['Damage', 'Difficulty 6, can’t botch', () => { setUp({ title: 'Damage', traits: [], mod: 3, d: 6, safe: true, kind: 'harm|', hurts: false, fixed: true }); }],
    ['Soak', 'Difficulty 6, can’t botch', () => { setUp({ title: 'Soak', traits: [], mod: 3, d: 6, safe: true, hurts: false, fixed: true }); }]];
  $('pickList').replaceChildren(...ready.map(([n, t, go]) => el('button', { type: 'button', className: 'pick', onclick: go }, el('strong', { textContent: n }), el('span', { textContent: t }))),
    el('p', { className: 'small', textContent: 'With a character you also get attacks, sneaking, lying, frenzy and about fifty more, with your own dots already added.' }), button('Add a character', () => show('People'), 'wide'));
}

/* ---------- the views ---------- */

let person = null;
export function show(name, arg) {
  person = arg || null;
  for (const v of ['Roll', 'Pick', 'Fight', 'People', 'Form', 'Set']) $(`view${v}`).hidden = v !== name;
  if (name === 'Pick') { $('find').value = ''; $('find').hidden = !sheet; if (sheet) drawPick(); else drawPlainPick(); }
  if (name === 'Fight') drawFight($('viewFight'), { fight: fight.f, runs: fight.runs, ask: askFight });
  if (name === 'People') drawPeople($('viewPeople'));
  if (name === 'Form') drawForm($('viewForm'), person);
  if (name === 'Set') drawSettings($('viewSet'), { again: () => here({ t: 'try-again' }), role });
  if (name === 'Roll') draw();
  scrollTo(0, 0);
  if (name === 'Pick' && sheet && matchMedia('(pointer: fine)').matches) $('find').focus(); // on a phone the keyboard would cover the list
  else if (name !== 'Roll') $(`view${name}`).querySelector('h1')?.focus?.();
}
let toastTimer = 0;
export function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4500);
}

/* ---------- controls ---------- */

const int = (id, lo, hi) => Math.min(hi, Math.max(lo, Math.trunc(Number($(id).value)) || 0));
$('whoBtn').addEventListener('click', () => show('People'));
$('setBtn').addEventListener('click', () => show('Set'));
$('readyBtn').addEventListener('click', () => show('Pick'));
$('initBtn').addEventListener('click', () => (role === 'GM' ? show('Fight') : sheet ? setUpSpecial('init') : setUp(PLAIN_INIT())));
$('clearRoll').addEventListener('click', fresh);
$('rollForm').addEventListener('submit', (e) => { e.preventDefault(); roll(); });
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) show('Roll');
  const s = e.target.closest('[data-step]');
  if (!s) return;
  const [what, by] = s.dataset.step.split(':');
  if (what === 'diff') own.d = Math.min(10, Math.max(2, current().d + Number(by)));
  else setDice(Number($('dice').value) + Number(by));
  draw();
});
/** The number of dice asked for becomes a bonus or a loss on top of the traits. */
function setDice(want) {
  const c = counted(), n = Math.min(50, Math.max(0, want)), raw = c.parts.reduce((a, p) => a + p[1], 0);
  own.mod += n - (raw < 0 || current().init ? raw : c.n);
}
for (const [id, at] of [['traitA', 0], ['traitB', 1]]) $(id).addEventListener('change', () => {
  const first = !base.traits.some(Boolean), t = [base.traits[0] || '', base.traits[1] || ''];
  t[at] = $(id).value;
  if (t[0] && t[0] === t[1]) t[1 - at] = '';
  // another pair is another roll: the name, the advice and the damage of a ready roll no longer fit
  base = { ...EMPTY(), traits: t[0] || !t[1] ? t.filter((x, i) => x || !i) : [t[1]], d: current().d };
  if (first) own.mod = 0;
  own.spec = false;
  draw();
});
$('dice').addEventListener('input', () => { if ($('dice').value !== '') { setDice(int('dice', 0, 50)); draw(); } });
$('diff').addEventListener('input', () => { const n = Number($('diff').value); if (n >= 2 && n <= 10) { own.d = Math.trunc(n); draw(); } });
for (const id of ['dice', 'diff', 'auto', 'need', 'times', 'nm', 'vsN', 'vsD']) $(id).addEventListener('blur', () => draw());
for (const id of ['spec', 'wp', 'safe', 'calm', 'bare', 'blood']) $(id).addEventListener('change', () => { own[id] = $(id).checked; draw(); });
for (const [id, lo, hi] of [['auto', 0, 20], ['need', 0, 99], ['times', 1, 10], ['nm', 0, 10], ['vsN', 0, 50], ['vsD', 2, 10]]) $(id).addEventListener('input', () => { if ($(id).value !== '' && !(id === 'vsD' && Number($(id).value) < 2)) { own[id] = int(id, lo, hi); draw(); } });
$('wound').addEventListener('change', () => { play().wound = Number($('wound').value); if (who) keep(); draw(); });
$('form').addEventListener('change', () => { if (linked()) ask({ what: 'form', to: $('form').value }); play().form = $('form').value; keep(); if (special) setUpSpecial(special.id); else draw(); });
$('keepBtn').addEventListener('click', () => {
  const r = current(), name = r.title && !who.kept.some(k => k.name === r.title) ? r.title : base.traits.filter(Boolean).map(id => traitGroups(sheet).flatMap(g => g[1]).find(t => t.id === id)?.name).join(' + ');
  if (who.kept.length >= 30) { toast('That is 30 rolls. Remove one first.'); return; }
  who.kept = [...who.kept.filter(k => k.name !== name), { name, traits: base.traits.filter(Boolean), mod: r.mod, d: r.d }];
  keep();
  toast(`Saved: ${name}. It is under “What do you want to do?”`);
});
$('find').addEventListener('input', () => sheet && drawPick());
$('clearLog').addEventListener('click', () => { log = []; latest = null; save(logName, []); here({ t: 'clear' }); drawLog(); drawLatest(); });

/* ---------- start ---------- */

own = plainOwn();
people = cleanPeople(load('people', null));
readPerson();
fresh();
drawLog();
joinHub({ sheet: fromSheet, draw, drawLatest, sees: draw, toast });
const themed = (t) => { room = t?.mode === 'LIGHT' ? 'light' : 'dark'; dress(); };
if (OBR.isAvailable) OBR.onReady(async () => {
  let mine = await OBR.player.getConnectionId().catch(() => '');
  OBR.broadcast.onMessage(HERE, async ({ data, connectionId }) => {
    if (!mine) mine = await OBR.player.getConnectionId().catch(() => '');
    if (!data || !mine || connectionId !== mine) return;
    if (data.t === 'log') { const [e] = cleanLog([data.entry]); if (e) arrived(e); }
    if (data.t === 'fight') { const was = Boolean(fight.f); fight = { f: data.f, me: data.me, runs: data.runs, rolling: data.rolling || [] }; if (data.goSetup) { askFight('setup-seen'); show('Fight'); } else if (was !== Boolean(data.f) && !$('viewFight').hidden) show('Fight'); }
    if (data.t === 'counted' && waiting?.id === data.id) { latest = waiting; waiting = null; draw(); drawLatest(); }
    if (data.t === 'kept' && !keeps) { log = cleanLog(data.log); drawLog(); if (data.kept?.people && !people.list.length) { people = cleanPeople(data.kept.people); readPerson(); fresh(); } }
  });
  logName = `log_${String(OBR.room.id).replace(/[^\w-]/g, '').slice(0, 60)}`;
  log = cleanLog(load(logName, []));
  drawLog();
  if (!keeps) { here({ t: 'hello' }); toast('This browser forgets characters after a reload. Allow site data for this page to keep them.'); }
  askFight('hello');
  OBR.theme.getTheme().then(themed).catch(() => {});
  OBR.theme.onChange(themed);
  OBR.player.onChange(p => { player = p.name || ''; if (p.role !== role) { role = p.role; draw(); } });
  [role, player] = await Promise.all([OBR.player.getRole().catch(() => 'PLAYER'), OBR.player.getName().catch(() => '')]);
  draw();
});
else {
  const link = `${location.origin}/owlbear/manifest.json`;
  $('outside').hidden = false;
  $('outside').append(el('strong', { textContent: 'This is the dice roller for Owlbear Rodeo.' }), ' Here only you see your rolls. To use it with your table, the Storyteller adds this link in Owlbear Rodeo: ', el('code', { textContent: link }));
}
