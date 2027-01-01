/**
 * npc.js: what the Storyteller keeps about somebody in a fight: dice to roll, and a health track for each of a group.
 * It stays in the Storyteller's browser: order.js never puts it in the room. No page in here.
 * A track is a word of up to seven letters, worst first: a aggravated, l lethal, b bashing.
 */
import { WOUNDS } from './dice-rules.js';

/* Starting points of this project's own, the same as on the website's Storyteller screen. Not from any book. */
export const KINDS = [
  { name: 'Ordinary person', rating: 4, atk: 3, dodge: 3, dmg: 2, type: 'bashing', soak: 2 }, { name: 'Tough', rating: 5, atk: 5, dodge: 4, dmg: 3, type: 'bashing', soak: 3 },
  { name: 'Trained fighter', rating: 6, atk: 7, dodge: 5, dmg: 4, type: 'lethal', soak: 4 }, { name: 'Something worse', rating: 8, atk: 9, dodge: 7, dmg: 6, type: 'lethal', soak: 6 }
];
export const TYPES = ['bashing', 'lethal', 'aggravated'];
const int = (x, lo, hi, or) => { const n = Math.trunc(Number(x)); return x !== null && x !== '' && x !== undefined && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };
const worst = (t) => [...t].sort((a, b) => 'alb'.indexOf(a) - 'alb'.indexOf(b)).join('');

/** In range, and never missing. `many`: how many of them there are, for a new group. */
export function cleanNpc(n, many = 1) {
  const k = KINDS[0], h = Array.isArray(n?.h) && n.h.length ? n.h.slice(0, 50).map(t => worst(String(t).replace(/[^alb]/g, '').slice(0, 7))) : Array(int(many, 1, 50, 1)).fill('');
  return { atk: int(n?.atk, 0, 30, k.atk), dodge: int(n?.dodge, 0, 30, k.dodge), dmg: int(n?.dmg, 0, 30, k.dmg), type: TYPES.includes(n?.type) ? n.type : k.type, soak: int(n?.soak, 0, 30, k.soak), h };
}
/** One more level. On a full track bashing turns bashing into lethal (V20 p.285). */
export function hit(track, type) {
  const t = type[0];
  if (track.length < 7) return worst(track + t);
  return t === 'b' && track.includes('b') ? worst(track.replace(/b$/, 'l')) : track;
}
export const heal = (track) => track.slice(0, -1);
export const isDown = (track) => track.length >= 7;
/** [name of the level, dice lost] */
export const woundOf = (track) => WOUNDS[track.length];
