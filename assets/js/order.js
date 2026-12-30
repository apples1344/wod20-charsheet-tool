/**
 * order.js: which group of Attributes or Abilities gets the most dots, the middle and the least. The player
 * says it; it is kept with the character among what the table agreed to, as "order:abilities=1,-,0"
 * (Talents the middle, Skills not chosen, Knowledges the most). No DOM.
 */
import { agreements } from './paths.js';

export const ORDERED = ['attributes', 'abilities'];
export const RANKS = ['Most', 'Middle', 'Least'];
const NONE = [null, null, null];
const read = (s) => { const a = String(s).split(',').map(x => (/^[0-2]$/.test(x) ? Number(x) : null)); return a.length === 3 && a.filter(x => x !== null).every((x, i, l) => l.indexOf(x) === i) ? a : NONE; };

/** [rank of each group]: 0 the most, 1 the middle, 2 the least, null not chosen. */
export function orderOf(st, step) {
  const key = [...agreements(st)].find(k => k.startsWith(`order:${step}=`));
  return key ? read(key.split('=')[1]) : NONE;
}
/** The text that goes back into the sheet with this order in it. */
export function withOrder(st, step, ranks) {
  const rest = [...agreements(st)].filter(k => !k.startsWith(`order:${step}=`));
  return [...rest, ...(ranks.some(r => r !== null) ? [`order:${step}=${ranks.map(r => r ?? '-').join(',')}`] : [])].join(' | ');
}
/** Group `at` takes `rank`: whoever had it gets the old one of `at`, the last free one fills itself in, the same again lets go. */
export function choose(ranks, at, rank) {
  const out = [...ranks];
  if (out[at] === rank) { out[at] = null; return out; }
  const had = out.indexOf(rank);
  if (had >= 0) out[had] = out[at];
  out[at] = rank;
  const free = [0, 1, 2].filter(g => out[g] === null), open = [0, 1, 2].filter(r => !out.includes(r));
  if (free.length === 1) out[free[0]] = open[0];
  return out;
}
/** All ways to give the three amounts that keep what was chosen: [rank of each group]. */
export const ordersFor = (ranks = NONE) => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].filter(o => o.every((r, g) => ranks[g] === null || ranks[g] === undefined || ranks[g] === r));
