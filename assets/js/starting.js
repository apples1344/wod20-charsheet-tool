/**
 * starting.js: how far a dot can go while only starting dots are being placed. No DOM.
 * A dot is allowed when it costs no Freebie Points, by the site's own counter, so the two always agree.
 */
import { CREATION_LIMITS } from './rules.js';
import { rulesKey } from './human.js';
import { computeCreation } from './creation.js';
import { ruleLimit } from './course.js';

const GROUPS = { str: 'Physical', dex: 'Physical', sta: 'Physical', cha: 'Social', man: 'Social', app: 'Social', per: 'Mental', int: 'Mental', wit: 'Mental' };
const one = (label) => (label === 'Arcanoi' ? label : label.replace(/s$/, ''));

/** Which group of starting dots a trait draws on: { label, ability, limit }. */
export function groupOf(state, id, name = '') {
  const sp = state.splat;
  if (id.startsWith(`${sp}_attr_`)) return { label: GROUPS[id.slice(-3)] };
  const abi = id.match(/_(?:custom_)?abi_(\d)_/);
  if (abi) return { label: ['Talents', 'Skills', 'Knowledges'][/_abi_1_technology$/.test(id) && sp !== 'mage' ? 2 : abi[1]], ability: true };
  const t = CREATION_LIMITS[rulesKey(state)]?.traits.find(x => (x.ids || []).includes(id) || ((x.prefixes || []).some(p => id.startsWith(p)) && (!x.rowName || x.rowName(name))));
  return t ? { label: t.label, limit: t.limit } : null;
}

/** { to, note, key }: the rating the player gets when asking for `want`, and why it is less. `key`: a rule the Storyteller may allow. */
export function startingLimit(state, id, want, name = '') {
  const rule = ruleLimit(state, id, want, name);
  if (!rule) return countLimit(state, id, want, name);
  const most = countLimit(state, id, rule.to, name);
  return { to: most.to, note: most.note || rule.note, key: most.note ? '' : rule.key };
}

function countLimit(state, id, want, name) {
  const from = Number(state.dots?.[id]) || 0;
  if (want <= from) return { to: want, note: '' };
  const group = groupOf(state, id, name);
  const now = computeCreation(state);
  if (!group || !now) return { to: want, note: '' };
  const gift = group.label === 'Gifts';
  const free = (n) => computeCreation({ ...state, dots: { ...state.dots, [id]: n } }).freebies.used <= now.freebies.used;
  let to = gift ? Math.max(from, Math.min(want, 1)) : want;
  while (to > from && !free(to)) to -= 1;
  if (to === want) return { to, note: '' };
  if (gift && to >= 1) return { to, note: 'Your first Gifts are all level 1.' };
  if (group.ability && to >= 3) return { to, note: '3 is the most for now. You can go higher in the Freebies step.' };
  if (group.limit === 0) return { to, note: `${group.label} ${/s$/.test(group.label) ? 'cost' : 'costs'} Freebie Points. Add it in the Freebies step.` };
  const kind = one(group.label);
  const left = now.traits.find(t => t.label === group.label)?.left;
  if (left && to === from) return { to, note: `This one costs 2 a dot, and you have ${left} left.` };
  return { to, note: `Your starting ${kind} dots are all placed. Lower one to move it, or add more in the Freebies step.` };
}

/** What a step says about Freebie Points already used, or ''. */
export const freebieNote = (c) => (c.freebies.used > 0 && !c.xp?.beyond ? `Freebies: ${Math.max(0, c.freebies.left)} of ${c.freebies.budget} left.` : '');
