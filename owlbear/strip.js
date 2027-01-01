/** strip.js: the turn order over the map: one line that says what happens now, and all of it under the arrow. */
import OBR from './obr.js';
import { HERE, cleanRoll, load, save, settings, keeps } from './message.js';
import { sendRoll } from './send.js';
import { tidy, throwFor, WOUNDS } from './dice-rules.js';
import { readLine, specials, count, sumText, woundsOnSheet, formOnSheet, SPLATS } from './character.js';
import { read, wake, find, missing } from './order.js';
import { fromUs, tell, pagesIn } from '../assets/js/window-link.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return n; };
const here = (data) => OBR.broadcast.sendMessage(HERE, data, { destination: 'LOCAL' }).catch(() => {});
const ask = (what, more = {}) => here({ t: 'fight-do', do: what, ...more });
const button = (textContent, onclick, className = '') => el('button', { type: 'button', className: `btn ${className}`.trim(), textContent, onclick });
const signed = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);

let f = null, me = '', runs = false, role = 'PLAYER', undo = false, rolling = [], name = '', people = null, live = null, bonus = 0, pressed = '', asking = '';

/* ---------- this player's character ---------- */

/** The character in use, as Botch keeps it, or as the sheet's window says right now. */
function character() {
  const kept = people || load('people', null), p = (Array.isArray(kept?.list) ? kept.list : []).find(x => x?.id === kept.on);
  if (live?.on && live.live?.line && (!p || p.sheet === live.live.id)) { const s = readLine(live.live.line).sheet; if (s) return { sheet: s, play: { wound: woundsOnSheet(s), form: formOnSheet(s) } }; }
  const s = p ? readLine(p.line).sheet : null;
  return s ? { sheet: s, play: { wound: 0, form: 'homid', ...p.play } } : null;
}
/** What goes on top of the die for this entry of the list: { n, text, who, design, blocked, need: true when a number has to be typed }. */
function add(p) {
  const c = p.given === null ? character() : null;
  if (c) {
    const r = count(c.sheet, specials(c.sheet).find(x => x.id === 'init').make({}, c.play), c.play), raw = r.parts.reduce((a, x) => a + x[1], 0);
    return { n: raw + bonus, text: sumText(r.parts), who: c.sheet.name, game: SPLATS[c.sheet.game], blocked: /act/.test(r.blocked || '') };
  }
  const n = p.given ?? load('plain', null);
  return Number.isFinite(n) && n !== null ? { n: n + bonus, text: `Dexterity + Wits ${n}`, who: p.given === null ? '' : p.name, game: 'neutral', typed: p.given === null } : { n: bonus, need: true, who: '', game: 'neutral' };
}
async function roll(p) {
  const a = add(p), s = settings(), r = tidy({ init: true, plus: a.n, d: 6, n: 1 });
  const entry = cleanRoll({ v: 1, id: crypto.randomUUID(), at: Date.now(), who: a.who, player: name, title: 'Initiative', r, ...throwFor(r), kind: '', sees: 'all', design: s.design === 'match' ? a.game : s.design, fight: p.id });
  press(`roll${p.id}`);
  here({ t: 'mine', entry });
  await sendRoll(entry);
}
/** A press counts once. When nothing comes back, the button does. */
let back = 0;
function press(what) { pressed = what; draw(); clearTimeout(back); back = setTimeout(() => { pressed = ''; draw(); }, 7000); }

/* ---------- what happens now, in words ---------- */

const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const few = (names) => (names.length > 4 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : list(names));
const mine = (p) => p.owner === me;
const nameOf = (p) => (mine(p) && !runs && f.list.filter(mine).length === 1 ? 'you' : p.name);
const acting = () => f.list.filter(p => !p.out && !p.late);
function words() {
  const now = f.now.map(id => find(f, id)).filter(Boolean), todo = missing(f).filter(p => !rolling.includes(p.id));
  if (!f.list.some(p => !p.out)) return ['Nobody is left in the fight', ''];
  if (f.stage === 'roll') {
    const own = todo.find(mine), hidden = f.list.some(p => p.show === 'mask');
    if (own && !runs) { const a = add(own); return [f.list.filter(mine).length > 1 ? `Initiative for ${own.name}` : 'Roll initiative', a.blocked ? 'Incapacitated: you can’t act' : a.need ? 'Type your Dexterity + Wits' : `1 die ${signed(a.n)}`]; }
    const wait = (runs ? todo : todo.filter(p => p.show !== 'mask')).map(nameOf);
    return [f.mode === 'turn' && f.round > 1 ? `Turn ${f.round}: initiative` : 'Initiative', wait.length ? `Waiting for ${few(wait)}` : (rolling.length ? 'The dice are rolling' : hidden ? 'Waiting for the Storyteller' : 'Everyone has rolled')];
  }
  if (f.stage === 'declare') return [f.list.some(p => mine(p) && !p.out && !p.late) && !runs ? 'Say what you do' : 'Declaring', `Slowest first: ${acting().map(nameOf).reverse().join(', ')}`];
  if (f.stage === 'end') return [`End of turn ${f.round}`, 'Delayed and extra actions now'];
  const rest = acting().filter(p => !p.went && !f.now.includes(p.id)), then = rest.length ? (mine(rest[0]) && !runs ? 'You’re next' : `Next: ${nameOf(rest[0])}`) : 'Last one this turn';
  if (!now.length) return [f.busy ? 'The Storyteller’s turn' : 'One moment', ''];
  if (!runs && now.some(mine)) return [now.length > 1 ? `Your turn, together with ${list(now.filter(p => !mine(p)).map(p => p.name)) || 'your other character'}` : (f.list.filter(mine).length > 1 ? `Your turn: ${now.find(mine).name}` : 'Your turn'), then === 'You’re next' ? 'And you’re next' : then];
  return [now.length > 1 ? `${list(now.map(p => p.name))} act together` : (now[0].name === '?' ? 'Somebody’s turn' : `${now[0].name}’s turn`), then];
}

/* ---------- the buttons ---------- */

function acts() {
  const todo = missing(f).filter(p => !rolling.includes(p.id));
  if (runs) {
    if (!f.list.some(p => !p.out)) return [button('End fight', () => ask('end'), 'main')];
    if (f.stage !== 'roll') return [button(f.stage === 'end' ? 'Next turn' : 'Next', () => { press(`next${f.serial}`); ask('next', { serial: f.serial }); }, 'main')];
    const own = todo.filter(p => !p.owner), p = todo.find(x => x.id === asking) || todo[0];
    if (own.length) return [button(own.length > 1 ? `Roll for ${own.length}` : `Roll for ${own[0].name}`, () => { press('npcs'); ask('npcs'); }, 'main')];
    if (!p) return [];
    const known = p.given ?? p.last;
    if (known !== null) return [button(`Roll for ${p.name}`, () => { press(`for${p.id}`); ask('for', { id: p.id, add: known }); })];
    if (asking !== p.id) return [button(`Roll for ${p.name}`, () => { asking = p.id; draw(); $('number')?.focus(); })];
    return [number(`Dexterity + Wits of ${p.name}`), button('Roll', () => { const n = typed(); if (n === null) return; asking = ''; press(`for${p.id}`); ask('for', { id: p.id, add: n }); }, 'main')];
  }
  const own = f.list.filter(mine), turn = own.find(p => f.now.includes(p.id)), due = own.find(p => !p.out && p.init === null && !rolling.includes(p.id)), down = own.find(p => p.out);
  if (due) {
    const a = add(due);
    if (a.blocked) return [button('Sit out', () => { press('out'); ask('out', { id: due.id }); }, 'main')];
    if (a.need) return [number('Your Dexterity + Wits'), button('Roll', () => { const n = typed(); if (n === null) return; save('plain', n); roll(due); }, 'main')];
    return [button('Roll', () => roll(due), 'main')];
  }
  if (turn) return [button('Done', () => { press(`next${f.serial}`); ask('done', { id: turn.id, serial: f.serial }); }, 'main')];
  if (down) return [button(own.length > 1 ? `${down.name}: back in` : 'Back in', () => { press('in'); ask('in', { id: down.id }); })];
  return [];
}
const number = (label) => { const i = el('input', { id: 'number', type: 'number', inputMode: 'numeric', min: 0, max: 40, onkeydown: (e) => { if (e.key === 'Enter') i.closest('.acts').querySelector('.main').click(); } }); i.setAttribute('aria-label', label); i.placeholder = '5'; return i; };
function typed() { const i = $('number'), n = Math.trunc(Number(i.value)); if (i.value === '' || !(n >= 0 && n <= 40)) { i.focus(); i.setAttribute('aria-invalid', 'true'); return null; } return n; }

/* ---------- drawing ---------- */

let last = '', lastAll = '', was = '', opened = false, mini = false, fixed = false, seenByAll = false, tallest = 420, npc = null, nowFor = '';
/** Draws only what changed, so that a press or a half-typed number is never lost to somebody else's news. */
function draw() {
  $('strip').hidden = !f;
  if (!f) return;
  const c = character(), look = settings().theme;
  document.body.dataset.game = look === 'match' ? (c ? SPLATS[c.sheet.game] : 'none') : look;
  const [what, then] = words(), key = JSON.stringify([what, then, f, rolling, pressed, asking, runs, bonus, me, c?.sheet.name, c?.play]);
  const turn = !runs && f.now.some(id => mine(find(f, id))), due = !runs && f.list.some(p => mine(p) && !p.out && p.init === null && !rolling.includes(p.id)) && !pressed.startsWith('roll');
  $('strip').classList.toggle('is-mine', turn || due);
  if (key !== last) {
    last = key;
    for (const [id, t] of [['what', what], ['then', then], ['mini', what], ['news', [what, then].filter(Boolean).join('. ')]]) if ($(id).textContent !== t) $(id).textContent = t;
    const on = document.activeElement?.closest?.('.acts') ? document.activeElement.textContent : null, half = $('number')?.value;
    $('acts').replaceChildren(...acts());
    if (pressed) $('acts').querySelectorAll('button').forEach(b => { b.disabled = true; });
    if (half && $('number')) $('number').value = half;
    if (on !== null) ([...$('acts').querySelectorAll('button')].find(b => b.textContent === on) || $('acts').querySelector('button'))?.focus();
  }
  const call = turn ? `t${f.serial}` : due ? `r${f.round}` : '';
  if (call && call !== was) ring();
  was = call;
  $('fold').setAttribute('aria-expanded', String(opened));
  $('fold').title = opened ? 'Hide the whole order' : 'Show the whole order';
  $('mini').hidden = !mini;
  $('mini').title = 'Show the turn order';
  $('line').hidden = mini;
  $('all').hidden = mini || !opened;
  document.body.classList.toggle('is-tall', fixed && opened && !mini);
  if (opened && !mini) all();
  size();
}
/** "Wounded", or for a group "2 of 3 standing". */
const hurtOf = (h) => (h.length > 1 ? `${h.filter(t => t.length < 7).length} of ${h.length} standing` : WOUNDS[h[0].length][0].toLowerCase());
const SHOW = [['name', 'Name and number'], ['mask', 'Only “?”'], ['none', 'Nothing']];
function all() {
  const own = runs ? null : f.list.find(p => mine(p) && !p.out && p.init === null), key = JSON.stringify([f, runs, undo, me, role, rolling, bonus, own && add(own), seenByAll, Boolean(npc)]);
  if (key === lastAll) return;
  lastAll = key;
  const host = $('all'), top = host.scrollTop, open = new Set([...host.querySelectorAll('details[open]')].map(d => d.dataset.id)), on = host.contains(document.activeElement) ? document.activeElement.dataset.key : '', half = on && document.activeElement.value;
  // with the list open, whoever of the Storyteller's people acts now is open too
  const nowIs = f.now.join(), act = find(f, f.now[0]);
  let scroll = '';
  if (runs && nowIs !== nowFor) { open.delete(nowFor.split(',')[0]); nowFor = nowIs; if (act?.npc) { open.add(act.id); scroll = act.id; } }
  const keyed = (n, k) => { n.dataset.key = k; return n; };
  const line = (p, i) => {
    const sum = p.init === null ? (p.name === '?' && !runs ? '?' : rolling.includes(p.id) ? '…' : '') : String(p.init);
    const state = [f.now.includes(p.id) ? 'acts now' : p.out ? 'out of the fight' : p.late ? 'from the next turn' : p.went ? 'done' : '', p.init !== null ? `die ${p.die} ${signed(p.init - p.die)}` : (f.stage === 'roll' && !p.out && p.name !== '?' ? 'has not rolled' : ''), runs && p.show === 'mask' ? 'players see “?”' : '', runs && p.show === 'none' ? 'players see nothing' : '', p.npc && p.npc.h.some(Boolean) ? hurtOf(p.npc.h) : ''].filter(Boolean).join(', ');
    const text1 = [el('span', {}, p.name, el('small', { textContent: state })), el('span', { className: 'num', textContent: sum })], item = el('li', { className: `who${f.now.includes(p.id) ? ' is-now' : ''}` });
    if (!runs) { item.append(...text1); return item; }
    const num = keyed(el('input', { type: 'number', inputMode: 'numeric', min: -20, max: 120, value: p.init ?? '', onchange: () => { if (num.value !== '') ask('change', { id: p.id, to: { init: Number(num.value) } }); } }), `n${p.id}`);
    const show = keyed(el('select', { onchange: () => ask('change', { id: p.id, to: { show: show.value } }) }, ...SHOW.map(([value, textContent]) => el('option', { value, textContent }))), `s${p.id}`);
    show.value = p.show;
    const text = keyed(el('input', { type: 'text', maxLength: 40, value: p.name, onchange: () => ask('change', { id: p.id, to: { name: text.value } }) }), `t${p.id}`);
    const sheet = p.npc && npc ? npc.npcBox(p, { el, button, keyed, ask, here, name, shown: seenByAll === true, redraw: () => { lastAll = ''; draw(); } }) : null;
    const tools = el('div', { className: 'tools' },
      ...(f.stage === 'roll' ? [] : [keyed(button('Move up', () => ask('move', { id: p.id, by: -1 })), `u${p.id}`), keyed(button('Move down', () => ask('move', { id: p.id, by: 1 })), `d${p.id}`)]),
      el('label', {}, 'Initiative', num), el('label', {}, 'Name', text), p.owner ? '' : el('label', {}, 'Players see', show),
      keyed(button(p.out ? 'Back in the fight' : 'Out of the fight', () => ask(p.out ? 'in' : 'out', { id: p.id })), `o${p.id}`), keyed(button('Remove', () => ask('remove', { id: p.id }), 'danger'), `r${p.id}`));
    const more = sheet ? el('details', { className: 'more', open: open.has(`m${p.id}`), ontoggle: size }, el('summary', { textContent: 'Change numbers, name or place' }), el('div', { className: 'tools' }, ...sheet.numbers), tools) : null;
    if (more) more.dataset.id = `m${p.id}`;
    const box = el('details', { open: open.has(p.id), ontoggle: size }, el('summary', { className: 'who-line' }, ...text1), sheet?.main, more || tools);
    box.dataset.id = p.id;
    item.append(box);
    return item;
  };
  const kids = [];
  if (own && !add(own).blocked) {
    const a = add(own), by = (n) => () => { bonus = Math.min(40, Math.max(-20, bonus + n)); draw(); ask('ui', { bonus }); };
    const less = keyed(button('−', by(-1), 'square'), 'less'), more = keyed(button('+', by(1), 'square'), 'more');
    less.setAttribute('aria-label', 'Bonus: one less'); more.setAttribute('aria-label', 'Bonus: one more');
    kids.push(el('div', { className: 'step' }, el('span', {}, 'Bonus', el('small', { textContent: a.need ? 'For a Gift, a cantrip and the like' : `${a.text}. A Gift or a cantrip? Add it here` })), less, el('b', { textContent: bonus > 0 ? `+${bonus}` : String(bonus).replace('-', '−') }), more));
    if (a.typed) kids.push(el('div', { className: 'foot' }, keyed(button('Another Dexterity + Wits', () => { save('plain', null); draw(); }), 'plain')));
  }
  if (runs) kids.push(el('p', { className: 'tip', textContent: 'Tap a name for rolls, health and changes.' }));
  kids.push(el('ol', {}, ...f.list.map(line)));
  const foot = el('div', { className: 'foot' });
  if (runs) foot.append(...[undo ? keyed(button('Undo', () => ask('undo')), 'undo') : '', keyed(button('Add somebody', () => ask('setup')), 'add'), keyed(button('End fight', () => sure(foot)), 'end')].filter(Boolean));
  else if (role === 'GM') foot.append(el('p', { textContent: 'Another Storyteller runs this fight. Take it over if they are gone: hidden ones come along only as “?”.' }), keyed(button('Take over', () => ask('take')), 'take'), keyed(button('End fight', () => sure(foot)), 'end'));
  else if (!f.list.some(mine)) foot.append(el('p', { textContent: 'You are not in this fight. Tell the Storyteller if you should be.' }));
  if (foot.childNodes.length) { if (runs) kids.unshift(foot); else kids.push(foot); }
  host.replaceChildren(...kids);
  host.style.maxHeight = fixed ? '' : `${tallest}px`;
  host.scrollTop = top;
  if (scroll) host.querySelector(`[data-id="${CSS.escape(scroll)}"]`)?.parentElement.scrollIntoView({ block: 'start' });
  const again = on && [...host.querySelectorAll('[data-key]')].find(n => n.dataset.key === on);
  if (again) { again.focus(); if (again.type === 'text' || again.type === 'number') again.value = half; }
}
function sure(foot) { foot.replaceChildren(el('p', { textContent: 'End the fight for everyone?' }), button('Yes, end it', () => ask('end'), 'danger'), button('No', () => { lastAll = ''; draw(); })); foot.querySelector('button').focus(); size(); }
let tall = 0;
function size() { requestAnimationFrame(() => { const h = f ? Math.ceil($('strip').getBoundingClientRect().height) : 0; if (h && h !== tall) { tall = h; ask('size', { h }); } }); }

/* ---------- a soft sound when it is this player's turn ---------- */

let audio = null;
function ring() {
  if (!settings().sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    [523, 784].forEach((hz, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + 0.05 + i * 0.16; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.55); });
  } catch (e) { /* no sound here */ }
}

/* ---------- start ---------- */

$('fold').addEventListener('click', () => { opened = !opened; lastAll = ''; draw(); ask('ui', { open: opened }); });
$('less').addEventListener('click', () => ask('ui', { mini: true }));
$('mini').addEventListener('click', () => ask('ui', { mini: false }));
addEventListener('resize', () => { last = ''; tall = 0; draw(); });
addEventListener('storage', () => { last = ''; draw(); }); // another character was picked in Botch
addEventListener('message', (e) => { if (fromUs(e) && e.data.t === 'live') { live = e.data; draw(); } }); // the sheet beside the map
if (OBR.isAvailable) OBR.onReady(async () => {
  let id = await OBR.player.getConnectionId().catch(() => '');
  OBR.broadcast.onMessage(HERE, async ({ data: m, connectionId }) => {
    if (!id) id = await OBR.player.getConnectionId().catch(() => '');
    if (!m || !id || connectionId !== id) return;
    if (m.t === 'log' && npc?.landed(m.entry)) { lastAll = ''; draw(); }
    if (m.t === 'keep' && !keeps && m.name === 'people') { people = m.value; draw(); }
    if (m.t === 'kept' && !keeps && m.kept?.people) { people = m.kept.people; draw(); }
    if (m.t !== 'fight') return;
    const g = m.f ? (m.runs ? wake(m.f) : read(m.f) || wake(m.f)) : null;
    if (!g || g.round !== f?.round || g.serial !== f?.serial || g.list.length !== f?.list.length || pressed.startsWith('roll') || !pressed) pressed = '';
    if (m.ui) ({ open: opened, mini, bonus, show: seenByAll = false } = m.ui);
    if (m.tall) tallest = m.tall;
    if (runs && !npc) import('./strip-npc.js').then(x => { npc = x; lastAll = ''; draw(); }).catch(() => {});
    fixed = Boolean(m.fixed);
    f = g; me = m.me; role = m.role; runs = m.runs; undo = m.undo; rolling = Array.isArray(m.rolling) ? m.rolling : [];
    draw();
  });
  name = await OBR.player.getName().catch(() => '');
  if (!keeps) here({ t: 'hello' });
  try { pagesIn(window.top).forEach(w => tell(w, { t: 'panel' })); } catch (e) { /* no sheet beside the map */ }
  ask('hello');
});
