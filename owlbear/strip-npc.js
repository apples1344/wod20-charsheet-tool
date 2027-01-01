/** strip-npc.js: the Storyteller's own people in the list of a fight: their rolls and their health. Only loaded for whoever runs it. */
import { cleanRoll, settings } from './message.js';
import { sendRoll } from './send.js';
import { tidy, throwFor, settle, many } from './dice-rules.js';
import { TYPES, woundOf, isDown } from './npc.js';

const MARK = { a: '✱', l: '✕', b: '⁄' }, SAY = { a: 'aggravated', l: 'lethal', b: 'bashing' };
const states = new Map(); // id -> what is set up for the next roll; gone when the strip closes
let waiting = null;
const at = (id) => { if (!states.has(id)) states.set(id, { i: 0, dice: 0, diff: 6, more: 0, n: 1, say: '' }); return states.get(id); };

/** A roll landed: say so beside the buttons, and let the damage know how well it hit: every success after the first adds a die. */
export function landed(entry) {
  if (waiting?.id !== entry?.id) return false;
  const s = at(waiting.who), res = settle(entry.r, entry.dice, []);
  s.say = `${waiting.what}: ${res.title}${waiting.what === 'Damage' && res.net > 0 ? `. ${many(res.net, 'level')}, before soak` : ''}`;
  if (waiting.what === 'Attack') s.more = Math.max(0, res.net - 1);
  waiting = null;
  return true;
}
export const npcKey = (p) => JSON.stringify([states.get(p.id), waiting?.id]);

/** @param {{ el, button, keyed, ask:Function, redraw:Function, here:Function, name:string, shown:boolean }} use */
export function npcBox(p, { el, button, keyed, ask, redraw, here, name, shown }) {
  const s = at(p.id), n = p.npc, k = (x) => `${x}${p.id}`;
  // the next one that still stands, when the one picked is down
  if (!n.h[s.i] && n.h[s.i] !== '') s.i = 0;
  if (isDown(n.h[s.i]) && !s.kept) { const up = n.h.findIndex(t => !isDown(t)); if (up >= 0) s.i = up; }
  const track = n.h[s.i], [level, loss] = woundOf(track), down = isDown(track);
  const pool = (what) => ({ Attack: n.atk + loss, Dodge: n.dodge + loss, Damage: Math.max(1, n.dmg + s.more), Soak: n.soak }[what] + s.dice);
  const roll = (what) => {
    const sure = what === 'Damage' || what === 'Soak', r = tidy({ n: pool(what), d: s.diff, safe: sure }), design = settings().design, all = shown === true;
    const e = cleanRoll({ v: 1, id: crypto.randomUUID(), at: Date.now(), who: p.show === 'name' || !all ? p.name : 'Somebody', player: name, title: what, r, ...throwFor(r), kind: what === 'Damage' ? `harm|${n.type}` : '', sum: '', sees: all ? 'all' : 'me', design: design === 'match' ? 'neutral' : design });
    if (!e) return;
    waiting = { id: e.id, who: p.id, what };
    setTimeout(() => { if (landed(e)) redraw(); }, 9000);
    if (what === 'Damage') s.more = 0;
    Object.assign(s, { dice: 0, diff: 6, say: 'Rolling…' });
    here({ t: 'mine', entry: e });
    if (all) sendRoll(e);
    redraw();
  };
  const rolls = ['Attack', 'Dodge', 'Damage', 'Soak'].map(what => {
    const dice = pool(what), gone = down && what !== 'Soak', b = keyed(button('', () => roll(what), what === 'Damage' && s.more ? 'main' : ''), k(what));
    b.append(what, el('small', { textContent: gone ? 'down' : dice < 1 ? 'no dice' : `${many(dice, 'die', 'dice')}${what === 'Damage' ? ` ${n.type}` : ''}` }));
    b.disabled = gone || dice < 1 || Boolean(waiting);
    return b;
  });
  const step = (label, value, text, lo, hi, put, key) => {
    const go = (by) => () => { put(Math.min(hi, Math.max(lo, value + by))); redraw(); }, less = keyed(button('−', go(-1), 'square'), k(`${key}-`)), more = keyed(button('+', go(1), 'square'), k(`${key}+`));
    less.setAttribute('aria-label', `${label}: one less`); more.setAttribute('aria-label', `${label}: one more`);
    return el('div', { className: 'stepper' }, el('span', { textContent: label }), less, el('b', { textContent: text }), more);
  };
  const boxes = el('div', { className: 'boxes' }, ...Array.from({ length: 7 }, (_, i) => el('i', { textContent: MARK[track[i]] || '' })));
  boxes.setAttribute('role', 'img');
  boxes.setAttribute('aria-label', track ? ['a', 'l', 'b'].map(t => [[...track].filter(x => x === t).length, SAY[t]]).filter(([c]) => c).map(x => x.join(' ')).join(', ') : 'unhurt');
  const which = n.h.length > 1 ? keyed(el('select', { onchange: () => { s.i = Number(which.value); s.kept = true; redraw(); } }, ...n.h.map((t, i) => el('option', { value: i, textContent: `Number ${i + 1}: ${woundOf(t)[0]}` }))), k('which')) : '';
  if (which) { which.value = String(s.i); which.setAttribute('aria-label', 'Which one'); }
  const hurt = (type) => keyed(button(type[0].toUpperCase() + type.slice(1), () => { ask('hit', { id: p.id, i: s.i, type, n: s.n }); s.n = 1; s.kept = false; }), k(type));
  const healed = keyed(button('Heal one', () => { ask('heal', { id: p.id, i: s.i }); s.kept = true; }), k('heal'));
  healed.disabled = !track;
  const field = (label, key) => { const i = keyed(el('input', { type: 'number', inputMode: 'numeric', min: 0, max: 30, value: n[key], onchange: () => { if (i.value !== '') ask('npc', { id: p.id, to: { [key]: Number(i.value) } }); } }), k(key)); return el('label', {}, label, i); };
  const type = keyed(el('select', { onchange: () => ask('npc', { id: p.id, to: { type: type.value } }) }, ...TYPES.map(t => el('option', { value: t, textContent: t[0].toUpperCase() + t.slice(1) }))), k('type'));
  type.value = n.type;
  const said = el('p', { className: 'said', textContent: s.say || `${level}${loss && !down ? `: ${loss} ${loss === -1 ? 'die' : 'dice'} to attack and dodge` : ''}`.replace('-', '−') });
  said.setAttribute('role', 'status');
  return {
    main: el('div', { className: 'npc' }, which, el('div', { className: 'rolls' }, ...rolls), said,
      el('div', { className: 'steppers' }, step('Dice', s.dice, s.dice > 0 ? `+${s.dice}` : String(s.dice).replace('-', '−'), -20, 20, v => { s.dice = v; }, 'dice'), step('Difficulty', s.diff, String(s.diff), 2, 10, v => { s.diff = v; }, 'diff')),
      el('label', { className: 'show' }, keyed(el('input', { type: 'checkbox', checked: shown, onchange: (e) => ask('ui', { show: e.target.checked }) }), k('show')), 'Players see these rolls'),
      el('div', { className: 'hits' }, boxes, step('Damage taken', s.n, String(s.n), 1, 20, v => { s.n = v; }, 'n'), el('div', { className: 'rolls' }, ...TYPES.map(hurt), healed))),
    numbers: [field('Attack dice', 'atk'), field('Dodge dice', 'dodge'), field('Damage dice', 'dmg'), el('label', {}, 'Kind of damage', type), field('Soak dice', 'soak')]
  };
}
