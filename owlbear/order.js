/**
 * order.js: the turn order of a fight. No page and no Owlbear in here. Every function changes the fight it is given.
 * A fight: { id, by, mode: 'turn' (roll each turn) | 'fight' (roll once), declare, stage, round, serial, now: [ids], list }
 * stage: roll, declare, act, end. `serial` goes up with every step, so that a press counts for one step only.
 * Somebody in it: { id, owner (a player's id, or '' for the Storyteller), name, given (Dexterity + Wits typed by the
 * Storyteller, or null), show: 'name' | 'mask' ("?") | 'none', init, die, went, late (acts from the next turn), out, moved, last, player (the player's own name),
 * npc (the Storyteller's numbers for it, see npc.js), fell (out because all of them are down) }
 * Who goes first: V20 p.271, W20 p.267-268, M20 p.399-400, C20 p.275.
 */
import { plain } from './results.js';
import { cleanNpc, hit, heal, isDown } from './npc.js';

export const MOST = 30;
const SHOW = ['name', 'mask', 'none'];
const int = (x, lo, hi, or = null) => { const n = Math.trunc(Number(x)); return x !== null && x !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };
const one = (p) => ({ id: String(p.id), owner: String(p.owner || '').slice(0, 80), name: plain(p.name, 40) || 'Somebody', given: int(p.given, 0, 40), show: SHOW.includes(p.show) ? p.show : 'name',
  init: int(p.init, -20, 120), die: int(p.die, 1, 10), went: Boolean(p.went), late: Boolean(p.late), out: Boolean(p.out), moved: Boolean(p.moved), player: plain(p.player, 40), last: int(p.last, -20, 99), ...(p.owner ? {} : { npc: cleanNpc(p.npc, p.many) }), ...(p.fell ? { fell: true } : {}) });

export const find = (f, id) => f.list.find(p => p.id === id);
const plus = (p) => (p.init ?? 0) - (p.die ?? 0);
const before = (a, b) => b.init - a.init || plus(b) - plus(a);
const same = (a, b) => a.init === b.init && plus(a) === plus(b) && !a.moved && !b.moved; // they act together
export const missing = (f) => (f.stage === 'roll' ? f.list.filter(p => !p.out && p.init === null) : []);

function light(f) {
  const can = f.list.filter(p => !p.out && !p.late && !p.went && p.init !== null);
  f.serial++;
  f.now = can.length ? can.filter(p => p === can[0] || same(p, can[0])).map(p => p.id) : [];
  if (!can.length) f.stage = 'end';
}
/** Everyone has a number: the order stands. */
function ready(f) {
  const need = f.list.filter(p => !p.out);
  if (!need.length || need.some(p => p.init === null)) return;
  if (f.mode === 'turn' || !f.stood) f.list.sort((a, b) => (a.init === null) - (b.init === null) || before(a, b));
  f.stood = true;
  f.serial++;
  f.stage = f.declare ? 'declare' : 'act';
  if (f.stage === 'act') light(f);
}
/** Something about the list changed: is the turn still on somebody who can act? */
const again = (f) => { if (f.stage === 'roll') ready(f); else if (f.stage === 'act') light(f); };

export function start({ id, by, mode, declare, list }) {
  const f = { id, by, mode: mode === 'fight' ? 'fight' : 'turn', declare: declare !== false, stage: 'roll', round: 1, serial: 1, now: [], stood: false, list: [] };
  list.slice(0, MOST).forEach(p => f.list.push(one({ ...p, init: null })));
  return f;
}
/** A number for somebody who has none yet. Later rolls of the same turn don't count. */
export function roll(f, id, die, add) {
  const p = find(f, id);
  if (!p || p.out || p.init !== null) return false;
  p.die = die;
  p.init = die + add;
  p.last = add; // for when the Storyteller has to roll for them
  if (f.stage === 'roll') { ready(f); return true; }
  f.list = f.list.filter(x => x !== p);
  const at = f.list.findIndex(x => x.init === null || before(p, x) < 0), up = f.list.findIndex(x => f.now.includes(x.id));
  f.list.splice(at < 0 ? f.list.length : at, 0, p);
  p.late = f.stage === 'end' || (f.stage === 'act' && f.list.indexOf(p) <= up); // their place has gone by
  again(f);
  return true;
}
/** One step on. `who`: the player's character that is done, or nothing when the Storyteller presses. */
export function next(f, serial, who = '') {
  if (serial !== f.serial) return false;
  if (f.stage === 'declare' && !who) { f.stage = 'act'; light(f); return true; }
  if (f.stage === 'act' && (!who || f.now.includes(who))) { find(f, who || f.now[0]).went = true; light(f); return true; }
  if (f.stage !== 'end' || who || !f.list.some(p => !p.out)) return false;
  f.round++;
  f.serial++;
  f.stage = 'roll';
  const kept = f.ahead?.round === f.round ? f.ahead.rolls : {};
  delete f.ahead;
  f.list.forEach(p => {
    p.went = p.late = false;
    if (f.mode === 'turn') { p.moved = false; p.init = p.die = null; if (kept[p.id] && !p.out) [p.init, p.die] = kept[p.id]; }
  });
  ready(f);
  return true;
}
export function out(f, id, is) {
  const p = find(f, id);
  if (!p || p.out === is) return false;
  p.out = is;
  if (!is && f.stage !== 'roll' && f.stage !== 'declare') p.late = true;
  again(f);
  return true;
}
export function remove(f, id) { const n = f.list.length; f.list = f.list.filter(p => p.id !== id); again(f); return f.list.length < n; }
export function add(f, p) { if (f.list.length >= MOST || find(f, p.id)) return false; f.list.push(one({ ...p, init: null })); return true; }
/** One place up (-1) or down (1). Whoever is moved stands alone, also with an equal number. */
export function move(f, id, by) {
  const i = f.list.findIndex(p => p.id === id), j = i + by;
  if (i < 0 || j < 0 || j >= f.list.length || f.stage === 'roll') return false;
  f.list[i].moved = true;
  f.list.splice(j, 0, f.list.splice(i, 1)[0]);
  again(f);
  return true;
}
export function change(f, id, { init, name, show }) {
  const p = find(f, id);
  if (!p) return false;
  if (name !== undefined) p.name = plain(name, 40) || p.name;
  if (SHOW.includes(show)) p.show = show;
  const n = int(init, -20, 120);
  if (init === undefined || n === null) return true;
  p.die ??= 0;
  const first = p.init === null;
  p.init = n;
  if (f.stage === 'roll') { ready(f); return true; }
  f.list = f.list.filter(x => x !== p);
  const at = f.list.findIndex(x => x.init === null || before(p, x) < 0);
  f.list.splice(at < 0 ? f.list.length : at, 0, p);
  p.moved = false;
  if (first && f.stage !== 'declare') p.late = true;
  again(f);
  return true;
}
/** Damage to one of the Storyteller's people, or healing when there is no type. A group that is all down leaves the order. */
export function wound(f, id, i, type, n = 1) {
  const p = find(f, id);
  if (!p?.npc || typeof p.npc.h[i] !== 'string') return false;
  const was = p.npc.h[i];
  for (let k = 0; k < int(n, 1, 20, 1); k++) p.npc.h[i] = type ? hit(p.npc.h[i], type) : heal(p.npc.h[i]);
  const gone = p.npc.h.every(isDown);
  if (gone && !p.out) { p.fell = true; out(f, id, true); } else if (!gone && p.fell) { delete p.fell; out(f, id, false); }
  return p.npc.h[i] !== was;
}
export function numbers(f, id, to) { const p = find(f, id); if (!p?.npc) return false; p.npc = cleanNpc({ ...p.npc, ...to, h: p.npc.h }); return true; }
/** Goes back to how things stood, without taking away a roll that was made since. */
export function back(f, old) {
  const was = structuredClone(old);
  was.serial = f.serial + 1;
  if (f.round === was.round) { was.ahead = f.ahead; was.list.forEach(p => { const q = find(f, p.id); if (q && p.init === null && q.init !== null) Object.assign(p, { init: q.init, die: q.die }); }); if (was.stage === 'roll') ready(was); }
  else if (f.mode === 'turn') was.ahead = { round: f.round, rolls: Object.fromEntries(f.list.filter(p => p.init !== null).map(p => [p.id, [p.init, p.die]])) };
  return was;
}

/* ---------- what the players get ---------- */

/** The part that everybody in the room may know. Whoever is hidden has no name and no number in it, or is not in it at all. */
export function open(f) {
  const seen = f.list.filter(p => p.show !== 'none'), now = f.now.filter(id => seen.some(p => p.id === id));
  return { v: 1, id: f.id, by: f.by, mode: f.mode, declare: f.declare, stage: f.stage, round: f.round, serial: f.serial, now, ...(f.now.length && !now.length ? { busy: true } : {}),
    list: seen.map(p => (p.show === 'mask' ? { id: p.id, q: 1, ...(p.went ? { w: 1 } : {}), ...(p.out ? { x: 1 } : {}), ...(p.late ? { l: 1 } : {}) }
      : { id: p.id, n: p.name, ...(p.owner ? { o: p.owner } : {}), ...(p.given !== null && p.owner ? { g: p.given } : {}), ...(p.init !== null ? { i: p.init, d: p.die } : {}), ...(p.went ? { w: 1 } : {}), ...(p.out ? { x: 1 } : {}), ...(p.late ? { l: 1 } : {}) })) };
}
/** What was found in the room, checked. Null when there is no fight. It reads the same as the Storyteller's own. */
export function read(m) {
  if (!m || m.v !== 1 || typeof m.id !== 'string' || !/^[\w-]{4,40}$/.test(m.id) || !Array.isArray(m.list) || !['roll', 'declare', 'act', 'end'].includes(m.stage)) return null;
  const list = m.list.slice(0, MOST).filter(p => p && typeof p.id === 'string' && /^[\w-]{1,40}$/.test(p.id)).map(p => one({ id: p.id, owner: p.q ? '' : p.o, name: p.q ? '?' : p.n, given: p.g ?? null, show: p.q ? 'mask' : 'name', init: p.q ? null : p.i ?? null, die: p.q ? null : p.d ?? null, went: p.w, late: p.l, out: p.x }));
  return { id: m.id, by: String(m.by || '').slice(0, 80), mode: m.mode === 'fight' ? 'fight' : 'turn', declare: m.declare !== false, stage: m.stage, round: int(m.round, 1, 9999, 1), serial: int(m.serial, 0, 1e9, 0), busy: m.busy === true,
    now: (Array.isArray(m.now) ? m.now : []).filter(id => list.some(p => p.id === id)), list };
}
/** What the Storyteller's browser kept, checked. */
export function wake(m) {
  if (!m || typeof m.id !== 'string' || !Array.isArray(m.list) || !['roll', 'declare', 'act', 'end'].includes(m.stage)) return null;
  const list = m.list.slice(0, MOST).filter(p => p && typeof p.id === 'string').map(one);
  return { ...m, list, now: (Array.isArray(m.now) ? m.now : []).filter(id => list.some(p => p.id === id)), round: int(m.round, 1, 9999, 1), serial: int(m.serial, 0, 1e9, 1) };
}
